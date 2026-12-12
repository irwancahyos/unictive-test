import { Component, ElementRef, HostListener, inject, signal, viewChild } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { AuthService } from '../../../features/auth/auth.service';

@Component({
  selector: 'app-site-header',
  imports: [RouterLink],
  templateUrl: './site-header.html',
})
export class SiteHeader {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);
  readonly menuOpen = signal(false);
  readonly profileOpen = signal(false);
  readonly accountEmail = this.auth.accountEmail;
  readonly activeMenu = signal<'home' | 'products' | null>(this.menuForUrl(this.router.url));
  private readonly logoutDialog = viewChild.required<ElementRef<HTMLDialogElement>>('logoutDialog');

  constructor() {
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd), takeUntilDestroyed()).subscribe((event) => {
      this.activeMenu.set(this.menuForUrl(event.urlAfterRedirects));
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
