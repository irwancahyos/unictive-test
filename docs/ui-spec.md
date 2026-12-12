# ShopEase UI specification

Status: describes the **current implementation** as of 2026-12-12, not a promise of future commerce functionality. The supplied UI references informed the pages; validate final visual fidelity with desktop/mobile screenshots when those checks are performed.

## Foundation and layout

- Angular standalone pages and shared presentation components, styled with Tailwind CSS 4. White surfaces, slate text, blue primary actions and focus indicators, and responsive layouts.
- Shared header and footer surround the catalog. The desktop header has navigation and an account popover with the avatar beside the stacked “My account” label and signed-in email. On mobile, a hamburger opens a panel beneath the header with a backdrop and an account/logout section. Logout asks for confirmation before clearing the app session.
- Product lists use two columns on mobile, three at medium widths, and four at large widths. Cards share image, API title/price, rating/count fallback and an accessible heart toggle. The heart changes local visual state only; it does not save favorites.
- Buttons, menus, validation messages and detail tabs expose keyboard focus and meaningful accessible labels. Reduced-motion preferences are honored for carousel motion and loading artwork animations.

## Login

The email/password form uses reactive validation and displays readable required/invalid-input and request-error messages. Its submission state prevents duplicate requests. **Remember me** selects local storage rather than tab storage. Google login, sign-up and password recovery are not active features. A successful login opens `/home`; unauthenticated catalog routes redirect to `/login`.

## Home and catalog

- The home page contains **one** promotional carousel implemented with **Swiper Element**. Three local PNG banners in `public/image/` provide the banner art; they are not product API responses. Slides move horizontally, loop, and auto-advance every five seconds with a one-second transition unless reduced motion is preferred. Desktop arrows, indicator buttons and mobile swipe gestures control the slides; the Shop Now link goes to the product section.
- Below the carousel, **Featured Products** shows API rows whose `featured` property is true. **View All** and Products navigation open protected `/product`, which shows every returned API product, including nonfeatured rows.
- Lists show an image-only loading status while fetching, with an accessible status label; failures offer retry, and an empty result has a clear message. Each API product image shows `shopease-loading.webp` until its own image loads, then falls back to “Image unavailable” if loading fails. Banners are independent of product-image loading.

## Product detail

The protected `/products/:id` route fetches a numeric ID from REST directly, rather than depending on home-page state. Invalid IDs, missing products, request errors and loading have separate states. On desktop the thumbnail rail/main photo sit beside product information; on small screens the areas stack. Title, price, description, rating/count, specifications and read-only demo reviews are based on API fields; absent values have explicit fallbacks. Description, Specifications and Reviews are keyboard-accessible tabs.

The initial photo uses `products.image_url`. When media is returned by `product_variant_images`, the gallery groups photos by `color_key`: the original option includes the primary image and uploaded original views, while alternative colors use their actual uploaded images. A color change switches the photo gallery, not price or inventory. Thumbnail selection changes the main photo. If media is empty or unavailable, keep the primary image and show no fabricated color choices. Main, thumbnail and color images each display their own loading/failure state.

Quantity is local state limited to 1–99. Add to Cart is deliberately disabled: no cart/checkout backend exists. The wishlist button changes temporary local state and resets on another product; it does not persist. Color choices describe photos, **not purchasable variants**.

## Manual acceptance checks

These are checks to perform, **not claims that they have already passed**:

1. On desktop and phone widths, inspect login, carousel, navigation, product grid, detail, long text, image loading and keyboard focus; capture screenshots for the main README.
2. Try valid/invalid sign-in, direct navigation to protected pages while signed out, logout confirmation/cancellation, and access after logout/expiry.
3. Confirm banner arrows/indicators, swipe, auto-advance/loop and reduced-motion behavior in a real browser; DOM tests cannot establish animation quality.
4. Confirm featured/all-product counts, product IDs, review and variant image mapping against live authenticated REST responses; confirm missing/error/empty behavior without inventing catalog data.
5. Verify anonymous reads and forbidden writes against RLS separately using the checklist in `supabase/README.md`; do not expose tokens or credentials in reports.
