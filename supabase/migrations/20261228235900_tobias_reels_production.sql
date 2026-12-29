begin;
-- Production: additive migration. Publishing stays disabled until an administrator enables it.
-- Client can read its reel queue, but mutations go exclusively through checked RPCs.
create table public.tobias_reel_queue (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null unique,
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
  state text not null default 'approved' check (state in ('approved','claimed','published','cancelled','invalidated','error','uncertain')),
  claimed_at timestamptz,
  finished_at timestamptz,
  error_code text,
  target text not null default '@zforce_ofc' check (target='@zforce_ofc'),
  snapshot jsonb not null,
  media_id text unique,
  permalink text
);
create index tobias_queue_due_idx on public.tobias_reel_queue(scheduled_at) where state='approved';
alter table public.tobias_reel_queue enable row level security;
revoke all on public.tobias_reel_queue from public, anon, authenticated;
grant select on public.tobias_reel_queue to authenticated;
grant all on public.tobias_reel_queue to service_role;
create policy "Admin reads final reels" on public.tobias_reel_queue for select to authenticated
using (public.is_approved(auth.uid()) and (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'master')));

create table public.tobias_reel_audit (
  id bigint generated always as identity primary key,
  queue_id uuid not null,
  revision uuid not null,
  state text not null,
  actor text not null,
  created_at timestamptz not null default now()
);
alter table public.tobias_reel_audit enable row level security;
revoke all on public.tobias_reel_audit from public, anon, authenticated;
grant select on public.tobias_reel_audit to authenticated;
create policy "Admin reads reel audit" on public.tobias_reel_audit for select to authenticated
using (public.is_approved(auth.uid()) and (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'master')));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('tobias-reel-final','tobias-reel-final',false,100000000,
array['video/mp4','video/quicktime','image/jpeg','image/png','image/webp']);
-- Immutable versions: no update or delete policy. RESTRICTIVE policies also guard against
-- broader pre-existing storage policies. Files are scoped to the signed-in approver.
create policy "Final reel upload" on storage.objects for insert to authenticated
with check (bucket_id='tobias-reel-final' and (storage.foldername(name))[1]=auth.uid()::text
  and public.is_approved(auth.uid()) and (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'master')));
create policy "Final bucket insert fence" on storage.objects as restrictive for insert to public
with check (bucket_id <> 'tobias-reel-final' or (
  auth.uid() is not null and (storage.foldername(name))[1]=auth.uid()::text
  and public.is_approved(auth.uid()) and (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'master'))));
create policy "Final bucket no replacement" on storage.objects as restrictive for update to public
using (bucket_id <> 'tobias-reel-final') with check (bucket_id <> 'tobias-reel-final');
create policy "Final bucket no client deletion" on storage.objects as restrictive for delete to public
using (bucket_id <> 'tobias-reel-final');
create policy "Final bucket private read fence" on storage.objects as restrictive for select to public
using (bucket_id <> 'tobias-reel-final' or (
  auth.uid() is not null and (storage.foldername(name))[1]=auth.uid()::text
  and public.is_approved(auth.uid()) and (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'master'))));
