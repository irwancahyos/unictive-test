# Development tasks — ShopEase

Major work packages for the hiring assessment, updated 2026-12-13. Estimates are rough **working hours**, not elapsed time or a claim of time actually spent. The total includes the initial catalog scope; later gallery/media expansion is listed separately. The catalog implementation has been committed and pushed on `feat/shopease-catalog`, but live Supabase and final visual verification are not complete. See [task breakdown](development-task-breakdown.md) for smaller steps and [branching strategy](branching-strategy.md) for future Git work.

| ID | Work package | Estimate | Depends on | Current state |
| --- | --- | ---: | --- | --- |
| UNI-01 | App foundation: Angular feature boundaries, routes, Tailwind, Supabase products schema/RLS and HTTP configuration | 3–5 h | Supabase project | Code and SQL prepared; live RLS needs independent final verification |
| UNI-02 | Login: form validation, REST Auth, session/guard, logout and tests | 6–10 h | UNI-01 | Implemented; live end-to-end recheck pending |
| UNI-03 | Home/catalog: Swiper promo slider, API products, reusable cards, featured/all-products pages and states | 4–7 h | UNI-01, UNI-02 | Implemented; browser visual and live API recheck pending |
| UNI-04 | Detail: direct API fetch by ID, tabs, ratings/reviews/specifications and invalid/missing/error states | 3–5 h | UNI-03 | Implemented; live data recheck pending |
| UNI-05 | Responsive polish, accessibility and comparison with supplied UI references | 3–6 h | UNI-02–04 | Code iterated; final desktop/mobile visual evidence pending |
| UNI-06 | Tests, production build, live/manual checklist, screenshots and run documentation | 2–4 h | UNI-01–05 | Current uncommitted tree: 121 tests and build pass (bundle-budget warning); final end-to-end checks and screenshots pending |

**Original baseline estimate: 21–37 h.** Later scope additions—15 demo products/reviews, image linking, an all-products page, gallery/color media and additional polish—change the actual effort; do not treat the baseline as an estimate for the expanded scope.

| ID | Added scope | Additional estimate | Acceptance |
| --- | --- | ---: | --- |
| UNI-07 | Demo catalog and image/media integration | 4–8 h | SQL `002`–`006` can be reviewed/applied in order; product/media rows and authenticated SELECT plus anonymous/forbidden writes verified live; image URLs display in browser |
| UNI-08 | Catalog/detail interactions and UI refinement | 3–6 h | All-products route, real gallery colors/views and local quantity match documented behavior; desktop/mobile/manual checks recorded |
| UNI-09 | Account-scoped persistent wishlist | 3–5 h | Code and tests implemented; SQL `007`, live persistence and account isolation still require verification |
| UNI-10 | Account cart and sticky responsive header | 4–7 h | Code and tests implemented, including empty/loading artwork, badge and confirmed-add flight; SQL `008`, live RLS/persistence and full visual checks pending |
| UNI-11 | Product search overlay | 2–4 h | Code and tests implemented; title search uses fetched API rows and links to detail; desktop/phone browser appearance and a live read checked, full edge-state visual checks pending |
| UNI-12 | Custom unmatched-route page | 1–2 h | Public wildcard page, 404 artwork and guarded Back to Home link implemented; desktop/phone browser appearance and signed-out redirect checked |

**Planning total including added scope through UNI-12: 38–69 h**, not a time log. Re-estimate if API behavior or final design changes.

## Completion criteria

- **UNI-01–02:** Only publishable browser configuration is used; login success/failure and validation work; protected routes reject anonymous navigation; logout clears the app session. Confirm RLS separately, not by route guards alone.
- **UNI-03:** Exactly one three-banner Swiper carousel; home shows only API `featured` products; `/product` lists all API rows; cards navigate to `/products/:id`; loading, retry/error and empty states work.
- **UNI-04:** Direct numeric detail URLs fetch the row and associated review data; invalid/missing/error cases are distinct; tabs and rating fallback are usable via keyboard.
- **UNI-05–06:** Review phone/desktop layouts and accessible controls in a real browser; run tests and build and record actual results/warnings; add user-supplied screenshots rather than placeholder images presented as real.
- **UNI-07–08:** Uploaded primary and color/view media map to the correct demo products; product cards retain `products.image_url`, gallery changes only actual photos, fallback never invents variants. **UNI-09:** Save state is shared by card/detail, survives reload with SQL `007`, and RLS restricts each user to their own rows; live checks remain pending. **UNI-10:** Cart quantities persist per authenticated account after SQL `008`, badge sums units, `/cart` can edit/remove, mobile header follows approved order and remains visible on scroll; live RLS and full browser checks remain pending. **UNI-11:** Search opens from desktop and phone, filters fetched product titles, and links directly to detail; loading, empty, retry and keyboard dismissal are covered by simulated-HTTP tests. **UNI-12:** An unmatched URL shows the supplied 404 art with a Back to Home link; signed-out navigation through that link goes to login.

## Separate exercise

The 1–30 TypeScript looping exercise is separate from the website and estimates. Work on it only if requested; it is not a route or product feature.
