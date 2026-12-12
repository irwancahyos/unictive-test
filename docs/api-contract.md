# API contract — ShopEase client

This document records the HTTP calls made by the **current Angular code**, not every endpoint Supabase offers. The client uses Angular `HttpClient` and Supabase Auth/PostgREST directly, with no `supabase-js`. Table definitions and relationships are in [data structure](data-structure.md); setup and live RLS checks are in [Supabase setup](../supabase/README.md). Examples below are **illustrative shapes, not captured live responses**. Never paste real access or refresh tokens into docs, screenshots, or PRs.

## Base URL and authentication

Use `<PROJECT_URL>` from `src/app/core/supabase.config.ts`. The password-login request sends the project's public `apikey` header and JSON email/password. All five table resources use `apikey: <PUBLISHABLE_KEY>` plus `Authorization: Bearer <USER_ACCESS_TOKEN>` for authenticated requests. The key is public by design; the bearer token is private. The assessment demo login is documented in the root [README](../README.md); it is not a database administrator account.

**Count: six distinct HTTP resource paths; twelve request patterns.** `products` is used both for the list and for a filtered detail query. The public Storage image URLs are loaded as image resources by the browser, not through an Angular upload/write API. Logout clears local application session state and does not call a logout endpoint.

| Operation | Method and path | Query/body | Frontend handling |
| --- | --- | --- | --- |
| Password sign-in | `POST /auth/v1/token?grant_type=password` | JSON `{ "email": "...", "password": "..." }` | Save returned access/refresh tokens and expiry in app session; show error if rejected |
| Product list and search | `GET /rest/v1/products` | `select=*` | Array of products; home filters `featured === true`, `/product` displays all, and the header search overlay fetches this same list when opened and filters titles locally (case-insensitive); selecting a result links to detail |
| Product detail | `GET /rest/v1/products` | `select=*&id=eq.<ID>` | Array with one row or `[]`; service maps first row to `Product` or `null` |
| Reviews | `GET /rest/v1/product_reviews` | `select=*&product_id=eq.<ID>&order=created_at.desc` | Array of read-only reviews for the detail page |
| Gallery media | `GET /rest/v1/product_variant_images` | `select=*&product_id=eq.<ID>&order=color_key.asc,view_key.asc` | Array of available color/view photos for the detail page |
| Wishlist read | `GET /rest/v1/product_wishlist` | `select=product_id` | RLS returns only the signed-in user's saved product IDs, as an array |
| Wishlist add | `POST /rest/v1/product_wishlist` | JSON `{ "product_id": <ID> }` | Owner comes from `auth.uid()` default; no user ID sent by browser |
| Wishlist remove | `DELETE /rest/v1/product_wishlist` | `product_id=eq.<ID>` | RLS limits deletion to signed-in user's row; no user ID sent |
| Cart read | `GET /rest/v1/cart_items` | `select=product_id,quantity,products(id,title,price,image_url)` | RLS returns owned rows with related product details |
| Cart add | `POST /rest/v1/cart_items` | JSON `{ "product_id": <ID>, "quantity": <1–99> }`; `Prefer: return=representation` | Insert an owned row using `auth.uid()` default; response updates confirmed cart |
| Cart quantity | `PATCH /rest/v1/cart_items` | `product_id=eq.<ID>`, same select, JSON `{ "quantity": <1–99> }`; `Prefer: return=representation` | Update the owned row; adding an existing product increases its quantity up to 99 |
| Cart remove | `DELETE /rest/v1/cart_items` | `product_id=eq.<ID>` | Delete the owned row after server success |

Search has **no separate endpoint, search parameter or server-side ranking**: it fetches the complete authenticated list on each opening (or retry), trims and lowercases the typed title query, and preserves the API's returned order. The current list request has **no `order` query**, so this document does not promise a sorted product list. The route ID must be a positive safe integer before requesting detail data. Reviews and gallery requests are issued only after a product row is found.

## Example response shapes

### Sign-in

Supabase Auth returns an object; the client reads these three fields and may receive additional fields that it does not use:

