import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { supabaseConfig } from '../../core/supabase.config';
import { HomePage } from './home-page';
import { Product } from './product.model';
import type { SwiperContainer } from 'swiper/element';

const watch: Product = { id: 1, title: 'Minimalist Watch', description: 'A classic watch', price: 59.99, category: 'Accessories', image_url: 'https://example.com/watch.png', featured: true, created_at: '2026-12-11T00:00:00Z' };
const backpack: Product = { id: 2, title: 'Urban Backpack', description: 'Carry the essentials', price: 79.99, category: 'Bags', image_url: null, featured: true, created_at: '2026-12-11T00:00:00Z' };
const shoes: Product = { id: 3, title: 'White Sneakers', description: 'Everyday shoes', price: 68.99, category: 'Footwear', image_url: null, featured: false, created_at: '2026-12-11T00:00:00Z' };

describe('HomePage', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [HomePage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(AuthService).login('demo@example.com', 'password', false).subscribe();
    http.expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({ access_token: 'access', refresh_token: 'refresh', expires_in: 3600 });
  });

  afterEach(() => {
    http.match((req) => req.url.endsWith('/product_wishlist') && req.method === 'GET').forEach((request) => request.flush([]));
    http.verify();
    TestBed.inject(AuthService).logout();
  });

  function load() {
    const fixture = TestBed.createComponent(HomePage);
    fixture.detectChanges();
    const request = http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*`);
    expect(request.request.headers.get('Authorization')).toBe('Bearer access');
    return { fixture, request, root: fixture.nativeElement as HTMLElement };
  }

  // jsdom does not lay out custom-element slides; drive the public Swiper boundary
  // and leave transform, swipe, and autoplay timing to the browser integration check.
  function attachCarousel(root: HTMLElement) {
    const element = root.querySelector('swiper-container') as SwiperContainer;
    let index = 0;
    const change = (next: number) => {
      index = (next + 3) % 3;
      element.dispatchEvent(new CustomEvent('swiperslidechange', { detail: [{ realIndex: index }] }));
    };
    element.swiper = {
      slideNext: () => change(index + 1),
      slidePrev: () => change(index - 1),
      slideToLoop: (next: number) => change(next),
      destroy: () => undefined,
    } as unknown as SwiperContainer['swiper'];
    return element;
  }

  it('shows the first promotional image and loading products independently', () => {
    const { root } = load();
    expect(root.querySelector('[aria-label="Promotional banners"] [data-slide][aria-hidden="false"] img')?.getAttribute('src')).toBe('/image/banner-transparant-bag.png');
    expect(root.querySelectorAll('[aria-label="Promotional banners"] [aria-label^="Go to slide"]')).toHaveLength(3);
    expect(root.textContent).not.toContain('Loading products');
    expect(root.querySelector('[role="status"][aria-label="Loading products"] img[src="/image/shopease-loading.webp"]')).not.toBeNull();
  });

  it('shows the supplied collection copy alongside the bag banner', () => {
    const { root } = load();
    const bag = root.querySelector('swiper-slide[data-slide="0"]')!;
    expect(bag.querySelector('img')?.getAttribute('src')).toBe('/image/banner-transparant-bag.png');
    expect(bag.querySelector('p')?.textContent).toBe('New Collection 2024');
    expect(bag.querySelector('h1')?.textContent).toBe('Discover Style That Inspires');
    expect(bag.querySelectorAll('p')[1]?.textContent).toBe('Browse our latest collection of premium products crafted for you.');
  });

  it('uses the requested solid RGB(210, 224, 241) banner background without an overlay', () => {
    const { root } = load();
    const banner = root.querySelector('[aria-label="Promotional banners"]')!;
    expect(banner.classList.contains('bg-promo-surface')).toBe(true);
    expect(banner.querySelector('[class*="radial-gradient"]')).toBeNull();
  });

  it('updates the active banner and indicators when navigation reaches another slide', () => {
    const { fixture, request, root } = load();
    request.flush([watch, backpack, shoes]);
    fixture.detectChanges();
    const card = root.querySelector('app-product-card')!;
    expect(card.querySelector('app-loading-image [data-image-loader]')).not.toBeNull();
    const photo = card.querySelector<HTMLImageElement>('img[alt="Minimalist Watch"]')!;
    expect(photo.getAttribute('loading')).toBe('lazy');
    photo.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(card.textContent).toContain('Image unavailable');
    expect(card.querySelector('[data-image-loader]')).toBeNull();
    const banner = root.querySelector('section[aria-label="Promotional banners"]')!;
    attachCarousel(root);
    const activeImage = () => banner.querySelector('swiper-slide[aria-hidden="false"] img')?.getAttribute('src');
    (banner.querySelector('[aria-label="Next slide"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(activeImage()).toBe('/image/headphone-speaker-earbud.png');
    expect(banner.querySelector('[aria-label="Go to slide 2"]')?.getAttribute('aria-current')).toBe('true');
    (banner.querySelector('[aria-label="Next slide"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(activeImage()).toBe('/image/tumbler-notebook-kacamata.png');
    (banner.querySelector('[aria-label="Next slide"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(activeImage()).toBe('/image/banner-transparant-bag.png');
    (banner.querySelector('[aria-label="Go to slide 3"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(activeImage()).toBe('/image/tumbler-notebook-kacamata.png');
  });

  it('keeps inactive promotional links out of keyboard navigation', () => {
    const { fixture, request, root } = load();
    request.flush([watch]);
    fixture.detectChanges();
    attachCarousel(root);
    (root.querySelector('[aria-label="Go to slide 3"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    const slides = [...root.querySelectorAll('swiper-slide')];
    expect(slides.map((slide) => slide.hasAttribute('inert'))).toEqual([true, true, false]);
  });

  it('renders three promotional panels in a horizontal swiper instead of fading layered panels', () => {
    const { fixture, request, root } = load();
    request.flush([watch]);
    fixture.detectChanges();
    const banner = root.querySelector('[aria-label="Promotional banners"]')!;
    const carousel = banner.querySelector('swiper-container');
    expect(carousel).not.toBeNull();
    expect(carousel?.querySelectorAll('swiper-slide')).toHaveLength(3);
    expect(carousel?.querySelectorAll('img')).toHaveLength(3);
    expect(banner.querySelector('[class*="transition-opacity"]')).toBeNull();
    const previous = banner.querySelector('[aria-label="Previous slide"]')!;
    const next = banner.querySelector('[aria-label="Next slide"]')!;
    expect(previous.classList.contains('top-1/2')).toBe(true);
    expect(next.classList.contains('top-1/2')).toBe(true);
    expect(previous.classList.contains('-translate-y-1/2')).toBe(true);
    expect(next.classList.contains('-translate-y-1/2')).toBe(true);
  });

  it('sets mobile arrows hidden while retaining desktop arrow controls', () => {
    const { root } = load();
    for (const label of ['Previous slide', 'Next slide']) {
      const button = root.querySelector(`button[aria-label="${label}"]`)!;
      expect(button.classList.contains('hidden')).toBe(true);
      expect(button.classList.contains('md:flex')).toBe(true);
    }
  });

  it('puts each mobile call to action after its image and centers it without duplicating links', () => {
    const { root } = load();
    for (const slide of root.querySelectorAll('swiper-slide')) {
      const image = slide.querySelector('img')!;
      const link = slide.querySelector('a[href="#products"]')!;
      expect(slide.querySelectorAll('a[href="#products"]')).toHaveLength(1);
      expect(image.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(link.classList.contains('mx-auto')).toBe(true);
      expect(link.classList.contains('md:mx-0')).toBe(true);
    }
  });

  it('gives the mobile call to action extra space below the image without changing desktop spacing', () => {
    const { root } = load();
    for (const link of root.querySelectorAll('swiper-slide a[href="#products"]')) {
      expect(link.classList.contains('mt-6')).toBe(true);
      expect(link.classList.contains('md:mt-7')).toBe(true);
    }
  });

  it('shows only featured API products in the grid and does not invent ratings', () => {
    const { fixture, request, root } = load();
    request.flush([watch, backpack, shoes]);
    fixture.detectChanges();
    const grid = root.querySelector('[aria-label="Products"]')!;
    expect(grid.querySelector('h2')?.textContent).toBe('Featured Products');
    expect(grid.querySelectorAll('article')).toHaveLength(2);
    expect(grid.textContent).toContain('Minimalist Watch');
    expect(grid.textContent).not.toContain('White Sneakers');
    expect(grid.textContent).toContain('59.99');
    expect(grid.textContent).not.toContain('rating');
  });

  it('shows a single wishlist load error for the featured grid and retries once', () => {
    const { fixture, request, root } = load();
    request.flush([watch, backpack]);
    fixture.detectChanges();
    http.expectOne(`${supabaseConfig.url}/rest/v1/product_wishlist?select=product_id`)
      .flush({}, { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();
    const section = root.querySelector('[aria-label="Products"]')!;
    expect(section.querySelectorAll('article')).toHaveLength(2);
    expect(section.querySelectorAll('[aria-label="Retry loading wishlist"]')).toHaveLength(1);
    expect(section.querySelector('app-product-card [role="alert"]')).toBeNull();
    (section.querySelector('[aria-label="Retry loading wishlist"]') as HTMLButtonElement).click();
    http.expectOne(`${supabaseConfig.url}/rest/v1/product_wishlist?select=product_id`).flush([]);
    fixture.detectChanges();
    expect(section.querySelectorAll('[aria-label="Retry loading wishlist"]')).toHaveLength(0);
  });

  it('shows stars and only the API review count in parentheses on product cards', () => {
    const { fixture, request, root } = load();
    request.flush([{ ...watch, rating: 4.2, review_count: 11 }, { ...backpack, rating: 4, review_count: 1 }]);
    fixture.detectChanges();
    const cards = root.querySelectorAll('[aria-label="Products"] article');
    expect(cards[0].querySelector('a[href="/products/1"]')).not.toBeNull();
    const watchRating = cards[0].querySelector('app-product-rating')!;
    expect(watchRating.textContent).toContain('(11)');
    expect(watchRating.textContent).not.toContain('4.2');
    expect(watchRating.textContent).not.toContain('reviews');
    expect(watchRating.querySelector('[aria-label*="4.2 out of 5 stars from 11 reviews"]')).not.toBeNull();
    const backpackRating = cards[1].querySelector('app-product-rating')!;
    expect(backpackRating.textContent).toContain('(1)');
    expect(backpackRating.textContent).not.toContain('review');
  });

  it('shows every featured row, including owner products, and excludes unfeatured demo rows', () => {
    const { fixture, request, root } = load();
    const demoProducts = Array.from({ length: 15 }, (_, index) => ({
      ...watch, id: index + 10, featured: index < 14,
      title: `Demo product ${index + 1}`,
    }));
    request.flush([watch, ...demoProducts]);
    fixture.detectChanges();
    const section = root.querySelector('[aria-label="Products"]')!;
    expect(section.querySelectorAll('article')).toHaveLength(15);
    expect(section.textContent).toContain('Minimalist Watch');
    expect(section.textContent).toContain('Demo product 14');
    expect(section.textContent).not.toContain('Demo product 15');
  });

  it('links View All to the complete product catalog', () => {
    const { fixture, request, root } = load();
    request.flush([watch]);
    fixture.detectChanges();
    const link = root.querySelector<HTMLAnchorElement>('[aria-label="Products"] a[href="/product"]');
    expect(link?.textContent?.trim()).toBe('View All');
  });

  it('toggles the card heart without opening product detail', () => {
    const { fixture, request, root } = load();
    request.flush([watch]);
    fixture.detectChanges();
    http.expectOne(`${supabaseConfig.url}/rest/v1/product_wishlist?select=product_id`).flush([]);
    fixture.detectChanges();
    const heart = root.querySelector<HTMLButtonElement>('button[aria-label="Add Minimalist Watch to wishlist"]')!;
    expect(heart).not.toBeNull();
    expect(heart.getAttribute('aria-pressed')).toBe('false');
    heart.click();
    fixture.detectChanges();
    expect(heart.getAttribute('aria-pressed')).toBe('false');
    http.expectOne((req) => req.url.endsWith('/product_wishlist') && req.method === 'POST').flush(null);
    fixture.detectChanges();
    expect(heart.getAttribute('aria-pressed')).toBe('true');
    expect(heart.classList.contains('text-error')).toBe(true);
    expect(heart.getAttribute('aria-label')).toBe('Remove Minimalist Watch from wishlist');
    expect(heart.closest('a')).toBeNull();
    heart.click();
    http.expectOne((req) => req.url.endsWith('/product_wishlist') && req.method === 'DELETE').flush(null);
    fixture.detectChanges();
    expect(heart.getAttribute('aria-pressed')).toBe('false');
    expect(heart.classList.contains('text-error')).toBe(false);
  });

  it('spreads four equal-width product columns across the desktop content and adapts below desktop', () => {
    const { fixture, request, root } = load();
    request.flush([watch, backpack]);
    fixture.detectChanges();
    const grid = root.querySelector('[aria-label="Products"] app-product-card')?.parentElement!;
    expect(grid.classList.contains('grid-cols-2')).toBe(true);
    expect(grid.classList.contains('md:grid-cols-3')).toBe(true);
    expect(grid.classList.contains('lg:grid-cols-4')).toBe(true);
    expect(grid.className).not.toMatch(/max-w-/);
    expect(grid.querySelector('article > div > a > div')?.classList.contains('aspect-square')).toBe(true);
  });

  it('keeps the banner visible when the API returns no products', () => {
    const { fixture, request, root } = load();
    request.flush([]);
    fixture.detectChanges();
    expect(root.querySelector('[aria-label="Promotional banners"] [data-slide][aria-hidden="false"] img')).not.toBeNull();
    expect(root.textContent).toContain('No products available yet');
  });

  it('explains when there are products but none are featured', () => {
    const { fixture, request, root } = load();
    request.flush([shoes]);
    fixture.detectChanges();
    expect(root.querySelector('[aria-label="Promotional banners"] [data-slide][aria-hidden="false"] img')).not.toBeNull();
    expect(root.textContent).toContain('No featured products available yet');
    expect(root.querySelectorAll('[aria-label="Products"] article')).toHaveLength(0);
  });

  it('keeps the banner visible on API errors and retries the product list', () => {
    const { fixture, request, root } = load();
    request.flush({ message: 'unavailable' }, { status: 503, statusText: 'Service Unavailable' });
    fixture.detectChanges();
    expect(root.querySelector('[aria-label="Promotional banners"] [data-slide][aria-hidden="false"] img')).not.toBeNull();
    expect(root.textContent).toContain('Unable to load products');
    (root.querySelector('button[aria-label="Retry loading products"]') as HTMLButtonElement).click();
    http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*`).flush([watch]);
    fixture.detectChanges();
    expect(root.querySelector('[aria-label="Products"]')?.textContent).toContain('Minimalist Watch');
  });
});
