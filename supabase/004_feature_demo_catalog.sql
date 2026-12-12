-- Run once after 002_product_details.sql and 003_seed_demo_catalog.sql.
-- Data correction for an already seeded database: show all 15 demo rows in the
-- existing featured-only home grid. Never changes owner-managed products.
-- If any of the expected demo rows is missing, abort rather than silently
-- accepting a partial catalog. Rerunnable without duplicating products/reviews.
begin;

do $$
declare
  expected_keys text[] := array[
    'demo-watch', 'demo-backpack', 'demo-sneakers', 'demo-sunglasses',
    'demo-wallet', 'demo-headphones', 'demo-tshirt', 'demo-cap',
    'demo-tumbler', 'demo-notebook', 'demo-speaker', 'demo-earbuds',
    'demo-bottle', 'demo-desk-lamp', 'demo-crossbody'
  ];
  found_count integer;
begin
  select count(*) into found_count
  from public.products
  where demo_key = any(expected_keys);

  if found_count <> array_length(expected_keys, 1) then
    raise exception 'Expected 15 demo products; found %. Apply 003_seed_demo_catalog.sql first.', found_count;
  end if;

  update public.products
  set featured = true
  where demo_key = any(expected_keys)
    and featured is distinct from true;
end $$;

commit;

-- Inspect afterwards (read-only): should return 15 rows, all featured = true.
select demo_key, title, featured, image_url
from public.products
where demo_key in (
  'demo-watch', 'demo-backpack', 'demo-sneakers', 'demo-sunglasses',
  'demo-wallet', 'demo-headphones', 'demo-tshirt', 'demo-cap',
  'demo-tumbler', 'demo-notebook', 'demo-speaker', 'demo-earbuds',
  'demo-bottle', 'demo-desk-lamp', 'demo-crossbody'
)
order by demo_key;
