import { Component } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { inject, signal } from '@angular/core';
import { filter } from 'rxjs';
import { SiteHeader } from './shared/components/site-header/site-header';
import { NgxSonnerToaster } from 'ngx-sonner';
import { SiteFooter } from './shared/components/site-footer/site-footer';

@Component({
  imports: [RouterOutlet, SiteHeader, SiteFooter, NgxSonnerToaster],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly router = inject(Router);
  readonly showCatalogHeader = signal(this.isCatalogRoute(this.router.url));

  constructor() {
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe((event) => {
      this.showCatalogHeader.set(this.isCatalogRoute(event.urlAfterRedirects));
    });
  }

  private isCatalogRoute(url: string): boolean {
    return /^\/(home|product|products\/[^/?]+)(?:[?#]|$)/.test(url);
  }
}
