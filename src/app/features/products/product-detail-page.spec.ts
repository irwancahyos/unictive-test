import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { Component } from '@angular/core';
import { vi } from 'vitest';
import { AuthService } from '../auth/auth.service';
import { supabaseConfig } from '../../core/supabase.config';
import { WishlistService } from './wishlist.service';
import { CartService } from '../cart/cart.service';
import { routes } from '../../app.routes';

@Component({ imports: [RouterOutlet], template: '<router-outlet />' })
class TestHost {}

describe('ProductDetailPage', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [TestHost],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter(routes)],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    TestBed.inject(AuthService).logout();
  });

  function signIn(loadCart = true) {
    TestBed.inject(AuthService).login('demo@example.com', 'password', false).subscribe();
    http.expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'access', refresh_token: 'refresh', expires_in: 3600,
    });
    TestBed.inject(WishlistService).ensureLoaded();
    http.expectOne(`${supabaseConfig.url}/rest/v1/product_wishlist?select=product_id`).flush([]);
    TestBed.inject(CartService).ensureLoaded();
    if (loadCart) http.expectOne((req) => req.url.endsWith('/cart_items') && req.method === 'GET').flush([]);
  }

  function flushMedia(productId: number, images: object[] = []) {
    const request = http.expectOne((req) => req.url === `${supabaseConfig.url}/rest/v1/product_variant_images`
      && req.params.get('product_id') === `eq.${productId}`
      && req.params.get('order') === 'color_key.asc,view_key.asc');
    expect(request.request.headers.get('Authorization')).toBe('Bearer access');
    request.flush(images);
  }

  it('protects direct detail navigation and loads its product and demo reviews from REST', async () => {
    signIn();
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/products/7');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Loading product');
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="status"][aria-label="Loading product"] img[src="/image/shopease-loading.webp"]')).not.toBeNull();
    const productRequest = http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*&id=eq.7`);
    expect(productRequest.request.headers.get('Authorization')).toBe('Bearer access');
    productRequest.flush([{ id: 7, title: 'Urban Backpack', price: 79.99, description: 'Made for commuting.', image_url: null, rating: 4.5, review_count: 1, specifications: { Material: 'Canvas' } }]);
    const reviewRequest = http.expectOne(`${supabaseConfig.url}/rest/v1/product_reviews?select=*&product_id=eq.7&order=created_at.desc`);
    expect(reviewRequest.request.headers.get('Authorization')).toBe('Bearer access');
    reviewRequest.flush([{ id: 3, product_id: 7, author_name: 'Demo reviewer', rating: 4, comment: 'Sample review, not a customer testimonial.', demo_key: 'review-demo-backpack', created_at: '2026-12-11T00:00:00Z' }]);
    flushMedia(7);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('h1')?.textContent).toBe('Urban Backpack');
    expect(root.textContent).toContain('$79.99');
    const rating = root.querySelector('app-product-rating')!;
    expect(rating.querySelector('[aria-label*="4.5 out of 5 stars"]')).not.toBeNull();
    expect(rating.textContent).toContain('(1 review)');
    expect(rating.textContent).not.toContain('4.5');
    expect(root.querySelector('button[aria-label="Description"]')).not.toBeNull();
    root.querySelector<HTMLButtonElement>('button[aria-label="Specifications"]')!.click();
    fixture.detectChanges();
    expect(root.textContent).toContain('Canvas');
    const specifications = root.querySelector<HTMLButtonElement>('button[aria-label="Specifications"]')!;
    specifications.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();
    expect(root.querySelector('button[aria-label="Reviews"]')?.getAttribute('aria-selected')).toBe('true');
    expect(root.textContent).toContain('Demo reviewer');
    root.querySelector<HTMLButtonElement>('button[aria-label="Description"]')!.click();
    fixture.detectChanges();
    expect(root.textContent).toContain('Made for commuting.');
    root.querySelector<HTMLButtonElement>('button[aria-label="Reviews"]')!.click();
    fixture.detectChanges();
    expect(root.textContent).toContain('Demo reviewer');
    expect(root.textContent).toContain('Sample review, not a customer testimonial.');
  });

  it('loads real color images and lets the user switch colors and gallery angles', async () => {
    signIn();
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/products/7');
    http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*&id=eq.7`).flush([{
      id: 7, title: 'Urban Backpack', price: 79.99, description: 'Made for commuting.',
      image_url: 'https://example.com/backpack.webp', featured: true, category: 'Bags',
      created_at: '2026-12-11T00:00:00Z',
    }]);
    http.expectOne(`${supabaseConfig.url}/rest/v1/product_reviews?select=*&product_id=eq.7&order=created_at.desc`).flush([]);
    flushMedia(7, [
      { id: 1, product_id: 7, color_key: 'navy', view_key: 'back', image_url: 'https://example.com/navy-back.webp', storage_path: 'several-variant/backpack--navy--back.webp' },
      { id: 2, product_id: 7, color_key: 'navy', view_key: 'main', image_url: 'https://example.com/navy-main.webp', storage_path: 'several-variant/backpack--navy--main.webp' },
      { id: 3, product_id: 7, color_key: 'original', view_key: 'back', image_url: 'https://example.com/original-back.webp', storage_path: 'several-variant/backpack--original--back.webp' },
      { id: 4, product_id: 7, color_key: 'black', view_key: 'main', image_url: 'https://example.com/black-main.webp', storage_path: 'several-variant/backpack--black--main.webp' },
    ]);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const main = () => root.querySelector<HTMLImageElement>('[data-main-image] img:not([src="/image/shopease-loading.webp"])')?.getAttribute('src');
    expect(main()).toBe('https://example.com/backpack.webp');
    const swatches = root.querySelectorAll<HTMLButtonElement>('button[aria-label^="Select color"]');
    expect([...swatches].map((button) => button.getAttribute('aria-label'))).toEqual(['Select color Original', 'Select color Black', 'Select color Navy']);
    swatches[2].click();
    fixture.detectChanges();
    expect(main()).toBe('https://example.com/navy-main.webp');
    const thumbnails = root.querySelectorAll<HTMLButtonElement>('[aria-label^="Show image"]');
    expect(thumbnails).toHaveLength(2);
    expect(thumbnails[0].querySelector('app-loading-image [data-image-loader]')).not.toBeNull();
    thumbnails[0].querySelector<HTMLImageElement>('img[alt*="thumbnail"]')!.dispatchEvent(new Event('load'));
    fixture.detectChanges();
    expect(thumbnails[0].querySelector('app-loading-image [data-image-loader]')).toBeNull();
    expect(thumbnails[1].querySelector('app-loading-image [data-image-loader]')).not.toBeNull();
    thumbnails[1].click();
    fixture.detectChanges();
    expect(main()).toBe('https://example.com/navy-back.webp');
    expect(root.querySelector('[data-main-image] [data-image-loader]')).not.toBeNull();
    swatches[0].click();
    fixture.detectChanges();
    expect(main()).toBe('https://example.com/backpack.webp');
    expect(root.textContent).not.toContain('Color preview only');
  });

  it('keeps the primary photo without invented colors when media is empty or unavailable', async () => {
    signIn();
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/products/7');
    http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*&id=eq.7`).flush([{
      id: 7, title: 'Backpack', price: 79, image_url: 'https://example.com/backpack.webp',
    }]);
    http.expectOne(`${supabaseConfig.url}/rest/v1/product_reviews?select=*&product_id=eq.7&order=created_at.desc`).flush([]);
    flushMedia(7);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('[data-main-image] img:not([src="/image/shopease-loading.webp"])')?.getAttribute('src')).toBe('https://example.com/backpack.webp');
    expect(root.querySelectorAll('button[aria-label^="Select color"]')).toHaveLength(0);
    await TestBed.inject(Router).navigateByUrl('/products/8');
    http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*&id=eq.8`).flush([{
      id: 8, title: 'Watch', price: 59, image_url: 'https://example.com/watch.webp',
    }]);
    http.expectOne(`${supabaseConfig.url}/rest/v1/product_reviews?select=*&product_id=eq.8&order=created_at.desc`).flush([]);
    http.expectOne((request) => request.url.includes('product_variant_images') && request.params.get('product_id') === 'eq.8')
      .flush({ message: 'offline' }, { status: 503, statusText: 'Service Unavailable' });
    fixture.detectChanges();
    expect(root.querySelector('[data-main-image] img:not([src="/image/shopease-loading.webp"])')?.getAttribute('src')).toBe('https://example.com/watch.webp');
    expect(root.querySelectorAll('button[aria-label^="Select color"]')).toHaveLength(0);
  });

  it('ignores late media from the previous route and resets the selected image', async () => {
    signIn();
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/products/7');
    http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*&id=eq.7`).flush([{
      id: 7, title: 'Backpack', price: 79, image_url: 'https://example.com/backpack.webp',
    }]);
    http.expectOne(`${supabaseConfig.url}/rest/v1/product_reviews?select=*&product_id=eq.7&order=created_at.desc`).flush([]);
    const lateMedia = http.expectOne((req) => req.url.endsWith('/product_variant_images') && req.params.get('product_id') === 'eq.7');
    await TestBed.inject(Router).navigateByUrl('/products/8');
    http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*&id=eq.8`).flush([{
      id: 8, title: 'Watch', price: 59, image_url: 'https://example.com/watch.webp',
    }]);
    http.expectOne(`${supabaseConfig.url}/rest/v1/product_reviews?select=*&product_id=eq.8&order=created_at.desc`).flush([]);
    flushMedia(8, [{ id: 2, product_id: 8, color_key: 'silver', view_key: 'main', image_url: 'https://example.com/silver.webp' }]);
    lateMedia.flush([{ id: 1, product_id: 7, color_key: 'navy', view_key: 'main', image_url: 'https://example.com/navy.webp' }]);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('[data-main-image] img:not([src="/image/shopease-loading.webp"])')?.getAttribute('src')).toBe('https://example.com/watch.webp');
    expect([...root.querySelectorAll('button[aria-label^="Select color"]')].map((button) => button.getAttribute('aria-label')))
      .toEqual(['Select color Original', 'Select color Silver']);
  });

  it('keeps the primary photo and exposes the uploaded original main and back views', async () => {
    signIn();
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/products/7');
    http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*&id=eq.7`).flush([{
      id: 7, title: 'Backpack', price: 79, image_url: 'https://example.com/backpack.webp',
    }]);
    http.expectOne(`${supabaseConfig.url}/rest/v1/product_reviews?select=*&product_id=eq.7&order=created_at.desc`).flush([]);
    flushMedia(7, [
      { id: 1, product_id: 7, color_key: 'original', view_key: 'main', image_url: 'https://example.com/original-main.webp' },
      { id: 2, product_id: 7, color_key: 'original', view_key: 'back', image_url: 'https://example.com/original-back.webp' },
    ]);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelectorAll('button[aria-label^="Show image"]')).toHaveLength(3);
    expect(root.querySelector('[data-main-image] img:not([src="/image/shopease-loading.webp"])')?.getAttribute('src')).toBe('https://example.com/backpack.webp');
    root.querySelectorAll<HTMLButtonElement>('button[aria-label^="Show image"]')[1].click();
    fixture.detectChanges();
    expect(root.querySelector('[data-main-image] img:not([src="/image/shopease-loading.webp"])')?.getAttribute('src')).toBe('https://example.com/original-main.webp');
  });

  it('keeps the quantity within 1–99 and adds the selected quantity to the account cart', async () => {
    signIn(false);
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/products/7');
    http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*&id=eq.7`).flush([{
      id: 7, title: 'Urban Backpack', price: 79.99, description: 'Made for commuting.',
      image_url: null, featured: true, category: 'Bags', created_at: '2026-12-11T00:00:00Z',
    }]);
    http.expectOne(`${supabaseConfig.url}/rest/v1/product_reviews?select=*&product_id=eq.7&order=created_at.desc`).flush([]);
    flushMedia(7);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('[aria-label="Product images"] img')).toBeNull();
    const decrease = root.querySelector<HTMLButtonElement>('button[aria-label="Decrease quantity"]')!;
    const increase = root.querySelector<HTMLButtonElement>('button[aria-label="Increase quantity"]')!;
    const count = () => root.querySelector('[aria-label="Quantity"]')?.textContent?.trim();
    expect(count()).toBe('1');
    expect(decrease.disabled).toBe(true);
    const stepper = decrease.parentElement!;
    expect(stepper.classList.contains('divide-x')).toBe(true);
    expect(stepper.classList.contains('border-line')).toBe(true);
    expect(stepper.classList.contains('w-full')).toBe(true);
    expect(stepper.classList.contains('sm:w-auto')).toBe(true);
    expect(decrease.classList.contains('flex-1')).toBe(true);
    expect(increase.classList.contains('flex-1')).toBe(true);
    expect(stepper.querySelector('output')?.classList.contains('sm:min-w-12')).toBe(true);
    expect(stepper.querySelector('output')?.classList.contains('min-w-16')).toBe(false);
    increase.click();
    fixture.detectChanges();
    expect(count()).toBe('2');
    decrease.click();
    fixture.detectChanges();
    expect(count()).toBe('1');
    for (let i = 0; i < 105; i++) increase.click();
    fixture.detectChanges();
    expect(count()).toBe('99');
    expect(increase.disabled).toBe(true);
    expect(root.querySelector<HTMLButtonElement>('button[aria-label="Add to cart"]')?.disabled).toBe(true);
    TestBed.inject(CartService).ensureLoaded();
    http.expectOne((req) => req.url.endsWith('/cart_items') && req.method === 'GET').flush([]);
    fixture.detectChanges();
    const add = root.querySelector<HTMLButtonElement>('button[aria-label="Add to cart"]')!;
    expect(add.disabled).toBe(false);
    add.click();
    const request = http.expectOne((req) => req.url.endsWith('/cart_items') && req.method === 'POST');
    expect(request.request.body).toEqual({ product_id: 7, quantity: 99 });
    fixture.detectChanges();
    expect(add.disabled).toBe(true);
    request.flush([{ product_id: 7, quantity: 99, products: { id: 7, title: 'Urban Backpack', price: 79.99, image_url: null } }]);
    fixture.detectChanges();
    expect(root.textContent).toContain('Added to cart');
    const actions = root.querySelector<HTMLButtonElement>('button[aria-label="Add to cart"]')!.parentElement!;
    expect(actions.classList.contains('flex-col')).toBe(true);
    expect(actions.classList.contains('2xl:flex-row')).toBe(true);
    expect(actions.classList.contains('sm:flex-row')).toBe(false);
    const cart = root.querySelector<HTMLButtonElement>('button[aria-label="Add to cart"]')!;
    expect(cart.classList.contains('bg-primary')).toBe(true);
    expect(cart.classList.contains('text-on-color')).toBe(true);
    expect(cart.classList.contains('opacity-70')).toBe(false);
    expect(cart.querySelector('svg')).not.toBeNull();
    const wishlist = root.querySelector<HTMLButtonElement>('button[aria-label="Add to wishlist"]')!;
    expect(wishlist.classList.contains('border-primary')).toBe(true);
    expect(wishlist.classList.contains('text-primary')).toBe(true);
  });

  it('starts the cart flight only after a confirmed detail add', async () => {
    signIn();
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/products/7');
    http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*&id=eq.7`).flush([{ id: 7, title: 'Bag', price: 19, image_url: 'https://example.com/bag.webp' }]);
    http.expectOne(`${supabaseConfig.url}/rest/v1/product_reviews?select=*&product_id=eq.7&order=created_at.desc`).flush([]);
    flushMedia(7);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const source = root.querySelector<HTMLElement>('[data-cart-flight-source]')!;
    expect(source).not.toBeNull();
    source.getBoundingClientRect = () => ({ left: 20, top: 200, width: 200, height: 200, right: 220, bottom: 400, x: 20, y: 200, toJSON: () => ({}) });
    const cart = document.createElement('a');
    cart.dataset['cartTarget'] = '';
    cart.getClientRects = () => ({ length: 1 }) as DOMRectList;
    cart.getBoundingClientRect = () => ({ left: 600, top: 20, width: 44, height: 44, right: 644, bottom: 64, x: 600, y: 20, toJSON: () => ({}) });
    document.body.append(cart);
    const animate = vi.fn(() => ({ onfinish: null, oncancel: null }) as unknown as Animation);
    const originalAnimate = HTMLElement.prototype.animate;
    HTMLElement.prototype.animate = animate;
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = () => ({ matches: false }) as MediaQueryList;
    try {
      root.querySelector<HTMLButtonElement>('button[aria-label="Add to cart"]')!.click();
      expect(document.querySelector('[data-cart-flight]')).toBeNull();
      http.expectOne((request) => request.url.endsWith('/cart_items') && request.method === 'POST')
        .flush([{ product_id: 7, quantity: 1, products: { id: 7, title: 'Bag', price: 19, image_url: 'https://example.com/bag.webp' } }]);
      expect(document.querySelector('[data-cart-flight] img')?.getAttribute('src')).toBe('https://example.com/bag.webp');
      expect(animate).toHaveBeenCalledOnce();
    } finally {
      document.querySelector('[data-cart-flight]')?.remove();
      cart.remove();
      HTMLElement.prototype.animate = originalAnimate;
      window.matchMedia = originalMatchMedia;
    }
  });

  it('persists detail wishlist and shows the same saved state across product routes', async () => {
    signIn();
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/products/7');
    http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*&id=eq.7`).flush([{
      id: 7, title: 'Urban Backpack', price: 79.99, description: 'Made for commuting.',
      image_url: null, featured: true, category: 'Bags', created_at: '2026-12-11T00:00:00Z',
    }]);
    http.expectOne(`${supabaseConfig.url}/rest/v1/product_reviews?select=*&product_id=eq.7&order=created_at.desc`).flush([]);
    flushMedia(7);
    fixture.detectChanges();
    fixture.detectChanges();
    let button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button[aria-label="Add to wishlist"]')!;
    expect(button.getAttribute('aria-pressed')).toBe('false');
    button.click();
    fixture.detectChanges();
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-pressed')).toBe('false');
    http.expectOne((req) => req.url.endsWith('/product_wishlist') && req.method === 'POST').flush(null);
    fixture.detectChanges();
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.classList.contains('text-error')).toBe(true);
    await TestBed.inject(Router).navigateByUrl('/products/8');
    http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*&id=eq.8`).flush([{
      id: 8, title: 'Minimalist Watch', price: 59.99, description: 'Watch.',
      image_url: null, featured: true, category: 'Accessories', created_at: '2026-12-11T00:00:00Z',
    }]);
    http.expectOne(`${supabaseConfig.url}/rest/v1/product_reviews?select=*&product_id=eq.8&order=created_at.desc`).flush([]);
    flushMedia(8);
    fixture.detectChanges();
    button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button[aria-label="Add to wishlist"]')!;
    expect(button.getAttribute('aria-pressed')).toBe('false');
    await TestBed.inject(Router).navigateByUrl('/products/7');
    http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*&id=eq.7`).flush([{ id: 7, title: 'Urban Backpack', price: 79.99, image_url: null }]);
    http.expectOne(`${supabaseConfig.url}/rest/v1/product_reviews?select=*&product_id=eq.7&order=created_at.desc`).flush([]);
    flushMedia(7);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('button[aria-label="Remove from wishlist"]')?.getAttribute('aria-pressed')).toBe('true');
  });

  it('does not request product data for invalid IDs', async () => {
    signIn();
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/products/invalid');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Invalid product');
    http.expectNone(`${supabaseConfig.url}/rest/v1/products?select=*&id=eq.invalid`);
  });

  it('reports a missing product without requesting reviews', async () => {
    signIn();
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/products/99');
    http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*&id=eq.99`).flush([]);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Product not found');
    http.expectNone((request) => request.url.includes('product_reviews'));
  });

  it('shows a product load error without requesting reviews', async () => {
    signIn();
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/products/7');
    http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*&id=eq.7`).flush(
      { message: 'offline' }, { status: 503, statusText: 'Service Unavailable' },
    );
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Unable to load product');
    http.expectNone((request) => request.url.includes('product_reviews'));
  });

  it('redirects anonymous detail visits to login', async () => {
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/products/7');
    fixture.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/login');
    http.expectNone((request) => request.url.includes('/rest/v1/products'));
  });
});
