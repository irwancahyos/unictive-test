import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product } from './product.model';
import { ProductRating } from '../../shared/components/product-rating/product-rating';
import { LoadingImage } from '../../shared/components/loading-image/loading-image';
import { WishlistService } from './wishlist.service';
import { formatPrice } from '../../shared/format-price';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, ProductRating, LoadingImage],
  templateUrl: './product-card.html',
  host: { class: 'block min-w-0' },
})
export class ProductCard {
  readonly product = input.required<Product>();
  readonly wishlist = inject(WishlistService);

  constructor() { this.wishlist.ensureLoaded(); }

  toggleFavorite(): void {
    this.wishlist.toggle(this.product().id);
  }

  readonly formatPrice = formatPrice;
}
