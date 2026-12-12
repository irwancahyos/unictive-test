import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Product } from './product.model';
import { ProductService } from './product.service';
import { ProductCard } from './product-card';
import { WishlistService } from './wishlist.service';

@Component({
  selector: 'app-all-products-page',
  imports: [ProductCard],
  templateUrl: './all-products-page.html',
  host: { class: 'block flex-1 bg-surface' },
})
export class AllProductsPage {
  private readonly service = inject(ProductService);
  readonly wishlist = inject(WishlistService);
  private readonly destroyRef = inject(DestroyRef);
  readonly products = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.service.list().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (products) => {
        this.products.set(products);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set(true);
      },
    });
  }
}
