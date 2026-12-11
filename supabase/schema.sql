-- MEMORIAS USB: esquema inicial para Supabase
-- Ejecuta este archivo completo en Supabase > SQL Editor > New query.

create table if not exists public.site_settings (
  id integer primary key check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text,
  description text,
  image_url text,
  button_text text not null default 'Consultar',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;
alter table public.services enable row level security;

-- Cualquier visitante puede leer los ajustes y servicios activos.
drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings"
on public.site_settings for select
to anon, authenticated
using (true);

drop policy if exists "Public can read active services" on public.services;
create policy "Public can read active services"
on public.services for select
to anon, authenticated
using (is_active = true or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Solo usuarios cuya app_metadata.role sea admin pueden modificar datos.
drop policy if exists "Admins can insert settings" on public.site_settings;
create policy "Admins can insert settings"
on public.site_settings for insert
to authenticated
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update settings" on public.site_settings;
create policy "Admins can update settings"
on public.site_settings for update
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can insert services" on public.services;
create policy "Admins can insert services"
on public.services for insert
to authenticated
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update services" on public.services;
create policy "Admins can update services"
on public.services for update
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete services" on public.services;
create policy "Admins can delete services"
on public.services for delete
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

insert into public.site_settings (id, data)
values (1, '{
  "business_name":"MEMORIAS USB",
  "contact_person":"",
  "phone":"",
  "whatsapp":"",
  "hero_eyebrow":"GRABACIÓN DE MEMORIAS USB",
  "hero_title":"Tus archivos, listos para llevar.",
  "hero_description":"Grabación de contenido en memorias USB de forma sencilla y rápida.",
  "contact_description":"Escríbenos y te ayudaremos con tu solicitud.",
  "catalog_title":"Películas y series",
  "price_per_gb":0,
  "currency":"CUP",
  "minimum_price":0,
  "min_gb":1,
  "max_gb":512,
  "pricing_note":"El importe final se calcula automáticamente.",
  "calculator_disclaimer":"Precio sujeto a confirmación según disponibilidad y características del servicio.",
  "footer_text":"© 2026. Todos los derechos reservados.",
  "logo_url":"",
  "accent_color":"#8b7cff",
  "background_color":"#0b1020"
}'::jsonb)
on conflict (id) do nothing;

-- Servicios de ejemplo. Puedes editarlos o eliminarlos desde admin.html.
insert into public.services (title, category, description, button_text, sort_order, is_active)
select 'Grabación de contenido', 'Servicio principal', 'Grabamos el contenido que necesitas en tu memoria USB. Consulta disponibilidad y precio.', 'Consultar', 1, true
where not exists (select 1 from public.services);


-- CATÁLOGO DE CONTENIDO PERSONALIZABLE
create table if not exists public.media_categories (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  label text not null,
  plural_label text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.media_categories (key, label, plural_label, sort_order, is_active)
values
  ('movie','Película','Películas',1,true),
  ('series','Serie','Series',2,true)
on conflict (key) do nothing;

alter table public.media_categories enable row level security;

grant select on public.media_categories to anon, authenticated;
grant insert, update, delete on public.media_categories to authenticated;

drop policy if exists "Public can read active media categories" on public.media_categories;
create policy "Public can read active media categories" on public.media_categories
for select to anon, authenticated
using (is_active = true or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can insert media categories" on public.media_categories;
create policy "Admins can insert media categories" on public.media_categories
for insert to authenticated
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update media categories" on public.media_categories;
create policy "Admins can update media categories" on public.media_categories
for update to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete media categories" on public.media_categories;
create policy "Admins can delete media categories" on public.media_categories
for delete to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

notify pgrst, 'reload schema';

create table if not exists public.media_items (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  title text not null,
  genre text,
  year integer,
  synopsis text,
  poster_url text,
  backdrop_url text,
  episodes jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.media_items drop constraint if exists media_items_kind_check;
alter table public.media_items enable row level security;

insert into public.media_categories (key, label, plural_label, sort_order, is_active)
select kind, initcap(replace(replace(kind,'-',' '),'_',' ')), initcap(replace(replace(kind,'-',' '),'_',' ')), 10, true
from public.media_items
where kind not in ('movie','series')
on conflict (key) do nothing;

drop policy if exists "Public can read active media" on public.media_items;
create policy "Public can read active media" on public.media_items
for select to anon, authenticated
using (is_active = true or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can insert media" on public.media_items;
create policy "Admins can insert media" on public.media_items
for insert to authenticated
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update media" on public.media_items;
create policy "Admins can update media" on public.media_items
for update to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete media" on public.media_items;
create policy "Admins can delete media" on public.media_items
for delete to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- AVISOS, ALERTAS Y MENSAJES PARA CLIENTES
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'info' check (kind in ('info','alert','update','promo')),
  title text not null,
  body text not null,
  button_text text,
  button_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.announcements enable row level security;

drop policy if exists "Public can read active announcements" on public.announcements;
create policy "Public can read active announcements" on public.announcements
for select to anon, authenticated
using (is_active = true or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can insert announcements" on public.announcements;
create policy "Admins can insert announcements" on public.announcements
for insert to authenticated
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update announcements" on public.announcements;
create policy "Admins can update announcements" on public.announcements
for update to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete announcements" on public.announcements;
create policy "Admins can delete announcements" on public.announcements
for delete to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
