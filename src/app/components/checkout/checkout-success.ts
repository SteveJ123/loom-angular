import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

export interface CheckoutReceiptItem {
  productId: number;
  title: string;
  color?: string;
  quantity: number;
  unitPriceInr: number;
  imageUrl?: string;
}

export interface CheckoutReceipt {
  orderId: number | string;
  paymentId: string;
  paymentGateway?: string;
  totalInr: number;
  items: CheckoutReceiptItem[];
  updatedAt?: string;
}

@Component({
  selector: 'app-checkout-success',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './checkout-success.html',
})
export class CheckoutSuccessComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly receipt = signal<CheckoutReceipt | null>(this.readInitialReceipt());

  readonly totalCount = computed(() =>
    (this.receipt()?.items ?? []).reduce((sum, item) => sum + Number(item.quantity || 0), 0)
  );

  private readInitialReceipt(): CheckoutReceipt | null {
    const navState = this.router.getCurrentNavigation()?.extras?.state as
      | { receipt?: CheckoutReceipt }
      | undefined;

    if (navState?.receipt) {
      return navState.receipt;
    }

    const queryOrderId = this.route.snapshot.queryParamMap.get('orderId');
    const queryPaymentId = this.route.snapshot.queryParamMap.get('paymentId');
    const queryTotal = Number(this.route.snapshot.queryParamMap.get('totalInr'));

    if (queryOrderId || queryPaymentId) {
      return {
        orderId: queryOrderId ?? '—',
        paymentId: queryPaymentId ?? 'pay_dummy_confirmed',
        paymentGateway: 'dummy_razorpay',
        totalInr: Number.isFinite(queryTotal) ? queryTotal : 0,
        items: [],
      };
    }

    return null;
  }
}
