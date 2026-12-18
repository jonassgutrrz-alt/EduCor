-- AulaLink application schema for Supabase/PostgreSQL.
-- Supabase Auth owns auth.users; this file adds only app-owned data.
begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists public.usuarios (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre_completo text not null default '' check (char_length(nombre_completo) <= 160),
  email text not null unique check (char_length(email) <= 320),
  created_at timestamptz not null default now()
);
create table if not exists public.planes (
  id text primary key check (id in ('free','pro')),
  nombre text not null,
  max_aulas_creadas integer not null check (max_aulas_creadas >= -1),
  max_alumnos_por_aula integer not null check (max_alumnos_por_aula > 0),
  precio numeric(12,2) not null check (precio >= 0)
);
insert into public.planes values ('free','Gratuito',2,25,0),('pro','Pro',-1,150,4990)
on conflict (id) do nothing;

create table if not exists public.suscripciones (
  id bigint generated always as identity primary key,
  usuario_id uuid not null unique references public.usuarios(id) on delete cascade,
  plan_id text not null default 'free' references public.planes(id),
  estado text not null default 'activo' check (estado in ('activo','cancelado','vencido','pendiente')),
  fecha_inicio timestamptz not null default now(),
  fecha_fin timestamptz,
  provider text,
  provider_reference text,
  created_at timestamptz not null default now(),
  check (fecha_fin is null or fecha_fin >= fecha_inicio)
);
create table if not exists public.materias (
  id bigint generated always as identity primary key,
  nombre text not null check (char_length(btrim(nombre)) between 1 and 160),
  descripcion text check (descripcion is null or char_length(descripcion) <= 10000),
  docente_id uuid not null references public.usuarios(id) on delete restrict,
  grado text check (grado is null or char_length(grado) <= 80),
  seccion text check (seccion is null or char_length(seccion) <= 80),
  codigo_invitacion text not null unique check (codigo_invitacion ~ '^[A-Z2-9]{7}$'),
  codigo_activo boolean not null default true,
  archivada boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.inscripciones (
  id bigint generated always as identity primary key,
  materia_id bigint not null references public.materias(id) on delete cascade,
  usuario_id uuid not null references public.usuarios(id) on delete cascade,
  rol_aula text not null default 'student' check (rol_aula in ('owner','teacher','assistant','student')),
  estado text not null default 'activo' check (estado in ('activo','suspendido')),
  etiqueta_interna text check (etiqueta_interna is null or char_length(etiqueta_interna) <= 120),
  calificaciones_manuales jsonb not null default '{}'::jsonb check (jsonb_typeof(calificaciones_manuales) = 'object'),
  created_at timestamptz not null default now(),
  unique (materia_id, usuario_id),
  unique (materia_id, id)
);
create table if not exists public.invitaciones_materia (
  id bigint generated always as identity primary key,
  materia_id bigint not null references public.materias(id) on delete cascade,
  email text not null check (char_length(email) <= 320),
  rol_aula text not null default 'student' check (rol_aula in ('teacher','assistant','student')),
  estado text not null default 'pendiente' check (estado in ('pendiente','aceptada','revocada')),
  invitado_por uuid not null references public.usuarios(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (materia_id, email)
);
create table if not exists public.tareas (
  id bigint generated always as identity primary key,
  materia_id bigint not null references public.materias(id) on delete cascade,
  titulo text not null check (char_length(btrim(titulo)) between 1 and 240),
  descripcion text not null default '', fecha date not null default current_date,
  fecha_limite timestamptz, url_archivo text, url_archivo_2 text,
  enlaces jsonb not null default '[]'::jsonb check (jsonb_typeof(enlaces) = 'array'),
  created_at timestamptz not null default now(), unique (materia_id,id)
);
create table if not exists public.entregas (
  id bigint generated always as identity primary key,
  materia_id bigint not null, tarea_id bigint not null,
  alumno_id uuid not null references public.usuarios(id) on delete cascade,
  tipo text not null default 'archivo' check (tipo in ('archivo','texto')),
  contenido text not null, peso text, fecha timestamptz not null default now(),
  nota text check (nota is null or char_length(nota) <= 40), devolucion text not null default '',
  created_at timestamptz not null default now(),
  foreign key (materia_id,tarea_id) references public.tareas(materia_id,id) on delete cascade,
  unique (tarea_id,alumno_id)
);
create table if not exists public.avisos (
  id bigint generated always as identity primary key,
  materia_id bigint not null references public.materias(id) on delete cascade,
  texto text not null check (char_length(btrim(texto)) between 1 and 10000),
  fecha timestamptz not null default now()
);
create table if not exists public.materiales (
  id bigint generated always as identity primary key,
  materia_id bigint not null references public.materias(id) on delete cascade,
  titulo text not null check (char_length(btrim(titulo)) between 1 and 240),
  descripcion text not null default '', peso text,
  tipo text not null default 'archivo' check (tipo in ('archivo','enlace')),
  url_archivo text not null, fecha timestamptz not null default now()
);
create table if not exists public.mensajes_foro (
  id bigint generated always as identity primary key,
  materia_id bigint not null references public.materias(id) on delete cascade,
  autor_id uuid not null references public.usuarios(id) on delete cascade,
  autor_nombre text not null check (char_length(autor_nombre) <= 160),
  autor_rol text not null check (autor_rol in ('owner','teacher','assistant','student')),
  texto text not null check (char_length(btrim(texto)) between 1 and 10000),
  editado boolean not null default false, created_at timestamptz not null default now()
);
create table if not exists public.suscripciones_push (
  id bigint generated always as identity primary key,
  usuario_id uuid not null unique references public.usuarios(id) on delete cascade,
  suscripcion jsonb not null check (jsonb_typeof(suscripcion) = 'object'),
  updated_at timestamptz not null default now()
);

create index if not exists inscripciones_user_idx on public.inscripciones(usuario_id,materia_id);
create index if not exists inscripciones_materia_role_idx on public.inscripciones(materia_id,rol_aula,estado);
create index if not exists invitaciones_materia_estado_idx on public.invitaciones_materia(materia_id,estado,created_at desc);
create index if not exists tareas_materia_due_idx on public.tareas(materia_id,fecha_limite);
create index if not exists entregas_materia_student_idx on public.entregas(materia_id,alumno_id,fecha desc);
create index if not exists avisos_materia_fecha_idx on public.avisos(materia_id,fecha desc);
create index if not exists materiales_materia_fecha_idx on public.materiales(materia_id,fecha desc);
create index if not exists foro_materia_fecha_idx on public.mensajes_foro(materia_id,created_at);

-- Private membership helpers avoid recursive RLS on inscripciones.
create or replace function private.has_materia_role(p_materia_id bigint,p_roles text[])
returns boolean language sql stable security definer
set search_path = pg_catalog, public, auth
as $$ select auth.uid() is not null and exists (
  select 1 from public.inscripciones i where i.materia_id=p_materia_id
  and i.usuario_id=auth.uid() and i.estado='activo' and i.rol_aula=any(p_roles)
) $$;
create or replace function private.is_materia_member(p_materia_id bigint)
returns boolean language sql stable security definer
set search_path = pg_catalog, public, auth
as $$ select auth.uid() is not null and exists (
  select 1 from public.inscripciones i where i.materia_id=p_materia_id
  and i.usuario_id=auth.uid() and i.estado='activo'
) $$;
revoke all on function private.has_materia_role(bigint,text[]) from public,anon;
revoke all on function private.is_materia_member(bigint) from public,anon;
grant usage on schema private to authenticated;
grant execute on function private.has_materia_role(bigint,text[]) to authenticated;
grant execute on function private.is_materia_member(bigint) to authenticated;

-- Enforce class quotas even under concurrent inserts and register the creator.
create or replace function private.before_materia_insert()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public, auth
as $$
declare v_plan text; v_limit integer; v_count integer;
begin
  if auth.uid() is not null and auth.uid() <> new.docente_id then
    raise exception 'FORBIDDEN' using errcode='42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(new.docente_id::text,0));
  select coalesce((select s.plan_id from public.suscripciones s where s.usuario_id=new.docente_id and s.estado='activo'),'free') into v_plan;
  select max_aulas_creadas into v_limit from public.planes where id=v_plan;
  select count(*)::integer into v_count from public.materias where docente_id=new.docente_id;
  if coalesce(v_limit,2)>=0 and v_count>=coalesce(v_limit,2) then
    raise exception 'LIMITE_PLAN_ALCANZADO' using errcode='P0001';
  end if;
  return new;
end $$;
create or replace function private.after_materia_insert()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public, auth
as $$ begin
  insert into public.inscripciones(materia_id,usuario_id,rol_aula,estado)
  values(new.id,new.docente_id,'owner','activo') on conflict(materia_id,usuario_id) do nothing;
  return new;
end $$;
drop trigger if exists materias_enforce_quota on public.materias;
create trigger materias_enforce_quota before insert on public.materias
for each row execute function private.before_materia_insert();
drop trigger if exists materias_add_owner on public.materias;
create trigger materias_add_owner after insert on public.materias
for each row execute function private.after_materia_insert();

-- Create the profile/free subscription on sign-up and bind pending invitations.
create or replace function private.handle_new_auth_user()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public, auth
as $$ begin
  insert into public.usuarios(id,nombre_completo,email)
  values(new.id,coalesce(nullif(btrim(new.raw_user_meta_data->>'nombre_completo'),''),split_part(new.email,'@',1)),lower(new.email))
  on conflict(id) do update set email=excluded.email,
    nombre_completo=case when public.usuarios.nombre_completo='' then excluded.nombre_completo else public.usuarios.nombre_completo end;
  insert into public.suscripciones(usuario_id,plan_id) values(new.id,'free') on conflict(usuario_id) do nothing;
  insert into public.inscripciones(materia_id,usuario_id,rol_aula,estado)
  select materia_id,new.id,rol_aula,'activo' from public.invitaciones_materia
  where lower(email)=lower(new.email) and estado='pendiente'
  on conflict(materia_id,usuario_id) do nothing;
  update public.invitaciones_materia set estado='aceptada'
  where lower(email)=lower(new.email) and estado='pendiente';
  return new;
end $$;
drop trigger if exists on_auth_user_created_aulalink on auth.users;
create trigger on_auth_user_created_aulalink after insert on auth.users
for each row execute function private.handle_new_auth_user();

-- Resolve an email invite for an account that already exists without exposing
-- the user directory or email lookup endpoint to other classroom members.
create or replace function private.bind_existing_invitation()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public, auth
as $$
declare v_user_id uuid;
begin
  if new.estado <> 'pendiente' then return new; end if;
  select id into v_user_id from public.usuarios where lower(email)=lower(new.email);
  if v_user_id is not null then
    insert into public.inscripciones(materia_id,usuario_id,rol_aula,estado)
    values(new.materia_id,v_user_id,new.rol_aula,'activo')
    on conflict(materia_id,usuario_id) do nothing;
    new.estado := 'aceptada';
  end if;
  return new;
end $$;
drop trigger if exists invitations_bind_existing_user on public.invitaciones_materia;
create trigger invitations_bind_existing_user before insert or update of email,rol_aula,estado
on public.invitaciones_materia for each row execute function private.bind_existing_invitation();

-- The classroom code must be checked in the database; direct enrollment
-- inserts cannot be used to join arbitrary classes.
create or replace function public.join_materia_by_code(p_code text)
returns table (materia_id bigint,nombre text,already_joined boolean)
language plpgsql security definer
set search_path = pg_catalog, public, auth
as $$
declare v_user uuid := auth.uid(); v_m public.materias%rowtype; v_exists boolean;
begin
  if v_user is null then raise exception 'UNAUTHENTICATED' using errcode='42501'; end if;
  select * into v_m from public.materias m
   where m.codigo_invitacion=upper(btrim(p_code)) and m.codigo_activo and not m.archivada;
  if not found then raise exception 'INVALID_CLASS_CODE' using errcode='P0002'; end if;
  select exists(select 1 from public.inscripciones i where i.materia_id=v_m.id and i.usuario_id=v_user) into v_exists;
  if not v_exists then
    if (select count(*) from public.inscripciones i where i.materia_id=v_m.id and i.rol_aula='student' and i.estado='activo') >=
       coalesce((select p.max_alumnos_por_aula from public.planes p join public.suscripciones s on s.plan_id=p.id where s.usuario_id=v_m.docente_id and s.estado='activo'),25) then
      raise exception 'CLASS_CAPACITY_REACHED' using errcode='P0001';
    end if;
    insert into public.inscripciones(materia_id,usuario_id,rol_aula,estado)
    values(v_m.id,v_user,'student','activo');
  end if;
  return query select v_m.id,v_m.nombre,v_exists;
end $$;
revoke all on function public.join_materia_by_code(text) from public,anon;
grant execute on function public.join_materia_by_code(text) to authenticated;

revoke all on function private.before_materia_insert() from public,anon,authenticated;
revoke all on function private.after_materia_insert() from public,anon,authenticated;
revoke all on function private.handle_new_auth_user() from public,anon,authenticated;
revoke all on function private.bind_existing_invitation() from public,anon,authenticated;

-- Enable RLS and remove broad default table grants.
do $$ declare t text; begin
  foreach t in array array['usuarios','planes','suscripciones','materias','inscripciones','invitaciones_materia','tareas','entregas','avisos','materiales','mensajes_foro','suscripciones_push'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on table public.%I from anon,authenticated',t);
  end loop;
end $$;
grant select on public.planes to authenticated;
grant select on public.suscripciones to authenticated;
grant select,update (nombre_completo) on public.usuarios to authenticated;
grant select,insert,delete on public.materias,public.inscripciones,public.invitaciones_materia,public.tareas,public.mensajes_foro,public.suscripciones_push to authenticated;
grant select,insert,delete on public.avisos,public.materiales to authenticated;
grant update (codigo_invitacion,codigo_activo,archivada) on public.materias to authenticated;
grant update (rol_aula,estado,etiqueta_interna,calificaciones_manuales) on public.inscripciones to authenticated;
grant update (rol_aula,estado,invitado_por) on public.invitaciones_materia to authenticated;
grant update (titulo,descripcion,fecha,url_archivo,url_archivo_2,enlaces,fecha_limite) on public.tareas to authenticated;
grant select,delete on public.entregas to authenticated;
grant insert (materia_id,tarea_id,alumno_id,tipo,contenido,peso,fecha) on public.entregas to authenticated;
grant update (nota,devolucion) on public.entregas to authenticated;
grant update (texto,editado) on public.mensajes_foro to authenticated;
grant update (suscripcion,updated_at) on public.suscripciones_push to authenticated;
grant all on public.usuarios,public.planes,public.suscripciones,public.materias,public.inscripciones,public.invitaciones_materia,public.tareas,public.entregas,public.avisos,public.materiales,public.mensajes_foro,public.suscripciones_push to service_role;
grant usage,select on all sequences in schema public to service_role;

create policy profiles_read_classmates on public.usuarios for select to authenticated using (
 id=(select auth.uid()) or exists(select 1 from public.inscripciones a join public.inscripciones b on a.materia_id=b.materia_id
 where a.usuario_id=(select auth.uid()) and a.estado='activo' and b.usuario_id=public.usuarios.id)
);
create policy profiles_update_self on public.usuarios for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));
create policy plans_read on public.planes for select to authenticated using(true);
create policy subscriptions_read_self on public.suscripciones for select to authenticated using(usuario_id=(select auth.uid()));

create policy materias_read_members on public.materias for select to authenticated using((select private.is_materia_member(id)));
create policy materias_insert_self on public.materias for insert to authenticated with check(docente_id=(select auth.uid()));
create policy materias_update_owner on public.materias for update to authenticated using((select private.has_materia_role(id,array['owner']))) with check((select private.has_materia_role(id,array['owner'])) and docente_id=(select auth.uid()));
create policy materias_delete_owner on public.materias for delete to authenticated using((select private.has_materia_role(id,array['owner'])));

create policy enrollments_read_members on public.inscripciones for select to authenticated using(usuario_id=(select auth.uid()) or (select private.is_materia_member(materia_id)));
create policy enrollments_add_by_staff on public.inscripciones for insert to authenticated with check(rol_aula<>'owner' and
 ((select private.has_materia_role(materia_id,array['owner'])) or ((select private.has_materia_role(materia_id,array['teacher'])) and rol_aula='student')));
create policy enrollments_update_by_staff on public.inscripciones for update to authenticated
 using(rol_aula<>'owner' and ((select private.has_materia_role(materia_id,array['owner'])) or ((select private.has_materia_role(materia_id,array['teacher'])) and rol_aula='student')))
 with check(rol_aula<>'owner' and ((select private.has_materia_role(materia_id,array['owner'])) or ((select private.has_materia_role(materia_id,array['teacher'])) and rol_aula='student')));
create policy enrollments_delete_by_staff on public.inscripciones for delete to authenticated using(rol_aula<>'owner' and
 ((select private.has_materia_role(materia_id,array['owner'])) or ((select private.has_materia_role(materia_id,array['teacher'])) and rol_aula='student')));

create policy invites_read_staff on public.invitaciones_materia for select to authenticated using((select private.has_materia_role(materia_id,array['owner','teacher'])));
create policy invites_insert_staff on public.invitaciones_materia for insert to authenticated with check(invitado_por=(select auth.uid()) and
 ((select private.has_materia_role(materia_id,array['owner'])) or ((select private.has_materia_role(materia_id,array['teacher'])) and rol_aula='student')));
create policy invites_update_staff on public.invitaciones_materia for update to authenticated using((select private.has_materia_role(materia_id,array['owner','teacher']))) with check((select private.has_materia_role(materia_id,array['owner','teacher'])));
create policy invites_delete_staff on public.invitaciones_materia for delete to authenticated using((select private.has_materia_role(materia_id,array['owner','teacher'])));

create policy tasks_read_members on public.tareas for select to authenticated using((select private.is_materia_member(materia_id)));
create policy tasks_insert_staff on public.tareas for insert to authenticated with check((select private.has_materia_role(materia_id,array['owner','teacher','assistant'])));
create policy tasks_update_staff on public.tareas for update to authenticated using((select private.has_materia_role(materia_id,array['owner','teacher','assistant']))) with check((select private.has_materia_role(materia_id,array['owner','teacher','assistant'])));
create policy tasks_delete_staff on public.tareas for delete to authenticated using((select private.has_materia_role(materia_id,array['owner','teacher','assistant'])));

create policy submissions_read on public.entregas for select to authenticated using(alumno_id=(select auth.uid()) or (select private.has_materia_role(materia_id,array['owner','teacher','assistant'])));
create policy submissions_insert_self on public.entregas for insert to authenticated with check(alumno_id=(select auth.uid()) and (select private.has_materia_role(materia_id,array['student'])));
create policy submissions_update_staff on public.entregas for update to authenticated using((select private.has_materia_role(materia_id,array['owner','teacher','assistant']))) with check((select private.has_materia_role(materia_id,array['owner','teacher','assistant'])));
create policy submissions_delete_staff on public.entregas for delete to authenticated using((select private.has_materia_role(materia_id,array['owner','teacher','assistant'])));

create policy notices_read_members on public.avisos for select to authenticated using((select private.is_materia_member(materia_id)));
create policy notices_insert_staff on public.avisos for insert to authenticated with check((select private.has_materia_role(materia_id,array['owner','teacher','assistant'])));
create policy notices_delete_staff on public.avisos for delete to authenticated using((select private.has_materia_role(materia_id,array['owner','teacher','assistant'])));
create policy materials_read_members on public.materiales for select to authenticated using((select private.is_materia_member(materia_id)));
create policy materials_insert_staff on public.materiales for insert to authenticated with check((select private.has_materia_role(materia_id,array['owner','teacher','assistant'])));
create policy materials_delete_staff on public.materiales for delete to authenticated using((select private.has_materia_role(materia_id,array['owner','teacher','assistant'])));

create policy forum_read_members on public.mensajes_foro for select to authenticated using((select private.is_materia_member(materia_id)));
create policy forum_insert_member on public.mensajes_foro for insert to authenticated with check(autor_id=(select auth.uid()) and (select private.is_materia_member(materia_id)));
create policy forum_update_author on public.mensajes_foro for update to authenticated using(autor_id=(select auth.uid())) with check(autor_id=(select auth.uid()));
create policy forum_delete_author_staff on public.mensajes_foro for delete to authenticated using(autor_id=(select auth.uid()) or (select private.has_materia_role(materia_id,array['owner','teacher'])));

create policy push_read_self on public.suscripciones_push for select to authenticated using(usuario_id=(select auth.uid()));
create policy push_insert_self on public.suscripciones_push for insert to authenticated with check(usuario_id=(select auth.uid()));
create policy push_update_self on public.suscripciones_push for update to authenticated using(usuario_id=(select auth.uid())) with check(usuario_id=(select auth.uid()));
create policy push_delete_self on public.suscripciones_push for delete to authenticated using(usuario_id=(select auth.uid()));

-- The classroom page listens for live forum updates. Add the table only if the
-- standard Supabase realtime publication exists and does not include it yet.
do $$ begin
  if exists (select 1 from pg_publication where pubname='supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='mensajes_foro') then
    alter publication supabase_realtime add table public.mensajes_foro;
  end if;
end $$;

commit;
