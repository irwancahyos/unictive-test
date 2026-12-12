import { HttpClient } from '@angular/common/http';
import { restHeaders } from '../../core/rest-headers';
import { computed, inject, Injectable, signal } from '@angular/core';
import { supabaseConfig } from '../../core/supabase.config';
import { AuthService } from '../auth/auth.service';

@Injectable({ providedIn: 'root' })
export class WishlistService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly endpoint = `${supabaseConfig.url}/rest/v1/product_wishlist`;
  private readonly owner = signal<string | null>(null);
  private readonly ids = signal<ReadonlySet<number>>(new Set());
  private readonly pending = signal<ReadonlySet<number>>(new Set());
  private readonly failedLoad = signal(false);
  private readonly failure = signal<string | null>(null);
  private readonly failedId = signal<number | null>(null);
  private readonly inFlight = signal(false);
  private readonly loaded = signal(false);
  private version = 0;

  readonly savedIds = computed(() => this.owner() === this.auth.sessionIdentity() ? this.ids() : new Set<number>());
  readonly pendingIds = computed(() => this.owner() === this.auth.sessionIdentity() ? this.pending() : new Set<number>());
  readonly loading = computed(() => this.owner() === this.auth.sessionIdentity() && this.inFlight());
  readonly ready = computed(() => this.owner() === this.auth.sessionIdentity() && this.loaded());
  readonly loadError = computed(() => this.owner() === this.auth.sessionIdentity() && this.failedLoad());
  readonly mutationError = computed(() => this.owner() === this.auth.sessionIdentity() ? this.failure() : null);
  readonly failedProductId = computed(() => this.owner() === this.auth.sessionIdentity() ? this.failedId() : null);

  isSaved(productId: number): boolean { return this.savedIds().has(productId); }

  ensureLoaded(): void {
    const identity = this.auth.sessionIdentity();
    const token = this.auth.accessToken;
    if (!identity || !token) return;
    if (this.owner() !== identity) {
      ++this.version;
      this.owner.set(identity);
      this.ids.set(new Set());
      this.pending.set(new Set());
      this.loaded.set(false);
      this.inFlight.set(false);
      this.failedLoad.set(false);
      this.failure.set(null);
      this.failedId.set(null);
    }
    if (this.loaded() || this.inFlight() || this.failedLoad()) return;
    this.inFlight.set(true);
    const version = this.version;
    this.http.get<{ product_id: number }[]>(this.endpoint, {
      headers: restHeaders(token), params: { select: 'product_id' },
    }).subscribe({
      next: (rows) => {
        if (!this.current(identity, version)) return;
        this.ids.set(new Set(rows.map((row) => row.product_id)));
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

  toggle(productId: number): void {
    const identity = this.auth.sessionIdentity();
    const token = this.auth.accessToken;
    if (!identity || !token || this.owner() !== identity || !this.loaded() || this.pending().has(productId) || !Number.isSafeInteger(productId) || productId <= 0) return;
    this.failure.set(null);
    this.failedId.set(null);
    this.pending.set(new Set([...this.pending(), productId]));
    const version = this.version;
    const saved = this.ids().has(productId);
    const request = saved
      ? this.http.delete(this.endpoint, { headers: restHeaders(token), params: { product_id: `eq.${productId}` } })
      : this.http.post(this.endpoint, { product_id: productId }, { headers: restHeaders(token) });
    request.subscribe({
      next: () => {
        if (!this.current(identity, version)) return;
        const ids = new Set(this.ids());
        if (saved) ids.delete(productId); else ids.add(productId);
        this.ids.set(ids);
        this.clearPending(productId);
      },
      error: () => {
        if (!this.current(identity, version)) return;
        this.clearPending(productId);
        this.failedId.set(productId);
        this.failure.set('Could not update wishlist. Try again.');
      },
    });
  }

  private current(identity: string, version: number): boolean {
    return this.auth.sessionIdentity() === identity && this.owner() === identity && this.version === version;
  }

  private clearPending(productId: number): void {
    const pending = new Set(this.pending());
    pending.delete(productId);
    this.pending.set(pending);
  }
}
