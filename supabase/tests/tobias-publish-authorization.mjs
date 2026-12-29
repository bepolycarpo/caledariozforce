// Autorização de publicação de Reels, em Postgres local descartável (nunca no banco oficial).
// Uso: instale @electric-sql/pglite fora do projeto e rode
//   PGLITE=/caminho/@electric-sql/pglite/dist/index.js node supabase/tests/tobias-publish-authorization.mjs
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
const { PGlite } = await import(process.env.PGLITE ?? "@electric-sql/pglite");
const root = new URL("../../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const permission = process.env.MIGRATION ?? "drizzle/migrations/" +
  readdirSync(new URL("drizzle/migrations/", root)).find((f) => f.endsWith("tobias_publish_permission.sql"));
const db = new PGlite();
const id = (n) => `00000000-0000-0000-0000-00000000000${n}`;
const [ADMIN, MASTER, SOCIAL, OTHER, PENDING, POST] = [1, 2, 3, 4, 5, 9].map(id);
await db.exec(`
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create schema storage;
grant usage on schema auth,storage,public to anon,authenticated,service_role;
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
create type app_role as enum('admin','member','guild_master','master');
create table profiles(id uuid primary key,display_name text,approved boolean);
create table user_roles(user_id uuid,role app_role);
create table member_responsibilities(user_id uuid,title text,scope text);
create function is_approved(_user_id uuid) returns boolean language sql stable security definer as $$select approved from public.profiles where id=_user_id$$;
create function has_role(_user_id uuid,_role app_role) returns boolean language sql stable security definer as $$select exists(select 1 from public.user_roles where user_id=_user_id and role=_role)$$;
create table posts(id uuid primary key,title text,date date,time time,type text,status text,caption text,cover_url text,drive_url text,drive_links jsonb,platforms text[],is_blocked boolean default false,completed boolean default false,updated_at timestamptz default now());
create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(bucket_id text,name text,metadata jsonb);
create function storage.foldername(name text) returns text[] language sql immutable as $$select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1]$$;
alter table storage.objects enable row level security;
grant select,insert on storage.objects to anon,authenticated;
insert into profiles values('${ADMIN}','Admin',true),('${MASTER}','Master',true),('${SOCIAL}','Social',true),('${OTHER}','Outro',true),('${PENDING}','Pendente',false);
insert into user_roles values('${ADMIN}','admin'),('${MASTER}','master'),('${SOCIAL}','member'),('${OTHER}','member');
insert into member_responsibilities values('${SOCIAL}','Social media: publicar','dia_a_dia'),('${PENDING}','Social media: publicar','dia_a_dia'),('${OTHER}','Social media no evento: stories','eventos');
insert into posts(id,title,date,type,status,caption,platforms) values('${POST}','Reel','2026-12-30','Reels','programado','Legenda final','{Instagram}');
`);
await db.exec(read("supabase/migrations/20261228235900_tobias_reels_production.sql"));
await db.exec(read(permission));
const as = async (uid, sql, role = "authenticated") => {
  await db.exec(`select set_config('test.uid','${uid ?? ""}',false); set role ${role};`);
  try { return (await db.query(sql)).rows; } finally { await db.exec("reset role"); }
};
const denied = (p, re = /permissão|exclusiva|permission denied|row-level security/i) => assert.rejects(p, re);
const V = "a".repeat(64);
const file = (uid, ext) => `${uid}/${POST}/11111111-1111-1111-1111-111111111111.${ext}`;
const upload = (uid, ext, mime, role) => as(uid, `insert into storage.objects values('tobias-reel-final','${file(uid, ext)}','{"mimetype":"${mime}","size":10}')`, role);
const schedule = (uid, { confirmed = true, caption = "Legenda final", at = "now()+interval '1 second'", role } = {}) =>
  as(uid, `select * from tobias_schedule_reel('${POST}',(select updated_at from posts_version),'${caption}','${file(uid, "mp4")}','${file(uid, "jpg")}','${V}','${V}',${at},${confirmed})`, role);
await db.exec("create view posts_version as select updated_at from posts; grant select on posts_version to anon,authenticated,service_role");
const set = (uid, who, on) => as(uid, `select tobias_set_publish_permission('${who}',${on})`);
const can = async (uid, role) => (await as(uid, "select tobias_can_publish() ok", role))[0].ok;
const due = async () => (await as(null, "select * from tobias_list_due_reels()", "service_role"));
let n = 0; const test = async (name, f) => { await f(); n++; console.log("ok -", name); };

await test("migração não concede a ninguém, não habilita e não cria fila", async () => {
  const r = (await db.query("select (select count(*)::int from tobias_publish_authorizers) g,(select count(*)::int from tobias_reel_queue) q,(select enabled from tobias_connection) e")).rows[0];
  assert.deepEqual(r, { g: 0, q: 0, e: false });
});
await test("admin e master continuam autorizados; demais e anônimo não", async () => {
  assert.deepEqual([await can(ADMIN), await can(MASTER), await can(SOCIAL), await can(OTHER), await can(null, "anon")], [true, true, false, false, false]);
});
await test("sem permissão: upload, agendamento e autoconcessão negados", async () => {
  await denied(upload(SOCIAL, "mp4", "video/mp4")); await denied(schedule(SOCIAL)); await denied(set(SOCIAL, SOCIAL, true));
  await denied(as(SOCIAL, `insert into tobias_publish_authorizers(user_id,granted_by) values('${SOCIAL}','${SOCIAL}')`));
});
await test("concessão só para aprovado da equipe Social Media", async () => {
  await assert.rejects(set(ADMIN, OTHER, true), /Social Media/); await assert.rejects(set(ADMIN, PENDING, true), /Social Media/);
  assert.deepEqual((await as(MASTER, "select user_id from tobias_publish_candidates()")).map((r) => r.user_id), [SOCIAL]);
  await set(MASTER, SOCIAL, true); assert.equal(await can(SOCIAL), true);
  assert.deepEqual((await db.query(`select role from user_roles where user_id='${SOCIAL}'`)).rows, [{ role: "member" }]);
});
await test("autorizado não controla conexão, permissões nem conciliação", async () => {
  for (const a of ["rotate", "enable", "pause", "revoke"]) await denied(as(SOCIAL, `select tobias_connection_configure('${a}','${V}')`));
  await denied(as(SOCIAL, "select tobias_connection_status()")); await denied(as(SOCIAL, "select * from tobias_publish_candidates()"));
  await denied(set(SOCIAL, OTHER, true)); await denied(as(SOCIAL, `select tobias_resolve_reel('${POST}','${POST}',false)`));
});
await test("agendar exige conexão habilitada, confirmação e legenda", async () => {
  await upload(SOCIAL, "mp4", "video/mp4"); await upload(SOCIAL, "jpg", "image/jpeg");
  await assert.rejects(schedule(SOCIAL), /Ative a conexão/);
  await db.exec(`update tobias_connection set key_hash='${V}',enabled=true`);
  await assert.rejects(schedule(SOCIAL, { confirmed: false }), /Confirme/); await assert.rejects(schedule(SOCIAL, { confirmed: null }), /Confirme/);
  await assert.rejects(schedule(SOCIAL, { caption: " " }), /Legenda/);
});
await test("chave do Muse/serviço e anônimo não aprovam; atalho sem confirmação fechado", async () => {
  await denied(schedule(null, { role: "service_role" })); await denied(schedule(null, { role: "anon" }));
  await denied(as(ADMIN, `select tobias_approve_reel('${POST}',now(),'x','v','c','${V}','${V}',now())`));
});
await test("status Programado sozinho não entra na fila", async () => assert.equal((await due()).length, 0));
await test("uma ação aprova, agenda e registra o usuário real", async () => {
  const [q] = await schedule(SOCIAL, { at: "now()" });
  assert.equal(q.approved_by, SOCIAL); assert.equal(q.state, "approved");
  assert.deepEqual((await as(SOCIAL, "select actor,state from tobias_reel_audit")), [{ actor: SOCIAL, state: "approved" }]);
  assert.equal((await as(SOCIAL, "select * from tobias_reel_queue")).length, 1);
  assert.equal((await as(OTHER, "select * from tobias_reel_queue")).length, 0); assert.equal((await as(OTHER, "select * from tobias_reel_audit")).length, 0);
  assert.equal((await due()).length, 1);
});
const claim = async () => { const q = (await db.query("select id,revision from tobias_reel_queue")).rows[0]; return as(null, `select * from tobias_claim_reel('${q.id}','${q.revision}','${V}')`, "service_role"); };
await test("acesso revogado some da lista e não é reivindicado", async () => {
  await db.exec(`update profiles set approved=false where id='${SOCIAL}'`);
  assert.equal((await due()).length, 0); await assert.rejects(claim(), /indisponível/);
  await db.exec(`update profiles set approved=true where id='${SOCIAL}'`);
});
await test("remover a permissão invalida pendências, mesmo se concedida de novo", async () => {
  await set(ADMIN, SOCIAL, false); assert.equal(await can(SOCIAL), false); await denied(schedule(SOCIAL));
  await set(ADMIN, SOCIAL, true); assert.equal((await due()).length, 0); await assert.rejects(claim(), /indisponível/);
});
await test("nova autorização é reivindicada; admin também agenda", async () => {
  await upload(ADMIN, "mp4", "video/mp4"); await upload(ADMIN, "jpg", "image/jpeg");
  assert.equal((await schedule(ADMIN, { at: "now()" }))[0].approved_by, ADMIN);
  assert.equal((await schedule(SOCIAL, { at: "now()" }))[0].approved_by, SOCIAL);
  assert.equal((await claim())[0].state, "claimed");
});
console.log(`${n} testes passaram`);
