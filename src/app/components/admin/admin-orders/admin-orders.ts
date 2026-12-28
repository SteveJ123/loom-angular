import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../../../environments/environment'; // adjust path
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';


interface CourierDraft {
  courierName: string;
  trackingNumber: string;
  trackingUrl: string;
}

@Component({
  imports: [CommonModule, FormsModule, CurrencyPipe, DatePipe],
  selector: 'app-admin-orders',
  styleUrl: './admin-orders.css',
  templateUrl: './admin-orders.html',
})
export class AdminOrders {
  private readonly http = inject(HttpClient);

  readonly orders = signal<any[]>([]);
  readonly loading = signal(false);
  readonly savingId = signal<number | null>(null);
  readonly filter = signal<'all' | 'paid' | 'shipped' | 'delivered'>('all');

  private readonly drafts = new Map<number, CourierDraft>();

  readonly tabs = [
    { key: 'all' as const, label: 'All' },
    { key: 'paid' as const, label: 'Paid / To Ship' },
    { key: 'shipped' as const, label: 'Couriered' },
    { key: 'delivered' as const, label: 'Delivered' },
  ];

  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  readonly highlightedOrderId = signal<number | null>(null);
  private highlightTimeout: ReturnType<typeof setTimeout> | null = null;

  // Inside ngOnInit() or constructor() after orders load:
  constructor() {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const rawId = params.get('highlightOrderId');
        const orderId = rawId ? Number(rawId) : null;
        console.log("orderId from query params:", orderId);
        if (!orderId || Number.isNaN(orderId)) return;

        this.filter.set('all');
        this.triggerOrderHighlight(orderId);
      });
  }

  ngOnInit(): void {
    this.loadOrders();
  }



  private triggerOrderHighlight(orderId: number): void {
    this.highlightedOrderId.set(orderId);

    if (this.highlightTimeout) {
      clearTimeout(this.highlightTimeout);
    }

    // Wait a tick for @for to render the target <article>
    setTimeout(() => {
      const el = document.getElementById(`order-${orderId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 120);

    this.highlightTimeout = setTimeout(() => {
      this.highlightedOrderId.set(null);
    }, 4500);
  }

  filteredOrders(): any[] {
    const f = this.filter();
    const list = this.orders();
    if (f === 'paid') return list.filter((o) => o.payment_status === 'paid' && o.status !== 'shipped' && o.status !== 'delivered');
    if (f === 'shipped') return list.filter((o) => o.status === 'shipped');
    if (f === 'delivered') return list.filter((o) => o.status === 'delivered');
    return list;
  }

  getDraft(order: any): CourierDraft {
    let d = this.drafts.get(order.id);
    if (!d) {
      d = {
        courierName: order.courier_name || '',
        trackingNumber: order.tracking_number || '',
        trackingUrl: order.tracking_url || '',
      };
      this.drafts.set(order.id, d);
    }
    return d;
  }

  loadOrders(): void {
    const token = localStorage.getItem('token') || '';
    if (!token) return;
    this.loading.set(true); ``
    const headers = new HttpHeaders({ 'X-Admin-Token': token });
    this.http
      .get<{ orders?: any[] }>(`${environment.apiBaseUrl}/api/admin/dashboard`, { headers })
      .subscribe({
        next: (res) => {
          this.orders.set(res.orders ?? []);
          console.log("Orders loaded:", res.orders);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  markCouriered(order: any, draft: CourierDraft): void {
    const token = localStorage.getItem('token') || '';
    if (!token) return;
    this.savingId.set(order.id);
    const headers = new HttpHeaders({ 'X-Admin-Token': token });

    this.http
      .patch<{ order: any }>(
        `${environment.apiBaseUrl}/api/admin/orders/${order.id}`,
        {
          status: 'shipped',
          courierName: draft.courierName.trim(),
          trackingNumber: draft.trackingNumber.trim(),
          trackingUrl: draft.trackingUrl.trim(),
        },
        { headers }
      )
      .subscribe({
        next: (res) => {
          this.orders.update((list) => list.map((o) => (o.id === order.id ? res.order : o)));
          this.savingId.set(null);
        },
        error: () => this.savingId.set(null),
      });
  }

  markDelivered(order: any): void {
    const token = localStorage.getItem('token') || '';
    if (!token) return;
    this.savingId.set(order.id);
    const headers = new HttpHeaders({ 'X-Admin-Token': token });

    this.http
      .patch<{ order: any }>(
        `${environment.apiBaseUrl}/api/admin/orders/${order.id}`,
        { status: 'delivered' },
        { headers }
      )
      .subscribe({
        next: (res) => {
          this.orders.update((list) => list.map((o) => (o.id === order.id ? res.order : o)));
          this.savingId.set(null);
        },
        error: () => this.savingId.set(null),
      });
  }
}
