import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './features/auth/auth.service';
import { supabaseConfig } from './core/supabase.config';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(async () => {
    // jsdom does not implement native dialog methods; browser coverage checks the real modal.
    HTMLDialogElement.prototype.showModal ??= function () { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close ??= function () { this.removeAttribute('open'); };
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter(routes)],
    })
      .compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('displays the login page at the default route', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/login');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Welcome Back!');
  });

  it('shows the supplied 404 art for an unknown route and guards the way back home', async () => {
    sessionStorage.clear();
    localStorage.clear();
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/missing-page');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(router.url).toBe('/missing-page');
    expect(root.querySelector('img[src="/image/shopease-404-3d.png"]')?.getAttribute('alt')).toContain('Page not found');
    const homeLink = root.querySelector<HTMLAnchorElement>('app-not-found-page a[href="/home"]');
    expect(homeLink?.textContent).toContain('Back to Home');
    homeLink!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(router.url).toBe('/login');
  });

  it('shows catalog navigation only on protected pages and signs out from the header', async () => {
    sessionStorage.clear();
    localStorage.clear();
    const auth = TestBed.inject(AuthService);
    auth.login('demo@example.com', 'password', false).subscribe();
    TestBed.inject(HttpTestingController).expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'access', refresh_token: 'refresh', expires_in: 3600,
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/home');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('header nav[aria-label="Main navigation"]')).not.toBeNull();
    expect(root.querySelector('header a[href="/home"]')).not.toBeNull();
    (root.querySelector('header button[aria-label="Profile"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    (root.querySelector('[aria-label="Profile menu"] button[aria-label="Log out"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(root.querySelector('dialog[aria-labelledby="logout-title"]')).not.toBeNull();
    expect(auth.isAuthenticated()).toBe(true);
    expect(router.url).toBe('/home');
    (root.querySelector('dialog button[aria-label="Confirm log out"]') as HTMLButtonElement).click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(router.url).toBe('/login');
    expect(auth.isAuthenticated()).toBe(false);
    expect(root.querySelector('header')).toBeNull();
  });

  it('highlights only the active menu on home, product list, and product detail', async () => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.inject(AuthService).login('demo@example.com', 'password', false).subscribe();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'access', refresh_token: 'refresh', expires_in: 3600,
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    const root = fixture.nativeElement as HTMLElement;
    const menuLinks = (nav: string) => ({
      home: root.querySelector<HTMLAnchorElement>(`${nav} a[href="/home"]`)!,
      products: root.querySelector<HTMLAnchorElement>(`${nav} a[href="/product"]`)!,
    });
    const expectActive = (active: 'home' | 'products') => {
      for (const nav of ['nav[aria-label="Main navigation"]', 'nav[aria-label="Mobile navigation"]']) {
        const links = menuLinks(nav);
        expect(links[active].classList.contains('text-primary')).toBe(true);
        expect(links[active].getAttribute('aria-current')).toBe('page');
        const inactive = active === 'home' ? links.products : links.home;
        expect(inactive.classList.contains('text-primary')).toBe(false);
        expect(inactive.getAttribute('aria-current')).toBeNull();
      }
    };

    await router.navigateByUrl('/home');
    http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*`).flush([]);
    fixture.detectChanges();
    expectActive('home');

    await router.navigateByUrl('/product');
    http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*`).flush([]);
    fixture.detectChanges();
    expectActive('products');

    await router.navigateByUrl('/products/1');
    http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*&id=eq.1`).flush([]);
    fixture.detectChanges();
    expectActive('products');
    http.match((req) => req.url.endsWith('/product_wishlist') && req.method === 'GET').forEach((request) => request.flush([]));
    http.match((req) => req.url.endsWith('/cart_items') && req.method === 'GET').forEach((request) => request.flush([]));
    http.verify();
  });

  it('keeps the catalog header and footer on the product list and detail routes', async () => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.inject(AuthService).login('demo@example.com', 'password', false).subscribe();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'access', refresh_token: 'refresh', expires_in: 3600,
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/product');
    http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*`).flush([]);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(router.url).toBe('/product');
    expect(root.querySelector('header nav[aria-label="Main navigation"] a[href="/product"]')?.textContent).toBe('Products');
    expect(root.querySelector('nav[aria-label="Mobile navigation"] a[href="/product"]')?.textContent).toBe('Products');
    expect(root.querySelector('app-site-footer')).not.toBeNull();
    await router.navigateByUrl('/products/1');
    http.expectOne(`${supabaseConfig.url}/rest/v1/products?select=*&id=eq.1`).flush([]);
    fixture.detectChanges();
    expect(root.querySelector('header nav[aria-label="Main navigation"] a[href="/product"]')).not.toBeNull();
    expect(root.querySelector('app-site-footer')).not.toBeNull();
    http.match((req) => req.url.endsWith('/product_wishlist') && req.method === 'GET').forEach((request) => request.flush([]));
    http.match((req) => req.url.endsWith('/cart_items') && req.method === 'GET').forEach((request) => request.flush([]));
    http.verify();
  });

  it('opens the mobile navigation with a usable Home link', async () => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.inject(AuthService).login('demo@example.com', 'password', false).subscribe();
    TestBed.inject(HttpTestingController).expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'access', refresh_token: 'refresh', expires_in: 3600,
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/home');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const toggle = root.querySelector('button[aria-label="Toggle menu"]') as HTMLButtonElement;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(root.querySelector('nav[aria-label="Mobile navigation"] a[href="/home"]')).not.toBeNull();
  });

  it('shows the signed-in email at the top of the mobile menu', async () => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.inject(AuthService).login('mobile@example.com', 'password', false).subscribe();
    TestBed.inject(HttpTestingController).expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'access', refresh_token: 'refresh', expires_in: 3600,
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/home');
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button[aria-label="Toggle menu"]')!.click();
    fixture.detectChanges();
    const nav = (fixture.nativeElement as HTMLElement).querySelector('nav[aria-label="Mobile navigation"]')!;
    const account = nav.firstElementChild!;
    expect(account.textContent).toContain('mobile@example.com');
    expect(account.textContent).toContain('My account');
    expect(account.querySelector('[aria-label="Account avatar"]')).toBeNull();
    expect(nav.lastElementChild?.getAttribute('aria-label')).toBe('Log out');
  });

  it('shows a dimmed backdrop and close icon when mobile menu opens, then closes on backdrop click', async () => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.inject(AuthService).login('demo@example.com', 'password', false).subscribe();
    TestBed.inject(HttpTestingController).expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'access', refresh_token: 'refresh', expires_in: 3600,
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/home');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const toggle = root.querySelector('button[aria-label="Toggle menu"]') as HTMLButtonElement;
    toggle.click();
    fixture.detectChanges();
    const backdrop = root.querySelector('button[aria-label="Close menu"]') as HTMLButtonElement;
    expect(backdrop).not.toBeNull();
    expect(backdrop.classList.contains('bg-overlay/40')).toBe(true);
    expect(toggle.querySelector('[data-icon="close"]')?.classList.contains('hidden')).toBe(false);
    expect(toggle.querySelector('[data-icon="menu"]')?.classList.contains('hidden')).toBe(true);
    backdrop.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.querySelector('[data-icon="close"]')?.classList.contains('hidden')).toBe(true);
    expect(root.querySelector('nav[aria-label="Mobile navigation"]')?.hasAttribute('inert')).toBe(true);
  });

  it('slides the mobile panel without moving page layout and skips animation for reduced motion', async () => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.inject(AuthService).login('demo@example.com', 'password', false).subscribe();
    TestBed.inject(HttpTestingController).expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'access', refresh_token: 'refresh', expires_in: 3600,
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/home');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const nav = root.querySelector('nav[aria-label="Mobile navigation"]')!;
    expect(nav.classList.contains('-translate-y-full')).toBe(true);
    expect(nav.classList.contains('motion-reduce:duration-0')).toBe(true);
    (root.querySelector('button[aria-label="Toggle menu"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(nav.classList.contains('translate-y-0')).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(nav.hasAttribute('inert')).toBe(true);
  });

  it('opens a mobile menu over the page with logout as its last action', async () => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.inject(AuthService).login('demo@example.com', 'password', false).subscribe();
    TestBed.inject(HttpTestingController).expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'access', refresh_token: 'refresh', expires_in: 3600,
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/home');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    (root.querySelector('button[aria-label="Toggle menu"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    const nav = root.querySelector('nav[aria-label="Mobile navigation"]')!;
    expect(nav.closest('header')?.classList.contains('relative')).toBe(true);
    expect(nav.classList.contains('absolute')).toBe(true);
    expect(nav.lastElementChild?.getAttribute('aria-label')).toBe('Log out');
    expect(nav.querySelector('button[aria-label="Log out"]')?.classList.contains('text-error')).toBe(true);
    expect(root.querySelector('button[aria-label="Profile"]')?.parentElement?.classList.contains('hidden')).toBe(true);
    (nav.querySelector('button[aria-label="Log out"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(root.querySelector('dialog[aria-labelledby="logout-title"]')).not.toBeNull();
    expect(TestBed.inject(AuthService).isAuthenticated()).toBe(true);
    (root.querySelector('dialog button[aria-label="Confirm log out"]') as HTMLButtonElement).click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(router.url).toBe('/login');
    expect(TestBed.inject(AuthService).isAuthenticated()).toBe(false);
  });

  it('shows the signed-in email in the desktop profile popover', async () => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.inject(AuthService).login('desktop@example.com', 'password', false).subscribe();
    TestBed.inject(HttpTestingController).expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'access', refresh_token: 'refresh', expires_in: 3600,
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/home');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('button[aria-label="Profile"]')!.click();
    fixture.detectChanges();
    const popover = root.querySelector('[aria-label="Profile menu"]')!;
    expect(popover.textContent).toContain('desktop@example.com');
    expect(popover.textContent).toContain('My account');
    expect(popover.querySelector('[aria-label="Account avatar"] svg')).not.toBeNull();
    const identity = popover.querySelector('[data-account-identity]')!;
    expect(identity.classList.contains('flex')).toBe(true);
    expect(identity.querySelector('[aria-label="Account avatar"]')?.nextElementSibling?.textContent).toContain('My account');
    expect(identity.querySelector('[aria-label="Account avatar"]')?.nextElementSibling?.textContent).toContain('desktop@example.com');
    expect(popover.querySelector('button[aria-label="Log out"]')).not.toBeNull();
  });

  it('shows a plain logout dialog with compact buttons and an unbordered Cancel action', async () => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.inject(AuthService).login('demo@example.com', 'password', false).subscribe();
    TestBed.inject(HttpTestingController).expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'access', refresh_token: 'refresh', expires_in: 3600,
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/home');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const profile = root.querySelector('button[aria-label="Profile"]') as HTMLButtonElement;
    expect(profile.classList.contains('cursor-pointer')).toBe(true);
    profile.click();
    fixture.detectChanges();
    const popoverLogout = root.querySelector('[aria-label="Profile menu"] button[aria-label="Log out"]') as HTMLButtonElement;
    expect(popoverLogout.classList.contains('cursor-pointer')).toBe(true);
    popoverLogout.click();
    fixture.detectChanges();
    const dialog = root.querySelector('dialog[open]')!;
    const cancel = dialog.querySelector('button[aria-label="Cancel log out"]')!;
    const confirm = dialog.querySelector('button[aria-label="Confirm log out"]')!;
    expect(cancel.classList.contains('cursor-pointer')).toBe(true);
    expect(confirm.classList.contains('cursor-pointer')).toBe(true);
    expect(dialog.querySelector('svg')).toBeNull();
    expect(cancel.classList.contains('rounded-sm')).toBe(true);
    expect(confirm.classList.contains('rounded-sm')).toBe(true);
    expect(cancel.classList.contains('py-1.5')).toBe(true);
    expect(confirm.classList.contains('py-1.5')).toBe(true);
    expect(cancel.classList.contains('border')).toBe(false);
    expect(cancel.classList.contains('focus-visible:outline-2')).toBe(true);
  });

  it('keeps the session when the logout dialog is cancelled', async () => {
    sessionStorage.clear();
    localStorage.clear();
    const auth = TestBed.inject(AuthService);
    auth.login('demo@example.com', 'password', false).subscribe();
    TestBed.inject(HttpTestingController).expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'access', refresh_token: 'refresh', expires_in: 3600,
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/home');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    (root.querySelector('button[aria-label="Profile"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    (root.querySelector('[aria-label="Profile menu"] button[aria-label="Log out"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    (root.querySelector('dialog button[aria-label="Cancel log out"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(root.querySelector('dialog[open]')).toBeNull();
    expect(auth.isAuthenticated()).toBe(true);
    expect(router.url).toBe('/home');
  });

  it('keeps the session when Escape dismisses the logout dialog', async () => {
    sessionStorage.clear();
    localStorage.clear();
    const auth = TestBed.inject(AuthService);
    auth.login('demo@example.com', 'password', false).subscribe();
    TestBed.inject(HttpTestingController).expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'access', refresh_token: 'refresh', expires_in: 3600,
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/home');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    (root.querySelector('button[aria-label="Profile"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    (root.querySelector('[aria-label="Profile menu"] button[aria-label="Log out"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(root.querySelector('dialog[open]')).toBeNull();
    expect(auth.isAuthenticated()).toBe(true);
    expect(router.url).toBe('/home');
  });

  it('opens desktop profile popover and closes it on Escape or outside click', async () => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.inject(AuthService).login('demo@example.com', 'password', false).subscribe();
    TestBed.inject(HttpTestingController).expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'access', refresh_token: 'refresh', expires_in: 3600,
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/home');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const profile = root.querySelector('button[aria-label="Profile"]') as HTMLButtonElement;
    expect(profile.getAttribute('aria-expanded')).toBe('false');
    profile.click();
    fixture.detectChanges();
    expect(profile.getAttribute('aria-expanded')).toBe('true');
    expect(root.querySelector('[aria-label="Profile menu"] button[aria-label="Log out"]')).not.toBeNull();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(root.querySelector('[aria-label="Profile menu"]')).toBeNull();
    profile.click();
    fixture.detectChanges();
    document.body.click();
    fixture.detectChanges();
    expect(root.querySelector('[aria-label="Profile menu"]')).toBeNull();
  });

  it('shows the menu footer above copyright on home but only copyright on login', async () => {
    sessionStorage.clear();
    localStorage.clear();
    const auth = TestBed.inject(AuthService);
    auth.login('demo@example.com', 'password', false).subscribe();
    TestBed.inject(HttpTestingController).expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'access', refresh_token: 'refresh', expires_in: 3600,
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/home');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const footer = root.querySelector('footer')!;
    expect(footer.querySelector('img[src="/image/platform-icon.png"]')).not.toBeNull();
    expect(footer.textContent).toContain('Customer Service');
    expect(footer.textContent).toContain('Company');
    expect(footer.textContent).toContain('Categories');
    expect(footer.textContent).toContain('© 2024 ShopEase. All rights reserved.');
    expect(footer.querySelectorAll('a')).toHaveLength(0);

    await router.navigateByUrl('/login');
    fixture.detectChanges();
    expect(root.querySelector('footer')?.textContent).not.toContain('Customer Service');
    expect(root.querySelector('footer')?.textContent).toContain('© 2024 ShopEase. All rights reserved.');
  });

  it('places the brand above two mobile menu columns while keeping desktop four columns', async () => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.inject(AuthService).login('demo@example.com', 'password', false).subscribe();
    TestBed.inject(HttpTestingController).expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'access', refresh_token: 'refresh', expires_in: 3600,
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/home');
    fixture.detectChanges();
    const footerGrid = (fixture.nativeElement as HTMLElement).querySelector('footer .grid')!;
    expect(footerGrid.classList.contains('min-[360px]:grid-cols-2')).toBe(true);
    expect(footerGrid.classList.contains('lg:grid-cols-4')).toBe(true);
    expect(footerGrid.firstElementChild?.classList.contains('min-[360px]:col-span-2')).toBe(true);
    expect(footerGrid.firstElementChild?.classList.contains('lg:col-span-1')).toBe(true);
    expect(footerGrid.querySelector('[aria-label="Social platforms"]')?.classList.contains('mt-1.5')).toBe(true);
  });

  it('shows the four social icons beneath the catalog footer description without fake links', async () => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.inject(AuthService).login('demo@example.com', 'password', false).subscribe();
    TestBed.inject(HttpTestingController).expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'access', refresh_token: 'refresh', expires_in: 3600,
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/home');
    fixture.detectChanges();
    const footer = (fixture.nativeElement as HTMLElement).querySelector('footer')!;
    const icons = footer.querySelectorAll('[aria-label="Social platforms"] svg');
    expect(icons).toHaveLength(4);
    expect(footer.querySelector('[aria-label="Social platforms"] a')).toBeNull();
  });

  it('renders the ShopEase copyright in a footer', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const footer = (fixture.nativeElement as HTMLElement).querySelector('footer');
    expect(footer?.textContent?.trim()).toBe('© 2024 ShopEase. All rights reserved.');
    expect(footer?.querySelector('p')?.parentElement?.classList.contains('font-medium')).toBe(true);
    expect(footer?.querySelector('p')?.parentElement?.classList.contains('bg-canvas')).toBe(true);
  });
});
