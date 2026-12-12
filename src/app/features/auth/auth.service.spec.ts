import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { supabaseConfig } from '../../core/supabase.config';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    localStorage.clear();
    sessionStorage.clear();
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('posts email and password to Supabase Auth and stores the session', () => {
    service.login('demo@example.com', 'pass123', true).subscribe();
    const req = http.expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'demo@example.com', password: 'pass123' });
    expect(req.request.headers.get('apikey')).toBe(supabaseConfig.publishableKey);
    req.flush({ access_token: 'access', refresh_token: 'refresh', expires_in: 3600 });
    expect(service.isAuthenticated()).toBe(true);
    expect(JSON.parse(localStorage.getItem('shopease-session')!).email).toBe('demo@example.com');
    expect(localStorage.getItem('shopease-session')).toContain('access');
  });

  it('keeps a non-remembered session only in the current tab', () => {
    service.login('demo@example.com', 'pass123', false).subscribe();
    http.expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'access', refresh_token: 'refresh', expires_in: 3600,
    });
    expect(sessionStorage.getItem('shopease-session')).toContain('access');
    expect(localStorage.getItem('shopease-session')).toBeNull();
    service.logout();
    expect(service.isAuthenticated()).toBe(false);
    expect(sessionStorage.getItem('shopease-session')).toBeNull();
    expect(sessionStorage.getItem('shopease-session')).toBeNull();
  });

  it('restores the signed-in email from a remembered session', () => {
    service.login('remembered@example.com', 'pass123', true).subscribe();
    http.expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
      access_token: 'access', refresh_token: 'refresh', expires_in: 3600,
    });
    const reloaded = TestBed.runInInjectionContext(() => new AuthService());
    expect(reloaded.isAuthenticated()).toBe(true);
    expect(reloaded.accountEmail()).toBe('remembered@example.com');
    expect(localStorage.getItem('shopease-session')).toContain('remembered@example.com');
    reloaded.logout();
  });

  it('rejects an expired session on reload', () => {
    sessionStorage.setItem('shopease-session', JSON.stringify({
      accessToken: 'old', refreshToken: 'old-refresh', expiresAt: Date.now() - 1000,
    }));
    const reloaded = TestBed.runInInjectionContext(() => new AuthService());
    expect(reloaded.isAuthenticated()).toBe(false);
    expect(sessionStorage.getItem('shopease-session')).toBeNull();
  });

  it('stops reporting an active session after the token expires', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-11T00:00:00Z'));
      service.login('demo@example.com', 'pass123', false).subscribe();
      http.expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush({
        access_token: 'access', refresh_token: 'refresh', expires_in: 60,
      });
      expect(service.isAuthenticated()).toBe(true);
      vi.advanceTimersByTime(60_001);
      expect(service.isAuthenticated()).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not persist credentials on a failed request', () => {
    service.login('demo@example.com', 'wrong', true).subscribe({ error: () => {} });
    http.expectOne(`${supabaseConfig.url}/auth/v1/token?grant_type=password`).flush(
      { error: 'invalid_grant' }, { status: 400, statusText: 'Bad Request' },
    );
    expect(service.isAuthenticated()).toBe(false);
    expect(localStorage.getItem('shopease-session')).toBeNull();
  });
});
