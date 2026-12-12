import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { supabaseConfig } from '../../core/supabase.config';
import { AuthService } from '../auth/auth.service';
import { AllProductsPage } from './all-products-page';
import { Product } from './product.model';

const featured: Product = { id: 1, title: 'Minimalist Watch', description: '', category: 'Accessories', price: 59.99, image_url: null, featured: true, created_at: '2026-12-11T00:00:00Z' };
const unfeatured: Product = { ...featured, id: 2, title: 'Everyday Notebook', featured: false };

describe('AllProductsPage', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [AllProductsPage],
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
    const fixture = TestBed.createComponent(AllProductsPage);
    fixture.detectChanges();
    const request = http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*`);
    expect(request.request.headers.get('Authorization')).toBe('Bearer access');
    return { fixture, root: fixture.nativeElement as HTMLElement, request };
  }

  it('shows loading, then all API products including nonfeatured ones with detail links', () => {
    const { fixture, root, request } = load();
    expect(root.textContent).not.toContain('Loading products');
    expect(root.querySelector('[role="status"][aria-label="Loading products"] img[src="/image/shopease-loading.webp"]')).not.toBeNull();
    request.flush([featured, unfeatured]);
    fixture.detectChanges();
    expect(root.querySelectorAll('article')).toHaveLength(2);
    expect(root.querySelector('a[href="/products/2"]')).not.toBeNull();
    expect(root.textContent).toContain('Everyday Notebook');
    expect(root.querySelector('a[href="/home"]')).toBeNull();
    expect(root.textContent).not.toContain('Back to home');
    const heart = root.querySelector<HTMLButtonElement>('button[aria-label="Add Everyday Notebook to wishlist"]')!;
    http.expectOne(`${supabaseConfig.url}/rest/v1/product_wishlist?select=product_id`).flush([]);
    fixture.detectChanges();
    heart.click();
    http.expectOne((req) => req.url.endsWith('/product_wishlist') && req.method === 'POST').flush(null);
    fixture.detectChanges();
    expect(heart.getAttribute('aria-pressed')).toBe('true');
  });

  it('shows one wishlist load error above the all-products grid and retries', () => {
    const { fixture, root, request } = load();
    request.flush([featured, unfeatured]);
    fixture.detectChanges();
    http.expectOne(`${supabaseConfig.url}/rest/v1/product_wishlist?select=product_id`)
      .flush({}, { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();
    expect(root.querySelectorAll('[aria-label="Retry loading wishlist"]')).toHaveLength(1);
    expect(root.querySelector('app-product-card [role="alert"]')).toBeNull();
    root.querySelector<HTMLButtonElement>('[aria-label="Retry loading wishlist"]')!.click();
    http.expectOne(`${supabaseConfig.url}/rest/v1/product_wishlist?select=product_id`).flush([]);
    fixture.detectChanges();
    expect(root.querySelector('[aria-label="Retry loading wishlist"]')).toBeNull();
  });

  it('explains an empty catalog', () => {
    const { fixture, root, request } = load();
    request.flush([]);
    fixture.detectChanges();
    expect(root.textContent).toContain('No products available yet');
  });

  it('shows an error and retries the API request', () => {
    const { fixture, root, request } = load();
    request.flush({ message: 'unavailable' }, { status: 503, statusText: 'Service Unavailable' });
    fixture.detectChanges();
    expect(root.textContent).toContain('Unable to load products');
    root.querySelector<HTMLButtonElement>('button[aria-label="Retry loading products"]')!.click();
    http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*`).flush([unfeatured]);
    fixture.detectChanges();
    expect(root.textContent).toContain('Everyday Notebook');
  });
});
