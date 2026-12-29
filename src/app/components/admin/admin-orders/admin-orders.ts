import { Component, DestroyRef, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../../../environments/environment'; // adjust path
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AdminService } from '../../../services/admin.service';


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
  private readonly adminService = inject(AdminService);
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

//   readonly refundOrderTarget = signal<any | null>(null);
// readonly refundSubmitting = signal<boolean>(false);
// readonly refundError = signal<string | null>(null);

// openRefundModal(order: any): void {
//   this.refundError.set(null);
//   this.refundOrderTarget.set(order);
// }

// closeRefundModal(): void {
//   if (this.refundSubmitting()) return;
//   this.refundOrderTarget.set(null);
//   this.refundError.set(null);
// }

submitRefund(payload: { reason?: string; items?: any[] }): void {
  const order = this.refundOrderTarget();
  if (!order?.id || this.refundSubmitting()) return;

  this.refundSubmitting.set(true);
  this.refundError.set(null);

  this.adminService.refundOrder(Number(order.id), payload).subscribe({
    next: (res) => {
      if (res?.order) {
        // Update your orders signal/list in place with the hydrated order returned by the backend
        this.orders.update((list) =>
          list.map((o) => (o.id === res.order.id ? res.order : o))
        );
      }
      this.refundSubmitting.set(false);
      this.refundOrderTarget.set(null);
    },
    error: (err) => {
      this.refundError.set(err?.error?.error || 'Failed to process refund.');
      this.refundSubmitting.set(false);
    },
  });
}

readonly refundOrderTarget = signal<any | null>(null);
readonly refundSubmitting = signal<boolean>(false);
readonly refundError = signal<string | null>(null);

readonly mode = signal<'full' | 'partial'>('full');
readonly reason = signal<string>('');
readonly partialQuantities = signal<Record<string, number>>({});

// Template-bound alias expected by `admin-orders_4.html`
get order(): any {
  return this.refundOrderTarget()!;
}

get submitting(): boolean {
  return this.refundSubmitting();
}

get error(): string | null {
  return this.refundError();
}

readonly cancel = {
  emit: () => this.closeRefundModal(),
};

readonly estimatedRefundInr = computed<number>(() => {
  const target = this.refundOrderTarget();
  const items = target?.items ?? [];
  if (!items.length) return 0;

  if (this.mode() === 'full') {
    return items.reduce(
      (sum:any, item:any) => sum + this.getRemainingQty(item) * (Number(item.priceInr) || 0),
      0
    );
  }

  const map = this.partialQuantities();
  return items.reduce((sum:any, item:any) => {
    const key = this.getItemKey(item);
    const qty = Math.min(this.getRemainingQty(item), Math.max(0, Number(map[key]) || 0));
    return sum + qty * (Number(item.priceInr) || 0);
  }, 0);
});

openRefundModal(order: any): void {
  const initialQty: Record<string, number> = {};
  for (const item of order.items ?? []) {
    initialQty[this.getItemKey(item)] = 0;
  }

  this.refundError.set(null);
  this.mode.set('full');
  this.reason.set('');
  this.partialQuantities.set(initialQty);
  this.refundOrderTarget.set(order);
}

closeRefundModal(): void {
  if (this.refundSubmitting()) return;
  this.refundOrderTarget.set(null);
  this.refundError.set(null);
  this.reason.set('');
  this.partialQuantities.set({});
}

onBackdropClick(event: MouseEvent): void {
  if (event.target === event.currentTarget && !this.refundSubmitting()) {
    this.closeRefundModal();
  }
}

setMode(nextMode: 'full' | 'partial'): void {
  if (this.refundSubmitting()) return;
  this.mode.set(nextMode);
  this.refundError.set(null);
}

getRemainingQty(item: any): number {
  const total = Number(item.quantity) || 0;
  const refunded = Number(item.refunded_quantity) || 0;
  return Math.max(0, total - refunded);
}

getSelectedQty(item: any): number {
  const max = this.getRemainingQty(item);
  const raw = Number(this.partialQuantities()[this.getItemKey(item)] ?? 0);
  if (!Number.isFinite(raw) || raw <= 0) return 0;
  return Math.min(max, Math.floor(raw));
}

onQtyChange(item: any, event: Event): void {
  const input = event.target as HTMLInputElement;
  const max = this.getRemainingQty(item);
  const parsed = Math.floor(Number(input.value));
  const clamped = Number.isFinite(parsed) ? Math.max(0, Math.min(max, parsed)) : 0;
  input.value = String(clamped);

  const key = this.getItemKey(item);
  this.partialQuantities.update((prev) => ({ ...prev, [key]: clamped }));
}

submit(): void {
  const target = this.refundOrderTarget();
  if (!target?.id || this.refundSubmitting()) return;

  const trimmedReason = this.reason().trim();
  let itemsPayload: any[] = [];

  if (this.mode() === 'partial') {
    const map = this.partialQuantities();
    itemsPayload = (target.items ?? [])
      .map((item:any) => {
        const orderItemId = Number(item.id ?? item.orderItemId);
        const qty = Math.min(
          this.getRemainingQty(item),
          Math.max(0, Math.floor(Number(map[this.getItemKey(item)] ?? 0)))
        );
        return { orderItemId, quantity: qty };
      })
      .filter((entry:any) => Number.isInteger(entry.orderItemId) && entry.orderItemId > 0 && entry.quantity > 0);

    if (!itemsPayload.length) {
      this.refundError.set('Select at least one item quantity to refund.');
      return;
    }
  }

  this.refundSubmitting.set(true);
  this.refundError.set(null);

  this.adminService
    .refundOrder(Number(target.id), {
      ...(trimmedReason ? { reason: trimmedReason } : {}),
      ...(itemsPayload ? { items: itemsPayload } : {}),
    })
    .subscribe({
      next: (res) => {
        if (res?.order) {
          this.orders.update((list) =>
            list.map((o) => (o.id === res.order.id ? res.order : o))
          );
        }
        this.refundSubmitting.set(false);
        this.refundOrderTarget.set(null);
        this.reason.set('');
        this.partialQuantities.set({});
      },
      error: (err) => {
        this.refundError.set(err?.error?.error || 'Failed to process refund.');
        this.refundSubmitting.set(false);
      },
    });
}

private getItemKey(item: any): string {
  return String(item.id ?? item.orderItemId ?? `${item.productId}-${item.title}`);
}

protected readonly previewImage = signal<{
  orderId: number | string;
  title: string;
  imageUrl: string;
  priceInr: number;
  quantity: number;
  category?: string | null;
} | null>(null);

protected openImagePreview(item: any, order: any): void {
  const imageUrl = item?.imageUrl || item?.image_url || item?.product?.imageUrl || '';
  if (!imageUrl) return;

  this.previewImage.set({
    orderId: order?.id ?? '',
    title: item?.title ?? 'Ordered item',
    imageUrl,
    priceInr: Number(item?.priceInr ?? 0),
    quantity: Number(item?.quantity ?? 1),
    category: item?.category ?? item?.product?.category ?? null,
  });
}

protected closeImagePreview(): void {
  this.previewImage.set(null);
}

@HostListener('document:keydown.escape')
protected onEscapeKey(): void {
  if (this.previewImage()) {
    this.closeImagePreview();
  }
}

}
