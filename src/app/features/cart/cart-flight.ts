const BAG_GLYPH = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l1 12H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg>';

/** Decorative confirmation only; cart ownership and quantities remain in CartService. */
export function flyToCart(source: HTMLElement | null, imageUrl: string | null): void {
  if (!source || typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const target = [...document.querySelectorAll<HTMLElement>('[data-cart-target]')]
    .find((element) => element.getClientRects().length && getComputedStyle(element).visibility !== 'hidden' && getComputedStyle(element).display !== 'none');
  if (!target) return;

  const from = source.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const x = to.left + to.width / 2 - from.left - from.width / 2;
  const y = to.top + to.height / 2 - from.top - from.height / 2;
  const flight = document.createElement('div');
  flight.dataset['cartFlight'] = '';
  flight.setAttribute('aria-hidden', 'true');
  Object.assign(flight.style, {
    position: 'fixed', left: `${from.left + from.width / 2 - 30}px`, top: `${from.top + from.height / 2 - 30}px`,
    width: '60px', height: '60px', borderRadius: '15px', overflow: 'hidden',
    background: 'var(--color-surface)', color: 'var(--color-primary)', border: '2px solid var(--color-primary-ring)',
    boxShadow: '0 12px 30px rgba(30,64,175,.22)', zIndex: '1000',
    display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none',
  });
  if (imageUrl) {
    const image = document.createElement('img');
    image.src = imageUrl;
    image.alt = '';
    Object.assign(image.style, { width: '100%', height: '100%', objectFit: 'cover' });
    image.onerror = () => { image.remove(); flight.insertAdjacentHTML('beforeend', BAG_GLYPH); };
    flight.append(image);
  } else {
    flight.insertAdjacentHTML('beforeend', BAG_GLYPH);
  }
  document.body.append(flight);
  if (typeof flight.animate !== 'function') { flight.remove(); return; }
  const animation = flight.animate([
    { transform: 'translate(0, 0) scale(1) rotate(0deg)', opacity: 1, offset: 0, easing: 'ease-out' },
    { transform: 'translate(0, -28px) scale(.76) rotate(-14deg)', opacity: 1, offset: .22, easing: 'ease-in-out' },
    { transform: `translate(${x * .58}px, ${y * .52 - 65}px) scale(.55) rotate(12deg)`, opacity: 1, offset: .62, easing: 'ease-in' },
    { transform: `translate(${x}px, ${y}px) scale(.18) rotate(0deg)`, opacity: .2, offset: 1 },
  ], { duration: 720, fill: 'forwards' });
  animation.onfinish = () => flight.remove();
  animation.oncancel = () => flight.remove();
}
