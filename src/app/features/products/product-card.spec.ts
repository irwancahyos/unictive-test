import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { supabaseConfig } from '../../core/supabase.config';
import { ProductCard } from './product-card';
import { WishlistService } from './wishlist.service';

const product = { id: 7, title: 'Urban Backpack', price: 79.99, description: '', category: 'Bags', image_url: null, featured: true, created_at: '2026-12-12T00:00:00Z' };

describe('ProductCard wishlist', () => {
  it('shows saved state after loading and updates only after saving', () => {
    localStorage.clear(); sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    const auth = TestBed.inject(AuthService);
    auth.login('demo@example.com', 'password', false).subscribe();
    http.expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({ access_token: 'access', refresh_token: 'refresh', expires_in: 3600 });
    const fixture = TestBed.createComponent(ProductCard);
    fixture.componentRef.setInput('product', product);
    fixture.detectChanges();
    const button = () => fixture.nativeElement.querySelector('button[aria-pressed]') as HTMLButtonElement;
    expect(button().disabled).toBe(true);
    http.expectOne(`${supabaseConfig.url}/rest/v1/product_wishlist?select=product_id`).flush([{ product_id: 7 }]);
    fixture.detectChanges();
    expect(button().getAttribute('aria-pressed')).toBe('true');
    button().click();
    fixture.detectChanges();
    expect(button().disabled).toBe(true);
    expect(button().getAttribute('aria-pressed')).toBe('true');
    http.expectOne((req) => req.url.endsWith('/product_wishlist') && req.method === 'DELETE').flush(null);
    fixture.detectChanges();
    expect(button().getAttribute('aria-pressed')).toBe('false');
    http.verify(); auth.logout();
  });

  it('keeps save errors local to the card without repeating grid-level load errors', () => {
    localStorage.clear(); sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    const auth = TestBed.inject(AuthService);
    auth.login('demo@example.com', 'password', false).subscribe();
    http.expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({ access_token: 'access', refresh_token: 'refresh', expires_in: 3600 });
    const fixture = TestBed.createComponent(ProductCard);
    fixture.componentRef.setInput('product', product); fixture.detectChanges();
    http.expectOne(`${supabaseConfig.url}/rest/v1/product_wishlist?select=product_id`).flush({}, { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).not.toContain('Unable to load wishlist');
    TestBed.inject(WishlistService).retry();
    http.expectOne(`${supabaseConfig.url}/rest/v1/product_wishlist?select=product_id`).flush([]);
    fixture.detectChanges();
    root.querySelector<HTMLButtonElement>('button[aria-pressed]')!.click();
    http.expectOne((req) => req.method === 'POST' && req.url.endsWith('/product_wishlist')).flush({}, { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    expect(root.textContent).toContain('Could not update wishlist');
    expect(root.querySelector('button[aria-pressed]')?.getAttribute('aria-pressed')).toBe('false');
    http.verify(); auth.logout();
  });
});
