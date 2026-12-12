import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { supabaseConfig } from '../../core/supabase.config';
import { routes } from '../../app.routes';

@Component({ imports: [RouterOutlet], template: '<router-outlet />' })
class TestHost {}

const bag = { product_id: 1, quantity: 2, products: { id: 1, title: 'Urban Bag', price: 12.5, image_url: null } };
const watch = { product_id: 2, quantity: 1, products: { id: 2, title: 'Wrist Watch', price: 30, image_url: null } };

describe('CartPage', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({ imports: [TestHost], providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter(routes)] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => { http.verify(); TestBed.inject(AuthService).logout(); });

  function signIn(): void {
    TestBed.inject(AuthService).login('demo@example.com', 'password', false).subscribe();
    http.expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'access', refresh_token: 'refresh', expires_in: 3600,
    });
  }

  it('requires an authenticated session for direct /cart navigation', async () => {
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/cart');
    fixture.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/login');
    http.expectNone((req) => req.url.endsWith('/cart_items'));
  });

  it('loads account rows, shows totals and changes quantity after server confirmation', async () => {
    signIn();
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/cart');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('h1')?.textContent).toContain('Your cart');
    const loading = root.querySelector('[role="status"][aria-label="Loading cart"]')!;
    expect(loading.querySelector('img[src="/image/shopease-loading.webp"]')).not.toBeNull();
    expect(loading.classList.contains('flex-1')).toBe(true);
    expect(loading.classList.contains('items-center')).toBe(true);
    expect(loading.classList.contains('justify-center')).toBe(true);
    expect(loading.classList.contains('bg-surface')).toBe(false);
    const page = root.querySelector('app-cart-page')!;
    expect(page.classList.contains('flex')).toBe(true);
    expect(page.classList.contains('flex-col')).toBe(true);
    const artwork = loading.querySelector('img[src="/image/shopease-loading.webp"]')!;
    expect(artwork.classList.contains('h-24')).toBe(true);
    expect(artwork.classList.contains('w-24')).toBe(true);
    const read = http.expectOne((req) => req.url.endsWith('/cart_items') && req.method === 'GET');
    expect(read.request.headers.get('Authorization')).toBe('Bearer access');
    read.flush([bag]);
    fixture.detectChanges();
    expect(root.textContent).toContain('Urban Bag');
    expect(root.textContent).toContain('$25.00');
    expect(root.textContent).toContain('2 items');
    root.querySelector<HTMLButtonElement>('button[aria-label="Increase Urban Bag quantity"]')!.click();
    fixture.detectChanges();
    expect(root.querySelector('output[aria-label="Urban Bag quantity"]')?.textContent).toBe('2');
    expect(root.querySelector<HTMLButtonElement>('button[aria-label="Increase Urban Bag quantity"]')?.disabled).toBe(true);
    const update = http.expectOne((req) => req.url.endsWith('/cart_items') && req.method === 'PATCH');
    expect(update.request.body).toEqual({ quantity: 3 });
    update.flush([{ ...bag, quantity: 3 }]);
    fixture.detectChanges();
    expect(root.querySelector('output[aria-label="Urban Bag quantity"]')?.textContent).toBe('3');
    expect(root.textContent).toContain('$37.50');
  });

  it('removes a row and shows the empty state', async () => {
    signIn();
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/cart');
    http.expectOne((req) => req.url.endsWith('/cart_items') && req.method === 'GET').flush([bag]);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const remove = root.querySelector<HTMLButtonElement>('button[aria-label="Remove Urban Bag"]')!;
    expect(remove.classList.contains('cursor-pointer')).toBe(true);
    expect(remove.classList.contains('disabled:cursor-not-allowed')).toBe(true);
    remove.click();
    fixture.detectChanges();
    expect(root.textContent).toContain('Urban Bag');
    http.expectOne((req) => req.url.endsWith('/cart_items') && req.method === 'DELETE').flush(null);
    fixture.detectChanges();
    expect(root.textContent).toContain('Your cart is empty');
    expect(root.textContent).not.toContain('0 items');
    const empty = root.querySelector('[data-empty-cart]')!;
    expect(empty.classList.contains('bg-surface')).toBe(false);
    expect(empty.classList.contains('border')).toBe(false);
    expect(empty.querySelector('[data-empty-title]')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Your cart is empty');
    expect(empty.querySelector('[data-empty-title] .text-primary')?.textContent).toBe('is empty');
    expect(root.querySelector<HTMLImageElement>('img[src="/image/shopease-empty-cart.png"]')?.getAttribute('alt')).toBe('');
    expect(root.querySelector('a[href="/product"]')?.textContent).toContain('Browse products');
  });

  it('renders each product in its own card without a surrounding list container', async () => {
    signIn();
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/cart');
    http.expectOne((req) => req.url.endsWith('/cart_items') && req.method === 'GET').flush([bag, watch]);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const section = root.querySelector('section[aria-label="Cart products"]')!;
    const cards = section.querySelectorAll('article');
    expect(cards).toHaveLength(2);
    expect(section.classList.contains('border')).toBe(false);
    expect(section.classList.contains('bg-surface')).toBe(false);
    expect(section.classList.contains('divide-y')).toBe(false);
    expect(cards[0].classList.contains('rounded-xl')).toBe(true);
    expect(cards[0].classList.contains('bg-surface')).toBe(true);
    expect(cards[1].classList.contains('rounded-xl')).toBe(true);
    expect(cards[1].classList.contains('bg-surface')).toBe(true);
    expect(cards[0].textContent).toContain('Urban Bag');
    expect(cards[1].textContent).toContain('Wrist Watch');
  });

  it('retries a failed initial read without displaying invented rows', async () => {
    signIn();
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/cart');
    http.expectOne((req) => req.url.endsWith('/cart_items') && req.method === 'GET')
      .flush({ message: 'offline' }, { status: 503, statusText: 'Service Unavailable' });
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('[role="alert"]')?.textContent).toContain('Unable to load cart');
    expect(root.textContent).not.toContain('Urban Bag');
    root.querySelector<HTMLButtonElement>('button[aria-label="Retry loading cart"]')!.click();
    http.expectOne((req) => req.url.endsWith('/cart_items') && req.method === 'GET').flush([]);
    fixture.detectChanges();
    expect(root.textContent).toContain('Your cart is empty');
  });
});
