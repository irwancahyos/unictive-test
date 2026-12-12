# ShopEase UI specification

Status: describes the **current implementation** as of 2026-12-13, not a promise of future commerce functionality. The supplied UI references informed the pages; validate final visual fidelity with desktop/mobile screenshots when those checks are performed.

## Foundation and layout

- Angular standalone pages and shared presentation components, styled with Tailwind CSS 4. Shared surfaces remain white with slate text and responsive layouts. Use the semantic color palette below rather than raw Tailwind color names in UI components.
- Shared header and footer surround the catalog. The sticky desktop header has navigation, a product-search button, a cart link to `/cart` and an account popover with the avatar beside the stacked “My account” label and signed-in email. Mobile closed order is ShopEase icon only, compact rounded search button, cart icon with total-unit badge, then hamburger; when the menu opens, search and cart hide, leaving icon and X above the navigation panel/backdrop and account/logout section. Logout asks for confirmation before clearing the app session.
- Product lists use two columns on mobile, three at medium widths, and four at large widths. Cards share image, API title/price, rating/count fallback and an accessible heart toggle. The heart and detail wishlist read the same account-owned saved state after the initial REST request; each change waits for a successful server response. A failed wishlist load is shown once above each product grid, not repeated on every card; save errors remain scoped to the affected product.
- Buttons, menus, validation messages and detail tabs expose keyboard focus and meaningful accessible labels. Reduced-motion preferences are honored for carousel motion and loading artwork animations.

## Color palette

The single source of truth is `src/styles.css` (`@theme`). Use the token's **role**, not the color it currently resembles: Tailwind generates utilities such as `bg-primary`, `text-error`, `border-line`, `accent-primary`, and `focus-visible:outline-primary`. State variants compose normally, for example `hover:bg-primary-hover`. The underlying values reference Tailwind's existing colors, so this naming change does not change the UI's colors. Update a token there to change its use across pages; don't repeat raw `blue-*`, `red-*`, or hex colors in templates. These are color utilities, **not** reusable button components—layout, spacing, and behavior remain the component's responsibility.

| Role | Token(s) | Current value / purpose |
| --- | --- | --- |
| Primary | `primary`, `primary-hover`, `primary-focus`, `primary-soft`, `primary-ring` | Blue 600 / 700 / 500 / 50 / 100; actions, hover, field focus, subtle backgrounds and rings |
| Secondary | `secondary` | Slate 700; secondary text/actions |
| Error / destructive | `error`, `error-strong`, `error-soft` | Red 600 / 700 / 50; errors, remove/logout, hover and subtle backgrounds |
| Success | `success` | Green 700; success or availability labels |
| Rating | `rating`, `rating-strong` | Amber 400 / 600; star icons and rating text |
| Page / surface | `canvas`, `surface`, `surface-soft`, `surface-muted`, `surface-strong`, `promo-surface`, `overlay`, `on-color` | `#f8fafd` canvas; white surface/on-color; slate 50 / 100 / 200 backgrounds; `#d2e0f1` promotional banner; slate 950 overlay |
| Content | `content-deep`, `content`, `content-prominent`, `content-muted`, `content-subtle`, `content-disabled`, `content-faint` | Slate 950 / 900 / 800 / 600 / 500 / 400 / 300; text and icon hierarchy |
| Lines | `line-soft`, `line`, `line-strong` | Slate 100 / 200 / 300; borders and dividers |

Example: a primary button can use `bg-primary text-on-color hover:bg-primary-hover focus-visible:outline-primary`; a destructive button can use `bg-error text-on-color hover:bg-error-strong`; an error message can use `text-error-strong`. For a new color role, define a named `--color-…` token in `src/styles.css` first, then use its generated Tailwind utilities. The Add to Cart flight uses the same runtime CSS variables (`var(--color-primary)` etc.) because it creates an element programmatically.

## Login

The email/password form uses reactive validation and displays readable required/invalid-input and request-error messages. Its submission state prevents duplicate requests. **Remember me** selects local storage rather than tab storage. Google login, sign-up and password recovery are not active features. A successful login opens `/home`; unauthenticated catalog routes redirect to `/login`.

## Home and catalog

