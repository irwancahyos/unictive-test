# Feature status — ShopEase

This inventory describes what the **current application code** does as of 2026-12-12. “Implemented” does not imply the live Supabase deployment or desktop/mobile browser appearance has been independently verified. Read [UI specification](ui-spec.md) for interaction details and [data structure](data-structure.md) for the backing tables.

## Implemented in the application

| Feature | What works in code | Important limit |
| --- | --- | --- |
| Email/password login | Form validation, Supabase Auth REST request, pending/error feedback | Requires a valid account configured in the Supabase project |
| Remember me and session | Tab storage by default; local storage when checked; app session expires with access token | No automatic access-token refresh |
| Protected pages and logout | Guards for home, catalog and detail; account menu and confirmable logout clear the app session | Route guards are not a substitute for database RLS; this does not claim provider-wide token revocation |
| Home promotion | One three-banner Swiper carousel with local art, arrows/indicators and mobile swipe | Promotional banners are not sourced from the products API |
| Product browsing | API-backed featured home grid, `/product` for all rows, card links to detail, loading/error/empty states | Data and counts depend on live Supabase setup |
| Product detail | Direct API fetch by numeric ID, title, price, description, rating/count and Description/Specifications/Reviews tabs | Reviews are read-only; seeded content is demo data |
| Product photos | Primary image, additional original views and available alternative-color images in detail gallery | Color selection changes photos only, not sellable variants |
| Image loading | Supplied loading artwork for API product images and product request state; unavailable-image fallback | A failed image is not silently treated as a real product photo |
| Quantity | Local control limited to 1–99 | Quantity is not sent to an order/cart API |
| Favorites and wishlist | Card heart and detail wishlist toggle locally | Not saved across navigation/reload or to an account |
| Responsive/keyboard UI | Mobile navigation, responsive layouts, accessible form messages and detail tabs | Final manual visual checks and screenshots remain pending |

## Not available or intentionally disabled

- Add to Cart, checkout, payments, orders, inventory and purchase by color: **no commerce backend**. The Add to Cart button is disabled.
- Persistent favorites/wishlist or a favorites page: the visible toggles are temporary only.
- Submitting/editing reviews or products: browser access is read-only under the provided SQL policies.
- Google sign-in, sign-up and password reset: controls shown on the login page are disabled.
- Search, category/about pages and other navigation destinations not implemented as routes: do not present them as functional features.
- Automatic session refresh: an expired access token clears the app session instead.
- The separate 1–30 TypeScript looping exercise: not part of the website or its routes.

## Verification still outstanding

The committed branch has previously passed 81 automated tests and a production build, with an initial-bundle warning of 39.60 kB above the 500 kB budget. Those checks use simulated HTTP responses. Live SQL results, authenticated REST reads, RLS restrictions, image mapping and final desktop/mobile visual evidence remain separate checks; use [Supabase setup](../supabase/README.md) and the [UI checklist](ui-spec.md) to record them. Do not infer live completion from this feature inventory.
