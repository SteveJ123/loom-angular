import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, firstValueFrom, Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { isPlatformBrowser } from '@angular/common';

export interface AdminStatusResponse {
  authenticated?: boolean;
  adminEmail?: string;
  needsBootstrap?: boolean;
  hasEnvPasscode?: boolean;
  claimedAdminEmail?: string;
}

const ADMIN_TOKEN_KEY = 'token';
// const ADMIN_EMAIL_KEY = 'adminEmail';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  // private readonly baseUrl = 'http://localhost:3000';
  private readonly baseUrl = environment.apiBaseUrl;

  private abortController: AbortController | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  readonly notifications = signal<any[]>([]);
  readonly unreadCount = signal<number>(0);
  readonly latestPurchaseAlert = signal<any | null>(null);
  readonly connected = signal<boolean>(false);


  // private headers(adminToken?: string): HttpHeaders {
  //   let h = new HttpHeaders({ 'Content-Type': 'application/json' });
  //   if (adminToken) {
  //     h = h.set('X-Admin-Token', adminToken);
  //   }
  //   return h;
  // }

  private getAdminHeaders(): HttpHeaders {
  const token =
    localStorage.getItem('token') ||
    sessionStorage.getItem('admin_token') ||
    '';

  let headers = new HttpHeaders();
  if (token) {
    headers = headers
      .set('X-Admin-Token', token)
      .set('Authorization', `Bearer ${token}`);
  }
  return headers;
}
  

  async getStatus(adminToken?: string): Promise<any> {
    // return firstValueFrom(
    //   this.http.get<AdminStatusResponse>(`${this.baseUrl}/api/admin/status`, {
    //     headers: this.getAdminHeaders(),
    //   })
    // );
  }

  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  private readonly sessionSubject = new BehaviorSubject<any>(
    this.readInitialSession()
  );

  /** Observable for navbar / header subscriptions */
  readonly adminSession$ = this.sessionSubject.asObservable();

  /** Signal mirror (handy for templates or toSignal) */
  readonly adminSession = signal<any>(this.sessionSubject.value);
  readonly isAdminLoggedIn = computed(() => this.adminSession().isLoggedIn);
  readonly adminEmail = computed(() => this.adminSession().email);

  // ...keep your existing signals & methods...
  // private readonly ADMIN_TOKEN_KEY = 'token';


  private readInitialSession(): any {
    if (!this.isBrowser) {
      return { isLoggedIn: false, email: '', token: '' };
    }
    const token = localStorage.getItem(ADMIN_TOKEN_KEY) || '';
    const validToken = token && token !== 'null' && token !== 'undefined' ? token : '';
    // const email = localStorage.getItem(ADMIN_EMAIL_KEY) || '';
    return {
      isLoggedIn: Boolean(validToken),
      token: validToken,
    };
  }

  private setSession(next: any): void {
    this.sessionSubject.next(next);
    this.adminSession.set(next);
  }

  /** Call this after login/bootstrap succeeds (or from Adminlayout ngOnInit if already in storage) */
  setAdminSession(token: string, email?: string): void {
    const cleanToken = (token || '').trim();
    // const cleanEmail = (email || (this.isBrowser ? localStorage.getItem(ADMIN_EMAIL_KEY) || '' : '')).trim();

    if (this.isBrowser) {
      if (cleanToken) {
        localStorage.setItem(ADMIN_TOKEN_KEY, cleanToken);
      }
      // if (cleanEmail) {
      //   localStorage.setItem(ADMIN_EMAIL_KEY, cleanEmail);
      // }
    }

    this.setSession({
      isLoggedIn: Boolean(cleanToken),
      // email: cleanEmail,
      token: cleanToken,
    });
  }

  /** Sync state from localStorage (e.g., on app init or after external login) */
  refreshAdminSession(): void {
    this.setSession(this.readInitialSession());
  }

  clearAdminSession(): void {
    this.disconnectStream();
    if (this.isBrowser) {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
      // localStorage.removeItem(ADMIN_EMAIL_KEY);
    }
    this.setSession({ isLoggedIn: false, email: '', token: '' });
  }

  getAdminTokenAlert(): string {
    return this.sessionSubject.value.token || (this.isBrowser ? localStorage.getItem(ADMIN_TOKEN_KEY) || '' : '');
  }

  // async bootstrapOrLogin(
  //   endpoint: '/api/admin/bootstrap' | '/api/admin/login',
  //   email: string,
  //   password: string
  // ): Promise<{ token: string; adminEmail?: string }> {
  //   return firstValueFrom(
  //     this.http.post<{ token: string; adminEmail?: string }>(
  //       `${this.baseUrl}${endpoint}`,
  //       { email: email.trim(), password },
  //       { headers: this.getAdminHeaders() }
  //     )
  //   );
  // }

  async bootstrapOrLogin(
    endpoint: '/api/admin/bootstrap' | '/api/admin/login',
    email: string,
    password: string
  ): Promise<{ token: string; adminEmail?: string }> {
    const res = await firstValueFrom(
      this.http.post<{ token: string; adminEmail?: string }>(
        `${this.baseUrl}${endpoint}`,
        { email: email.trim(), password },
        { headers: this.getAdminHeaders() }
      )
    );

    if (res?.token) {
      this.setAdminSession(res.token, res.adminEmail ?? email.trim());
      this.loadFromDashboard();
      this.connectStream();
    }

    return res;
  }

  async getDashboard(adminToken: string): Promise<any> {
    return firstValueFrom(
      this.http.get<any>(`${this.baseUrl}/api/admin/dashboard`, {
        headers: this.getAdminHeaders(),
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
        ? this.http.put<{ product: any }>(url, payload, { headers: this.getAdminHeaders() })
        : this.http.post<{ product: any }>(url, payload, { headers: this.getAdminHeaders() })
    );
  }

  async inlineUpdateProduct(
    adminToken: string,
    productId: number,
    patch: { price_inr: number; stock_quantity: number }
  ): Promise<void> {
    await firstValueFrom(
      this.http.put(`${this.baseUrl}/api/admin/products/${productId}`, patch, {
        headers: this.getAdminHeaders(),
      })
    );
  }

  async deleteProduct(adminToken: string, productId: number): Promise<{ archived?: boolean }> {
    return firstValueFrom(
      this.http.delete<{ archived?: boolean }>(`${this.baseUrl}/api/admin/products/${productId}`, {
        headers: this.getAdminHeaders(),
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
        { headers: this.getAdminHeaders() }
      )
    );
  }

  async markNotificationRead(adminToken: string, id: number): Promise<void> {
    await firstValueFrom(
      this.http.patch(
        `${this.baseUrl}/api/admin/notifications/${id}/read`,
        {},
        { headers: this.getAdminHeaders() }
      )
    );
  }

  async saveSettings(
    adminToken: string,
    payload: { adminEmail: string; adminWhatsapp: string }
  ): Promise<void> {
    await firstValueFrom(
      this.http.put(`${this.baseUrl}/api/admin/settings`, payload, {
        headers: this.getAdminHeaders(),
      })
    );
  }

  private getAdminToken(): string {
    return localStorage.getItem('token') || '';
  }

  // 1. Hydrate persisted notifications from DB on dashboard load
  loadFromDashboard(): void {
    this.http
      .get<any>(`${this.baseUrl}/api/admin/dashboard`, { headers: this.getAdminHeaders() })
      .subscribe({
        next: (res) => {
          const rows: any[] = Array.isArray(res?.notifications) ? res.notifications : [];
          this.notifications.set(rows);
          this.unreadCount.set(rows.filter((n) => !n.is_read).length);
        },
        error: (err) => console.error('Failed to load admin notifications:', err),
      });
  }

  // 2. Subscribe to real-time `purchase_completed` SSE events
  connectStream(): void {
    this.disconnectStream();
    const token = this.getAdminToken();
    if (!token) return;

    const controller = new AbortController();
    this.abortController = controller;

    fetch(`${this.baseUrl}/api/admin/notifications/stream`, {
      method: 'GET',
      headers: {
        'X-Admin-Token': token,
        Accept: 'text/event-stream',
      },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok || !response.body) {
          throw new Error(`SSE failed with status ${response.status}`);
        }
        this.connected.set(true);

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop() ?? '';

          for (const frame of frames) {
            this.handleSseFrame(frame);
          }
        }
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          console.error('Admin SSE disconnected:', err);
          this.connected.set(false);
          this.reconnectTimer = setTimeout(() => this.connectStream(), 5000);
        }
      });
  }

  disconnectStream(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.abortController?.abort();
    this.abortController = null;
    this.connected.set(false);
  }

  dismissAlert(): void {
    this.latestPurchaseAlert.set(null);
  }

  // 3. Mark all notifications read in MySQL
  markAllRead(): void {
    this.http
      .patch(`${this.baseUrl}/api/admin/notifications/read-all`, {}, { headers: this.getAdminHeaders() })
      .subscribe({
        next: () => {
          this.notifications.update((list) => list.map((n) => ({ ...n, is_read: 1 })));
          this.unreadCount.set(0);
        },
        error: (err) => console.error('Failed to mark notifications read:', err),
      });
  }

  private handleSseFrame(frame: string): void {
    let eventName = 'message';
    const dataLines: string[] = [];

    for (const line of frame.split('\n')) {
      if (line.startsWith('event:')) eventName = line.slice(6).trim();
      if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
    }

    if (eventName !== 'purchase_completed' || dataLines.length === 0) return;

    try {
      const payload = JSON.parse(dataLines.join('\n')) as any;
      this.latestPurchaseAlert.set(payload);
      this.notifications.update((list) => [payload, ...list.slice(0, 99)]);
      this.unreadCount.update((c) => c + 1);
    } catch {
      // ignore malformed SSE frame
    }
  }

  logout(): void {
    this.disconnectStream();

    if (this.isBrowser) {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
      // localStorage.removeItem(ADMIN_EMAIL_KEY);
    }

    this.notifications.set([]);
    this.unreadCount.set(0);
    this.latestPurchaseAlert.set(null);

    this.setSession({ isLoggedIn: false, email: '', token: '' });
  }

  // In AdminService
  readonly alertSoundTrigger = signal<{ seq: number; alert: any } | null>(null);
  private alertSeq = 0;

  private pushPurchaseAlert(payload: any): void {
    this.latestPurchaseAlert.set(payload);
    this.notifications.update((list) => [payload, ...list.slice(0, 99)]);
    this.unreadCount.update((c) => c + 1);
    this.alertSoundTrigger.set({ seq: ++this.alertSeq, alert: payload });
  }

  private authHeaders(): HttpHeaders {
  const token =
    localStorage.getItem('token')    
  return new HttpHeaders(token ? { 'X-Admin-Token': token } : {});
}

  refundOrder(orderId: number, payload: any): Observable<any> {
    return this.http.post<any>(
      `${this.baseUrl}/api/admin/orders/${orderId}/refund`,
      payload,
      { headers: this.authHeaders() }
    );
  }

  markAsRead(id: number): void {
  const prevNotifications = this.notifications();
  const prevUnread = this.unreadCount();

  // Optimistic UI update so badge & row state respond immediately
  this.notifications.set(
    prevNotifications.map((n) => (n.id === id ? { ...n, is_read: 1 } : n))
  );
  if (prevNotifications.some((n) => n.id === id && !n.is_read)) {
    this.unreadCount.set(Math.max(0, prevUnread - 1));
  }

  this.http
    .patch<{ success: boolean; id: number; is_read: number; unreadCount?: number }>(
      `${this.baseUrl}/admin/notifications/${id}/read`,
      {},
      { headers: this.authHeaders() } // replace with your actual auth header method
    )
    .subscribe({
      next: (res) => {
        if (typeof res.unreadCount === 'number') {
          this.unreadCount.set(res.unreadCount);
        }
      },
      error: () => {
        // Revert if the server update failed
        this.notifications.set(prevNotifications);
        this.unreadCount.set(prevUnread);
      },
    });
}

loadNotifications(adminToken = this.getAdminToken()): void {
  if (!adminToken) return;

  this.http
    .get<{ notifications?: any[] }>(`${this.baseUrl}/admin/dashboard`, {
      headers: this.getAdminHeaders(),
    })
    .subscribe({
      next: (res) => {
        const list = (res.notifications ?? []).map((n) => ({
          ...n,
          is_read: Number(n.is_read) === 1 ? 1 : 0,
        }));
        this.notifications.set(list);
        this.unreadCount.set(list.filter((n) => !n.is_read).length);
      },
      error: () => {
        // Keep current state if transient network error; check 401 if token expired
      },
    });
}

}