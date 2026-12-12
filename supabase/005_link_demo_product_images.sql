-- Run AFTER uploading the 15 files listed in the VALUES mappings below
-- to the PUBLIC Supabase Storage bucket `unictive` (at its root).
-- This updates only the 15 explicitly listed demo keys; no owner-managed row
-- and no Storage object is created or modified by this script.
-- Change the base URL below if your project or bucket differs.
-- If any file or demo row is missing, the transaction aborts without changes.
begin;

do $$
declare
  base_url constant text := 'https://rozcegesmtglgxaqkzli.supabase.co/storage/v1/object/public/unictive/';
  expected_keys text[] := array[
    'demo-watch', 'demo-backpack', 'demo-sneakers', 'demo-sunglasses',
    'demo-wallet', 'demo-headphones', 'demo-tshirt', 'demo-cap',
    'demo-tumbler', 'demo-notebook', 'demo-speaker', 'demo-earbuds',
    'demo-bottle', 'demo-desk-lamp', 'demo-crossbody'
  ];
  found_count integer;
  missing_files text;
begin
  select count(*) into found_count
  from public.products where demo_key = any(expected_keys);
  if found_count <> array_length(expected_keys, 1) then
    raise exception 'Expected 15 demo products; found %. Apply 003_seed_demo_catalog.sql first.', found_count;
  end if;

  select string_agg(v.filename, ', ' order by v.filename) into missing_files
  from (values
    ('demo-watch', 'minimalist-watch.webp'),
    ('demo-backpack', 'urban-backpack.webp'),
    ('demo-sneakers', 'white-sneakers.webp'),
    ('demo-sunglasses', 'classic-sunglasses.webp'),
    ('demo-wallet', 'leather-wallet.webp'),
    ('demo-headphones', 'wireless-headphones.webp'),
    ('demo-tshirt', 'casual-tshirt.webp'),
    ('demo-cap', 'vintage-cap.webp'),
    ('demo-tumbler', 'travel-tumbler.webp'),
    ('demo-notebook', 'everyday-notebook.webp'),
    ('demo-speaker', 'portable-speaker.webp'),
    ('demo-earbuds', 'wireless-earbuds.webp'),
    ('demo-bottle', 'reusable-water-bottle.webp'),
    ('demo-desk-lamp', 'desk-lamp.webp'),
    ('demo-crossbody', 'crossbody-bag.webp')
  ) as v(demo_key, filename)
  where not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'unictive' and o.name = v.filename
  );
  if missing_files is not null then
    raise exception 'Upload missing files to Storage bucket unictive first: %', missing_files;
  end if;

  if not exists (
    select 1 from storage.buckets b
    where b.id = 'unictive' and b.public = true
  ) then
    raise exception 'Storage bucket unictive must be public before linking image URLs';
  end if;

  update public.products p
  set image_url = base_url || v.filename
  from (values
    ('demo-watch', 'minimalist-watch.webp'),
    ('demo-backpack', 'urban-backpack.webp'),
    ('demo-sneakers', 'white-sneakers.webp'),
    ('demo-sunglasses', 'classic-sunglasses.webp'),
    ('demo-wallet', 'leather-wallet.webp'),
    ('demo-headphones', 'wireless-headphones.webp'),
    ('demo-tshirt', 'casual-tshirt.webp'),
    ('demo-cap', 'vintage-cap.webp'),
    ('demo-tumbler', 'travel-tumbler.webp'),
    ('demo-notebook', 'everyday-notebook.webp'),
    ('demo-speaker', 'portable-speaker.webp'),
    ('demo-earbuds', 'wireless-earbuds.webp'),
    ('demo-bottle', 'reusable-water-bottle.webp'),
    ('demo-desk-lamp', 'desk-lamp.webp'),
    ('demo-crossbody', 'crossbody-bag.webp')
  ) as v(demo_key, filename)
  where p.demo_key = v.demo_key
    and p.image_url is distinct from base_url || v.filename;
end $$;

commit;

-- Verify after upload and SQL: all 15 demo products should have image URLs.
select demo_key, image_url
from public.products
where demo_key in (
  'demo-watch', 'demo-backpack', 'demo-sneakers', 'demo-sunglasses',
  'demo-wallet', 'demo-headphones', 'demo-tshirt', 'demo-cap',
  'demo-tumbler', 'demo-notebook', 'demo-speaker', 'demo-earbuds',
  'demo-bottle', 'demo-desk-lamp', 'demo-crossbody'
)
order by demo_key;
