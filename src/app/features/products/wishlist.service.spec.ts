import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../auth/auth.service';
import { supabaseConfig } from '../../core/supabase.config';
import { WishlistService } from './wishlist.service';

describe('WishlistService', () => {
  let http: HttpTestingController;
  let auth: AuthService;
  let wishlist: WishlistService;
  const endpoint = `${supabaseConfig.url}/rest/v1/product_wishlist`;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    wishlist = TestBed.inject(WishlistService);
  });
  afterEach(() => { http.verify(); auth.logout(); });

  function login(token = 'first-token') {
    auth.login('demo@example.com', 'password', false).subscribe();
    http.expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({ access_token: token, refresh_token: 'refresh', expires_in: 3600 });
  }

  it('reads only the current authenticated wishlist and does not reload unnecessarily', () => {
    login();
    wishlist.ensureLoaded();
    const request = http.expectOne((req) => req.url === endpoint && req.params.get('select') === 'product_id');
    expect(request.request.headers.get('Authorization')).toBe('Bearer first-token');
    request.flush([{ product_id: 7 }]);
    expect(wishlist.isSaved(7)).toBe(true);
    wishlist.ensureLoaded();
    http.expectNone(endpoint);
  });

  it('confirms additions and removals only after the server responds', () => {
    login(); wishlist.ensureLoaded(); http.expectOne(endpoint + '?select=product_id').flush([]);
    wishlist.toggle(7);
    const add = http.expectOne(endpoint);
    expect(add.request.method).toBe('POST');
    expect(add.request.body).toEqual({ product_id: 7 });
    expect(add.request.headers.get('Authorization')).toBe('Bearer first-token');
    expect(wishlist.isSaved(7)).toBe(false);
    expect(wishlist.pendingIds().has(7)).toBe(true);
    wishlist.toggle(7);
    http.expectNone((req) => req.method === 'DELETE');
    add.flush(null);
    expect(wishlist.isSaved(7)).toBe(true);
    wishlist.toggle(7);
    const remove = http.expectOne((req) => req.url === endpoint && req.method === 'DELETE');
    expect(remove.request.params.get('product_id')).toBe('eq.7');
    expect(wishlist.isSaved(7)).toBe(true);
    remove.flush(null);
    expect(wishlist.isSaved(7)).toBe(false);
  });

  it('retains confirmed state and reports mutation errors', () => {
    login(); wishlist.ensureLoaded(); http.expectOne(endpoint + '?select=product_id').flush([{ product_id: 7 }]);
    wishlist.toggle(7);
    http.expectOne((req) => req.method === 'DELETE').flush({ message: 'failed' }, { status: 500, statusText: 'Error' });
    expect(wishlist.isSaved(7)).toBe(true);
    expect(wishlist.mutationError()).toBe('Could not update wishlist. Try again.');
    expect(wishlist.failedProductId()).toBe(7);
    expect(wishlist.pendingIds().size).toBe(0);
  });

  it('offers retry when the initial read fails', () => {
    login(); wishlist.ensureLoaded();
    http.expectOne(endpoint + '?select=product_id').flush({}, { status: 500, statusText: 'Error' });
    expect(wishlist.loadError()).toBe(true);
    wishlist.retry();
    http.expectOne(endpoint + '?select=product_id').flush([{ product_id: 8 }]);
    expect(wishlist.loadError()).toBe(false);
    expect(wishlist.isSaved(8)).toBe(true);
  });

  it('does not expose previous account state or apply stale replies after switching sessions', () => {
    login(); wishlist.ensureLoaded();
    const oldRequest = http.expectOne(endpoint + '?select=product_id');
    auth.logout();
    expect(wishlist.isSaved(7)).toBe(false);
    login('first-token'); wishlist.ensureLoaded();
    const newRequest = http.expectOne(endpoint + '?select=product_id');
    oldRequest.flush([{ product_id: 7 }]);
    newRequest.flush([{ product_id: 8 }]);
    expect(wishlist.isSaved(7)).toBe(false);
    expect(wishlist.isSaved(8)).toBe(true);
  });
});
