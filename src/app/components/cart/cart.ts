import { ChangeDetectorRef, Component, inject, NgZone, signal } from '@angular/core';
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
  private readonly ngZone = inject(NgZone);
  readonly processingPayment = signal(false);
  readonly checkoutError = signal<string | null>(null);  
  readonly verifyingPayment = signal(false);
  

  goBack(): void {
    if (window.history.length > 1) {
      this.location.back();
    } else {
      this.router.navigate(['/products']);
    }
  }

  

  // proceedToCheckout() {    
  //   if (!this.authService.hasValidToken()) {
  //     this.router.navigate(['/signin']);
  //     return;
  //   }

  //   this.router.navigate(['/checkout']);
  // }

   async proceedToCheckout(): Promise<void> {
    this.checkoutError.set(null);

    if (!this.authService.hasValidToken()) {
      await this.router.navigate(['/signin'], {
        queryParams: { returnUrl: '/cart' },
      });
      return;
    }

    const items = this.cart.items().map((item) => ({
      productId: Number(item.product.id),
      quantity: item.quantity,
    }));

    if (items.length === 0) {
      this.checkoutError.set('Your bag is empty.');
      return;
    }

    const user = this.authService.currentUser();
    const addr = user?.address ?? {};
    const shippingAddress = [
      addr.addressLine1,
      addr.city,
      addr.state,
      addr.pincode,
    ]
      .filter(Boolean)
      .join(', ');

    const payload: any = {
      customerName: String(user?.fullName || user?.name || '').trim(),
      customerEmail: String(user?.email || '').trim(),
      customerMobile: String(user?.mobileNumber || '').trim(),
      shippingAddress: shippingAddress.trim(),
      items,
    };

    if (
      !payload.customerName ||
      !payload.customerEmail ||
      !payload.customerMobile ||
      payload.shippingAddress.length < 10
    ) {
      this.checkoutError.set(
        'Please complete your name, mobile number, and shipping address before paying.'
      );
      return;
    }

    this.processingPayment.set(true);
    try {
      const orderData = await this.storeService.createOrder(payload);
      console.log('Order created:', (window as any).Razorpay);
      if (!(window as any).Razorpay) {
        this.checkoutError.set('Razorpay checkout script failed to load.');
        return;
      }

      const options: Record<string, unknown> = {
        key: orderData.key_id,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'CVR Fashion Club',
        description: `Order #${orderData.dbOrderId}`,
        order_id: orderData.order_id,
        prefill: {
          name: payload.customerName,
          email: payload.customerEmail,
          contact: payload.customerMobile,
        },
        theme: {
          color: '#E11A45',
        },
        handler: async (paymentResponse: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await this.storeService.verifyPayment(paymentResponse);
            if (verifyRes.success) {
              this.cart.clear();
              await this.router.navigate(['/checkout'], {
                queryParams: { orderId: verifyRes.orderId, status: 'paid' },
              });
            } else {
              this.checkoutError.set('Payment verification failed.');
            }
          } catch (err: any) {
            this.checkoutError.set(
              err?.error?.error || 'Could not verify payment with server.'
            );
          } finally {
            this.processingPayment.set(false);
          }
        },
        modal: {
          ondismiss: () => {
            this.processingPayment.set(false);
          },
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on('payment.failed', (failureResponse: any) => {
        this.processingPayment.set(false);
        this.checkoutError.set(
          failureResponse?.error?.description || 'Payment failed. Please try again.'
        );
      });
      rzp.open();
    } catch (err: any) {
      this.processingPayment.set(false);
      this.checkoutError.set(
        err?.error?.error || 'Failed to initialize payment.'
      );
    }
  }

  // In cart.ts
  readonly showDummyRazorpay = signal(false);
  // readonly processingPayment = signal(false);
  // readonly checkoutError = signal<string | null>(null);

  // proceedToCheckout(): void {
  //   if (this.cart.items().length === 0) return;
  //   this.checkoutError.set(null);
  //   this.showDummyRazorpay.set(true);
  // }

  // closeDummyRazorpay(): void {
  //   if (this.processingPayment()) return;
  //   this.showDummyRazorpay.set(false);
  // }

  // async confirmDummyPayment(): Promise<void> {
  //   const payloadItems = this.cart.items().map((entry) => ({
  //     productId: Number(entry.product.id),
  //     quantity: Number(entry.quantity),
  //   }));

  //   if (payloadItems.length === 0) return;

  //   this.processingPayment.set(true);
  //   this.checkoutError.set(null);

  //   try {
  //     const dummyPaymentId = `pay_dummy_${Date.now()}`;
  //     // await this.storeService.checkoutDummyRazorpay({
  //     //   paymentId: dummyPaymentId,
  //     //   items: payloadItems,
  //     // });

  //     this.cart.clear(); // or remove checked-out items
  //     this.showDummyRazorpay.set(false);
  //     // Optional: navigate to order confirmation / refresh catalog
  //   } catch (err: any) {
  //     this.checkoutError.set(
  //       err?.error?.error || 'Failed to update product stock in database.'
  //     );
  //   } finally {
  //     this.processingPayment.set(false);
  //   }
  // }

}
