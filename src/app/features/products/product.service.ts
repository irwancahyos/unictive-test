import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { defer, map, throwError } from 'rxjs';
import { supabaseConfig } from '../../core/supabase.config';
import { AuthService } from '../auth/auth.service';
import { Product, ProductReview, ProductVariantImage } from './product.model';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly endpoint = `${supabaseConfig.url}/rest/v1/products`;

  list() {
    return defer(() => {
      const headers = this.authHeaders();
      return headers
        ? this.http.get<Product[]>(this.endpoint, { headers, params: { select: '*' } })
        : throwError(() => new Error('Sign in to view products.'));
    });
  }

  getById(id: number) {
    return defer(() => {
      const headers = this.authHeaders();
      return headers
        ? this.http.get<Product[]>(this.endpoint, { headers, params: { select: '*', id: `eq.${id}` } })
          .pipe(map((products) => products[0] ?? null))
        : throwError(() => new Error('Sign in to view products.'));
    });
  }

  reviews(productId: number) {
    return defer(() => {
      const headers = this.authHeaders();
      return headers
        ? this.http.get<ProductReview[]>(`${supabaseConfig.url}/rest/v1/product_reviews`, {
            headers, params: { select: '*', product_id: `eq.${productId}`, order: 'created_at.desc' },
          })
        : throwError(() => new Error('Sign in to view reviews.'));
    });
  }

  variantImages(productId: number) {
    return defer(() => {
      const headers = this.authHeaders();
      return headers
        ? this.http.get<ProductVariantImage[]>(`${supabaseConfig.url}/rest/v1/product_variant_images`, {
            headers, params: { select: '*', product_id: `eq.${productId}`, order: 'color_key.asc,view_key.asc' },
          })
        : throwError(() => new Error('Sign in to view product images.'));
    });
  }

  private authHeaders(): HttpHeaders | null {
    const token = this.auth.accessToken;
    return token ? new HttpHeaders({ apikey: supabaseConfig.publishableKey, Authorization: `Bearer ${token}` }) : null;
  }
}
