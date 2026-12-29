-- TEST ONLY: never apply to the live project. No real Instagram publishing operations.
-- Client can read its test queue, but mutations go exclusively through checked RPCs.
create table public.tobias_reel_trials (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null unique references public.posts(id) on delete cascade,
  revision uuid not null default gen_random_uuid(),
  post_version timestamptz not null,
  caption text not null check (char_length(caption) <= 2200),
  video_path text not null,
  cover_path text not null,
  video_sha256 text not null check (video_sha256 ~ '^[a-f0-9]{64}$'),
  cover_sha256 text not null check (cover_sha256 ~ '^[a-f0-9]{64}$'),
  approved_by uuid not null,
  approved_at timestamptz not null default now(),
  scheduled_at timestamptz not null,
  state text not null default 'approved' check (state in ('approved','claimed','simulated','cancelled','invalidated','error')),
  claimed_at timestamptz,
  finished_at timestamptz,
  error_code text,
  dry_run boolean not null default true check (dry_run)
);
create index tobias_trials_due_idx on public.tobias_reel_trials(scheduled_at) where state='approved';
alter table public.tobias_reel_trials enable row level security;
revoke all on public.tobias_reel_trials from public, anon, authenticated;
grant select on public.tobias_reel_trials to authenticated;
grant all on public.tobias_reel_trials to service_role;
create policy "Admin reads test reels" on public.tobias_reel_trials for select to authenticated
using (public.is_approved(auth.uid()) and (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'master')));

create table public.tobias_trial_audit (
  id bigint generated always as identity primary key,
  trial_id uuid not null,
  revision uuid not null,
  state text not null,
  actor text not null,
  created_at timestamptz not null default now()
);
alter table public.tobias_trial_audit enable row level security;
revoke all on public.tobias_trial_audit from public, anon, authenticated;
grant select on public.tobias_trial_audit to authenticated;
create policy "Admin reads trial audit" on public.tobias_trial_audit for select to authenticated
using (public.is_approved(auth.uid()) and (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'master')));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('tobias-reel-test','tobias-reel-test',false,100000000,
array['video/mp4','video/quicktime','image/jpeg','image/png','image/webp']);
-- Immutable versions: no update or delete policy. RESTRICTIVE policies also guard against
-- broader pre-existing storage policies. Files are scoped to the signed-in approver.
create policy "Test reel upload" on storage.objects for insert to authenticated
with check (bucket_id='tobias-reel-test' and (storage.foldername(name))[1]=auth.uid()::text
  and public.is_approved(auth.uid()) and (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'master')));
create policy "Test bucket insert fence" on storage.objects as restrictive for insert to public
with check (bucket_id <> 'tobias-reel-test' or (
  auth.uid() is not null and (storage.foldername(name))[1]=auth.uid()::text
  and public.is_approved(auth.uid()) and (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'master'))));
create policy "Test bucket no replacement" on storage.objects as restrictive for update to public
using (bucket_id <> 'tobias-reel-test') with check (bucket_id <> 'tobias-reel-test');
create policy "Test bucket no client deletion" on storage.objects as restrictive for delete to public
using (bucket_id <> 'tobias-reel-test');
create policy "Test bucket private read fence" on storage.objects as restrictive for select to public
using (bucket_id <> 'tobias-reel-test' or (
  auth.uid() is not null and (storage.foldername(name))[1]=auth.uid()::text
  and public.is_approved(auth.uid()) and (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'master'))));
create policy "Test reel owner read" on storage.objects for select to authenticated
using (bucket_id='tobias-reel-test' and (storage.foldername(name))[1]=auth.uid()::text
  and public.is_approved(auth.uid()) and (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'master')));

create function public.tobias_assert_approver() returns uuid
language plpgsql security definer set search_path='' as $$
declare u uuid := auth.uid();
begin
  if u is null or public.is_approved(u) is not true or
     not (coalesce(public.has_role(u,'admin'),false) or coalesce(public.has_role(u,'master'),false)) then
    raise exception 'Aprovação exclusiva da administração' using errcode='42501';
  end if;
  return u;
end $$;
revoke all on function public.tobias_assert_approver() from public, anon, authenticated;

create function public.tobias_eligible_test_post(p public.posts) returns boolean
language sql stable set search_path='' as $$
 select coalesce(p.title like '[TESTE TOBIAS] %' and p.type='Reels'
    and p.status in ('finalizado','programado') and not p.is_blocked
    and 'Instagram'=any(p.platforms), false)
$$;
revoke all on function public.tobias_eligible_test_post(public.posts) from public, anon, authenticated;

