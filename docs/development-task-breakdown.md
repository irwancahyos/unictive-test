# Development task breakdown — ShopEase

Smaller, reviewable steps under the [major task estimates](development-tasks.md). These describe deliverables and checks, **not a checklist claiming every live check has passed**. `src/app/app.routes.ts` is the current source of truth for route paths.

| Parent | Small task | Completion/verification |
| --- | --- | --- |
| UNI-01 | Define `Product`/review/media models and separate auth, products and reusable UI by responsibility | Model types match REST fields; no sample row is displayed as a live API response |
| UNI-01 | Configure `HttpClient`, project URL and publishable key | Requests use a publishable key only; no service-role/secret credentials in Git |
| UNI-01 | Review/apply `001_create_products.sql` and verify RLS | Authenticated product SELECT succeeds; anonymous SELECT and authenticated writes do not expose/modify rows |
| UNI-02 | Build email/password form and validation | Empty/invalid email and missing password show readable errors; keyboard submission works |
| UNI-02 | Implement REST login and storage choice | Success creates an expiring app session; invalid credentials show an error; Remember me changes storage scope |
| UNI-02 | Add `/login`, `/home`, `/product`, `/products/:id` routes and guards | Signed-out direct catalog URLs redirect to `/login`; valid IDs reach detail; login remains accessible |
| UNI-02 | Add account menu and confirmable logout | Cancel leaves session intact; confirm clears session and returns to login |
| UNI-03 | Add one Swiper promotional carousel with local assets | Three banners, indicators/arrows, autoplay, loop and mobile gesture checked in browser; reduced motion checked |
| UNI-03 | Fetch products through `ProductService.list()` and render cards | Home filters `featured = true`; `/product` includes unfeatured products; card links use real IDs |
| UNI-03 | Implement list loading, retry/error, empty and image fallback | Simulated HTTP and image events tested; inspect real images on phone/desktop |
| UNI-04 | Fetch detail row by numeric route ID | Valid/missing/invalid/error states covered without fetching reviews for absent rows |
| UNI-04 | Add details, specifications and read-only reviews tabs | API values shown; no fabricated rating or review; tab keyboard behavior tested |
| UNI-07 | Apply demo/review, featured, image and variant scripts `002`–`006` in order | Confirm 15 intended demo keys, 15 root images and 60 additional files before link steps; inspect SQL output and RLS live |
| UNI-08 | Add real photo colors/views and gallery fallback | Switching color/view changes only photos; unavailable media retains primary image without invented options |
| UNI-08 | Keep detail quantity within bounds | Quantity stays 1–99; no inventory or purchase-by-color implication |
| UNI-09 | Add account-owned wishlist schema and REST service | Apply `007`; RLS scopes SELECT/INSERT/DELETE to `auth.uid()`; test anonymous/cross-account denial live |
| UNI-09 | Connect card hearts and detail wishlist to one state | Load once per session, await save confirmation, retry failed load, report failed save, reset on account change; automated tests and build |
| UNI-10 | Add account-owned cart table and REST service | Apply `008`; check quantity 1–99, owner-scoped SELECT/INSERT/UPDATE/DELETE and anonymous/cross-account denial live; test pending and session change |
| UNI-10 | Connect detail Add to Cart and protected `/cart` page | Header icon links to `/cart`; add selected quantity, display overlapping sum-of-units badge, edit/remove separate item cards, show supplied empty/loading artwork and retry failed reads; confirm server-success state and decorative flight only after successful add in tests |
| UNI-10 | Keep mobile header sticky and ordered | Icon, compact search button, cart, hamburger when closed; icon and X when open; verify scroll/mobile/keyboard in browser |
| UNI-11 | Add desktop/mobile product search overlay | Authenticated products list, title filtering, direct detail links, loading/empty/error/retry and keyboard dismissal; automated tests and desktop/phone visual checks |
| UNI-12 | Handle unmatched URLs with a public 404 page | Show supplied artwork and Back to Home; test and inspect desktop/phone layout and signed-out guard redirect |
| UNI-05–06 | Review responsive/keyboard behavior and final deliverables | Run tests/build; inspect desktop/mobile browser, capture screenshots, record warnings and unresolved live checks |

## Verification commands and evidence

From the repository root, run `npm test -- --watch=false`, `npm run build`, and `git diff --check`; report the actual outputs, including warnings. HTTP-testing-controller tests mock REST responses and do not establish live Auth, RLS, image uploads or visual fidelity. Use [Supabase setup](../supabase/README.md) and the [UI manual checklist](ui-spec.md) for those separate checks.
