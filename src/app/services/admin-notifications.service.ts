import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../environments/environment'; // adjust path

export interface OrderItemDetail {
  id?: number;
  productId: number;
  title: string;
  priceInr: number;
  quantity: number;
  lineTotalInr: number;
  imageUrl?: string | null;
  category?: string | null;
}

export interface AdminPurchaseOrder {
  id: number;
  customer_name: string;
  customer_email: string;
  customer_mobile: string;
  shipping_address: string;
  total_inr: number;
  status: string;
  payment_status: string;
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  created_at: string;
  items: OrderItemDetail[];
}

export interface PurchaseToastEvent {
  id: number;
  orderId: number;
  message: string;
  createdAt: string;
  order: AdminPurchaseOrder;
}

@Injectable({ providedIn: 'root' })
export class AdminNotificationsService {
  private readonly http = inject(HttpClient);
  private abortController: AbortController | null = null;
  private audioCtx: AudioContext | null = null;

  readonly soundEnabled = signal(true);
  readonly unreadCount = signal(0);
  readonly toast = signal<PurchaseToastEvent | null>(null);
  readonly latestOrder = signal<AdminPurchaseOrder | null>(null);

  private getAdminToken(): string {
    return localStorage.getItem('admin_token') || '';
  }

  unlockAudio(): void {
    if (!this.soundEnabled()) return;
    try {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      if (!Ctx) return;
      if (!this.audioCtx) this.audioCtx = new Ctx();
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume();
      }
    } catch {
      // ignore autoplay restrictions
    }
  }

  playChime(): void {
    if (!this.soundEnabled()) return;
    try {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      if (!Ctx) return;
      if (!this.audioCtx) this.audioCtx = new Ctx();
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume();
      }

      const now = this.audioCtx.currentTime;
      const notes = [659.25, 880]; // E5 -> A5
      notes.forEach((freq, idx) => {
        const osc = this.audioCtx!.createOscillator();
        const gain = this.audioCtx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);

        gain.gain.setValueAtTime(0.001, now + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.12 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.12 + 0.35);

        osc.connect(gain);
        gain.connect(this.audioCtx!.destination);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.38);
      });
    } catch {
      // ignore audio errors
    }
  }

  connectStream(): void {
    this.disconnectStream();
    const token = this.getAdminToken();
    if (!token) return;

    this.abortController = new AbortController();
    const url = `${environment.apiBaseUrl}/api/admin/notifications/stream`;

    void this.consumeSse(url, token, this.abortController.signal);
  }

  disconnectStream(): void {
    this.abortController?.abort();
    this.abortController = null;
  }

  markAllRead(): void {
    this.unreadCount.set(0);
    const headers = new HttpHeaders({ 'X-Admin-Token': this.getAdminToken() });
    this.http
      .patch(`${environment.apiBaseUrl}/api/admin/notifications/read-all`, {}, { headers })
      .subscribe({ error: () => {} });
  }

  dismissToast(): void {
    this.toast.set(null);
  }

  private async consumeSse(url: string, token: string, signal: AbortSignal): Promise<void> {
    try {
      const resp = await fetch(url, {
        headers: { 'X-Admin-Token': token },
        signal,
      });
      if (!resp.ok || !resp.body) return;

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (!signal.aborted) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const chunks = buffer.split('\n\n');
        buffer = chunks.pop() ?? '';

        for (const chunk of chunks) {
          const eventMatch = chunk.match(/^event:\s*(.+)$/m);
          const dataMatch = chunk.match(/^data:\s*(.+)$/m);
          if (!eventMatch || !dataMatch) continue;

          if (eventMatch[1].trim() === 'purchase_completed') {
            const payload = JSON.parse(dataMatch[1]) as PurchaseToastEvent;
            this.unreadCount.update((c) => c + 1);
            this.toast.set(payload);
            this.latestOrder.set(payload.order);
            this.playChime();
          }
        }
      }
    } catch {
      if (!signal.aborted) {
        setTimeout(() => this.connectStream(), 5000);
      }
    }
  }
}