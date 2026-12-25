import { CommonModule } from '@angular/common';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';

@Component({
  imports: [CommonModule, RouterLink],
  selector: 'app-nav',
  styleUrl: './nav.css',
  templateUrl: './nav.html',
})
export class Nav {
  private readonly cart = inject(CartService);
readonly isCustomerSignedIn = input<boolean>(false);
  readonly customerEmailLabel = input<string>('My Account');
  readonly openAccount = output<void>();
  readonly cartCount = this.cart.count;
  readonly cartOpen = this.cart.isOpen;
  private readonly router = inject(Router);
  readonly activePage = signal<any>('home');
  // readonly cart = signal<any[]>([]);

  // navigateTo(page: any): void {
    // this.activePage.set(page);
    // window.scrollTo({ top: 0, behavior: 'smooth' });
  //   const targetPath = page === 'home' ? '/' : `/${page}`;
  //   this.router.navigate([targetPath])
  // }

  // readonly cartOpen = signal<boolean>(false);

  // readonly cartCount = computed(() =>
  //   this.cart().reduce((sum, item) => sum + item.quantity, 0)
  // );

   navigateTo(page: string): void {
    // existing navigation logic
     this.activePage.set(page);
    const targetPath = page === 'home' ? '/' : `/${page}`;
    this.router.navigate([targetPath]);
    window.scrollTo({ top: 0, behavior: 'smooth' });  
  }
}
