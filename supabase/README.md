# Supabase setup (REST API, no SDK)

The owner has created a Supabase project and a demo Auth user. The assessment-only login `admin@gmail.com` / `admin123` is intentionally documented in the root README for evaluators; its live availability has not been independently rechecked here. Keep all other account passwords, access/refresh tokens, database passwords, and secret/service-role keys out of this repository and chat. Use only the project's **publishable key** in the Angular browser client; the frontend cannot keep a key secret. The demo user's email does not confer database administrator rights.

## 1. Create the products table

In the Supabase dashboard, open **SQL Editor**, paste the contents of `supabase/001_create_products.sql`, inspect it, then run it. This creates `public.products` and gives the `authenticated` role read-only access under Row Level Security (RLS); the `anon` role has no access. Running the file again drops and recreates the same read policy without deleting product rows.

Schema used by the Angular `ProductService`:

| Column | Type | Purpose |
| --- | --- | --- |
| `id` | bigint | Product ID and detail-route parameter |
| `title` | text | Product name |
| `description` | text | Detail copy |
| `price` | numeric(12,2) | Price; decide display currency with UI reference |
| `category` | text | Product grouping |
| `image_url` | text, nullable | Image URL |
| `featured` | boolean | Whether the home product grid includes this row; banners use local assets |
| `created_at` | timestamptz | Stable secondary ordering |

## 2. Extend schema and add demo products (reported applied; verification pending)

After reviewing and running `001_create_products.sql`, review and run `002_product_details.sql` in the Supabase SQL Editor. It adds `rating`, `review_count`, `specifications`, and `demo_key` to `products` plus a read-only `product_reviews` table. Existing product rows remain untouched. Then optionally review and run `003_seed_demo_catalog.sql`: it inserts 15 identifiable demo products and one explicitly sample-labeled review for each. Re-running the seed does not overwrite owner-managed rows. The seeded summary rating and count are calculated from the sample reviews; if reviews are changed later, recalculate the summaries. The owner reported running both SQL files on 2026-12-12; final live row counts and policies have not been independently verified.

The corrected seed marks all 15 demo rows `featured = true` for a new setup. Because the owner already ran the earlier version of 003, they report running `004_feature_demo_catalog.sql` in SQL Editor on 2026-12-12 **instead of rerunning 003**; 004 checks all 15 keys and changes only those demo rows. Live row state remains unverified here. Existing featured owner-managed products remain featured, so the home grid may show more than 15 cards.

The seed sets `image_url` to null until actual images exist. The 15 required root-bucket filenames and demo-key mappings are listed inside `005_link_demo_product_images.sql`; no image-generation prompts are needed to run the project. Supabase Storage holds the files; the database `image_url` stores public URLs, not image bytes. The owner reported uploading the 15 `.webp` files to the public Storage bucket `unictive` at its root; their public URLs returned HTTP 200 on 2026-12-12. Review and run `005_link_demo_product_images.sql` after the files are present. It targets the `unictive` bucket, refuses to write if any file, demo row, or public bucket is missing, and updates only the 15 matching demo rows. A public bucket means anyone with an image URL can view the file; uploads remain controlled separately. The SQL mapping and authenticated page display have not been independently verified here.

For the additional product/color photos, the owner reports uploading 60 `.webp` files to `unictive/several-variant/`. After confirming SQL 005 has populated the 15 primary `image_url` values, review and run `006_link_product_variant_images.sql` in SQL Editor. It validates the exact folder, all 60 filename patterns, the 15 demo rows, and the public bucket before creating a read-only, authenticated `product_variant_images` table and importing image URLs. It does not modify existing product images, move Storage files, or grant browser writes. The final query lists each imported product/color/view/path for inspection. If it raises an exception, the transaction rolls back; share the error message without credentials and correct the mismatch before rerunning. The detail page now requests this REST table with the signed-in user's token and falls back to `products.image_url` if media is empty or unavailable. The SQL result, authenticated REST read, and RLS still require live verification; passing frontend tests use simulated HTTP responses only.

Verify the catalog database after applying SQL: authenticated reads return the 15 seeded rows plus any existing rows, review and variant-image rows join to their correct products, and anonymous reads cannot access `products`, `product_reviews`, or `product_variant_images`. Confirm authenticated roles cannot insert, update, or delete those three catalog tables. Report HTTP statuses and row counts only—never paste credentials or tokens.

## Wishlist migration (new; live setup pending)

