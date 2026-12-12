import { Component, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product } from './product.model';
import { ProductRating } from '../../shared/components/product-rating/product-rating';
import { LoadingImage } from '../../shared/components/loading-image/loading-image';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, ProductRating, LoadingImage],
  templateUrl: './product-card.html',
  host: { class: 'block min-w-0' },
})
export class ProductCard {
  readonly product = input.required<Product>();
  readonly selected = signal(false);

  toggleFavorite(): void {
    this.selected.update((selected) => !selected);
  }

  formatPrice(price: number): string {
    return `$${Number(price).toFixed(2)}`;
  }
}
