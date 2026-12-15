import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
// import type { CustomerProfile, OrderRecord } from '../models/store.models';

// export interface AuthResponse {
//   token: string;
//   user: CustomerProfile;
//   orders?: OrderRecord[];
// }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:3000';
  private readonly tokenKey = 'customer_session_token';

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
}