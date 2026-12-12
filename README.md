# ShopEase — product catalog assessment

ShopEase is a responsive Angular product catalog built for the Unictive hiring assessment. Sign in with an email and password, browse featured and all products, inspect product details and photos, and sign out. Catalog data comes from Supabase REST APIs; promotional banners are local assets. The separate 1–30 TypeScript looping exercise is **not** part of this website.

This is a catalog demo, not a checkout app. Add to Cart saves a selected quantity to an account-scoped cart, available from the sticky header; the protected `/cart` page supports quantity changes and removal after SQL `008_cart_items.sql` is applied. Card hearts and the detail wishlist share an account-scoped wishlist after SQL `007_product_wishlist.sql` is applied. Live persistence and RLS for both remain unverified. Reviews are read-only demo data. Search opens a desktop/mobile overlay that filters fetched product titles and links results directly to their details. Category/about pages, Google sign-in, sign-up, and password recovery are not implemented. See [feature status](docs/feature-status.md) for the complete supported/unsupported list and [data structure](docs/data-structure.md) for the schema and relationships.

## Technology

- Angular 22 (standalone components, router, reactive forms, signals, `HttpClient`)
- Tailwind CSS 4 and Swiper Element for the promotional carousel
- Supabase Auth email/password REST endpoint, PostgREST tables (`public.products`, `public.product_reviews`, `public.product_variant_images`, `public.product_wishlist`, `public.cart_items`), and Storage; **no Supabase JavaScript SDK**
- Vitest/Angular TestBed for automated tests

## Run locally

1. Install Node.js compatible with the installed Angular 22 toolchain and npm. Clone or download **this existing repository**, then run `npm ci` from its root to install the dependencies in `package-lock.json`, including the project's local Angular CLI. Do **not** run `ng new`: that creates a different project. A global Angular CLI installation is not required.
2. Set up a Supabase project, an email/password demo user, the SQL scripts and image assets as described in [supabase/README.md](supabase/README.md). Run the SQL scripts in order after reviewing them; the image-link scripts require files already uploaded to the public `unictive` Storage bucket. Do not assume the live database has been configured solely because the repository contains SQL files.
3. Check `src/app/core/supabase.config.ts` for the correct project URL and **publishable** browser key for your project. Never put a secret/service-role key, private account password, or user token in the frontend or Git. The assessment account below is an explicitly public demo account, not an administrator or service-role credential. If you change the config for your own project, review its diff before sharing or committing.
4. Run `npm start` and open <http://localhost:4200/>. The `start` script invokes the local CLI's `ng serve` (`ng s` is its shorthand); you don't need to install or invoke `ng` globally. Sign in with the assessment demo account below. The assessment demo account successfully signed in during a browser search inspection on 2026-12-13; this is not an RLS or cross-account check.

### Assessment demo login

Link: https://unict.bchdims.workers.dev

| Email | Password |
| --- | --- |
| `admin@gmail.com` | `admin123` |

This account is intended for evaluators of the demo only. The word “admin” in its email does not grant database administrator permissions. Do not use this password for any other account or project.

Useful commands from the project root: `npm test -- --watch=false` runs tests once; `npm run build` produces a production build in `dist/`. The app has no configured end-to-end test runner; the default Angular README's `ng e2e` instructions do not apply.

The login session lives in tab storage by default or local storage when **Remember me** is selected. It expires with the access token; automatic token refresh is not implemented. Route guards do not replace Supabase Row Level Security (RLS).

## Routes

| Route | Purpose |
| --- | --- |
| `/login` | Email/password login |
| `/home` | Promotional carousel and featured API products; sign-in required |
| `/product` | All API products; sign-in required |
| `/products/:id` | Product detail and gallery; sign-in required |
| `/cart` | Account-owned cart, quantity and subtotal; sign-in required; no checkout |
| Any unmatched URL | Public 404 artwork and Back to Home link; `/home` still requires sign-in |

## Documentation map

