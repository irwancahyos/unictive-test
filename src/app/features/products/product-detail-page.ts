import { Component, DestroyRef, ElementRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Product, ProductReview, ProductVariantImage } from './product.model';
import { ProductService } from './product.service';
import { ProductRating } from '../../shared/components/product-rating/product-rating';
import { LoadingImage } from '../../shared/components/loading-image/loading-image';
import { WishlistService } from './wishlist.service';
import { CartService } from '../cart/cart.service';
import { flyToCart } from '../cart/cart-flight';
import { formatPrice } from '../../shared/format-price';

type DetailTab = 'Description' | 'Specifications' | 'Reviews';
type DetailState = 'loading' | 'ready' | 'invalid' | 'missing' | 'error';

@Component({
  selector: 'app-product-detail-page',
  imports: [RouterLink, ProductRating, LoadingImage],
  host: { class: 'block flex-1 bg-surface' },
  templateUrl: './product-detail-page.html',
})
export class ProductDetailPage {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(ProductService);
  readonly wishlist = inject(WishlistService);
  readonly cart = inject(CartService);
  private readonly destroyRef = inject(DestroyRef);
  readonly state = signal<DetailState>('loading');
  readonly product = signal<Product | null>(null);
  readonly reviews = signal<ProductReview[]>([]);
  readonly reviewError = signal(false);
  readonly activeTab = signal<DetailTab>('Description');
  readonly quantity = signal(1);
  readonly media = signal<ProductVariantImage[]>([]);
  readonly selectedColor = signal<string | null>(null);
  readonly selectedImageIndex = signal(0);
  readonly colors = computed(() => {
    const variants = this.media();
    if (!variants.length) return [];
    const keys = new Set(variants.map((image) => image.color_key));
    if (this.product()?.image_url) keys.add('original');
    return [...keys].sort((a, b) => a === 'original' ? -1 : b === 'original' ? 1 : a.localeCompare(b)).map((key) => ({
      key,
      image_url: variants.find((image) => image.color_key === key && image.view_key === 'main')?.image_url
        ?? variants.find((image) => image.color_key === key)?.image_url
        ?? this.product()?.image_url ?? '',
    }));
  });
  readonly galleryImages = computed(() => {
    const item = this.product();
    const color = this.selectedColor() ?? this.colors()[0]?.key;
    const images = this.media().filter((image) => image.color_key === color && !(color === 'original' && image.image_url === item?.image_url))
      .sort((a, b) => (a.view_key === 'main' ? -1 : b.view_key === 'main' ? 1 : a.view_key.localeCompare(b.view_key)))
      .map((image) => ({ image_url: image.image_url, label: image.view_key }));
    if (color === 'original' && item?.image_url) images.unshift({ image_url: item.image_url, label: 'original' });
    return images.length ? images : item?.image_url ? [{ image_url: item.image_url, label: 'original' }] : [];
  });
  readonly currentImage = computed(() => this.galleryImages()[this.selectedImageIndex()] ?? this.galleryImages()[0] ?? null);
  readonly tabs: readonly DetailTab[] = ['Description', 'Specifications', 'Reviews'];
  private requestVersion = 0;

  constructor() {
    this.wishlist.ensureLoaded();
    this.cart.ensureLoaded();
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const version = ++this.requestVersion;
      const id = params.get('id');
      this.product.set(null);
      this.media.set([]);
      this.selectedColor.set(null);
      this.selectedImageIndex.set(0);
      this.reviews.set([]);
      this.reviewError.set(false);
      this.activeTab.set('Description');
      this.quantity.set(1);
      if (!id || !/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) {
        this.state.set('invalid');
        return;
      }
      this.state.set('loading');
      this.service.getById(Number(id)).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (product) => {
          if (version !== this.requestVersion) return;
          if (!product) { this.state.set('missing'); return; }
          this.product.set(product);
          this.state.set('ready');
          this.service.reviews(product.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: (reviews) => { if (version === this.requestVersion) this.reviews.set(reviews); },
            error: () => { if (version === this.requestVersion) this.reviewError.set(true); },
          });
          this.service.variantImages(product.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: (images) => { if (version === this.requestVersion) this.media.set(images); },
            error: () => { if (version === this.requestVersion) this.media.set([]); },
          });
        },
        error: () => { if (version === this.requestVersion) this.state.set('error'); },
      });
    });
  }

  readonly cartAtLimit = computed(() => {
    const item = this.product();
    return item ? (this.cart.items().find((row) => row.product_id === item.id)?.quantity ?? 0) >= 99 : false;
  });

  addToCart(): void {
    const item = this.product();
    if (!item || !this.cart.ready() || this.cartAtLimit()) return;
    const source = (this.host.nativeElement as HTMLElement).querySelector<HTMLElement>('[data-cart-flight-source]');
    const imageUrl = this.currentImage()?.image_url ?? item.image_url;
    this.cart.add({ id: item.id, title: item.title, price: item.price, image_url: item.image_url }, this.quantity(),
      () => flyToCart(source, imageUrl));
  }

  selectColor(color: string): void {
    this.selectedColor.set(color);
    this.selectedImageIndex.set(0);
  }

  changeQuantity(delta: number): void {
    this.quantity.update((current) => Math.max(1, Math.min(99, current + delta)));
  }

  onTabKeydown(event: KeyboardEvent, tab: DetailTab): void {
    const index = this.tabs.indexOf(tab);
    const next = event.key === 'ArrowRight' ? (index + 1) % this.tabs.length
      : event.key === 'ArrowLeft' ? (index + this.tabs.length - 1) % this.tabs.length
      : event.key === 'Home' ? 0 : event.key === 'End' ? this.tabs.length - 1 : -1;
    if (next < 0) return;
    event.preventDefault();
    this.activeTab.set(this.tabs[next]);
    const buttons = (event.currentTarget as HTMLElement).parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    buttons?.[next]?.focus();
  }

  specificationEntries(): [string, string][] {
    return Object.entries(this.product()?.specifications ?? {}).filter((entry): entry is [string, string] => typeof entry[1] === 'string');
  }

  readonly formatPrice = formatPrice;
}
