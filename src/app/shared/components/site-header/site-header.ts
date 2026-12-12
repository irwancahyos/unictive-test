import { Component, computed, DestroyRef, ElementRef, HostListener, inject, signal, viewChild } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { AuthService } from '../../../features/auth/auth.service';
import { CartService } from '../../../features/cart/cart.service';
import { ProductService } from '../../../features/products/product.service';
import { Product } from '../../../features/products/product.model';

@Component({
  selector: 'app-site-header',
  imports: [RouterLink],
  host: { class: 'sticky top-0 z-30 block' },
  templateUrl: './site-header.html',
})
export class SiteHeader {
  private readonly auth = inject(AuthService);
  readonly cart = inject(CartService);
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly products = inject(ProductService);
  private readonly destroyRef = inject(DestroyRef);
  readonly menuOpen = signal(false);
  readonly searchQuery = signal('');
  readonly searchLoading = signal(false);
  readonly searchError = signal(false);
  readonly searchProducts = signal<Product[]>([]);
  readonly searchResults = computed(() => {
    const query = this.searchQuery().trim().toLocaleLowerCase();
    return query ? this.searchProducts().filter((product) => product.title.toLocaleLowerCase().includes(query)) : this.searchProducts();
  });
  private readonly searchDialog = viewChild.required<ElementRef<HTMLDialogElement>>('searchDialog');
  private readonly searchInput = viewChild.required<ElementRef<HTMLInputElement>>('searchInput');
  private searchTrigger: HTMLElement | null = null;
  private searchRequest = 0;
  readonly profileOpen = signal(false);
  readonly accountEmail = this.auth.accountEmail;
  readonly activeMenu = signal<'home' | 'products' | null>(this.menuForUrl(this.router.url));
  private readonly logoutDialog = viewChild.required<ElementRef<HTMLDialogElement>>('logoutDialog');

  constructor() {
    this.cart.ensureLoaded();
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd), takeUntilDestroyed()).subscribe((event) => {
      this.activeMenu.set(this.menuForUrl(event.urlAfterRedirects));
      this.closeSearch();
    });
  }

  private menuForUrl(url: string): 'home' | 'products' | null {
    if (/^\/home(?:[?#]|$)/.test(url)) return 'home';
    if (/^\/(?:product|products\/[^/?]+)(?:[?#]|$)/.test(url)) return 'products';
    return null;
  }

  @HostListener('document:keydown.escape')
  closeMenus(): void {
    if (this.logoutDialog().nativeElement.open) {
      this.cancelLogout();
      return;
    }
    this.menuOpen.set(false);
    this.profileOpen.set(false);
    this.closeSearch();
  }

  openSearch(event: MouseEvent): void {
    this.searchTrigger = event.currentTarget as HTMLElement;
    this.menuOpen.set(false);
    this.profileOpen.set(false);
    this.searchQuery.set('');
    this.searchProducts.set([]);
    this.searchDialog().nativeElement.showModal();
    this.searchInput().nativeElement.focus();
    this.loadSearchProducts();
  }

  closeSearch(): void {
    if (this.searchDialog().nativeElement.open) {
      this.searchRequest++;
      this.searchDialog().nativeElement.close();
      this.searchTrigger?.focus();
      this.searchTrigger = null;
    }
  }

  loadSearchProducts(): void {
    const request = ++this.searchRequest;
    this.searchLoading.set(true);
    this.searchError.set(false);
    this.products.list().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (products) => {
        if (request !== this.searchRequest) return;
        this.searchProducts.set(products);
        this.searchLoading.set(false);
      },
      error: () => {
        if (request !== this.searchRequest) return;
        this.searchLoading.set(false);
        this.searchError.set(true);
      },
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) {
      this.closeMenus();
    }
  }

  requestLogout(): void {
    this.logoutDialog().nativeElement.showModal();
  }

  cancelLogout(): void {
    this.logoutDialog().nativeElement.close();
  }

  onDialogClick(event: MouseEvent): void {
    if (event.target === this.logoutDialog().nativeElement) this.cancelLogout();
  }

  logout(): void {
    this.logoutDialog().nativeElement.close();
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }
}
