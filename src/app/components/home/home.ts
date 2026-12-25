import { Component, computed, signal, inject } from '@angular/core';
import { AdminPortalComponent } from '../admin-portal.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../../services/store.service';
import { Footer } from '../footer/footer';
import { Nav } from '../nav/nav';
import { Router, RouterLink } from '@angular/router';

@Component({
  imports: [CommonModule, FormsModule, AdminPortalComponent, Nav, Footer, RouterLink],
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home {

  readonly store = inject(StoreService);
  readonly router = inject(Router);
  readonly activePage = signal<any>('home');
  readonly categoryFilter = signal<'all' | any>('all');
  readonly customerProfile = signal<any | null>(null);
  readonly authMode = signal<'signin' | 'signup'>('signin');
  readonly authFromCheckout = signal<boolean>(false);
  readonly accountModalOpen = signal<boolean>(false);
  readonly loadingProducts = signal<boolean>(true);
  readonly products = signal<any[]>([]);
  readonly featuredProducts = computed(() => this.products().slice(0, 6));
  readonly selectedProduct = signal<any | null>(null);
  readonly cart = signal<any[]>([]);
  readonly toastMessage = signal<string>('');
  readonly customerEmailLabel = computed(
    () => this.customerProfile()?.email || 'My Account'
  );
readonly searchQuery = signal<string>('');
readonly catalogError = signal<string>('');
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

  

  navigateAndFilter(category: 'all' | any): void {
    // this.categoryFilter.set(category);
    // this.activePage.set('products');
    // window.scrollTo({ top: 0, behavior: 'smooth' });
    this.router.navigate(['/products'])
  }

   readonly isCustomerSignedIn = computed(() => Boolean(this.customerProfile()));

   openAuthPage(mode: 'signin' | 'signup', fromCheckout = false): void {
    this.authMode.set(mode);
    this.authFromCheckout.set(fromCheckout);
    this.activePage.set('auth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      if (this.toastMessage() === msg) {
        this.toastMessage.set('');
      }
    }, 3000);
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

  navigateTo(page: any): void {
    this.activePage.set(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

}