After `001_create_products.sql` exists, review and run `007_product_wishlist.sql` in the Supabase SQL Editor. It creates `public.product_wishlist` with a composite user/product primary key and authenticated-only SELECT/INSERT/DELETE policies checked against `auth.uid()`. The browser inserts only `product_id`; the database assigns `user_id` from the bearer token. No UPDATE or anonymous access is granted. This migration does not alter catalog grants or product rows. It has **not** been independently applied or checked live; until applied, wishlist controls report load failure and cannot save.

After application, verify with the demo account that adding a product via card/detail persists after reload and removing it does too; confirm the same row never duplicates. Verify anonymous reads/writes cannot access saved rows and that another authenticated account cannot see, insert as, or remove the demo account's wishlist rows (create a second test account if needed). Confirm UPDATE remains forbidden and catalog writes remain forbidden. Report HTTP statuses and row counts only, never tokens or non-demo credentials.

## Cart migration (new; live setup pending)

After `001_create_products.sql` exists, review and run `008_cart_items.sql` in the Supabase SQL Editor. It creates `public.cart_items` with one row per `(user_id, product_id)`, quantity constrained to 1–99, and authenticated-only owner-scoped SELECT/INSERT/UPDATE/DELETE policies. The browser sends `product_id` and quantity; `user_id` defaults to `auth.uid()`. It does not grant anonymous writes or create an order/checkout system. This script has **not** been confirmed applied or checked live; until applied, cart loading fails and adding remains disabled.

After application, add a product with the demo account, change its quantity, remove it, and reload to check persistence. Check anonymous access and use a separate test account to confirm it cannot read, insert as, update or delete the demo user's rows. Confirm cart rows can read related product fields, catalog writes remain forbidden, and 0/100 quantity is rejected. Share only statuses and counts, never bearer tokens or private credentials.

## 3. Verify API behavior

The project URL and publishable key are available in the Supabase dashboard. Authentication uses `POST <PROJECT_URL>/auth/v1/token?grant_type=password`, JSON `{ "email": "...", "password": "..." }`, and headers `apikey: <PUBLISHABLE_KEY>` and `Content-Type: application/json`. The response contains `access_token`, `refresh_token`, and `expires_in`. Never print or paste the response tokens into a PR or chat.

The current Angular client requests `GET <PROJECT_URL>/rest/v1/products?select=*` for a list (including each search-overlay opening) and `GET <PROJECT_URL>/rest/v1/products?select=*&id=eq.<ID>` for a detail row. Search filters titles in the fetched list locally; it does not send a search query to Supabase. The list request does not specify ordering. Send `apikey: <PUBLISHABLE_KEY>` and `Authorization: Bearer <ACCESS_TOKEN>`. A detail request returns an array with zero or one row; treat zero rows as not found. Use an integer ID, not an arbitrary route string, in the filter. See [API contract](../docs/api-contract.md) for the other requests and their example shapes.

Test three states before declaring setup complete:

1. With a valid demo account, login succeeds and a product list is returned with the user access token.
2. With an invalid password, login fails.
3. Without a user access token, anonymous product reads return no product rows (the API may respond with an empty array or a permission error depending on grants). Do not mistake an empty response from an unseeded table for verified RLS; seed at least one product first.

If API access cannot be tested from this machine, run these checks in your own API client and report the HTTP status and row count **without sharing credentials or tokens**. Client-side Angular route guards improve navigation but do not replace database RLS.

## 4. Angular integration

The login page uses Angular `HttpClient` through `AuthService`. Before testing it in a browser, set the public `publishableKey` in `src/app/core/supabase.config.ts` to the project's `sb_publishable_...` value from **Project Settings → API Keys**. This key is public by design; never use a secret/service-role key. Do not commit the configured value without the user's approval. Login stores the Supabase access and refresh token in tab storage by default or local storage when “Remember me” is selected; it clears the session at access-token expiry rather than refreshing it automatically. The home page, product service, protected home/catalog/detail/cart routes, logout UI, shared card/detail wishlist, cart, desktop/mobile product-title search overlay and public unmatched-route page are implemented in the Angular code; wishlist requires SQL `007`, cart requires SQL `008`, and both require live verification. The home product grid shows API rows marked `featured = true`; `/product` lists all API rows. The owner reports running SQL 004 and uploading all 15 images; confirm SQL 005/006 were applied and inspect their results in this project before claiming live image mapping works. The seed itself has null image URLs until SQL 005 links them. No Supabase SDK is used.
