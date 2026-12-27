import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { StoreService } from '../../services/store.service';


export interface PurchaseItem {
  id: number;
  productId: number;
  title: string;
  priceInr: number;
  quantity: number;
  imageUrl: string | null;
  category: string | null;
}

export interface PurchaseRecord {
  id: number;
  customerName: string;
  customerEmail: string;
  customerMobile: string;
  shippingAddress: string;
  totalInr: number;
  status: 'pending_payment' | 'confirmed' | 'packed' | 'shipped' | 'delivered';
  paymentStatus: 'pending' | 'paid' | 'failed';
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  createdAt: string;
  items: PurchaseItem[];
}

type FilterTab = 'all' | 'paid' | 'pending' | 'delivered';

@Component({
  selector: 'app-transaction-history',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DatePipe],
  templateUrl: './transaction-history.component.html',
  styleUrl: './transaction-history.component.css',
})
export class TransactionHistoryComponent implements OnInit {
  private readonly store = inject(StoreService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly purchases = signal<PurchaseRecord[]>([]);
  readonly activeFilter = signal<FilterTab>('all');
  readonly expandedIds = signal<Set<number>>(new Set());

  readonly totalSpentInr = computed(() =>
    this.purchases()
      .filter((p) => p.paymentStatus === 'paid' || p.status === 'delivered')
      .reduce((sum, p) => sum + p.totalInr, 0)
  );

  readonly filteredPurchases = computed(() => {
    const tab = this.activeFilter();
    const list = this.purchases();
    if (tab === 'paid') return list.filter((p) => p.paymentStatus === 'paid');
    if (tab === 'pending') return list.filter((p) => p.paymentStatus !== 'paid');
    if (tab === 'delivered') return list.filter((p) => p.status === 'delivered');
    return list;
  });

  ngOnInit(): void {
    void this.loadPurchases();
  }

  async loadPurchases(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const res = await this.store.fetchMyPurchases();
      this.purchases.set(res.purchases ?? []);
    } catch (err: any) {
      this.error.set(err?.error?.error || 'Unable to load your transaction history.');
    } finally {
      this.loading.set(false);
    }
  }

  setFilter(tab: FilterTab): void {
    this.activeFilter.set(tab);
  }

  toggleExpanded(id: number): void {
    const next = new Set(this.expandedIds());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.expandedIds.set(next);
  }

  isExpanded(id: number): boolean {
    return this.expandedIds().has(id);
  }

  statusLabel(status: PurchaseRecord['status']): string {
    const map: Record<PurchaseRecord['status'], string> = {
      pending_payment: 'Payment pending',
      confirmed: 'Confirmed',
      packed: 'Packed',
      shipped: 'Shipped',
      delivered: 'Delivered',
    };
    return map[status] ?? status;
  }
}
