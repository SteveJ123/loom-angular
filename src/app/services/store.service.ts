import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
// import type { CustomerProfile, OrderRecord, Product } from '../models/store.models';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class StoreService {
  private readonly http = inject(HttpClient);
  // private readonly baseUrl = 'http://localhost:3000';
  // private readonly baseUrl = 'https://apiloom.younghappyandhealthy.com/';
  private readonly baseUrl = environment.apiBaseUrl;

  getSessionToken(): string {
    return localStorage.getItem('customer_session_token') || '';
  }

  setSessionToken(token: string | null): void {
    if (token) {
      localStorage.setItem('customer_session_token', token);
    } else {
      localStorage.removeItem('customer_session_token');
    }
  }

  private authHeaders(): HttpHeaders {
    const token = this.getSessionToken();
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }

  async fetchProducts(): Promise<any[]> {
    const res = await firstValueFrom(
      this.http.get<{ products?: any[] }>(`${this.baseUrl}/api/products`)
    );
    return res.products ?? [];
  }

  async fetchMe(): Promise<{ user: any | null; orders: any[] }> {
    const res = await firstValueFrom(
      this.http.get<{ user?: any | null; orders?: any[] }>(
        `${this.baseUrl}/api/me`,
        { headers: this.authHeaders() }
      )
    );
    return {
      user: res.user ?? null,
      orders: res.orders ?? [],
    };
  }

  async sendContactInquiry(payload: {
    name: string;
    email: string;
    mobile: string;
    subject: string;
    message: string;
  }): Promise<void> {
    await firstValueFrom(
      this.http.post(`${this.baseUrl}/api/contact`, payload)
    );
  }
}