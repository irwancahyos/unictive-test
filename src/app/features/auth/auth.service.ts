import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { tap } from 'rxjs';
import { supabaseConfig } from '../../core/supabase.config';

interface AuthResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

interface Session {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  email?: string;
}

const sessionKey = 'shopease-session';

function readSession(): Session | null {
  for (const storage of [sessionStorage, localStorage]) {
    try {
      const saved = storage.getItem(sessionKey);
      if (!saved) continue;
      const value: Session = JSON.parse(saved);
      if (typeof value.accessToken === 'string' && typeof value.expiresAt === 'number' && value.expiresAt > Date.now()) {
        return value;
      }
      storage.removeItem(sessionKey);
    } catch {
      // Invalid or unavailable browser storage is treated as a signed-out session.
    }
  }
  return null;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly session = signal<Session | null>(readSession());
  private readonly expiryTick = signal(0);
  private readonly sessionRevision = signal(0);
  private expiryTimer: ReturnType<typeof setTimeout> | null = null;
  readonly isAuthenticated = computed(() => {
    this.expiryTick();
    return this.accessToken !== null;
  });
  readonly accountEmail = computed(() => this.isAuthenticated() ? this.session()?.email ?? null : null);
  readonly sessionIdentity = computed(() => this.isAuthenticated() ? `${this.sessionRevision()}:${this.session()?.accessToken}` : null);

  constructor() {
    this.scheduleExpiry();
  }

  private scheduleExpiry(): void {
    if (this.expiryTimer) clearTimeout(this.expiryTimer);
    const session = this.session();
    if (!session) return;
    const remaining = session.expiresAt - Date.now();
    if (remaining <= 0) {
      this.logout();
      return;
    }
    this.expiryTimer = setTimeout(() => {
      this.expiryTick.update((value) => value + 1);
      this.logout();
    }, remaining);
  }

  get accessToken(): string | null {
    const current = this.session();
    return current && current.expiresAt > Date.now() ? current.accessToken : null;
  }

  login(email: string, password: string, remember: boolean) {
    return this.http.post<AuthResponse>(`${supabaseConfig.url}/auth/v1/token?grant_type=password`,
      { email, password }, { headers: { apikey: supabaseConfig.publishableKey } },
    ).pipe(tap(({ access_token, refresh_token, expires_in }) => {
      const session: Session = {
        accessToken: access_token,
        refreshToken: refresh_token,
        expiresAt: Date.now() + expires_in * 1000,
        email,
      };
      this.sessionRevision.update((revision) => revision + 1);
      this.session.set(session);
      this.scheduleExpiry();
      try {
        localStorage.removeItem(sessionKey);
        sessionStorage.removeItem(sessionKey);
        (remember ? localStorage : sessionStorage).setItem(sessionKey, JSON.stringify(session));
      } catch {
        // The in-memory session remains usable when browser storage is blocked.
      }
    }));
  }

  logout(): void {
    if (this.expiryTimer) clearTimeout(this.expiryTimer);
    this.expiryTimer = null;
    this.sessionRevision.update((revision) => revision + 1);
    this.session.set(null);
    try {
      localStorage.removeItem(sessionKey);
      sessionStorage.removeItem(sessionKey);
    } catch {
      // The in-memory session is cleared even when storage is unavailable.
    }
  }
}
