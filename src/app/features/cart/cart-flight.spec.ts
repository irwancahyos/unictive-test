import { afterEach, describe, expect, it, vi } from 'vitest';

const originalAnimate = HTMLElement.prototype.animate;
import { flyToCart } from './cart-flight';

describe('flyToCart', () => {
  afterEach(() => { document.body.innerHTML = ''; HTMLElement.prototype.animate = originalAnimate; vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  function layout() {
    const source = document.createElement('div');
    source.getBoundingClientRect = () => ({ left: 120, top: 390, width: 240, height: 240, right: 360, bottom: 630, x: 120, y: 390, toJSON: () => ({}) });
    const cart = document.createElement('a');
    cart.setAttribute('data-cart-target', '');
    cart.getBoundingClientRect = () => ({ left: 920, top: 20, width: 44, height: 44, right: 964, bottom: 64, x: 920, y: 20, toJSON: () => ({}) });
    cart.getClientRects = () => ({ length: 1 }) as DOMRectList;
    document.body.append(source, cart);
    return source;
  }

  it('flies a decorative thumbnail in an arc to the cart and cleans up on finish', () => {
    const source = layout();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    let finish: (() => void) | null = null;
    const animate = vi.fn((frames: Keyframe[] | PropertyIndexedKeyframes | null, options?: number | KeyframeAnimationOptions) => {
      expect(options).toMatchObject({ duration: expect.any(Number) });
      const keyframes = frames as Keyframe[];
      expect(keyframes.length).toBeGreaterThan(2);
      expect(String(keyframes.at(-1)?.['transform'])).toContain('translate');
      expect(String(keyframes.at(-1)?.['transform'])).toContain('scale');
      const animation = { onfinish: null, oncancel: null } as unknown as Animation;
      finish = () => animation.onfinish?.(new Event('finish') as AnimationPlaybackEvent);
      return animation;
    });
    HTMLElement.prototype.animate = animate;
    flyToCart(source, 'https://example.com/bag.webp');
    const flight = document.querySelector('[data-cart-flight]')!;
    expect(flight.getAttribute('aria-hidden')).toBe('true');
    expect((flight as HTMLElement).style.color).toBe('var(--color-primary)');
    expect((flight as HTMLElement).style.background).toBe('var(--color-surface)');
    expect((flight as HTMLElement).style.border).toBe('2px solid var(--color-primary-ring)');
    expect(flight.querySelector('img')?.getAttribute('src')).toBe('https://example.com/bag.webp');
    expect(animate).toHaveBeenCalledOnce();
    finish!();
    expect(document.querySelector('[data-cart-flight]')).toBeNull();
  });

  it('uses a bag glyph without product art, and skips animation for reduced motion or missing cart', () => {
    const source = layout();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    flyToCart(source, null);
    expect(document.querySelector('[data-cart-flight]')).toBeNull();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const animation = { onfinish: null, oncancel: null } as unknown as Animation;
    const animate = vi.fn(() => animation);
    HTMLElement.prototype.animate = animate;
    flyToCart(source, null);
    expect(document.querySelector('[data-cart-flight] img')).toBeNull();
    expect(document.querySelector('[data-cart-flight] svg')).not.toBeNull();
    animation.oncancel?.(new Event('cancel') as AnimationPlaybackEvent);
    expect(document.querySelector('[data-cart-flight]')).toBeNull();
    document.querySelector('[data-cart-target]')!.remove();
    flyToCart(source, null);
    expect(animate).toHaveBeenCalledOnce();
  });
});