- The home page contains **one** promotional carousel implemented with **Swiper Element**. Three local PNG banners in `public/image/` provide the banner art; they are not product API responses. Slides move horizontally, loop, and auto-advance every five seconds with a one-second transition unless reduced motion is preferred. Desktop arrows, indicator buttons and mobile swipe gestures control the slides; the Shop Now link goes to the product section.
- Below the carousel, **Featured Products** shows API rows whose `featured` property is true. **View All** and Products navigation open protected `/product`, which shows every returned API product, including nonfeatured rows.
- Lists show an image-only loading status while fetching, with an accessible status label; failures offer retry, and an empty result has a clear message. Each API product image shows `shopease-loading.webp` until its own image loads, then falls back to “Image unavailable” if loading fails. Banners are independent of product-image loading.

## Search

Desktop search icon and mobile rounded search button open the same centered modal overlay, sized to the phone viewport with scrollable results. It loads the authenticated products REST list on opening and filters product titles case-insensitively as the user types; opening with an empty query lists available products. Each result links directly to `/products/:id`. The overlay shows loading, request-error/retry, no-products and no-match states; Escape, the close button and backdrop dismiss it. This is a small-catalog client-side search, not a server-side index or a category/description search.

## Product detail

The protected `/products/:id` route fetches a numeric ID from REST directly, rather than depending on home-page state. Invalid IDs, missing products, request errors and loading have separate states. On desktop the thumbnail rail/main photo sit beside product information; on small screens the areas stack. Title, price, description, rating/count, specifications and read-only demo reviews are based on API fields; absent values have explicit fallbacks. Description, Specifications and Reviews are keyboard-accessible tabs.

The initial photo uses `products.image_url`. When media is returned by `product_variant_images`, the gallery groups photos by `color_key`: the original option includes the primary image and uploaded original views, while alternative colors use their actual uploaded images. A color change switches the photo gallery, not price or inventory. Thumbnail selection changes the main photo. If media is empty or unavailable, keep the primary image and show no fabricated color choices. Main, thumbnail and color images each display their own loading/failure state.

Quantity is limited to 1–99; Add to Cart saves the selected amount to `cart_items` and shows pending/success/error feedback. The protected `/cart` page shows each owned product in its own separate card (no shared enclosing card), quantity controls, remove, and a separate subtotal summary. Its empty state is borderless on the page background, displays `shopease-empty-cart.png`, and colors “is empty” blue beside dark “Your cart”; loading/error/retry states are distinct. A zero-unit cart does not show a “0 items” label; loading uses centered `shopease-loading.webp` artwork with reduced-motion support. Checkout is unavailable. The header cart icons navigate to this page rather than opening a drawer; their compact unit-count badge overlaps the cart glyph. After the server confirms Add to Cart on detail, a small product thumbnail (or bag glyph when no image exists) contracts and arcs toward the visible header cart icon. This decorative flight is skipped for reduced-motion preferences and failed writes. The cart page's enabled Remove action uses a pointer cursor. The wishlist button reflects the same account-owned state as card hearts across navigation/reload (after SQL `007` is applied). Both controls are disabled while loading or saving; a failed load offers retry and a failed save leaves the prior confirmed state with an error. Color choices describe photos, **not purchasable variants**.

## Not found

An unmatched URL displays the supplied `shopease-404-3d.png` artwork on a centered, borderless page with a brief explanation and a **Back to Home** link. The page is public; `/home` remains protected, so following the link while signed out redirects to login.

## Manual acceptance checks

These are final acceptance checks, **not claims that every item has passed**. The search and 404 layouts were inspected at desktop and phone width; the remaining items require separate evidence:

1. On desktop and phone widths, inspect login, carousel, navigation, product grid, detail, long text, image loading and keyboard focus; capture screenshots for the main README.
2. Try valid/invalid sign-in, direct navigation to protected pages while signed out, logout confirmation/cancellation, and access after logout/expiry.
3. Confirm banner arrows/indicators, swipe, auto-advance/loop and reduced-motion behavior in a real browser; DOM tests cannot establish animation quality.
4. Confirm featured/all-product counts, product IDs, review and variant image mapping against live authenticated REST responses; confirm missing/error/empty behavior without inventing catalog data.
5. Apply SQL `007`, save/remove a product from card and detail, reload, switch routes, retry a failed save/load, and verify both controls remain in sync. Apply SQL `008`, add/edit/remove cart lines, reload and verify account isolation. Test sticky scroll, header ordering at phone width, menu-open hiding, keyboard/cart page and empty/error states. On desktop and phone, search for a product title, follow a result to detail and check loading, no-match and retry behavior. Verify anonymous denial, forbidden catalog writes and wishlist/cart cross-account isolation against RLS separately using `supabase/README.md`; do not expose tokens or credentials in reports.
