import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { CommonModule } from '@angular/common';
// import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { StoreService } from './services/store.service';
import { AuthPageComponent } from './components/auth-page.component';
import { AdminPortalComponent } from './components/admin-portal.component';
import { Nav } from './components/nav/nav';
import { Footer } from './components/footer/footer';
// import type {
//   ActivePage,
//   CartItem,
//   CustomerProfile,
//   OrderRecord,
//   Product,
//   ProductCategory,
// } from './models/store.models';

@Component({
  imports: [RouterOutlet, CommonModule, FormsModule, AuthPageComponent, AdminPortalComponent, Nav, Footer ],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly storeService = inject(StoreService);

  readonly activePage = signal<any>('home');
  readonly products = signal<any[]>([]);
  readonly loadingProducts = signal<boolean>(true);
  readonly catalogError = signal<string>('');

  // Filters on Products view
  readonly categoryFilter = signal<'all' | any>('all');
  readonly searchQuery = signal<string>('');

  // Customer Profile & Orders
  readonly customerProfile = signal<any | null>(null);
  readonly customerOrders = signal<any[]>([]);
  readonly accountModalOpen = signal<boolean>(false);
  readonly authMode = signal<'signin' | 'signup'>('signin');
  readonly authFromCheckout = signal<boolean>(false);

  // Cart & PDP / Drawer state
  readonly cart = signal<any[]>([]);
  readonly cartOpen = signal<boolean>(false);
  readonly selectedProduct = signal<any | null>(null);
  readonly toastMessage = signal<string>('');

  // Contact form state
  readonly contactName = signal<string>('');
  readonly contactEmail = signal<string>('');
  readonly contactMobile = signal<string>('');
  readonly contactSubject = signal<string>('');
  readonly contactMessage = signal<string>('');
  readonly contactSending = signal<boolean>(false);
  readonly contactSuccess = signal<string>('');
  readonly contactError = signal<string>('');

  readonly isCustomerSignedIn = computed(() => Boolean(this.customerProfile()));
  readonly customerEmailLabel = computed(
    () => this.customerProfile()?.email || 'My Account'
  );

  readonly filteredProducts = computed(() => {
    const cat = this.categoryFilter();
    const q = this.searchQuery().trim().toLowerCase();

    return this.products().filter((p) => {
      const matchesCat = cat === 'all' || p.category === cat;
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.productType.toLowerCase().includes(q) ||
        p.material.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  });

  readonly featuredProducts = computed(() => this.products().slice(0, 6));

  readonly cartCount = computed(() =>
    this.cart().reduce((sum, item) => sum + item.quantity, 0)
  );

  readonly cartSubtotal = computed(() =>
    this.cart().reduce((sum, item) => sum + item.product.priceInr * item.quantity, 0)
  );

  ngOnInit(): void {
    void this.loadProducts();
    if (this.storeService.getSessionToken()) {
      void this.syncCustomerAccount();
    }
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      if (this.toastMessage() === msg) {
        this.toastMessage.set('');
      }
    }, 3000);
  }

  navigateTo(page: any): void {
    this.activePage.set(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  navigateAndFilter(category: 'all' | any): void {
    this.categoryFilter.set(category);
    this.activePage.set('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  openAuthPage(mode: 'signin' | 'signup', fromCheckout = false): void {
    this.authMode.set(mode);
    this.authFromCheckout.set(fromCheckout);
    this.activePage.set('auth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

 normalizeProduct(row: any): any {
  return {
    id: Number(row.id),
    title: String(row.title ?? ''),
    category: row.category,
    productType: String(row.productType ?? row.product_type ?? ''),
    material: String(row.material ?? ''),
    description: String(row.description ?? ''),
    priceInr: Number(row.priceInr ?? row.price_inr ?? 0),
    stockQuantity: Number(row.stockQuantity ?? row.stock_quantity ?? 0),
    imageUrl: String(row.imageUrl ?? row.image_url ?? ''),
    isActive: Boolean(row.isActive ?? row.is_active ?? 1),
  };
}

  async loadProducts(): Promise<void> {
    this.loadingProducts.set(true);
    this.catalogError.set('');
    try {
      let rows:any = await this.storeService.fetchProducts();
      // let value = (rows.products ?? []).map((row:any) => this.normalizeProduct(row))
      this.products.set(rows);
    } catch (err: unknown) {
      const msg =
        (err as { error?: { error?: string }; message?: string })?.error?.error ||
        (err instanceof Error ? err.message : 'Unable to reach product catalog.');
      this.catalogError.set(msg);
    } finally {
      this.loadingProducts.set(false);
    }
  }

  async syncCustomerAccount(): Promise<void> {
    try {
      const { user, orders } = await this.storeService.fetchMe();
      this.customerProfile.set(user);
      this.customerOrders.set(orders);
    } catch {
      // Ignore if signed out or token expired
    }
  }

  handleAddToCart(product: any, quantity = 1): void {
    if (product.stockQuantity <= 0) return;

    this.cart.update((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        const nextQty = Math.min(product.stockQuantity, existing.quantity + quantity);
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, product, quantity: nextQty } : item
        );
      }
      return [...prev, { product, quantity: Math.min(product.stockQuantity, quantity) }];
    });

    this.showToast(`Added "${product.title}" to your bag.`);
  }

  handleUpdateCartQty(productId: number, quantity: number): void {
    if (quantity <= 0) {
      this.cart.update((prev) => prev.filter((item) => item.product.id !== productId));
      return;
    }

    this.cart.update((prev) =>
      prev.map((item) =>
        item.product.id === productId
          ? { ...item, quantity: Math.min(item.product.stockQuantity, quantity) }
          : item
      )
    );
  }

  removeCartItem(productId: number): void {
    this.cart.update((prev) => prev.filter((item) => item.product.id !== productId));
  }

  clearCart(): void {
    this.cart.set([]);
  }

  handleOrderSuccess(order: any): void {
    this.customerOrders.update((prev) => [order, ...prev]);
    this.clearCart();
    void this.loadProducts();
    void this.syncCustomerAccount();
  }

  signOut(): void {
    this.storeService.setSessionToken(null);
    this.customerProfile.set(null);
    this.customerOrders.set([]);
    this.accountModalOpen.set(false);
    this.showToast('Signed out.');
  }

  async handleContactSubmit(): Promise<void> {
    this.contactError.set('');
    this.contactSuccess.set('');
    this.contactSending.set(true);

    try {
      await this.storeService.sendContactInquiry({
        name: this.contactName(),
        email: this.contactEmail(),
        mobile: this.contactMobile(),
        subject: this.contactSubject(),
        message: this.contactMessage(),
      });

      this.contactSuccess.set('Thank you. Your inquiry has been received by our studio team.');
      this.contactName.set('');
      this.contactEmail.set('');
      this.contactMobile.set('');
      this.contactSubject.set('');
      this.contactMessage.set('');
    } catch (err: unknown) {
      const msg =
        (err as { error?: { error?: string }; message?: string })?.error?.error ||
        (err instanceof Error ? err.message : 'Failed to send message.');
      this.contactError.set(msg);
    } finally {
      this.contactSending.set(false);
    }
  }
}
