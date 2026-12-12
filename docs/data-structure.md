# Data structure and API flow

This page describes the schema **defined by the repository's SQL files** and the data the Angular client expects. It is not proof that every migration, Storage upload, or RLS policy has been verified in the live Supabase project. For application behavior, see [feature status](feature-status.md); for setup order and live checks, see [Supabase setup](../supabase/README.md).

## Relationships

```text
Supabase Auth user (email/password)
         │ access token sent in authenticated REST requests
         ▼
public.products (one row per product)
    ├── public.product_reviews (zero or more reviews per product)
    └── public.product_variant_images (zero or more color/view photos per product)

Supabase Storage public bucket `unictive`
    ├── root: 15 primary demo photos → products.image_url
    └── several-variant/: 60 additional photos → product_variant_images.image_url
```

There is no browser-writable cart, order, inventory, purchasable variant, or favorites table. `product_variant_images` contains **photo choices**, not stock-keeping variants. The promotional carousel uses local files in `public/image/`, not database rows.

## `public.products`

Created by `supabase/001_create_products.sql`; extended by `002_product_details.sql`. The Angular model is in `src/app/features/products/product.model.ts`.

| Field | Database type | Meaning |
| --- | --- | --- |
| `id` | `bigint` primary key, identity | Product ID used in `/products/:id` and related tables |
| `title` | nonempty `text` | Product name |
| `description` | `text`, default `''` | Product description |
| `price` | nonnegative `numeric(12,2)` | Display price; no checkout |
| `category` | `text`, default `''` | Product category label, not a category route |
| `image_url` | nullable `text` | Primary image URL; null means no primary photo |
| `featured` | `boolean`, default `false` | Include the product on the home grid when true |
| `created_at` | `timestamptz` | Creation timestamp |
| `rating` | nullable `numeric(2,1)`, constrained to 1–5 | Summary rating; absent means unrated |
| `review_count` | nonnegative `integer`, default `0` | Review summary count |
| `specifications` | JSON object (`jsonb`), default `{}` | Key/value specifications shown in the detail tab |
| `demo_key` | nullable unique `text` | Stable identifier for seeded demo rows and image mapping |

`003_seed_demo_catalog.sql` defines 15 demo product rows and demo reviews. `004_feature_demo_catalog.sql` corrects the featured flag on those known rows if an older seed was used. `005_link_demo_product_images.sql` maps the 15 primary Storage filenames to `image_url` when the files and rows exist.

## `public.product_reviews`

Created by `supabase/002_product_details.sql`. Each review has `id` (`bigint` identity), `product_id` (`bigint` foreign key to `products.id`, cascade on product deletion), nullable unique `demo_key`, required `author_name` and `comment` (`text`), `rating` (`integer` from 1–5), and `created_at` (`timestamptz`). Seeded reviews are labeled as demo reviews in the UI; there is no review submission form. The `products.rating` and `review_count` columns are summaries, not automatically maintained by a database trigger in this schema.

## `public.product_variant_images`

Created and populated by `supabase/006_link_product_variant_images.sql` after the primary image link and additional Storage uploads. Each row has `id` (`bigint` identity), `product_id` (`bigint` foreign key to `products.id`, cascade on deletion), `color_key` and `view_key` (`text`), unique `storage_path` (`text`), public `image_url` (`text`), and `created_at` (`timestamptz`). An index covers `product_id`, `color_key`, and `view_key`.

The importer reads files under `unictive/several-variant/` named `<product-slug>--<color>--<view>.webp`, checks for 60 files, maps known slugs to the 15 `demo_key` rows, and links each image. The existing `products.image_url` remains the primary catalog photo; the detail gallery includes it as the original view. The reported asset set has three original views per product in total (primary plus two additional photos) and two alternative colors with one photo each; the SQL validates filenames/count, **not** that exact per-color distribution. The UI renders whatever valid color/view rows the REST API returns and falls back to the primary image if media cannot be loaded.

## Authentication and access

Angular `AuthService` sends email/password to the Supabase Auth REST endpoint. The app holds the returned access/refresh tokens in session storage by default, or local storage with Remember me; expiry clears the app session and automatic refresh is not implemented. The client sends the user access token with product, review, and photo requests through `HttpClient`. Route guards protect navigation, while the SQL scripts grant `SELECT` to authenticated users only and enable RLS for all three tables. They do not grant browser clients insert/update/delete. Public Storage images remain accessible to anyone with their URL, regardless of table read policies.

## Request path

| UI | REST data source | Behavior |
| --- | --- | --- |
| Home | `products` | Display only rows with `featured = true` |
| `/product` | `products` | Display all returned rows |
| `/products/:id` | `products` filtered by numeric `id` | Fetch directly; distinguish invalid, missing and error states |
| Detail Reviews tab | `product_reviews` filtered by `product_id` | Read-only; show empty/error state |
| Detail gallery | `product_variant_images` filtered by `product_id` | Group by `color_key`, choose `view_key` photos; primary image fallback |

No generated JSON manifest supplies live product data to the frontend. See [Supabase setup](../supabase/README.md) before asserting the live data, permissions or image mappings are complete.
