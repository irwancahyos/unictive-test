# Feature status — ShopEase

This inventory describes what the **current application code** does as of 2026-12-13. “Implemented” does not imply that all live Supabase deployment or desktop/mobile browser checks have been completed. Read [UI specification](ui-spec.md) for interaction details and [data structure](data-structure.md) for the backing tables.

## Implemented in the application

| Feature | What works in code | Important limit |
| --- | --- | --- |
| Email/password login | Form validation, Supabase Auth REST request, pending/error feedback | Requires a valid account configured in the Supabase project |
| Remember me and session | Tab storage by default; local storage when checked; app session expires with access token | No automatic access-token refresh |
| Protected pages and logout | Guards for home, catalog, detail and cart; account menu and confirmable logout clear the app session | Route guards are not a substitute for database RLS; this does not claim provider-wide token revocation |
| Home promotion | One three-banner Swiper carousel with local art, arrows/indicators and mobile swipe | Promotional banners are not sourced from the products API |
| Product browsing | API-backed featured home grid, `/product` for all rows, card links to detail, loading/error/empty states | Data and counts depend on live Supabase setup |
| Product detail | Direct API fetch by numeric ID, title, price, description, rating/count and Description/Specifications/Reviews tabs | Reviews are read-only; seeded content is demo data |
| Product photos | Primary image, additional original views and available alternative-color images in detail gallery | Color selection changes photos only, not sellable variants |
| Image loading | Supplied loading artwork for API product images and product request state; unavailable-image fallback | A failed image is not silently treated as a real product photo |
| Quantity | Detail control limited to 1–99; selected amount is sent to the account cart | No inventory, reservation or order API |
| Wishlist | Card hearts and detail button share one account-owned wishlist via Supabase REST; initial load, retry and save errors are handled | Requires SQL `007`; live persistence and RLS are not verified |
| Cart | Detail Add to Cart, compact overlapping header badge summing units, and protected `/cart` quantity/remove actions use account-scoped Supabase REST; empty/loading artwork and server-confirmed add-to-cart flight are implemented | Requires SQL `008`; live persistence/RLS unverified; no checkout |
| Header and search | Sticky header with desktop search icon and mobile compact search button; both open an overlay listing API products and filtering titles, with direct links to detail. Mobile search/cart hide while menu opens | Search filters the fetched catalog on the client; no search-specific API endpoint |
| Not found | Public wildcard route shows supplied 404 artwork and a link to protected `/home` | Signed-out visitors following the link are sent to `/login` |
| Responsive/keyboard UI | Mobile navigation, responsive layouts, accessible form messages and detail tabs | Final manual visual checks and screenshots remain pending |

## Not available or intentionally disabled

- Checkout, payments, orders, inventory and purchase by color are not implemented; the cart saves quantities only. Without SQL `008`, cart loading fails and Add to Cart remains unavailable.
- A dedicated wishlist/favorites page is not implemented; the shared save controls need SQL `007` in the live project.
- Submitting/editing reviews or products: browser access is read-only under the provided SQL policies.
- Google sign-in, sign-up and password reset: controls shown on the login page are disabled.
- Category/about pages and other navigation destinations are not implemented as routes; search is limited to product titles in the fetched catalog.
- Automatic session refresh: an expired access token clears the app session instead.
- The separate 1–30 TypeScript looping exercise: not part of the website or its routes.

## Verification still outstanding

The current uncommitted tree passed 121 automated tests and a production build on 2026-12-13; the build warned that its 573.06 kB initial bundle exceeds the 500 kB budget by 73.06 kB. The 404 route and search overlay were inspected in a running browser at desktop and 390 px phone width, including a live product-title search and navigation to detail. Automated tests use simulated HTTP responses. Applying and verifying SQL `007`/`008`, authenticated wishlist/cart persistence, RLS restrictions and cross-account isolation, full Storage/image mapping, and final all-page desktop/mobile screenshots remain separate checks; use [Supabase setup](../supabase/README.md) and the [UI checklist](ui-spec.md). Do not infer full live completion from this inventory.
