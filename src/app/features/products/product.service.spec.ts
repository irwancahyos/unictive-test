import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { supabaseConfig } from '../../core/supabase.config';
import { AuthService } from '../auth/auth.service';
import { ProductService } from './product.service';

describe('ProductService', () => {
  let service: ProductService;
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ProductService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    TestBed.inject(AuthService).logout();
  });

  function signIn(): void {
    TestBed.inject(AuthService).login('demo@example.com', 'password', false).subscribe();
    http.expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'user-access-token', refresh_token: 'refresh', expires_in: 3600,
    });
  }

  it('loads product rows using the signed-in user token', () => {
    signIn();
    const product = { id: 1, title: 'Danatara', description: '', price: 120, category: '', image_url: null, featured: true, created_at: '2026-12-11T00:00:00Z' };
    let received: unknown;
    service.list().subscribe((rows) => received = rows);
    const request = http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*`);
    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('apikey')).toBe(supabaseConfig.publishableKey);
    expect(request.request.headers.get('Authorization')).toBe('Bearer user-access-token');
    request.flush([product]);
    expect(received).toEqual([product]);
  });

  it('loads a product by numeric ID without depending on the list', () => {
    signIn();
    let received: unknown;
    service.getById(7).subscribe((product) => received = product);
    const request = http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*&id=eq.7`);
    expect(request.request.headers.get('Authorization')).toBe('Bearer user-access-token');
    request.flush([{ id: 7, title: 'Example' }]);
    expect(received).toEqual({ id: 7, title: 'Example' });
  });

  it('returns null when the requested product does not exist', () => {
    signIn();
    let received: unknown = 'not emitted';
    service.getById(99).subscribe((product) => received = product);
    http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*&id=eq.99`).flush([]);
    expect(received).toBeNull();
  });

  it('does not send a product request without an active session', () => {
    let failure: unknown;
    service.list().subscribe({ error: (error) => failure = error });
    expect(failure).toBeInstanceOf(Error);
    http.expectNone(`${supabaseConfig.url}/rest/v1/products?select=*`);
  });
});
