import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
// import { firstValueFrom } from 'rxjs';
// import type { CustomerProfile, OrderRecord } from '../models/store.models';
import { BehaviorSubject, firstValueFrom } from 'rxjs';

export interface Session {
  token: string | null;
  user: any | null;
}

// export interface AuthResponse {
//   token: string;
//   user: CustomerProfile;
//   orders?: OrderRecord[];
// }

const TOKEN_KEY = 'cvr_auth_token';
const USER_KEY = 'cvr_user';

@Injectable({ providedIn: 'root' })

export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:3000';
  private readonly tokenKey = 'customer_session_token';

  private readonly session = new BehaviorSubject<Session>(this.readSession());
  readonly session$ = this.session.asObservable();

  private readSession(): Session {
  const token = localStorage.getItem(TOKEN_KEY);
  return this.isValid(token)
    ? { token, user: this.readStoredUser() }
    : { token: null, user: null };
}

private isValid(token: string | null): boolean {
  if (!token) return false;

  const parts = token.split('.');
  if (parts.length !== 3) return false;

  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    return !payload.exp || payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

  getSessionToken(): string {
    return localStorage.getItem(this.tokenKey) || '';
  }

  setSessionToken(token: string | null): void {
    if (token) {
      localStorage.setItem(this.tokenKey, token);
    } else {
      localStorage.removeItem(this.tokenKey);
    }
  }

  async signIn(email: string, password: string): Promise<any> {
    return firstValueFrom(
      this.http.post<any>(`${this.baseUrl}/api/auth/signin`, {
        email: email.trim(),
        password,
      })
    );
  }

  async signUp(payload: {
    name: string;
    email: string;
    mobileNumber: string;
    defaultAddress: string;
    password: string;
  }): Promise<any> {
    return firstValueFrom(
      this.http.post<any>(`${this.baseUrl}/api/auth/signup`, {
        name: payload.name.trim(),
        email: payload.email.trim(),
        mobileNumber: payload.mobileNumber.trim(),
        defaultAddress: payload.defaultAddress.trim(),
        password: payload.password,
      })
    );
  }

  async onAuthSubmit(payload: any): Promise<void> {
  const endpoint = payload.mode === 'signup' ? '/api/auth/register' : '/api/auth/login';
  const res = await firstValueFrom(
    this.http.post<{ token: string; user: any }>(`${this.baseUrl}${endpoint}`, payload)
  );
  localStorage.setItem('cvr_auth_token', res.token);
  localStorage.setItem('cvr_user', JSON.stringify(res.user));
}

readonly currentUser = signal<any | null>(this.readStoredUser());


  async authenticate(payload: any): Promise<any> {
    const endpoint = payload.mode === 'signup' ? '/api/auth/register' : '/api/auth/login';

    const body =
      payload.mode === 'signup'
        ? {
            fullName: payload.fullName,
            mobileNumber: payload.mobileNumber,
            email: payload.email,
            password: payload.password,
            address: payload.address,
          }
        : {
            email: payload.email,
            password: payload.password,
          };

    const res = await firstValueFrom(
      this.http.post<any>(`${this.baseUrl}${endpoint}`, body)
    );

    if (res?.token) {
      localStorage.setItem(TOKEN_KEY, res.token);
    }
    if (res?.user) {
      localStorage.setItem(USER_KEY, JSON.stringify(res.user));
      this.currentUser.set(res.user);
    }

    return res;
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.currentUser.set(null);
  }

   hasValidToken(): boolean {
    const token = this.getToken();
    console.log('token', token);
    if (!token) return false;

    const parts = token.split('.');
    if (parts.length !== 3) return false;

    try {
      const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(atob(normalized)) as { exp?: number };
      if (typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()) {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }
  
  private readStoredUser(): any | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as any) : null;
    } catch {
      return null;
    }
  }

}