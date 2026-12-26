import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, computed, inject, input, output, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  imports: [CommonModule, RouterLink],
  selector: 'app-nav',
  styleUrl: './nav.css',
  templateUrl: './nav.html',
})
export class Nav {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly cartService = inject(CartService);
  private readonly cd = inject(ChangeDetectorRef);

  readonly activePage = input<'home' | 'products' | 'about' | 'contact' | 'admin' | 'cart'>('home');
  readonly cartCountOverride = input<number | null>(null, { alias: 'cartCount' });
  readonly cartCount = computed(() => {
    const override = this.cartCountOverride();
    if (override !== null) return override;

    // Example for a signal/getter on CartService:
    return this.cartService.count?.() ?? 0;
  });

  readonly openAccount = output<void>();
  readonly loggedOut = output<void>();
  readonly navigate = output<any>();

  // readonly isCustomerSignedIn = computed(() => this.authService.hasValidToken());

  // readonly customerEmailLabel = computed(() => {
  //   const user = this.authService.currentUser();
  //   return user?.email || user?.fullName || 'Account';
  // });

//   private readonly session = toSignal(this.authService.session$, { requireSync: true });

// readonly isCustomerSignedIn = computed(() => !!this.session().token);

private readonly session = toSignal(this.authService.session$, { requireSync: true });

readonly isCustomerSignedIn = computed(() => !!this.session().token);
readonly customerEmailLabel = computed(
  () => this.session().user?.email || this.session().user?.fullName || 'Account'
);

// readonly customerEmailLabel = computed(() => {
//   const user = this.session().user;
//   return user?.email || user?.fullName || 'Account';
// });

  navigateTo(page: any): void {
    this.navigate.emit(page);

    const routeMap: Record<any, string> = {
      home: '/',
      products: '/products',
      about: '/about',
      contact: '/contact',
      adminlogin: '/adminlogin',
      cart: '/cart',
    };

    void this.router.navigate([routeMap[page]]);
  }

  onLogout(): void {
    this.authService.logout();
    this.loggedOut.emit();
    void this.router.navigate(['/signin']);
    this.cd.detectChanges();
  }
}
