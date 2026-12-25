import { Component, inject } from '@angular/core';
import { CommonModule, DecimalPipe, Location } from '@angular/common';
import { CartService } from '../../services/cart.service';
import { Router } from '@angular/router';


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

  goBack(): void {
    if (window.history.length > 1) {
      this.location.back();
    } else {
      this.router.navigate(['/products']);
    }
  }

  proceedToCheckout(): void {
    this.router.navigate(['/checkout']);
  }
}