create function public.tobias_approve_trial(
  _post_id uuid, _post_version timestamptz, _caption text, _video_path text,
  _cover_path text, _video_sha256 text, _cover_sha256 text, _scheduled_at timestamptz
) returns public.tobias_reel_trials
language plpgsql security definer set search_path='' as $$
declare u uuid := public.tobias_assert_approver();
  p public.posts; q public.tobias_reel_trials; prefix text;
begin
  select * into p from public.posts where id=_post_id for update;
  if not found or not public.tobias_eligible_test_post(p) or p.updated_at is distinct from _post_version
     or coalesce(p.caption,'') is distinct from _caption then
    raise exception 'Salve um Reel de teste finalizado/programado, não bloqueado, com Instagram e revise a versão atual';
  end if;
  if _scheduled_at is null or _scheduled_at < now()-interval '1 minute' or _scheduled_at > now()+interval '90 days'
     or _caption is null or char_length(_caption)>2200 then raise exception 'Horário ou legenda inválidos'; end if;
  prefix := u::text || '/' || p.id::text || '/';
  if _video_path is null or _cover_path is null or left(_video_path,length(prefix))<>prefix
     or left(_cover_path,length(prefix))<>prefix
     or substring(_video_path,length(prefix)+1) !~ '^[a-f0-9-]{36}\.(mp4|mov)$'
     or substring(_cover_path,length(prefix)+1) !~ '^[a-f0-9-]{36}\.(jpg|png|webp)$' then
    raise exception 'Mídia deve ser uma versão privada de teste deste post';
  end if;
  if not exists(select 1 from storage.objects where bucket_id='tobias-reel-test' and name=_video_path
       and metadata->>'mimetype' in ('video/mp4','video/quicktime') and (metadata->>'size')::bigint between 1 and 100000000)
     or not exists(select 1 from storage.objects where bucket_id='tobias-reel-test' and name=_cover_path
       and metadata->>'mimetype' in ('image/jpeg','image/png','image/webp') and (metadata->>'size')::bigint between 1 and 10000000) then
    raise exception 'Vídeo final e capa precisam existir com formato e tamanho válidos';
  end if;
  select * into q from public.tobias_reel_trials where post_id=p.id for update;
  if found and q.state in ('claimed','simulated') then raise exception 'Ensaio já entregue ou concluído; não será duplicado'; end if;
  insert into public.tobias_reel_trials(post_id,post_version,caption,video_path,cover_path,video_sha256,cover_sha256,approved_by,scheduled_at)
  values(p.id,p.updated_at,_caption,_video_path,_cover_path,_video_sha256,_cover_sha256,u,_scheduled_at)
  on conflict(post_id) do update set revision=gen_random_uuid(),post_version=excluded.post_version,caption=excluded.caption,
    video_path=excluded.video_path,cover_path=excluded.cover_path,video_sha256=excluded.video_sha256,cover_sha256=excluded.cover_sha256,
    approved_by=excluded.approved_by,approved_at=now(),scheduled_at=excluded.scheduled_at,
    state='approved',claimed_at=null,finished_at=null,error_code=null
  returning * into q;
  insert into public.tobias_trial_audit(trial_id,revision,state,actor) values(q.id,q.revision,q.state,u::text);
  return q;
end $$;
revoke all on function public.tobias_approve_trial(uuid,timestamptz,text,text,text,text,text,timestamptz) from public, anon, authenticated;
grant execute on function public.tobias_approve_trial(uuid,timestamptz,text,text,text,text,text,timestamptz) to authenticated;

create function public.tobias_cancel_trial(_post_id uuid, _revision uuid) returns public.tobias_reel_trials
language plpgsql security definer set search_path='' as $$
declare u uuid := public.tobias_assert_approver(); q public.tobias_reel_trials;
begin
  perform 1 from public.posts where id=_post_id for update;
  update public.tobias_reel_trials set state='cancelled',finished_at=now()
    where post_id=_post_id and revision=_revision and state='approved' returning * into q;
  if not found then raise exception 'Ensaio não está mais disponível para cancelar'; end if;
  insert into public.tobias_trial_audit(trial_id,revision,state,actor) values(q.id,q.revision,q.state,u::text);
  return q;
end $$;
revoke all on function public.tobias_cancel_trial(uuid,uuid) from public, anon, authenticated;
grant execute on function public.tobias_cancel_trial(uuid,uuid) to authenticated;

