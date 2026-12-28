import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
// import type { CustomerProfile, OrderRecord, Product } from '../models/store.models';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service__';

@Injectable({ providedIn: 'root' })
export class StoreService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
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

  // private authHeaders(): HttpHeaders {
  //   const token = this.getSessionToken();
  //   return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  // }

  private authHeaders(): HttpHeaders {
    const token = this.authService.getToken()?.trim();
    return token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : new HttpHeaders();
  }

  async fetchProducts(): Promise<any[]> {
    const res = await firstValueFrom(
      this.http.get<{ products?: any[] }>(`${this.baseUrl}/api/products`)
    );
    return res.products ?? [];
  }

  async fetchProductById(id: number): Promise<any | null> {
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return null;
    }
    try {
      const res = await firstValueFrom(
        this.http.get<{ product?: any } | any>(`${this.baseUrl}/api/admin/products/${numericId}`)
      );
      return res?.product ?? res ?? null;
    } catch (err: any) {
      if (err?.status === 404) {
        return null;
      }
      throw err;
    }
  }

  async fetchProductsByTitle(title: string, excludeId?: number): Promise<any[]> {
    const trimmed = String(title ?? '').trim();
    if (!trimmed) {
      return [];
    }

    const params: Record<string, string> = { title: trimmed };
    if (excludeId !== undefined && Number.isInteger(Number(excludeId)) && Number(excludeId) > 0) {
      params['excludeId'] = String(Number(excludeId));
    }

    const res = await firstValueFrom(
      this.http.get<{ products?: any[] }>(`${this.baseUrl}/api/products/by-title`, { params })
    );
    return res?.products ?? [];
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

  createOrder(payload: any): Promise<any> {
    return firstValueFrom(
      this.http.post<any>(
        `${this.baseUrl}/api/payments/create-order`,
        payload,
        { headers: this.authHeaders() }
      )
    );
  }

  verifyPayment(verification: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }): Promise<any> {
    return firstValueFrom(
      this.http.post<any>(
        `${this.baseUrl}/api/payments/verify`,
        verification,
        { headers: this.authHeaders() }
      )
    );
  }

  async fetchMyPurchases(): Promise<{
    purchases: any[];
    summary: { orderCount: number; totalSpentInr: number };
  }> {
    return firstValueFrom(
      this.http.get<{
        purchases:any[];
        summary: { orderCount: number; totalSpentInr: number };
      }>(`${this.baseUrl}/api/me/purchases`, { headers: this.authHeaders() })
    );
  }

  getProfile() {
    return this.http.get<{ user: any }>(this.baseUrl + '/api/me', { headers: this.authHeaders() });
  }

  updateProfile(data: any) {
    return this.http.put<{ user: any }>(this.baseUrl + '/api/me', data, { headers: this.authHeaders() });
  }

  removeProfile(password: string) {
    return this.http.delete(this.baseUrl + '/api/me', { headers: this.authHeaders(), body: { password } });
  }

}