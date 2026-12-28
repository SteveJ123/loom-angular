import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Session {
  token: string | null;
  user: any | null;
}

const TOKEN_KEY = 'cvr_auth_token';
const USER_KEY = 'cvr_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);  
  // private readonly baseUrl = 'http://localhost:3000';
  private readonly baseUrl = environment.apiBaseUrl;

  private readonly session = new BehaviorSubject<Session>(this.readSession());
  readonly session$ = this.session.asObservable();
  readonly currentUser = signal<any | null>(this.session.value.user);

  constructor() {
    window.addEventListener('storage', () => this.sync());
    setInterval(() => this.sync(), 1000);
  }

  authenticate(payload: any): Promise<any> {
    const { mode, ...body } = payload;
    return this.post(mode === 'signup' ? '/api/auth/register' : '/api/auth/login', body);
  }

  onAuthSubmit(payload: any): Promise<any> {
    return this.authenticate(payload);
  }

  signIn(email: string, password: string): Promise<any> {
    return this.post('/api/auth/signin', { email: email.trim(), password });
  }

  signUp(payload: any): Promise<any> {
    return this.post('/api/auth/signup', payload);
  }

  getToken(): string | null {
    return this.session.value.token;
  }

  getSessionToken(): string {
    return this.getToken() ?? '';
  }

  setSessionToken(token: string | null): void {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
    this.sync();
  }

  hasValidToken(): boolean {
    return this.isValid(this.getToken());
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.sync();
  }

  updateUser(user: any): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this.currentUser.set(user);
    this.session.next({ token: this.getToken(), user }); // refreshes the nav
  }

  private async post(url: string, body: any): Promise<any> {
    const res = await firstValueFrom(this.http.post<any>(`${this.baseUrl}${url}`, body));
    console.log('auth response', res);
    if (res?.user) localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    if (res?.token) localStorage.setItem(TOKEN_KEY, res.token);
    this.sync();
    return res;
  }

  private sync(): void {
    const next = this.readSession();
    if (next.token !== this.session.value.token) {
      this.currentUser.set(next.user);
      this.session.next(next); // this updates the nav
    }
  }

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

  private readStoredUser(): any | null {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) ?? 'null');
    } catch {
      return null;
    }
  }
}