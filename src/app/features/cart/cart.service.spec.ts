import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../auth/auth.service';
import { supabaseConfig } from '../../core/supabase.config';
import { CartService } from './cart.service';

const url = `${supabaseConfig.url}/rest/v1/cart_items`;
const product = { id: 7, title: 'Bag', price: 19.99, image_url: null };
const item = { product_id: 7, quantity: 2, products: product };
describe('CartService', () => {
  let http: HttpTestingController;
  let auth: AuthService;
  let cart: CartService;
  beforeEach(() => {
    sessionStorage.clear(); localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    cart = TestBed.inject(CartService);
    auth.login('demo@example.com', 'password', false).subscribe();
    http.expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({ access_token: 'access', refresh_token: 'refresh', expires_in: 3600 });
  });
  afterEach(() => { http.verify(); auth.logout(); });
  function load(items: object[] = []) {
    cart.ensureLoaded();
    const req = http.expectOne((request) => request.url === url && request.params.get('select') === 'product_id,quantity,products(id,title,price,image_url)');
    expect(req.request.headers.get('Authorization')).toBe('Bearer access');
    req.flush(items);
  }
  it('loads cart and calculates badge as units rather than distinct products', () => {
    load([item, { product_id: 8, quantity: 3, products: { ...product, id: 8 } }]);
    expect(cart.totalQuantity()).toBe(5);
    cart.ensureLoaded(); http.expectNone(url);
  });
  it('inserts a new product and confirms the returned row before changing badge', () => {
    load(); cart.add(product, 2);
    const req = http.expectOne((request) => request.url === url && request.method === 'POST');
    expect(req.request.body).toEqual({ product_id: 7, quantity: 2 });
    expect(req.request.headers.get('Authorization')).toBe('Bearer access');
    expect(req.request.headers.get('Prefer')).toBe('return=representation');
    expect(cart.totalQuantity()).toBe(0);
    req.flush([item]); expect(cart.totalQuantity()).toBe(2);
  });
  it('announces only a confirmed new or repeated add, never a failed add', () => {
    load();
    let confirmations = 0;
    cart.add(product, 1, () => { confirmations++; });
    expect(confirmations).toBe(0);
    http.expectOne((request) => request.url === url && request.method === 'POST').flush([item]);
    expect(confirmations).toBe(1);
    cart.add(product, 1, () => { confirmations++; });
    http.expectOne((request) => request.url === url && request.method === 'PATCH').flush([{ ...item, quantity: 3 }]);
    expect(confirmations).toBe(2);
    cart.add(product, 1, () => { confirmations++; });
    http.expectOne((request) => request.url === url && request.method === 'PATCH').flush({}, { status: 503, statusText: 'Unavailable' });
    expect(confirmations).toBe(2);
  });
  it('reports an empty insert representation without changing the confirmed cart', () => {
    load();
    let confirmations = 0;
    cart.add(product, 1, () => { confirmations++; });
    http.expectOne((request) => request.url === url && request.method === 'POST').flush([]);
    expect(cart.items()).toEqual([]);
    expect(cart.pendingIds().has(product.id)).toBe(false);
    expect(cart.mutationError()).toContain('Could not update cart');
    expect(confirmations).toBe(0);
  });
  it('reports an empty quantity update representation without confirming the add', () => {
    load([item]);
    let confirmations = 0;
    cart.add(product, 1, () => { confirmations++; });
    http.expectOne((request) => request.url === url && request.method === 'PATCH').flush([]);
    expect(cart.items()).toEqual([item]);
    expect(cart.pendingIds().has(product.id)).toBe(false);
    expect(cart.mutationError()).toContain('Could not update cart');
    expect(confirmations).toBe(0);
  });
  it('rejects a representation for a different product without changing confirmed rows', () => {
    load([item]);
    cart.setQuantity(product.id, 3);
    http.expectOne((request) => request.url === url && request.method === 'PATCH')
      .flush([{ ...item, product_id: 8, quantity: 3 }]);
    expect(cart.items()).toEqual([item]);
    expect(cart.mutationError()).toContain('Could not update cart');
  });
  it('adds to existing quantity with a cap of 99', () => {
    load([item]); cart.add(product, 98);
    const req = http.expectOne((request) => request.url === url && request.method === 'PATCH');
    expect(req.request.body).toEqual({ quantity: 99 });
    expect(req.request.params.get('product_id')).toBe('eq.7');
    req.flush([{ ...item, quantity: 99 }]);
    expect(cart.totalQuantity()).toBe(99);
    cart.add(product, 1); http.expectNone((request) => request.method === 'PATCH');
  });
  it('edits and removes a row without changing confirmed state before response', () => {
    load([item]); cart.setQuantity(7, 3);
    const patch = http.expectOne((request) => request.url === url && request.method === 'PATCH');
    expect(cart.totalQuantity()).toBe(2);
    patch.flush([{ ...item, quantity: 3 }]); expect(cart.totalQuantity()).toBe(3);
    cart.remove(7); const del = http.expectOne((request) => request.url === url && request.method === 'DELETE');
    expect(del.request.params.get('product_id')).toBe('eq.7');
    expect(cart.totalQuantity()).toBe(3);
    del.flush(null); expect(cart.totalQuantity()).toBe(0);
  });
  it('leaves confirmed quantity intact on failed write and retries a failed load', () => {
    cart.ensureLoaded(); http.expectOne(url + '?select=product_id,quantity,products(id,title,price,image_url)').flush({}, { status: 500, statusText: 'Error' });
    expect(cart.loadError()).toBe(true);
    cart.retry(); http.expectOne(url + '?select=product_id,quantity,products(id,title,price,image_url)').flush([item]);
    cart.setQuantity(7, 4);
    http.expectOne((request) => request.method === 'PATCH' && request.url === url).flush({}, { status: 500, statusText: 'Error' });
    expect(cart.totalQuantity()).toBe(2);
    expect(cart.mutationError()).toContain('Could not update cart');
  });
  it('hides stale cart immediately at logout and ignores its late reply even when token repeats', () => {
    cart.ensureLoaded(); const previous = http.expectOne(url + '?select=product_id,quantity,products(id,title,price,image_url)');
    auth.logout(); expect(cart.items()).toEqual([]);
    auth.login('another@example.com', 'password', false).subscribe();
    http.expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({ access_token: 'access', refresh_token: 'refresh', expires_in: 3600 });
    cart.ensureLoaded(); const next = http.expectOne(url + '?select=product_id,quantity,products(id,title,price,image_url)');
    previous.flush([item]); next.flush([]);
    expect(cart.totalQuantity()).toBe(0);
  });
});
