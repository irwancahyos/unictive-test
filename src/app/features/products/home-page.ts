import { afterNextRender, Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { register, type SwiperContainer } from 'swiper/element';
import { A11y, Autoplay } from 'swiper/modules';

register();
import { Product } from './product.model';
import { ProductService } from './product.service';
import { RouterLink } from '@angular/router';
import { ProductCard } from './product-card';
import { WishlistService } from './wishlist.service';

interface PromoBanner {
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
}

@Component({
  selector: 'app-home-page',
  host: { class: 'block flex-1 bg-surface' },
  templateUrl: './home-page.html',
  imports: [RouterLink, ProductCard],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class HomePage {
  private readonly productsService = inject(ProductService);
  readonly wishlist = inject(WishlistService);
  private readonly destroyRef = inject(DestroyRef);
  readonly products = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly catalog = computed(() => this.products().filter((product) => product.featured));
  readonly banners: readonly PromoBanner[] = [
    {
      eyebrow: 'New Collection 2024',
      title: 'Discover Style That Inspires',
      description: 'Browse our latest collection of premium products crafted for you.',
      image: '/image/banner-transparant-bag.png',
      imageAlt: 'Backpack, white sneaker and watch',
    },
    {
      eyebrow: 'Sound essentials',
      title: 'Find Your Everyday Sound',
      description: 'Discover audio accessories for your daily routine.',
      image: '/image/headphone-speaker-earbud.png',
      imageAlt: 'Headphones, speaker and earbuds',
    },
    {
      eyebrow: 'Everyday carry',
      title: 'Make Every Day Yours',
      description: 'Explore thoughtful essentials for work and beyond.',
      image: '/image/tumbler-notebook-kacamata.png',
      imageAlt: 'Tumbler, notebook and sunglasses',
    },
  ];
  readonly currentSlide = signal(0);
  private readonly carousel = viewChild.required<ElementRef<SwiperContainer>>('carousel');

  constructor() {
    afterNextRender(() => {
      const element = this.carousel().nativeElement;
      Object.assign(element, {
        modules: [A11y, Autoplay],
        loop: true,
        speed: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1000,
        autoplay: { delay: 5000, disableOnInteraction: false },
        a11y: { enabled: true },
      });
      element.initialize();
      this.destroyRef.onDestroy(() => element.swiper?.destroy(true, true));
    });
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.productsService.list().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (products) => {
        this.products.set(products);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  onSlideChange(event: Event): void {
    const [swiper] = (event as CustomEvent<[SwiperContainer['swiper']]>).detail;
    this.currentSlide.set(swiper.realIndex);
  }

  moveSlide(direction: number): void {
    const swiper = this.carousel().nativeElement.swiper;
    if (!swiper) return;
    if (direction > 0) swiper.slideNext();
    else swiper.slidePrev();
  }

  selectSlide(index: number): void {
    if (index >= 0 && index < this.banners.length) {
      this.carousel().nativeElement.swiper?.slideToLoop(index);
    }
  }
}
