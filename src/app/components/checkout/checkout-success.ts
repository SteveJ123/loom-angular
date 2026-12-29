import { Component, computed, inject, PLATFORM_ID, signal } from '@angular/core';
import { CommonModule, DecimalPipe, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';

export interface ReceiptItem {
  productId: number | string;
  title: string;
  quantity: number;
  unitPriceInr: number;
  imageUrl?: string;
  color?: string;
}

export interface CheckoutReceipt {
  orderId: string | number;
  paymentId: string;
  paymentGateway: string;
  totalInr: number;
  status?: string;
  items: ReceiptItem[];
}

@Component({
  selector: 'app-checkout-success',
  standalone: true,
  imports: [CommonModule, DecimalPipe, RouterLink],
  templateUrl: './checkout-success.html',
})
export class CheckoutSuccessComponent {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly route = inject(ActivatedRoute);

  readonly receipt = signal<CheckoutReceipt | null>(this.loadReceipt());

  readonly totalCount = computed(() => {
    const data = this.receipt();
    if (!data) return 0;
    return data.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  });

  private loadReceipt(): CheckoutReceipt | null {
    if (!this.isBrowser) return null;

    const queryOrderId = this.route.snapshot.queryParamMap.get('orderId');
    const queryStatus = this.route.snapshot.queryParamMap.get('status') ?? undefined;

    const navState = (history.state as { receipt?: CheckoutReceipt } | null)?.receipt;
    if (navState?.orderId) {
      const normalized: CheckoutReceipt = {
        ...navState,
        orderId: navState.orderId ?? queryOrderId ?? '',
        status: navState.status ?? queryStatus,
        items: Array.isArray(navState.items) ? navState.items : [],
      };
      sessionStorage.setItem('cvr_last_receipt', JSON.stringify(normalized));
      return normalized;
    }

    try {
      const raw = sessionStorage.getItem('cvr_last_receipt');
      if (!raw) return null;

      const parsed = JSON.parse(raw) as CheckoutReceipt;
      if (queryOrderId && String(parsed.orderId) !== String(queryOrderId)) {
        return null;
      }

      return {
        ...parsed,
        status: parsed.status ?? queryStatus,
        items: Array.isArray(parsed.items) ? parsed.items : [],
      };
    } catch {
      return null;
    }
  }
}
