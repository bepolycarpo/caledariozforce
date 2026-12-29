-- Permissão 'Autorizar Publicações': aditiva, sem conceder a ninguém e sem tocar em posts, fila ou conexão.
-- tobias_assert_approver continua exclusivo de admin/master (conexão e conciliação).
create table public.tobias_publish_authorizers (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  granted_by uuid not null,
  granted_at timestamptz not null default now(),
  revoked_by uuid,
  revoked_at timestamptz
);
revoke all on public.tobias_publish_authorizers from public, anon, authenticated;
grant select on public.tobias_publish_authorizers to authenticated;
grant all on public.tobias_publish_authorizers to service_role;
alter table public.tobias_publish_authorizers enable row level security;
create policy "Read publish permission" on public.tobias_publish_authorizers for select to authenticated
using (user_id=(select auth.uid()) or ((select public.is_approved(auth.uid()))
  and ((select public.has_role(auth.uid(),'admin')) or (select public.has_role(auth.uid(),'master')))));

-- Predicado único de autorização para publicar.
create function public.tobias_can_authorize(_user_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select coalesce(public.is_approved(_user_id),false) and (
    coalesce(public.has_role(_user_id,'admin'),false) or coalesce(public.has_role(_user_id,'master'),false)
    or exists(select 1 from public.tobias_publish_authorizers a where a.user_id=_user_id and a.revoked_at is null))
$$;
revoke all on function public.tobias_can_authorize(uuid) from public, anon, authenticated;

-- Só responde sobre a própria sessão; anon recebe false (as cercas do storage valem para todos).
create function public.tobias_can_publish() returns boolean
language sql stable security definer set search_path='' as $$
  select public.tobias_can_authorize(auth.uid())
$$;
revoke all on function public.tobias_can_publish() from public;
grant execute on function public.tobias_can_publish() to anon, authenticated, service_role;

create function public.tobias_assert_publisher() returns uuid
language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or not public.tobias_can_authorize(auth.uid()) then
    raise exception 'Sem permissão para autorizar publicações' using errcode='42501';
  end if;
  return auth.uid();
end $$;
revoke all on function public.tobias_assert_publisher() from public, anon, authenticated;

create function public.tobias_publish_access() returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('can_publish',public.tobias_can_publish(),
    'enabled',public.tobias_can_publish() and coalesce((select enabled from public.tobias_connection where singleton),false))
$$;
revoke all on function public.tobias_publish_access() from public, anon, authenticated;
grant execute on function public.tobias_publish_access() to authenticated;

-- Equipe Social Media = função do dia a dia iniciada por "Social media", cadastrada só por admin.
create function public.tobias_is_social_media(_user_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.member_responsibilities r
    where r.user_id=_user_id and r.scope='dia_a_dia' and r.title ilike 'social media%')
$$;
revoke all on function public.tobias_is_social_media(uuid) from public, anon, authenticated;

create function public.tobias_publish_candidates() returns table(user_id uuid,display_name text,granted boolean)
language plpgsql security definer set search_path='' as $$
begin
  perform public.tobias_assert_approver();
  return query select p.id,p.display_name::text,(a.user_id is not null)
    from public.profiles p
    left join public.tobias_publish_authorizers a on a.user_id=p.id and a.revoked_at is null
    where a.user_id is not null or (p.approved and public.tobias_is_social_media(p.id)
      and not coalesce(public.has_role(p.id,'admin'),false) and not coalesce(public.has_role(p.id,'master'),false))
    order by p.display_name;
end $$;
revoke all on function public.tobias_publish_candidates() from public, anon, authenticated;
grant execute on function public.tobias_publish_candidates() to authenticated;

create function public.tobias_set_publish_permission(_user_id uuid,_allowed boolean) returns void
language plpgsql security definer set search_path='' as $$
declare u uuid := public.tobias_assert_approver();
begin
  if _allowed is true then
    if not coalesce(public.is_approved(_user_id),false) or not public.tobias_is_social_media(_user_id) then
      raise exception 'Somente usuários aprovados da equipe Social Media';
    end if;
    insert into public.tobias_publish_authorizers(user_id,granted_by) values(_user_id,u)
    on conflict(user_id) do update set granted_by=excluded.granted_by,granted_at=now(),revoked_by=null,revoked_at=null
      where tobias_publish_authorizers.revoked_at is not null;
  elsif _allowed is false then
    update public.tobias_publish_authorizers set revoked_by=u,revoked_at=now() where user_id=_user_id and revoked_at is null;
    -- Aprovações pendentes de quem perdeu a permissão não voltam a valer se ela for concedida de novo.
    if found and not public.tobias_can_authorize(_user_id) then
      with changed as (
        update public.tobias_reel_queue set state='invalidated',finished_at=now()
        where approved_by=_user_id and state='approved' returning id,revision,state
      ) insert into public.tobias_reel_audit(queue_id,revision,state,actor)
        select id,revision,state,u::text from changed;
    end if;
  else raise exception 'Informe a permissão';
  end if;
end $$;
revoke all on function public.tobias_set_publish_permission(uuid,boolean) from public, anon, authenticated;
grant execute on function public.tobias_set_publish_permission(uuid,boolean) to authenticated;

-- Mesmo predicado na leitura da fila/auditoria e no upload final.
alter policy "Admin reads final reels" on public.tobias_reel_queue using ((select public.tobias_can_publish()));
alter policy "Admin reads reel audit" on public.tobias_reel_audit using ((select public.tobias_can_publish()));
alter policy "Final reel upload" on storage.objects
with check (bucket_id='tobias-reel-final' and (storage.foldername(name))[1]=auth.uid()::text and public.tobias_can_publish());
alter policy "Final bucket insert fence" on storage.objects
with check (bucket_id <> 'tobias-reel-final' or (auth.uid() is not null and (storage.foldername(name))[1]=auth.uid()::text and public.tobias_can_publish()));
alter policy "Final bucket private read fence" on storage.objects
using (bucket_id <> 'tobias-reel-final' or (auth.uid() is not null and (storage.foldername(name))[1]=auth.uid()::text and public.tobias_can_publish()));
alter policy "Final reel owner read" on storage.objects
using (bucket_id='tobias-reel-final' and (storage.foldername(name))[1]=auth.uid()::text and public.tobias_can_publish());

-- Corpos idênticos aos da migração 20261228235900; muda somente o predicado de autorização.
create or replace function public.tobias_approve_reel(
  _post_id uuid, _post_version timestamptz, _caption text, _video_path text,
  _cover_path text, _video_sha256 text, _cover_sha256 text, _scheduled_at timestamptz
) returns public.tobias_reel_queue
language plpgsql security definer set search_path='' as $$
declare u uuid := public.tobias_assert_publisher();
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

create or replace function public.tobias_cancel_reel(_post_id uuid, _revision uuid) returns public.tobias_reel_queue
language plpgsql security definer set search_path='' as $$
declare u uuid := public.tobias_assert_publisher(); q public.tobias_reel_queue;
begin
  perform 1 from public.posts where id=_post_id for update;
  update public.tobias_reel_queue set state='cancelled',finished_at=now()
    where post_id=_post_id and revision=_revision and state='approved' returning * into q;
  if not found then raise exception 'Publicação não está mais disponível para cancelar'; end if;
  insert into public.tobias_reel_audit(queue_id,revision,state,actor) values(q.id,q.revision,q.state,u::text);
  return q;
end $$;

create or replace function public.tobias_list_due_reels() returns table(id uuid,revision uuid,post_id uuid,scheduled_at timestamptz,target text)
language sql security definer set search_path='' as $$
  select q.id,q.revision,q.post_id,q.scheduled_at,q.target
  from public.tobias_reel_queue q join public.posts p on p.id=q.post_id
  where (select enabled from public.tobias_connection where singleton) and q.state='approved' and q.scheduled_at<=now() and q.snapshot=public.tobias_snapshot(p)
    and public.tobias_eligible_reel(p)
    and public.tobias_can_authorize(q.approved_by)
  order by q.scheduled_at limit 20
$$;

create or replace function public.tobias_claim_reel(_id uuid,_revision uuid,_key_hash text) returns public.tobias_reel_queue
language plpgsql security definer set search_path='' as $$
declare q public.tobias_reel_queue; p public.posts;
begin
  select posts.* into p from public.posts posts join public.tobias_reel_queue t on t.post_id=posts.id
    where t.id=_id for update of posts;
  select * into q from public.tobias_reel_queue where id=_id for update;
  if not found or not coalesce((select enabled from public.tobias_connection where singleton and key_hash=_key_hash),false) or p.id is null or q.revision is distinct from _revision or q.state<>'approved'
    or q.scheduled_at>now() or q.snapshot is distinct from public.tobias_snapshot(p)
    or not public.tobias_eligible_reel(p)
    or not public.tobias_can_authorize(q.approved_by)
  then raise exception 'Publicação indisponível ou já reivindicado'; end if;
  update public.tobias_reel_queue set state='claimed',claimed_at=now() where id=_id returning * into q;
  insert into public.tobias_reel_audit(queue_id,revision,state,actor) values(q.id,q.revision,q.state,'tobias');
  return q;
end $$;

-- Única entrada do calendário: agendar com a confirmação explícita já é a aprovação do usuário da sessão.
create function public.tobias_schedule_reel(
  _post_id uuid, _post_version timestamptz, _caption text, _video_path text, _cover_path text,
  _video_sha256 text, _cover_sha256 text, _scheduled_at timestamptz, _not_published_elsewhere boolean
) returns public.tobias_reel_queue
language plpgsql security definer set search_path='' as $$
begin
  perform public.tobias_assert_publisher();
  if _not_published_elsewhere is not true then
    raise exception 'Confirme que a mídia não foi publicada nem agendada externamente';
  end if;
  if coalesce(btrim(_caption),'')='' then raise exception 'Legenda final obrigatória'; end if;
  return public.tobias_approve_reel(_post_id,_post_version,_caption,_video_path,_cover_path,_video_sha256,_cover_sha256,_scheduled_at);
end $$;
revoke all on function public.tobias_schedule_reel(uuid,timestamptz,text,text,text,text,text,timestamptz,boolean) from public, anon, authenticated;
grant execute on function public.tobias_schedule_reel(uuid,timestamptz,text,text,text,text,text,timestamptz,boolean) to authenticated;
revoke execute on function public.tobias_approve_reel(uuid,timestamptz,text,text,text,text,text,timestamptz) from authenticated;
