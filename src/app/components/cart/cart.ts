import { ChangeDetectorRef, Component, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe, Location } from '@angular/common';
import { CartService } from '../../services/cart.service';
import { Router } from '@angular/router';
import { StoreService } from '../../services/store.service';
import { AuthService } from '../../services/auth.service';


@Component({
  imports: [DecimalPipe, CommonModule],
  selector: 'app-cart',
  styleUrl: './cart.css',
  templateUrl: './cart.html',
})
export class Cart {
  readonly cart = inject(CartService);
  private readonly location = inject(Location);
  private readonly router = inject(Router);
  private readonly storeService = inject(StoreService);
  private readonly authService = inject(AuthService);
  private readonly cd = inject(ChangeDetectorRef);

  goBack(): void {
    if (window.history.length > 1) {
      this.location.back();
    } else {
      this.router.navigate(['/products']);
    }
  }

  proceedToCheckout() {
    console.log( this.authService.hasValidToken())    
    if (!this.authService.hasValidToken()) {
      this.router.navigate(['/signin']);
      return;
    }

    this.router.navigate(['/checkout']);
  }

  // In cart.ts
  readonly showDummyRazorpay = signal(false);
  readonly processingPayment = signal(false);
  readonly checkoutError = signal<string | null>(null);

  // proceedToCheckout(): void {
  //   if (this.cart.items().length === 0) return;
  //   this.checkoutError.set(null);
  //   this.showDummyRazorpay.set(true);
  // }

  closeDummyRazorpay(): void {
    if (this.processingPayment()) return;
    this.showDummyRazorpay.set(false);
  }

  async confirmDummyPayment(): Promise<void> {
    const payloadItems = this.cart.items().map((entry) => ({
      productId: Number(entry.product.id),
      quantity: Number(entry.quantity),
    }));

    if (payloadItems.length === 0) return;

    this.processingPayment.set(true);
    this.checkoutError.set(null);

    try {
      const dummyPaymentId = `pay_dummy_${Date.now()}`;
      // await this.storeService.checkoutDummyRazorpay({
      //   paymentId: dummyPaymentId,
      //   items: payloadItems,
      // });

      this.cart.clear(); // or remove checked-out items
      this.showDummyRazorpay.set(false);
      // Optional: navigate to order confirmation / refresh catalog
    } catch (err: any) {
      this.checkoutError.set(
        err?.error?.error || 'Failed to update product stock in database.'
      );
    } finally {
      this.processingPayment.set(false);
    }
  }

}
