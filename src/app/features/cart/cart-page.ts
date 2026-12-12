import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from './cart.service';
import { LoadingImage } from '../../shared/components/loading-image/loading-image';
import { formatPrice } from '../../shared/format-price';

@Component({
  selector: 'app-cart-page',
  imports: [RouterLink, LoadingImage],
  host: { class: 'flex flex-1 flex-col bg-canvas' },
  templateUrl: './cart-page.html',
})
export class CartPage {
  readonly cart = inject(CartService);

  constructor() { this.cart.ensureLoaded(); }

  readonly price = formatPrice;
}
