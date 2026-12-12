-- Run after 001_create_products.sql. Cart rows belong to authenticated users.
-- This is not an order, reservation or inventory system.
create table if not exists public.cart_items (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product_id bigint not null references public.products(id) on delete cascade,
  quantity integer not null check (quantity between 1 and 99),
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

alter table public.cart_items enable row level security;
revoke all on table public.cart_items from anon, authenticated;
grant select, insert, update, delete on table public.cart_items to authenticated;

drop policy if exists "Users can read own cart" on public.cart_items;
create policy "Users can read own cart" on public.cart_items
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can add to own cart" on public.cart_items;
create policy "Users can add to own cart" on public.cart_items
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update own cart" on public.cart_items;
create policy "Users can update own cart" on public.cart_items
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users can remove from own cart" on public.cart_items;
create policy "Users can remove from own cart" on public.cart_items
  for delete to authenticated using ((select auth.uid()) = user_id);
