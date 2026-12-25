import { Component, computed, signal, inject } from '@angular/core';
import { AdminPortalComponent } from '../admin-portal.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../../services/store.service';
import { Footer } from '../footer/footer';
import { Nav } from '../nav/nav';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';

@Component({
  imports: [CommonModule, FormsModule, AdminPortalComponent, Nav, Footer, RouterLink],
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home {

  readonly store = inject(StoreService);
  readonly router = inject(Router);
  private readonly cart = inject(CartService);
  readonly activePage = signal<any>('home');
  readonly categoryFilter = signal<'all' | any>('all');
  readonly customerProfile = signal<any | null>(null);
  readonly authMode = signal<'signin' | 'signup'>('signin');
  readonly authFromCheckout = signal<boolean>(false);
  readonly accountModalOpen = signal<boolean>(false);
  readonly loadingProducts = signal<boolean>(true);
  readonly products = signal<any[]>([]);  
  readonly selectedProduct = signal<any | null>(null);  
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

  readonly featuredProducts = computed(() =>
    this.products()
      .filter((p) => p.isFeatured && p.isActive)
      .slice(0, 3)
  );

  ngOnInit(): void {
    void this.loadProducts();
  }

  async loadProducts(): Promise<void> {
    this.loadingProducts.set(true);
    this.catalogError.set('');

    try {
      const rows = await this.store.fetchProducts();
      const list: any[] = Array.isArray(rows) ? rows : [];
      console.log("list", list)
      this.products.set(
        list.map((row) => ({
          ...row,
          id: Number(row.id),
          productType: String(row.productType ?? row.product_type ?? ''),
          priceInr: Number(row.priceInr ?? row.price_inr ?? 0),
          stockQuantity: Number(row.stockQuantity ?? row.stock_quantity ?? 0),
          imageUrl: String(row.imageUrl ?? row.image_url ?? ''),
          isActive: Boolean(Number(row.isActive ?? row.is_active ?? 1)),
          isFeatured: Boolean(Number(row.isFeatured ?? row.is_featured ?? 0)),
        }))
      );
    } catch {
      this.catalogError.set('Unable to load featured products.');
    } finally {
      this.loadingProducts.set(false);
    }
  }

   handleAddToCart(product: any, quantity: number): void {
    if (product.stockQuantity > 0) {
      this.cart.addItem(product, quantity);
    }
  }

  onViewDetails(product: any): void {
    this.router.navigate(['/products', product.id], { state: { product } });
  }

  // navigateAndFilter(_category: string): void {
  //   this.router.navigate(['/products']);
  // }

  

}
