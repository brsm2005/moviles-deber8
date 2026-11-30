-- ============================================================================
-- MARKETCHAT — Esquema SQL para Supabase (PostgreSQL + RLS + Realtime)
-- Ejecuta este script en el SQL Editor de tu proyecto Supabase.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. PERFILES DE USUARIO (Cliente / Vendedor)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null check (role in ('client', 'vendor')) default 'client',
  avatar_url text,
  created_at timestamptz not null default now()
);

-- Trigger automático para crear el perfil cuando un usuario se registra en Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, 'usuario'), '@', 1)),
    case
      when (new.raw_user_meta_data ->> 'role') = 'vendor' then 'vendor'
      else 'client'
    end,
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do update
  set
    full_name = excluded.full_name,
    role = excluded.role,
    avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. CATÁLOGO DE PRODUCTOS
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text not null,
  price numeric(12, 2) not null check (price >= 0),
  currency text not null default 'USD',
  category text not null default 'General',
  image_url text,
  stock integer not null default 1 check (stock >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_products_vendor_id on public.products(vendor_id);
create index if not exists idx_products_category on public.products(category);

-- 3. CONVERSACIONES (1 hilo único por Producto + Cliente)
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  client_id uuid not null references public.profiles(id) on delete cascade,
  vendor_id uuid not null references public.profiles(id) on delete cascade,
  last_message_preview text,
  last_message_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint conversations_product_client_unique unique (product_id, client_id),
  constraint conversations_distinct_participants check (client_id <> vendor_id)
);

create index if not exists idx_conversations_vendor on public.conversations(vendor_id, last_message_at desc);
create index if not exists idx_conversations_client on public.conversations(client_id, last_message_at desc);

-- 4. MENSAJES EN TIEMPO REAL
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(trim(content)) > 0 and char_length(content) <= 1000),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation_created
  on public.messages(conversation_id, created_at asc);

-- Trigger para mantener actualizado last_message_preview y last_message_at en conversations
create or replace function public.sync_conversation_last_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversations
  set
    last_message_preview = left(new.content, 120),
    last_message_at = new.created_at,
    updated_at = now()
  where id = new.conversation_id;

  return new;
end;
$$;

drop trigger if exists on_message_inserted on public.messages;
create trigger on_message_inserted
  after insert on public.messages
  for each row execute procedure public.sync_conversation_last_message();

-- Función helper para validar el rol actual sin recursión en políticas RLS
create or replace function public.is_current_user_vendor()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'vendor'
  );
$$;

-- 5. ROW LEVEL SECURITY (RLS)
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

-- Profiles: cualquier usuario autenticado puede ver perfiles básicos (para mostrar nombres de vendedor/cliente)
drop policy if exists "Profiles readable by authenticated users" on public.profiles;
create policy "Profiles readable by authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

-- Evita que un cliente escale su propio rol a 'vendor' mediante un update directo
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and (
      role = 'client'
      or public.is_current_user_vendor()
    )
  );

-- Products: lectura para usuarios autenticados; CRUD completo solo para vendedores sobre sus propios productos
drop policy if exists "Active products readable by authenticated users" on public.products;
create policy "Active products readable by authenticated users"
  on public.products for select
  to authenticated
  using (is_active = true or vendor_id = auth.uid());

drop policy if exists "Vendors can manage own products" on public.products;
create policy "Vendors can manage own products"
  on public.products for all
  to authenticated
  using (
    vendor_id = auth.uid()
    and public.is_current_user_vendor()
  )
  with check (
    vendor_id = auth.uid()
    and public.is_current_user_vendor()
  );

-- Conversations: solo cliente o vendedor participante
drop policy if exists "Participants can read conversations" on public.conversations;
create policy "Participants can read conversations"
  on public.conversations for select
  to authenticated
  using (auth.uid() = client_id or auth.uid() = vendor_id);

drop policy if exists "Clients can create conversations" on public.conversations;
create policy "Clients can create conversations"
  on public.conversations for insert
  to authenticated
  with check (auth.uid() = client_id and client_id <> vendor_id);

drop policy if exists "Participants can update conversations" on public.conversations;
create policy "Participants can update conversations"
  on public.conversations for update
  to authenticated
  using (auth.uid() = client_id or auth.uid() = vendor_id);

-- Messages: solo participantes de la conversación
drop policy if exists "Participants can read messages" on public.messages;
create policy "Participants can read messages"
  on public.messages for select
  to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (c.client_id = auth.uid() or c.vendor_id = auth.uid())
    )
  );

drop policy if exists "Participants can send messages" on public.messages;
create policy "Participants can send messages"
  on public.messages for insert
  to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (c.client_id = auth.uid() or c.vendor_id = auth.uid())
    )
  );

drop policy if exists "Participants can mark received messages as read" on public.messages;
create policy "Participants can mark received messages as read"
  on public.messages for update
  to authenticated
  using (
    sender_id <> auth.uid()
    and exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (c.client_id = auth.uid() or c.vendor_id = auth.uid())
    )
  )
  with check (is_read = true);

-- 6. SUPABASE REALTIME PUBLICATION
alter table public.conversations replica identity full;
alter table public.messages replica identity full;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'conversations'
  ) then
    alter publication supabase_realtime add table public.conversations;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;

-- ============================================================================
-- NOTA PARA BOOTSTRAP DEL PRIMER VENDEDOR:
-- Como el registro público en la app solo crea cuentas de rol 'client',
-- para promover la primera cuenta a vendedor ejecuta en el SQL Editor:
--
--   update public.profiles
--   set role = 'vendor'
--   where email = 'tu-primer-vendedor@ejemplo.com';
--
-- A partir de ahí, ese vendedor podrá crear nuevas cuentas de vendedor
-- directamente desde su perfil dentro de la aplicación.
-- ============================================================================
