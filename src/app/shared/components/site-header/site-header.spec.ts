import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../../../features/auth/auth.service';
import { supabaseConfig } from '../../../core/supabase.config';
import { SiteHeader } from './site-header';

describe('SiteHeader cart and mobile layout', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    HTMLDialogElement.prototype.showModal ??= function () { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close ??= function () { this.removeAttribute('open'); };
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
  });

  function signedInHeader() {
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(AuthService).login('demo@example.com', 'password', false).subscribe();
    http.expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({ access_token: 'access', refresh_token: 'refresh', expires_in: 3600 });
    const fixture = TestBed.createComponent(SiteHeader);
    fixture.detectChanges();
    return { fixture, root: fixture.nativeElement as HTMLElement, http };
  }

  it('keeps a sticky header and orders icon, search, cart and menu on mobile', () => {
    const { root, http } = signedInHeader();
    expect(root.classList.contains('sticky')).toBe(true);
    expect(root.classList.contains('top-0')).toBe(true);
    expect(root.querySelector('header')?.classList.contains('relative')).toBe(true);
    const row = root.querySelector('[data-header-row]')!;
    expect([...row.querySelectorAll('[data-mobile-control]')].map((element) => element.getAttribute('data-mobile-control')))
      .toEqual(['logo', 'search', 'cart', 'menu']);
    expect(row.querySelector('[data-mobile-control="logo"]')?.classList.contains('md:hidden')).toBe(true);
    expect(row.querySelector('[data-mobile-control="search"]')?.getAttribute('aria-label')).toBe('Search products');
    expect(row.querySelector('[data-mobile-control="search"]')?.textContent).toContain('Search products');
    http.match((request) => request.url.endsWith('/cart_items')).forEach((request) => request.flush([]));
    http.verify();
  });

  it('renders a compact fully rounded mobile search control', () => {
    const { root, http } = signedInHeader();
    const search = root.querySelector('[data-mobile-control="search"]')!;
    expect(search.classList.contains('h-8')).toBe(true);
    expect(search.classList.contains('rounded-full')).toBe(true);
    expect(search.classList.contains('py-2.5')).toBe(false);
    http.expectOne((request) => request.url.endsWith('/cart_items') && request.method === 'GET').flush([]);
    http.verify();
  });

  it('keeps desktop navigation between the brand and cart controls', () => {
    const { root, http } = signedInHeader();
    const row = root.querySelector('[data-header-row]')!;
    const nav = row.querySelector('nav[aria-label="Main navigation"]')!;
    expect(row.classList.contains('md:justify-between')).toBe(true);
    expect(nav.classList.contains('md:ml-auto')).toBe(false);
    expect(nav.previousElementSibling?.getAttribute('aria-label')).toBe('ShopEase home');
    expect(nav.nextElementSibling?.getAttribute('data-mobile-control')).toBe('search');
    http.expectOne((request) => request.url.endsWith('/cart_items') && request.method === 'GET').flush([]);
    http.verify();
  });

  it('shows the total number of units and hides search/cart while the mobile menu is open', () => {
    const { fixture, root, http } = signedInHeader();
    http.expectOne((request) => request.url.endsWith('/cart_items') && request.method === 'GET').flush([
      { product_id: 1, quantity: 3, products: { id: 1, title: 'Bag', price: 12, image_url: null } },
      { product_id: 2, quantity: 1, products: { id: 2, title: 'Watch', price: 20, image_url: null } },
    ]);
    fixture.detectChanges();
    expect(root.querySelector('[data-mobile-control="cart"] [data-cart-count]')?.textContent?.trim()).toBe('4');
    root.querySelector<HTMLButtonElement>('[data-mobile-control="menu"]')!.click();
    fixture.detectChanges();
    expect(root.querySelector('[data-mobile-control="search"]')?.classList.contains('hidden')).toBe(true);
    expect(root.querySelector('[data-mobile-control="cart"]')?.classList.contains('hidden')).toBe(true);
    expect(root.querySelector('[data-mobile-control="menu"] [data-icon="close"]')?.classList.contains('hidden')).toBe(false);
    http.verify();
  });

  it('overlaps a compact count badge on each cart icon', () => {
    const { fixture, root, http } = signedInHeader();
    http.expectOne((request) => request.url.endsWith('/cart_items') && request.method === 'GET').flush([
      { product_id: 1, quantity: 1, products: { id: 1, title: 'Bag', price: 12, image_url: null } },
    ]);
    fixture.detectChanges();
    const links = root.querySelectorAll<HTMLAnchorElement>('a[aria-label="Open cart"]');
    for (const link of links) {
      expect(link.hasAttribute('data-cart-target')).toBe(true);
      const badge = link.querySelector('[data-cart-count]')!;
      expect(badge.classList.contains('top-1')).toBe(true);
      expect(badge.classList.contains('right-1')).toBe(true);
      expect(badge.classList.contains('min-w-4')).toBe(true);
      expect(badge.classList.contains('text-[10px]')).toBe(true);
      expect(badge.classList.contains('z-10')).toBe(true);
    }
    http.verify();
  });

  it('links both cart icons to the guarded /cart page without rendering a drawer', () => {
    const { root, http } = signedInHeader();
    const links = root.querySelectorAll<HTMLAnchorElement>('a[aria-label="Open cart"]');
    expect(links).toHaveLength(2);
    expect([...links].map((link) => link.getAttribute('href'))).toEqual(['/cart', '/cart']);
    expect(root.querySelector('dialog[aria-label="Shopping cart"]')).toBeNull();
    expect(TestBed.inject(Router).url).not.toBe('/cart');
    http.expectOne((request) => request.url.endsWith('/cart_items') && request.method === 'GET').flush([]);
    http.verify();
  });
});