create policy "Final reel owner read" on storage.objects for select to authenticated
using (bucket_id='tobias-reel-final' and (storage.foldername(name))[1]=auth.uid()::text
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

create function public.tobias_snapshot(p public.posts) returns jsonb
language sql stable set search_path='' as $$
 select jsonb_build_object('title',p.title,'date',p.date,'time',p.time,'type',p.type,
  'status',p.status,'caption',p.caption,'cover_url',p.cover_url,'drive_url',p.drive_url,
  'drive_links',p.drive_links,'platforms',p.platforms,'is_blocked',p.is_blocked,'completed',p.completed)
$$;
revoke all on function public.tobias_snapshot(public.posts) from public, anon, authenticated;

create table public.tobias_connection (
 singleton boolean primary key default true check(singleton),
 key_hash text check(key_hash ~ '^[a-f0-9]{64}$'),
 enabled boolean not null default false,
 connected_at timestamptz,
 last_seen_at timestamptz,
 check(not enabled or key_hash is not null)
);
alter table public.tobias_connection enable row level security;
revoke all on public.tobias_connection from public,anon,authenticated;
grant select,update on public.tobias_connection to service_role;
insert into public.tobias_connection(singleton) values(true);
create function public.tobias_connection_status() returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 perform public.tobias_assert_approver();
 return (select jsonb_build_object('configured',key_hash is not null,'enabled',enabled,'last_seen_at',last_seen_at)
 from public.tobias_connection where singleton);
end $$;
revoke all on function public.tobias_connection_status() from public,anon,authenticated;
grant execute on function public.tobias_connection_status() to authenticated;
create function public.tobias_connection_configure(_action text,_hash text default null) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 perform public.tobias_assert_approver();
 if _action='rotate' and _hash ~ '^[a-f0-9]{64}$' then
   update public.tobias_connection set key_hash=_hash,enabled=false,connected_at=now(),last_seen_at=null where singleton;
 elsif _action='enable' then
   update public.tobias_connection set enabled=true where singleton and key_hash is not null and last_seen_at is not null;
   if not found then raise exception 'Conecte o Tobias antes de ativar'; end if;
 elsif _action='pause' then
   update public.tobias_connection set enabled=false where singleton;
 elsif _action='revoke' then
   update public.tobias_connection set key_hash=null,enabled=false,last_seen_at=null where singleton;
 else raise exception 'Ação inválida';
 end if;
 return public.tobias_connection_status();
end $$;
revoke all on function public.tobias_connection_configure(text,text) from public,anon,authenticated;
grant execute on function public.tobias_connection_configure(text,text) to authenticated;

create function public.tobias_eligible_reel(p public.posts) returns boolean
language sql stable set search_path='' as $$
 select coalesce(p.type='Reels'
    and p.status in ('finalizado','programado') and not p.is_blocked
    and 'Instagram'=any(p.platforms), false)
$$;
revoke all on function public.tobias_eligible_reel(public.posts) from public, anon, authenticated;

create function public.tobias_approve_reel(
  _post_id uuid, _post_version timestamptz, _caption text, _video_path text,
  _cover_path text, _video_sha256 text, _cover_sha256 text, _scheduled_at timestamptz
) returns public.tobias_reel_queue
language plpgsql security definer set search_path='' as $$
declare u uuid := public.tobias_assert_approver();
  p public.posts; q public.tobias_reel_queue; prefix text;
begin
  if not coalesce((select enabled from public.tobias_connection where singleton),false) then
    raise exception 'Ative a conexão com Tobias primeiro';
  end if;
  select * into p from public.posts where id=_post_id for update;
  if not found or not public.tobias_eligible_reel(p) or p.updated_at is distinct from _post_version
     or coalesce(p.caption,'') is distinct from _caption then
    raise exception 'Salve um Reel finalizado/programado, não bloqueado, com Instagram e revise a versão atual';
  end if;
  if _scheduled_at is null or _scheduled_at < now()-interval '1 minute' or _scheduled_at > now()+interval '90 days'
     or _caption is null or char_length(_caption)>2200 then raise exception 'Horário ou legenda inválidos'; end if;
  prefix := u::text || '/' || p.id::text || '/';
  if _video_path is null or _cover_path is null or left(_video_path,length(prefix))<>prefix
     or left(_cover_path,length(prefix))<>prefix
     or substring(_video_path,length(prefix)+1) !~ '^[a-f0-9-]{36}\.(mp4|mov)$'
     or substring(_cover_path,length(prefix)+1) !~ '^[a-f0-9-]{36}\.(jpg|png|webp)$' then
    raise exception 'Mídia deve ser uma versão privada deste post';
  end if;
  if not exists(select 1 from storage.objects where bucket_id='tobias-reel-final' and name=_video_path
       and metadata->>'mimetype' in ('video/mp4','video/quicktime') and (metadata->>'size')::bigint between 1 and 100000000)
     or not exists(select 1 from storage.objects where bucket_id='tobias-reel-final' and name=_cover_path
       and metadata->>'mimetype' in ('image/jpeg','image/png','image/webp') and (metadata->>'size')::bigint between 1 and 10000000) then
    raise exception 'Vídeo final e capa precisam existir com formato e tamanho válidos';
  end if;
  select * into q from public.tobias_reel_queue where post_id=p.id for update;
  if found and q.state in ('claimed','published','uncertain') then raise exception 'Publicação já entregue ou concluída; não será duplicada'; end if;
  insert into public.tobias_reel_queue(post_id,post_version,snapshot,caption,video_path,cover_path,video_sha256,cover_sha256,approved_by,scheduled_at)
  values(p.id,p.updated_at,public.tobias_snapshot(p),_caption,_video_path,_cover_path,_video_sha256,_cover_sha256,u,_scheduled_at)
  on conflict(post_id) do update set revision=gen_random_uuid(),post_version=excluded.post_version,snapshot=excluded.snapshot,caption=excluded.caption,
    video_path=excluded.video_path,cover_path=excluded.cover_path,video_sha256=excluded.video_sha256,cover_sha256=excluded.cover_sha256,
    approved_by=excluded.approved_by,approved_at=now(),scheduled_at=excluded.scheduled_at,
    state='approved',claimed_at=null,finished_at=null,error_code=null
  returning * into q;
  insert into public.tobias_reel_audit(queue_id,revision,state,actor) values(q.id,q.revision,q.state,u::text);
  return q;
end $$;
revoke all on function public.tobias_approve_reel(uuid,timestamptz,text,text,text,text,text,timestamptz) from public, anon, authenticated;
grant execute on function public.tobias_approve_reel(uuid,timestamptz,text,text,text,text,text,timestamptz) to authenticated;

create function public.tobias_cancel_reel(_post_id uuid, _revision uuid) returns public.tobias_reel_queue
language plpgsql security definer set search_path='' as $$
declare u uuid := public.tobias_assert_approver(); q public.tobias_reel_queue;
begin
  perform 1 from public.posts where id=_post_id for update;
  update public.tobias_reel_queue set state='cancelled',finished_at=now()
    where post_id=_post_id and revision=_revision and state='approved' returning * into q;
  if not found then raise exception 'Publicação não está mais disponível para cancelar'; end if;
  insert into public.tobias_reel_audit(queue_id,revision,state,actor) values(q.id,q.revision,q.state,u::text);
  return q;
end $$;
revoke all on function public.tobias_cancel_reel(uuid,uuid) from public, anon, authenticated;
grant execute on function public.tobias_cancel_reel(uuid,uuid) to authenticated;

-- Only material editorial changes invalidate approval. An already claimed item
-- remains locked against editorial changes until reconciliation. Reminder updates are unaffected.
create function public.tobias_invalidate_reel() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if public.tobias_snapshot(new) is distinct from public.tobias_snapshot(old) then
    if exists(select 1 from public.tobias_reel_queue where post_id=new.id and state in ('claimed','uncertain')) then
      raise exception 'Publicação em andamento ou incerta: confira o Instagram antes de editar';
    end if;
    with changed as (
      update public.tobias_reel_queue set state='invalidated',finished_at=now()
      where post_id=new.id and state='approved' returning id,revision,state
    ) insert into public.tobias_reel_audit(queue_id,revision,state,actor)
      select id,revision,state,'calendar-edit' from changed;
  end if;
  return new;
end $$;
revoke all on function public.tobias_invalidate_reel() from public, anon, authenticated;
create trigger tobias_invalidate_reel after update on public.posts for each row execute function public.tobias_invalidate_reel();

-- Worker-only RPCs. The Muse never receives Supabase service credentials.
create function public.tobias_list_due_reels() returns table(id uuid,revision uuid,post_id uuid,scheduled_at timestamptz,target text)
language sql security definer set search_path='' as $$
  select q.id,q.revision,q.post_id,q.scheduled_at,q.target
  from public.tobias_reel_queue q join public.posts p on p.id=q.post_id
  where (select enabled from public.tobias_connection where singleton) and q.state='approved' and q.scheduled_at<=now() and q.snapshot=public.tobias_snapshot(p)
    and public.tobias_eligible_reel(p)
    and public.is_approved(q.approved_by)
    and (public.has_role(q.approved_by,'admin') or public.has_role(q.approved_by,'master'))
  order by q.scheduled_at limit 20
$$;
revoke all on function public.tobias_list_due_reels() from public, anon, authenticated;
grant execute on function public.tobias_list_due_reels() to service_role;

create function public.tobias_claim_reel(_id uuid,_revision uuid,_key_hash text) returns public.tobias_reel_queue
language plpgsql security definer set search_path='' as $$
declare q public.tobias_reel_queue; p public.posts;
begin
  select posts.* into p from public.posts posts join public.tobias_reel_queue t on t.post_id=posts.id
    where t.id=_id for update of posts;
  select * into q from public.tobias_reel_queue where id=_id for update;
  if not found or not coalesce((select enabled from public.tobias_connection where singleton and key_hash=_key_hash),false) or p.id is null or q.revision is distinct from _revision or q.state<>'approved'
    or q.scheduled_at>now() or q.snapshot is distinct from public.tobias_snapshot(p)
    or not public.tobias_eligible_reel(p)
    or public.is_approved(q.approved_by) is not true
    or not (coalesce(public.has_role(q.approved_by,'admin'),false) or coalesce(public.has_role(q.approved_by,'master'),false))
  then raise exception 'Publicação indisponível ou já reivindicado'; end if;
  update public.tobias_reel_queue set state='claimed',claimed_at=now() where id=_id returning * into q;
  insert into public.tobias_reel_audit(queue_id,revision,state,actor) values(q.id,q.revision,q.state,'tobias');
  return q;
end $$;
revoke all on function public.tobias_claim_reel(uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.tobias_claim_reel(uuid,uuid,text) to service_role;

-- A claimed item is never automatically retried. Reconcile an unknown result manually.
create function public.tobias_report_reel(_id uuid,_revision uuid,_media_id text,_permalink text,_video_sha256 text,_cover_sha256 text,_error_code text)
returns public.tobias_reel_queue language plpgsql security definer set search_path='' as $$
declare q public.tobias_reel_queue; p public.posts; result_state text;
begin
 select posts.* into p from public.posts posts join public.tobias_reel_queue t on t.post_id=posts.id
 where t.id=_id for update of posts;
 select * into q from public.tobias_reel_queue where id=_id for update;
 if not found or p.id is null or q.revision is distinct from _revision then raise exception 'Revisão não encontrada'; end if;
 if q.state='published' and q.media_id=_media_id and q.permalink=_permalink then return q; end if;
 if q.state not in ('claimed','uncertain') then raise exception 'Publicação não reivindicada'; end if;
 if _error_code is not null then
   if _error_code not in ('download_failed','invalid_media','hash_mismatch','uncertain','abandoned') then raise exception 'Código inválido'; end if;
   result_state := 'uncertain';
 elsif _media_id ~ '^[0-9]{5,40}$' and _permalink ~ '^https://(www\.)?instagram\.com/(reel|p)/[A-Za-z0-9_-]+/?$'
   and q.video_sha256=_video_sha256 and q.cover_sha256=_cover_sha256 then
   result_state := 'published';
 else raise exception 'Confirmação de publicação inválida';
 end if;
 update public.tobias_reel_queue set state=result_state,finished_at=now(),error_code=_error_code,
  media_id=case when result_state='published' then _media_id end,
  permalink=case when result_state='published' then _permalink end
 where id=_id returning * into q;
 insert into public.tobias_reel_audit(queue_id,revision,state,actor) values(q.id,q.revision,q.state,'tobias');
 return q;
end $$;
revoke all on function public.tobias_report_reel(uuid,uuid,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.tobias_report_reel(uuid,uuid,text,text,text,text,text) to service_role;

create function public.tobias_guard_post_delete() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from public.tobias_reel_queue where post_id=old.id and state in ('claimed','uncertain')) then
   raise exception 'Confira a publicação com Tobias antes de excluir';
 end if;
 update public.tobias_reel_queue set state='cancelled',finished_at=now() where post_id=old.id and state='approved';
 return old;
end $$;
revoke all on function public.tobias_guard_post_delete() from public,anon,authenticated;
create trigger tobias_guard_post_delete before delete on public.posts for each row execute function public.tobias_guard_post_delete();

-- Administrator may resolve a publication with uncertain outcome only after inspecting
-- the actual Instagram account. No automatic retry; a new review is needed.
create function public.tobias_resolve_reel(_id uuid,_revision uuid,_published boolean,_media_id text default null,_permalink text default null)
returns public.tobias_reel_queue language plpgsql security definer set search_path='' as $$
declare u uuid:=public.tobias_assert_approver(); q public.tobias_reel_queue;
begin
 perform 1 from public.posts p join public.tobias_reel_queue t on t.post_id=p.id where t.id=_id for update of p;
 select * into q from public.tobias_reel_queue where id=_id for update;
 if not found or q.revision is distinct from _revision or q.state not in ('claimed','uncertain') then raise exception 'Estado inválido'; end if;
 if _published is true then
  if _media_id is null or _media_id !~ '^[0-9]{5,40}$' or _permalink is null or _permalink !~ '^https://(www\.)?instagram\.com/(reel|p)/[A-Za-z0-9_-]+/?$' then raise exception 'Informe ID e link confirmados'; end if;
  update public.tobias_reel_queue set state='published',media_id=_media_id,permalink=_permalink,finished_at=now(),error_code=null where id=_id returning * into q;
 elsif _published is false then
  update public.tobias_reel_queue set state='cancelled',finished_at=now(),error_code=null where id=_id returning * into q;
 else raise exception 'Informe o resultado';
 end if;
 insert into public.tobias_reel_audit(queue_id,revision,state,actor) values(q.id,q.revision,q.state,u::text);
 return q;
end $$;
revoke all on function public.tobias_resolve_reel(uuid,uuid,boolean,text,text) from public,anon,authenticated;
grant execute on function public.tobias_resolve_reel(uuid,uuid,boolean,text,text) to authenticated;

commit;
