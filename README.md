# ShopEase — product catalog assessment

ShopEase is a responsive Angular product catalog built for the Unictive hiring assessment. Sign in with an email and password, browse featured and all products, inspect product details and photos, and sign out. Catalog data comes from Supabase REST APIs; promotional banners are local assets. The separate 1–30 TypeScript looping exercise is **not** part of this website.

This is a catalog demo, not a checkout app. Add to Cart is disabled; card favorites and the detail wishlist are temporary UI state and are not saved. Reviews are read-only demo data. Search, category/about pages, Google sign-in, sign-up, and password recovery are not implemented. See [feature status](docs/feature-status.md) for the complete supported/unsupported list and [data structure](docs/data-structure.md) for the schema and relationships.

## Technology

- Angular 22 (standalone components, router, reactive forms, signals, `HttpClient`)
- Tailwind CSS 4 and Swiper Element for the promotional carousel
- Supabase Auth email/password REST endpoint, PostgREST tables (`public.products`, `public.product_reviews`, `public.product_variant_images`), and Storage; **no Supabase JavaScript SDK**
- Vitest/Angular TestBed for automated tests

## Run locally

1. Install Node.js compatible with the installed Angular 22 toolchain and npm. Clone or download **this existing repository**, then run `npm ci` from its root to install the dependencies in `package-lock.json`, including the project's local Angular CLI. Do **not** run `ng new`: that creates a different project. A global Angular CLI installation is not required.
2. Set up a Supabase project, an email/password demo user, the SQL scripts and image assets as described in [supabase/README.md](supabase/README.md). Run the SQL scripts in order after reviewing them; the image-link scripts require files already uploaded to the public `unictive` Storage bucket. Do not assume the live database has been configured solely because the repository contains SQL files.
3. Check `src/app/core/supabase.config.ts` for the correct project URL and **publishable** browser key for your project. Never put a secret/service-role key, account password, or user token in the frontend or Git. If you change this file for your own project, review its diff before sharing or committing.
4. Run `npm start` and open <http://localhost:4200/>. The `start` script invokes the local CLI's `ng serve` (`ng s` is its shorthand); you don't need to install or invoke `ng` globally. Sign in with the demo account you configured in Supabase; no credentials are shipped in this repository.

Useful commands from the project root: `npm test -- --watch=false` runs tests once; `npm run build` produces a production build in `dist/`. The app has no configured end-to-end test runner; the default Angular README's `ng e2e` instructions do not apply.

The login session lives in tab storage by default or local storage when **Remember me** is selected. It expires with the access token; automatic token refresh is not implemented. Route guards do not replace Supabase Row Level Security (RLS).

## Routes

| Route | Purpose |
| --- | --- |
| `/login` | Email/password login |
| `/home` | Promotional carousel and featured API products; sign-in required |
| `/product` | All API products; sign-in required |
| `/products/:id` | Product detail and gallery; sign-in required |

## Documentation map

- [Feature status](docs/feature-status.md): what works now, what is deliberately unavailable, and what still needs live verification.
- [Data structure](docs/data-structure.md): Supabase tables, relationships, Storage paths, RLS, and the frontend's REST data flow.
- [UI specification](docs/ui-spec.md): current layouts, components, interaction behavior, accessibility, and deliberate feature limits.
- [Development tasks](docs/development-tasks.md): major work packages, estimates, dependencies, and acceptance criteria.
- [Task breakdown](docs/development-task-breakdown.md): smaller implementation and verification steps.
- [Branching strategy](docs/branching-strategy.md): proposed Git workflow when branch/commit/PR work is authorized.
- [Supabase setup](supabase/README.md): SQL order, Storage assets, API setup and live verification checklist.
- [`CLAUDE.md`](CLAUDE.md): operating instructions for AI assistants, not the source of truth for human-facing feature documentation.

## Screenshots

Add screenshots of the running application here when available. These are **slots**, not a claim that visual checks have already been completed. Keep credentials, user emails, browser tokens, and other private information out of screenshots before sharing them.

### Desktop

<!-- Add desktop login, home, all-products and product-detail screenshots here. Example: ![Desktop home](docs/images/desktop-home.png) -->

### Mobile

<!-- Add mobile login, home, navigation and product-detail screenshots here. Example: ![Mobile home](docs/images/mobile-home.png) -->

## Verification boundaries

Automated tests use simulated HTTP responses. Passing tests/build do not prove that live Supabase SQL, RLS, Storage mapping, or visual layout in a browser have been verified. Use the live checks in [supabase/README.md](supabase/README.md) and the manual checklist in [docs/ui-spec.md](docs/ui-spec.md) before claiming full end-to-end readiness.
