import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { routes } from '../../app.routes';
import { toastState } from 'ngx-sonner';
import { LoginPage } from './login-page';
import { supabaseConfig } from '../../core/supabase.config';

describe('LoginPage', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    toastState.reset();
    TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter(routes)],
    });
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('shows validation errors and does not submit empty fields', async () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement).querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Enter your email address');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Enter your password');
    TestBed.inject(HttpTestingController).expectNone(`${supabaseConfig.url}/auth/v1/token?grant_type=password`);
  });

  it('takes the signed-in user to the protected home shell', async () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    fixture.componentInstance.form.setValue({ email: 'demo@example.com', password: 'pass123', remember: false });
    (fixture.nativeElement as HTMLElement).querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    TestBed.inject(HttpTestingController).expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'access', refresh_token: 'refresh', expires_in: 3600,
    });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(toastState.toasts()).toHaveLength(1);
    expect(toastState.toasts()[0].type).toBe('success');
    expect(toastState.toasts()[0].title).toBe('Signed in successfully.');
    expect(TestBed.inject(Router).url).toBe('/home');
  });

  it('shows an actionable error when credentials are rejected', async () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    fixture.componentInstance.form.setValue({ email: 'demo@example.com', password: 'wrong', remember: false });
    (fixture.nativeElement as HTMLElement).querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    TestBed.inject(HttpTestingController).expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush(
      { error: 'invalid_grant' }, { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();
    const toasts = toastState.toasts();
    expect(toasts).toHaveLength(1);
    expect(toasts[0].title).toBe('Email or password is incorrect. Please try again.');
    expect(toasts[0].type).toBe('error');
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')).toBeNull();
  });

  it('keeps backend errors in the toast library rather than the login form', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    fixture.componentInstance.form.setValue({ email: 'demo@example.com', password: 'pass123', remember: false });
    (fixture.nativeElement as HTMLElement).querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    TestBed.inject(HttpTestingController).expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush(
      { error: 'unavailable' }, { status: 503, statusText: 'Service Unavailable' },
    );
    expect(toastState.toasts()[0].title).toContain('Unable to sign in right now');
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')).toBeNull();
  });

  it('displays the supplied platform icon beside the ShopEase wordmark', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const logo = (fixture.nativeElement as HTMLElement).querySelector('img[src="/image/platform-icon.png"]');
    expect(logo).not.toBeNull();
    expect(logo?.getAttribute('alt')).toBe('');
  });

  it('lays out email and password fields as separate block rows', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const fields = [...(fixture.nativeElement as HTMLElement).querySelectorAll('app-form-field')];
    expect(fields).toHaveLength(2);
    expect(fields.every((field) => field.classList.contains('block'))).toBe(true);
  });

  it('keeps the login page at least one viewport tall on mobile so the footer requires scrolling', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    expect(page.classList.contains('min-h-dvh')).toBe(true);
    expect(page.classList.contains('md:min-h-0')).toBe(true);
  });

  it('uses the card white background across the mobile login area', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    expect(page.classList.contains('bg-surface')).toBe(true);
    expect(page.classList.contains('md:bg-transparent')).toBe(true);
  });

  it('adds mobile side spacing while preserving tablet card alignment', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const main = (fixture.nativeElement as HTMLElement).querySelector('main')!;
    expect(main.classList.contains('px-6')).toBe(true);
    expect(main.classList.contains('md:px-4')).toBe(true);
  });

  it('shows the login card styling only from tablet width upward', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const card = (fixture.nativeElement as HTMLElement).querySelector('section')!;
    expect(card.classList.contains('bg-surface')).toBe(false);
    expect(card.classList.contains('border')).toBe(false);
    expect(card.classList.contains('shadow-[0_18px_55px_-17px_rgba(23,42,77,0.17)]')).toBe(false);
    expect(card.classList.contains('md:bg-surface')).toBe(true);
    expect(card.classList.contains('md:border')).toBe(true);
    expect(card.classList.contains('md:shadow-[0_18px_55px_-17px_rgba(23,42,77,0.17)]')).toBe(true);
  });

  it('uses matching 4px corners and borders for form fields and Google login', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const fields = [...root.querySelectorAll('app-form-field > div > div')];
    const googleButton = [...root.querySelectorAll('button')].find((button) => button.textContent?.includes('Login with Google'));

    expect(fields).toHaveLength(2);
    expect(googleButton).toBeDefined();
    expect(googleButton!.classList.contains('opacity-60')).toBe(false);
    const loginButton = root.querySelector('button[type="submit"]')!;
    expect(fields.every((element) => element.classList.contains('rounded-[4px]'))).toBe(true);
    expect(googleButton!.classList.contains('rounded-sm')).toBe(true);
    for (const element of [...fields, googleButton!]) {
      expect(element.classList.contains('border')).toBe(true);
      expect(element.classList.contains('border-line')).toBe(true);
      expect(element.classList.contains('shadow-sm')).toBe(false);
      expect(element.classList.contains('h-11')).toBe(true);
    }
    expect(loginButton.classList.contains('h-11')).toBe(true);
  });

  it('marks unavailable actions as disabled', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const buttons = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button[disabled]')];
    expect(buttons.map((button) => button.textContent?.trim())).toEqual(expect.arrayContaining([
      'Forgot password?', 'Login with Google', 'Sign up',
    ]));
  });
});