-- Any edit of the saved post invalidates approval conservatively. During a dry run,
-- the callback will reject the stale revision. No approval is inferred from status.
create function public.tobias_invalidate_trial() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new is distinct from old then
    with changed as (
      update public.tobias_reel_trials set state='invalidated',finished_at=now()
      where post_id=new.id and state in ('approved','claimed') returning id,revision,state
    ) insert into public.tobias_trial_audit(trial_id,revision,state,actor)
      select id,revision,state,'calendar-edit' from changed;
  end if;
  return new;
end $$;
revoke all on function public.tobias_invalidate_trial() from public, anon, authenticated;
create trigger tobias_invalidate_trial after update on public.posts for each row execute function public.tobias_invalidate_trial();

-- Worker-only RPCs. The Muse never receives Supabase service credentials.
create function public.tobias_list_due_trials() returns table(id uuid,revision uuid,post_id uuid,scheduled_at timestamptz,dry_run boolean)
language sql security definer set search_path='' as $$
  select q.id,q.revision,q.post_id,q.scheduled_at,q.dry_run
  from public.tobias_reel_trials q join public.posts p on p.id=q.post_id
  where q.state='approved' and q.scheduled_at<=now() and q.post_version=p.updated_at
    and public.tobias_eligible_test_post(p)
    and public.is_approved(q.approved_by)
    and (public.has_role(q.approved_by,'admin') or public.has_role(q.approved_by,'master'))
  order by q.scheduled_at limit 20
$$;
revoke all on function public.tobias_list_due_trials() from public, anon, authenticated;
grant execute on function public.tobias_list_due_trials() to service_role;

create function public.tobias_claim_trial(_id uuid,_revision uuid) returns public.tobias_reel_trials
language plpgsql security definer set search_path='' as $$
declare q public.tobias_reel_trials; p public.posts;
begin
  select posts.* into p from public.posts posts join public.tobias_reel_trials t on t.post_id=posts.id
    where t.id=_id for update of posts;
  select * into q from public.tobias_reel_trials where id=_id for update;
  if not found or p.id is null or q.revision is distinct from _revision or q.state<>'approved'
    or q.scheduled_at>now() or q.post_version is distinct from p.updated_at
    or not public.tobias_eligible_test_post(p)
    or public.is_approved(q.approved_by) is not true
    or not (coalesce(public.has_role(q.approved_by,'admin'),false) or coalesce(public.has_role(q.approved_by,'master'),false))
  then raise exception 'Ensaio indisponível ou já reivindicado'; end if;
  update public.tobias_reel_trials set state='claimed',claimed_at=now() where id=_id returning * into q;
  insert into public.tobias_trial_audit(trial_id,revision,state,actor) values(q.id,q.revision,q.state,'tobias-test');
  return q;
end $$;
revoke all on function public.tobias_claim_trial(uuid,uuid) from public, anon, authenticated;
grant execute on function public.tobias_claim_trial(uuid,uuid) to service_role;

create function public.tobias_finish_trial(_id uuid,_revision uuid,_video_sha256 text,_cover_sha256 text,_error_code text)
returns public.tobias_reel_trials
language plpgsql security definer set search_path='' as $$
declare q public.tobias_reel_trials; p public.posts; result_state text;
begin
  select posts.* into p from public.posts posts join public.tobias_reel_trials t on t.post_id=posts.id
    where t.id=_id for update of posts;
  select * into q from public.tobias_reel_trials where id=_id for update;
  if not found or p.id is null or q.revision is distinct from _revision then raise exception 'Revisão não encontrada'; end if;
  if q.state in ('simulated','error') then return q; end if;
  if q.state<>'claimed' or q.post_version is distinct from p.updated_at or not public.tobias_eligible_test_post(p)
    or public.is_approved(q.approved_by) is not true
    or not (coalesce(public.has_role(q.approved_by,'admin'),false) or coalesce(public.has_role(q.approved_by,'master'),false))
    then raise exception 'Ensaio inválido ou não reivindicado'; end if;
  if _error_code is not null and _error_code not in ('download_failed','invalid_media','hash_mismatch','uncertain','abandoned') then
    raise exception 'Código de erro inválido';
  end if;
  if _error_code is null and (q.video_sha256 is distinct from _video_sha256 or q.cover_sha256 is distinct from _cover_sha256) then
    _error_code:='hash_mismatch';
  end if;
  result_state := case when _error_code is null then 'simulated' else 'error' end;
  update public.tobias_reel_trials set state=result_state,finished_at=now(),error_code=_error_code
    where id=_id returning * into q;
  insert into public.tobias_trial_audit(trial_id,revision,state,actor) values(q.id,q.revision,q.state,'tobias-test');
  return q;
end $$;
revoke all on function public.tobias_finish_trial(uuid,uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.tobias_finish_trial(uuid,uuid,text,text,text) to service_role;
