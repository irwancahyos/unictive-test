import { HttpClient } from '@angular/common/http';
import { restHeaders } from '../../core/rest-headers';
import { computed, inject, Injectable, signal } from '@angular/core';
import { supabaseConfig } from '../../core/supabase.config';
import { AuthService } from '../auth/auth.service';

export interface CartProduct {
  id: number;
  title: string;
  price: number;
  image_url: string | null;
}
export interface CartItem {
  product_id: number;
  quantity: number;
  products: CartProduct;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly endpoint = `${supabaseConfig.url}/rest/v1/cart_items`;
  private readonly select = 'product_id,quantity,products(id,title,price,image_url)';
  private readonly owner = signal<string | null>(null);
  private readonly rows = signal<CartItem[]>([]);
  private readonly loaded = signal(false);
  private readonly inFlight = signal(false);
  private readonly failedLoad = signal(false);
  private readonly failure = signal<string | null>(null);
  private readonly completedId = signal<number | null>(null);
  private readonly pending = signal<ReadonlySet<number>>(new Set());
  private version = 0;

  readonly items = computed(() => this.owner() === this.auth.sessionIdentity() ? this.rows() : []);
  readonly totalQuantity = computed(() => this.items().reduce((sum, row) => sum + row.quantity, 0));
  readonly subtotal = computed(() => this.items().reduce((sum, row) => sum + row.quantity * row.products.price, 0));
  readonly ready = computed(() => this.owner() === this.auth.sessionIdentity() && this.loaded());
  readonly loading = computed(() => this.owner() === this.auth.sessionIdentity() && this.inFlight());
  readonly loadError = computed(() => this.owner() === this.auth.sessionIdentity() && this.failedLoad());
  readonly mutationError = computed(() => this.owner() === this.auth.sessionIdentity() ? this.failure() : null);
  readonly pendingIds = computed(() => this.owner() === this.auth.sessionIdentity() ? this.pending() : new Set<number>());
  readonly lastAddedId = computed(() => this.owner() === this.auth.sessionIdentity() ? this.completedId() : null);

  ensureLoaded(): void {
    const identity = this.auth.sessionIdentity();
    const token = this.auth.accessToken;
    if (!identity || !token) return;
    if (this.owner() !== identity) {
      ++this.version;
      this.owner.set(identity);
      this.rows.set([]);
      this.pending.set(new Set());
      this.loaded.set(false);
      this.inFlight.set(false);
      this.failedLoad.set(false);
      this.failure.set(null);
      this.completedId.set(null);
    }
    if (this.loaded() || this.inFlight() || this.failedLoad()) return;
    this.inFlight.set(true);
    const version = this.version;
    this.http.get<CartItem[]>(this.endpoint, { headers: restHeaders(token), params: { select: this.select } }).subscribe({
      next: (items) => {
        if (!this.current(identity, version)) return;
        this.rows.set(items);
        this.loaded.set(true);
        this.inFlight.set(false);
      },
      error: () => {
        if (!this.current(identity, version)) return;
        this.inFlight.set(false);
        this.failedLoad.set(true);
      },
    });
  }

  retry(): void {
    this.failedLoad.set(false);
    this.ensureLoaded();
  }

  add(product: CartProduct, quantity: number, onConfirmed?: () => void): void {
    if (!this.valid(quantity)) return;
    const current = this.items().find((row) => row.product_id === product.id);
    if (current) {
      if (current.quantity >= 99) return;
      this.setQuantity(product.id, Math.min(99, current.quantity + quantity), true, onConfirmed);
      return;
    }
    this.mutate(product.id, (token) => this.http.post<CartItem[]>(this.endpoint,
      { product_id: product.id, quantity },
      { headers: restHeaders(token).set('Prefer', 'return=representation'), params: { select: this.select } },
    ), (rows) => {
      const row = rows[0];
      if (row?.product_id !== product.id) { this.failure.set('Could not update cart. Try again.'); return; }
      this.rows.set([...this.rows(), row]);
      this.completedId.set(product.id);
      onConfirmed?.();
    });
  }

  setQuantity(productId: number, quantity: number, fromAdd = false, onConfirmed?: () => void): void {
    if (!this.valid(quantity) || !this.items().some((row) => row.product_id === productId)) return;
    this.mutate(productId, (token) => this.http.patch<CartItem[]>(this.endpoint, { quantity }, {
      headers: restHeaders(token).set('Prefer', 'return=representation'),
      params: { product_id: `eq.${productId}`, select: this.select },
    }), (rows) => {
      const updated = rows[0];
      if (updated?.product_id !== productId) { this.failure.set('Could not update cart. Try again.'); return; }
      this.rows.set(this.rows().map((row) => row.product_id === productId ? updated : row));
      if (fromAdd) { this.completedId.set(productId); onConfirmed?.(); }
    });
  }

  remove(productId: number): void {
    if (!this.items().some((row) => row.product_id === productId)) return;
    this.mutate(productId, (token) => this.http.delete<null>(this.endpoint, {
      headers: restHeaders(token), params: { product_id: `eq.${productId}` },
    }), () => { this.rows.set(this.rows().filter((row) => row.product_id !== productId)); });
  }

  private mutate<T>(productId: number, request: (token: string) => import('rxjs').Observable<T>, success: (value: T) => void): void {
    const identity = this.auth.sessionIdentity();
    const token = this.auth.accessToken;
    if (!identity || !token || !this.ready() || this.pending().has(productId) || !Number.isSafeInteger(productId) || productId <= 0) return;
    this.failure.set(null);
    this.completedId.set(null);
    this.pending.set(new Set([...this.pending(), productId]));
    const version = this.version;
    request(token).subscribe({
      next: (value) => {
        if (!this.current(identity, version)) return;
        success(value);
        this.clearPending(productId);
      },
      error: () => {
        if (!this.current(identity, version)) return;
        this.clearPending(productId);
        this.failure.set('Could not update cart. Try again.');
      },
    });
  }

  private current(identity: string, version: number): boolean {
    return this.auth.sessionIdentity() === identity && this.owner() === identity && this.version === version;
  }
  private clearPending(productId: number): void {
    const next = new Set(this.pending()); next.delete(productId); this.pending.set(next);
  }
  private valid(quantity: number): boolean { return Number.isSafeInteger(quantity) && quantity >= 1 && quantity <= 99; }
}
