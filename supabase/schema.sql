-- Supabase Dashboard > SQL Editor-এ এই পুরো ফাইলটি পেস্ট করে Run করুন।
-- প্রতিটি ইউজারের ডেটা সম্পূর্ণ আলাদা: কেউ অন্যের লিস্ট দেখতে বা বদলাতে পারবে না।

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  emoji text not null default '🛒',
  has_units boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  name text not null,
  qty numeric,
  unit text,
  done boolean not null default false,
  done_by text,
  done_at timestamptz,
  price numeric,
  hidden boolean not null default false,
  added_by text,
  created_at timestamptz not null default now()
);

create index if not exists categories_user_idx on public.categories(user_id);
create index if not exists items_user_idx on public.items(user_id);

alter table public.categories enable row level security;
alter table public.items enable row level security;

-- শুধু নিজের সারি দেখা ও বদলানো যাবে
create policy "own categories" on public.categories
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "own items" on public.items
  for all to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.categories c where c.id = category_id and c.user_id = auth.uid())
  );

-- রিয়েলটাইম (একই ইউজারের একাধিক ডিভাইসে সিঙ্ক)
alter publication supabase_realtime add table public.categories;
alter publication supabase_realtime add table public.items;

-- নতুন ইউজার অ্যাকাউন্ট খুললে তার নিজের শুরুর ক্যাটাগরি তৈরি হবে
create or replace function public.seed_user_categories()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.categories (user_id, name, emoji, has_units, position) values
    (new.id, 'বাজার', '🥬', true, 0),
    (new.id, 'ঘরের জিনিস', '🏠', true, 1),
    (new.id, 'ওষুধ', '💊', false, 2);
  return new;
end $$;

drop trigger if exists on_auth_user_seed on auth.users;
create trigger on_auth_user_seed after insert on auth.users
  for each row execute function public.seed_user_categories();
