import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
// import type {
//   AdminNotification,
//   AdminOrderRecord,
//   ContactInquiry,
//   Product,
//   ProductCategory,
// } from '../models/store.models';

export interface AdminStatusResponse {
  authenticated?: boolean;
  adminEmail?: string;
  needsBootstrap?: boolean;
  hasEnvPasscode?: boolean;
  claimedAdminEmail?: string;
}

// export interface AdminDashboardResponse {
//   products?: Product[];
//   orders?: AdminOrderRecord[];
//   notifications?: AdminNotification[];
//   inquiries?: ContactInquiry[];
//   settings?: {
//     adminEmail?: string;
//     adminWhatsapp?: string;
//   };
//   channelStatus?: {
//     smtpConfigured?: boolean;
//     whatsappApiConfigured?: boolean;
//   };
// }

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:3000';

  private headers(adminToken?: string): HttpHeaders {
    let h = new HttpHeaders({ 'Content-Type': 'application/json' });
    if (adminToken) {
      h = h.set('X-Admin-Token', adminToken);
    }
    return h;
  }

  async getStatus(adminToken?: string): Promise<AdminStatusResponse> {
    return firstValueFrom(
      this.http.get<AdminStatusResponse>(`${this.baseUrl}/api/admin/status`, {
        headers: this.headers(adminToken),
      })
    );
  }

  async bootstrapOrLogin(
    endpoint: '/api/admin/bootstrap' | '/api/admin/login',
    email: string,
    password: string
  ): Promise<{ token: string; adminEmail?: string }> {
    return firstValueFrom(
      this.http.post<{ token: string; adminEmail?: string }>(
        `${this.baseUrl}${endpoint}`,
        { email: email.trim(), password },
        { headers: this.headers() }
      )
    );
  }

  async getDashboard(adminToken: string): Promise<any> {
    return firstValueFrom(
      this.http.get<any>(`${this.baseUrl}/api/admin/dashboard`, {
        headers: this.headers(adminToken),
      })
    );
  }

  async saveProduct(
    adminToken: string,
    payload: {
      title: string;
      category: any;
      productType: string;
      material: string;
      description: string;
      priceInr: number;
      stockQuantity: number;
      imageUrl: string;
    },
    editingId: number | null
  ): Promise<{ product: any }> {
    const url = editingId
      ? `${this.baseUrl}/api/admin/products/${editingId}`
      : `${this.baseUrl}/api/admin/products`;

    return firstValueFrom(
      editingId
        ? this.http.put<{ product: any }>(url, payload, { headers: this.headers(adminToken) })
        : this.http.post<{ product: any }>(url, payload, { headers: this.headers(adminToken) })
    );
  }

  async inlineUpdateProduct(
    adminToken: string,
    productId: number,
    patch: { priceInr: number; stockQuantity: number }
  ): Promise<void> {
    await firstValueFrom(
      this.http.put(`${this.baseUrl}/api/admin/products/${productId}`, patch, {
        headers: this.headers(adminToken),
      })
    );
  }

  async deleteProduct(adminToken: string, productId: number): Promise<{ archived?: boolean }> {
    return firstValueFrom(
      this.http.delete<{ archived?: boolean }>(`${this.baseUrl}/api/admin/products/${productId}`, {
        headers: this.headers(adminToken),
      })
    );
  }

  async updateOrderStatus(
    adminToken: string,
    orderId: number,
    status: string
  ): Promise<{ order: { status: string } }> {
    return firstValueFrom(
      this.http.patch<{ order: { status: string } }>(
        `${this.baseUrl}/api/admin/orders/${orderId}`,
        { status },
        { headers: this.headers(adminToken) }
      )
    );
  }

  async markNotificationRead(adminToken: string, id: number): Promise<void> {
    await firstValueFrom(
      this.http.patch(
        `${this.baseUrl}/api/admin/notifications/${id}/read`,
        {},
        { headers: this.headers(adminToken) }
      )
    );
  }

  async saveSettings(
    adminToken: string,
    payload: { adminEmail: string; adminWhatsapp: string }
  ): Promise<void> {
    await firstValueFrom(
      this.http.put(`${this.baseUrl}/api/admin/settings`, payload, {
        headers: this.headers(adminToken),
      })
    );
  }
}