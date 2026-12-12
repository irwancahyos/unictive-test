-- Optional demo data. Run after 002_product_details.sql in the SQL Editor.
-- Deliberately uses null image_url until approved generated product images are available.
-- Rerunnable: demo_key identifies only rows created by this seed; existing rows are not modified.
insert into public.products (demo_key, title, description, price, category, image_url, featured, specifications)
values
  ('demo-watch', 'Minimalist Watch', 'A clean everyday watch with a simple dial and comfortable strap.', 59.99, 'Accessories', null, true, '{"Case":"Stainless steel","Strap":"Leather","Movement":"Quartz"}'),
  ('demo-backpack', 'Urban Backpack', 'A practical backpack for commuting and daily essentials.', 79.99, 'Bags', null, true, '{"Material":"Water-resistant fabric","Capacity":"20 L","Compartments":"Main pocket and laptop sleeve"}'),
  ('demo-sneakers', 'White Sneakers', 'Low-profile sneakers designed for casual everyday wear.', 68.99, 'Footwear', null, true, '{"Upper":"Synthetic leather","Sole":"Rubber","Fit":"Regular"}'),
  ('demo-sunglasses', 'Classic Sunglasses', 'Lightweight sunglasses with a timeless frame.', 39.99, 'Accessories', null, true, '{"Frame":"Acetate","Lenses":"UV-protective","Style":"Classic"}'),
  ('demo-wallet', 'Leather Wallet', 'A slim wallet with room for cards and everyday essentials.', 29.99, 'Accessories', null, true, '{"Material":"Leather","Card slots":"6","Closure":"Fold"}'),
  ('demo-headphones', 'Wireless Headphones', 'Over-ear headphones for listening at home or on the move.', 89.99, 'Electronics', null, true, '{"Connection":"Bluetooth","Style":"Over-ear","Charging":"USB-C"}'),
  ('demo-tshirt', 'Casual T-Shirt', 'A soft crew-neck T-shirt for easy layering.', 19.99, 'Clothing', null, true, '{"Fabric":"Cotton blend","Neckline":"Crew","Fit":"Regular"}'),
  ('demo-cap', 'Vintage Cap', 'An adjustable cap with a curved brim.', 24.99, 'Accessories', null, true, '{"Fabric":"Cotton twill","Brim":"Curved","Closure":"Adjustable"}'),
  ('demo-tumbler', 'Travel Tumbler', 'A reusable insulated tumbler for everyday drinks.', 22.99, 'Home', null, true, '{"Capacity":"450 ml","Material":"Stainless steel","Lid":"Reusable"}'),
  ('demo-notebook', 'Everyday Notebook', 'A compact notebook for ideas, notes, and plans.', 12.99, 'Stationery', null, true, '{"Pages":"160","Binding":"Hardcover","Paper":"Lined"}'),
  ('demo-speaker', 'Portable Speaker', 'A compact speaker for music on the go.', 49.99, 'Electronics', null, true, '{"Connection":"Bluetooth","Charging":"USB-C","Form":"Portable"}'),
  ('demo-earbuds', 'Wireless Earbuds', 'Compact earbuds with a pocket-sized charging case.', 54.99, 'Electronics', null, true, '{"Connection":"Bluetooth","Charging":"USB-C","Case":"Included"}'),
  ('demo-bottle', 'Reusable Water Bottle', 'A lightweight bottle for daily hydration.', 18.99, 'Home', null, true, '{"Capacity":"750 ml","Material":"Stainless steel","Cap":"Screw top"}'),
  ('demo-desk-lamp', 'Desk Lamp', 'A compact lamp with an adjustable neck.', 44.99, 'Home', null, true, '{"Light":"LED","Neck":"Adjustable","Power":"USB"}'),
  ('demo-crossbody', 'Crossbody Bag', 'A small bag for carrying essentials hands-free.', 34.99, 'Bags', null, true, '{"Material":"Canvas","Strap":"Adjustable","Closure":"Zip"}')
on conflict (demo_key) do nothing;

-- One explicitly demo-labeled review per new demo product. The summary on each
-- demo row is calculated from these actual rows, never from invented numbers.
insert into public.product_reviews (demo_key, product_id, author_name, rating, comment)
select 'review-' || p.demo_key, p.id, 'Demo reviewer', 4,
  'Sample review for layout preview. This is not a customer testimonial.'
from public.products p
where p.demo_key like 'demo-%'
on conflict (demo_key) do nothing;

update public.products p
set rating = r.average_rating, review_count = r.total
from (
  select product_id, round(avg(rating)::numeric, 1) as average_rating, count(*)::integer as total
  from public.product_reviews
  where demo_key like 'review-demo-%'
  group by product_id
) r
where p.id = r.product_id and p.demo_key like 'demo-%';
