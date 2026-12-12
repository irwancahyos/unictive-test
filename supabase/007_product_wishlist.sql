-- Run after 001_create_products.sql. Client writes are limited to the
-- authenticated user's own wishlist; product catalog tables remain read-only.
create table if not exists public.product_wishlist (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product_id bigint not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

alter table public.product_wishlist enable row level security;
revoke all on table public.product_wishlist from anon, authenticated;
grant select, insert, delete on table public.product_wishlist to authenticated;

drop policy if exists "Users can read own wishlist" on public.product_wishlist;
create policy "Users can read own wishlist" on public.product_wishlist
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users can add to own wishlist" on public.product_wishlist;
create policy "Users can add to own wishlist" on public.product_wishlist
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Users can remove from own wishlist" on public.product_wishlist;
create policy "Users can remove from own wishlist" on public.product_wishlist
  for delete to authenticated using ((select auth.uid()) = user_id);
