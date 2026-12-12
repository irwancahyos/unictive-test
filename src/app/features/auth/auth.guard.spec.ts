import { Component } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { supabaseConfig } from '../../core/supabase.config';
import { AuthService } from './auth.service';
import { authGuard } from './auth.guard';

@Component({ template: '<router-outlet />', imports: [RouterOutlet] })
class TestShell {}

@Component({ template: 'Protected content' })
class ProtectedPage {}

@Component({ template: 'Login' })
class LoginStub {}

describe('authGuard', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideHttpClientTesting(),
        provideRouter([
          { path: 'login', component: LoginStub },
          { path: 'home', component: ProtectedPage, canActivate: [authGuard] },
          { path: 'products/:id', component: ProtectedPage, canActivate: [authGuard] },
          { path: 'product', component: ProtectedPage, canActivate: [authGuard] },
        ]),
      ],
    });
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    TestBed.inject(AuthService).logout();
  });

  it.each(['/home', '/product', '/products/1'])('redirects signed-out access to %s toward login', async (url) => {
    const fixture = TestBed.createComponent(TestShell);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl(url);
    fixture.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/login');
    expect(fixture.nativeElement.textContent).not.toContain('Protected content');
  });

  it('allows access after the user signs in', async () => {
    const auth = TestBed.inject(AuthService);
    auth.login('demo@example.com', 'password', false).subscribe();
    TestBed.inject(HttpTestingController).expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'user-access-token', refresh_token: 'refresh', expires_in: 3600,
    });
    const fixture = TestBed.createComponent(TestShell);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/products/1');
    fixture.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/products/1');
    expect(fixture.nativeElement.textContent).toContain('Protected content');
  });

  it('blocks the same protected route after logout', async () => {
    const auth = TestBed.inject(AuthService);
    auth.login('demo@example.com', 'password', false).subscribe();
    TestBed.inject(HttpTestingController).expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'user-access-token', refresh_token: 'refresh', expires_in: 3600,
    });
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/home');
    expect(router.url).toBe('/home');
    auth.logout();
    await router.navigateByUrl('/products/1');
    expect(router.url).toBe('/login');
  });
});