- [Feature status](docs/feature-status.md): what works now, what is deliberately unavailable, and what still needs live verification.
- [Data structure](docs/data-structure.md): Supabase tables, relationships, Storage paths, RLS, and the frontend's REST data flow.
- [API contract](docs/api-contract.md): exact requests, query parameters, headers, example response shapes, and failure behavior.
- [UI specification](docs/ui-spec.md): current layouts, components, semantic color palette and usage examples, interaction behavior, accessibility, and deliberate feature limits. Palette tokens are defined in `src/styles.css`; use classes such as `bg-primary` or `text-error` in new components.
- [Development tasks](docs/development-tasks.md): major work packages, estimates, dependencies, and acceptance criteria.
- [Task breakdown](docs/development-task-breakdown.md): smaller implementation and verification steps.
- [Branching strategy](docs/branching-strategy.md): proposed Git workflow when branch/commit/PR work is authorized.
- [Supabase setup](supabase/README.md): SQL order, Storage assets, API setup and live verification checklist.
- [`CLAUDE.md`](CLAUDE.md): operating instructions for AI assistants, not the source of truth for human-facing feature documentation.

## Screenshots

The screenshots below are from the previously merged catalog baseline. They do not verify the new wishlist, cart, search, or 404 interactions. Avoid showing browser tokens, private user emails or non-demo credentials in any new screenshots; the public assessment demo login above may be shared.

### Desktop
<img width="1495" height="783" alt="image" src="https://github.com/user-attachments/assets/e453f5f6-31cb-43ab-9f28-6b328e12db16" />
<img width="1497" height="795" alt="image" src="https://github.com/user-attachments/assets/8bbb1a0b-83f2-43dc-aa7e-5d3957ad4821" />
<img width="1510" height="715" alt="image" src="https://github.com/user-attachments/assets/fbafaf68-2b14-488a-aa6a-7717de82adb0" />
<img width="1503" height="797" alt="image" src="https://github.com/user-attachments/assets/49ab5d5c-006b-4375-b4e3-1998182abf73" />
<img width="1509" height="802" alt="image" src="https://github.com/user-attachments/assets/a1c83ccb-61ad-43d9-8ced-ef5b902a422f" />
<img width="1503" height="802" alt="image" src="https://github.com/user-attachments/assets/7ff7f3c8-a3ad-48b2-ad5e-484d6b341d58" />
<img width="1510" height="803" alt="image" src="https://github.com/user-attachments/assets/653c9d19-13d4-4a91-91f8-c0f2ec15b242" />

### Mobile
<img width="552" height="750" alt="image" src="https://github.com/user-attachments/assets/5cb9321c-8cdb-430b-ab56-789c108b464b" />
<img width="437" height="730" alt="image" src="https://github.com/user-attachments/assets/3c4f5571-c776-4522-bb74-0d1a6413c42d" />
<img width="483" height="736" alt="image" src="https://github.com/user-attachments/assets/35794e4f-c008-420a-b85c-265c1acb30a8" />
<img width="470" height="747" alt="image" src="https://github.com/user-attachments/assets/b4fc7c17-0725-4c9d-9238-67760671c383" />
<img width="487" height="762" alt="image" src="https://github.com/user-attachments/assets/c6926720-7410-42bf-95ec-2170ea1809e6" />
<img width="429" height="766" alt="image" src="https://github.com/user-attachments/assets/a3ace215-b29e-487c-bc09-1d322a40fba4" />
<img width="479" height="743" alt="image" src="https://github.com/user-attachments/assets/424a3ee3-9b99-45a9-b071-3d9792b6c25d" />

## Verification boundaries

On 2026-12-13 this feature branch passed 121 automated tests and a production build. The initial bundle was 573.06 kB, exceeding its 500 kB warning budget by 73.06 kB. The search and 404 pages were inspected in a running browser at desktop and phone widths; a product-title search reached its detail page. Automated tests use simulated HTTP responses and do not prove that SQL `007`/`008`, wishlist/cart persistence, RLS or cross-account isolation have been verified live. Full Storage mapping and all-page visual screenshots also remain open. Use the live checks in [supabase/README.md](supabase/README.md) and the manual checklist in [docs/ui-spec.md](docs/ui-spec.md) before claiming end-to-end readiness.
