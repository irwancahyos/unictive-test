import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../features/auth/auth.service';
import { supabaseConfig } from '../../../core/supabase.config';
import { SiteHeader } from './site-header';

const product = (id: number, title: string) => ({
  id, title, description: '', price: 12, category: 'Accessories', image_url: null,
  featured: false, created_at: '2026-01-01',
});

describe('Header product search', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    HTMLDialogElement.prototype.showModal ??= function () { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close ??= function () { this.removeAttribute('open'); this.dispatchEvent(new Event('close')); };
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
  });

  function setup() {
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(AuthService).login('demo@example.com', 'password', false).subscribe();
    http.expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({ access_token: 'access', refresh_token: 'refresh', expires_in: 3600 });
    const fixture = TestBed.createComponent(SiteHeader);
    fixture.detectChanges();
    http.expectOne((req) => req.url.endsWith('/cart_items') && req.method === 'GET').flush([]);
    fixture.detectChanges();
    return { fixture, root: fixture.nativeElement as HTMLElement, http };
  }

  it('opens the same accessible search overlay from desktop icon and mobile pill', () => {
    const { fixture, root, http } = setup();
    const desktop = root.querySelector<HTMLButtonElement>('[data-search-desktop]')!;
    const mobile = root.querySelector<HTMLButtonElement>('[data-mobile-control="search"]')!;
    expect(desktop).not.toBeNull();
    expect(mobile).not.toBeNull();
    expect(mobile.classList.contains('h-8')).toBe(true);
    expect(mobile.classList.contains('rounded-full')).toBe(true);
    desktop.click();
    fixture.detectChanges();
    const dialog = root.querySelector<HTMLDialogElement>('dialog[aria-label="Search products"]')!;
    expect(dialog.open).toBe(true);
    expect(dialog.querySelector('input[aria-label="Search products"]')).not.toBeNull();
    expect(dialog.querySelector('input[aria-label="Search products"]')).toBe(document.activeElement);
    http.expectOne((req) => req.url.endsWith('/products') && req.method === 'GET').flush([]);
    dialog.close();
    mobile.click();
    fixture.detectChanges();
    expect(dialog.open).toBe(true);
    http.expectOne((req) => req.url.endsWith('/products') && req.method === 'GET').flush([]);
    http.verify();
  });

  it('filters API product titles ignoring case and whitespace, with direct detail links', () => {
    const { fixture, root, http } = setup();
    root.querySelector<HTMLButtonElement>('[data-search-desktop]')!.click();
    http.expectOne((req) => req.url.endsWith('/products') && req.method === 'GET').flush([
      product(3, 'Blue Bag'), product(4, 'Wrist Watch'), product(8, 'Bag Strap'),
    ]);
    const input = root.querySelector<HTMLInputElement>('dialog input[aria-label="Search products"]')!;
    input.value = '  BAG  ';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect([...root.querySelectorAll<HTMLAnchorElement>('dialog [data-search-result]')].map((link) => [link.textContent?.trim(), link.getAttribute('href')]))
      .toEqual([['Blue Bag', '/products/3'], ['Bag Strap', '/products/8']]);
    input.value = 'nothing';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(root.querySelectorAll('dialog [data-search-result]')).toHaveLength(0);
    expect(root.querySelector('dialog')?.textContent).toContain('No products found');
    http.verify();
  });

  it('closes with Escape and restores focus to its trigger', () => {
    const { fixture, root, http } = setup();
    const trigger = root.querySelector<HTMLButtonElement>('[data-search-desktop]')!;
    trigger.focus();
    trigger.click();
    http.expectOne((req) => req.url.endsWith('/products') && req.method === 'GET').flush([]);
    fixture.detectChanges();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(root.querySelector<HTMLDialogElement>('dialog[aria-label="Search products"]')?.open).toBe(false);
    expect(document.activeElement).toBe(trigger);
    http.verify();
  });

  it('shows a retry after a failed product request', () => {
    const { fixture, root, http } = setup();
    root.querySelector<HTMLButtonElement>('[data-search-desktop]')!.click();
    http.expectOne((req) => req.url.endsWith('/products') && req.method === 'GET').flush('unavailable', { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();
    expect(root.querySelector('[role="alert"]')?.textContent).toContain('Could not load products');
    root.querySelector<HTMLButtonElement>('dialog button[data-search-retry]')!.click();
    http.expectOne((req) => req.url.endsWith('/products') && req.method === 'GET').flush([product(1, 'Blue Bag')]);
    fixture.detectChanges();
    expect(root.querySelector('[role="alert"]')).toBeNull();
    http.verify();
  });
});