```json
{
  "access_token": "<REDACTED_ACCESS_TOKEN>",
  "refresh_token": "<REDACTED_REFRESH_TOKEN>",
  "expires_in": 3600
}
```

The access-token lifetime is expressed in seconds. These are placeholders, **not valid credentials**. An invalid email/password response is treated as login failure; its exact payload and status depend on the live service.

### Product list and detail

A list response is an array; these are illustrative field types and values only:

```json
[
  {
    "id": 1,
    "title": "Example product",
    "description": "Example description",
    "price": 59.99,
    "category": "Accessories",
    "image_url": "https://<PROJECT_HOST>/storage/v1/object/public/unictive/example.webp",
    "featured": true,
    "rating": 4.5,
    "review_count": 1,
    "specifications": { "Material": "Example material" },
    "demo_key": "demo-example",
    "created_at": "2026-12-12T00:00:00Z"
  }
]
```

A detail query returns the same row shape in an array, or `[]` when the ID is missing. `image_url` and `rating` can be `null`; `specifications` can be `{}`. The TypeScript `Product` interface lists consumed fields; `select=*` can also return `demo_key`, which the UI does not use. Price comes from a database `numeric(12,2)` field; the UI formats it as dollars using numeric conversion. These examples do not establish actual products, currency configuration, or live row counts.

### Reviews and gallery

Both are arrays, possibly empty. Illustrative rows:

```json
{
  "id": 2,
  "product_id": 1,
  "author_name": "Example reviewer",
  "rating": 4,
  "comment": "Example demo review",
  "demo_key": "review-example",
  "created_at": "2026-12-12T00:00:00Z"
}
```

```json
{
  "id": 3,
  "product_id": 1,
  "color_key": "original",
  "view_key": "back",
  "storage_path": "several-variant/example--original--back.webp",
  "image_url": "https://<PROJECT_HOST>/storage/v1/object/public/unictive/several-variant/example--original--back.webp",
  "created_at": "2026-12-12T00:00:00Z"
}
```

`product_reviews.demo_key` can be null. The gallery groups media by `color_key`, prefers `view_key=main` for color previews, and also shows the primary `products.image_url` as the initial original photo. Color media describes photos, not purchasable stock or pricing.

### Wishlist

The read result is an array such as `[{ "product_id": 7 }]`, or `[]`. The add/delete requests use the authenticated user's bearer token and default PostgREST minimal responses; the client updates shared state only after success. An initial-read failure disables both controls and offers retry; a mutation failure leaves the last confirmed state and displays an error. Applying `supabase/007_product_wishlist.sql` and verifying owner-only RLS in the live project remain required.

### Cart

An illustrative read/representation response is `[{ "product_id": 7, "quantity": 2, "products": { "id": 7, "title": "Example product", "price": 59.99, "image_url": null } }]`; an empty cart returns `[]`. The badge counts summed quantities, not distinct products. POST/PATCH request the representation; DELETE uses the default minimal response. The client sends no user ID and does not optimistically change quantities after a failed mutation. An empty or mismatched POST/PATCH representation is treated as a failed update: the confirmed local cart is left unchanged and an error is shown. SQL `008_cart_items.sql` and live owner-only RLS checks remain pending. No checkout or payment endpoint exists.

## Errors and access limits

- Login failure shows form feedback and does not create an authenticated session.
- Product list failure shows an error with retry; an empty list is distinct from a failed request. Home additionally distinguishes no featured rows from no rows at all. The search overlay handles its own loading, request failure/retry, empty-list, and no-title-match states.
- Invalid detail IDs trigger no product request; a successful empty detail response shows “Product not found”; a failed detail request shows an error state.
- Review failure shows a review-specific message. Gallery failure or an empty media array leaves the primary product image as fallback and adds no fabricated colors. A missing/failed photo shows the image-unavailable fallback.
- Catalog tables remain authenticated read-only. The client may insert/delete only owned `product_wishlist` rows under SQL `007`, and select/insert/update/delete only owned `cart_items` rows under SQL `008`; wishlist UPDATE is not granted. Live authorization and denial behavior must be tested separately; frontend unit tests use simulated HTTP responses.
