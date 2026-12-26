import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../../services/store.service';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';

export type ProductCategoryFilter = 'all' | 'saree' | 'blouse' | 'household';

export interface StoreProductItem {
  id: number;
  title: string;
  category: string;
  productType: string;
  material: string;
  description: string;
  priceInr: number;
  stockQuantity: number;
  imageUrl: string;
  isActive: boolean;
  cloth_length: any;
}


@Component({
  imports: [CommonModule, FormsModule, RouterLink],
  selector: 'app-products',
  styleUrl: './products.css',
  templateUrl: './products.html',
})
export class Products {
  private readonly storeService = inject(StoreService);
  private readonly cart = inject(CartService);
  private router = inject(Router);

  // Optional initial category from parent/route
  readonly initialCategory = input<ProductCategoryFilter>('all');
  readonly isCustomerSignedIn = input<boolean>(false);
  readonly customerEmailLabel = input<string>('My Account');

  // Outputs for parent shell (cart, modal, auth, account)
  readonly addToCart = output<{ product: StoreProductItem; quantity: number }>();
  readonly selectProduct = output<StoreProductItem>();
  readonly openAuth = output<'signin' | 'signup'>();
  readonly openAccount = output<void>();

  readonly products = signal<StoreProductItem[]>([]);
  readonly loadingProducts = signal<boolean>(true);
  readonly catalogError = signal<string>('');

  readonly categoryFilter = signal<ProductCategoryFilter>('all');
  readonly searchQuery = signal<string>('');

  // readonly filteredProducts = computed(() => {

  //   const cat = this.categoryFilter();
  //   const q = this.searchQuery().trim().toLowerCase();

  //   return this.products().filter((p) => {
  //     const matchesCat = cat === 'all' || p.category === cat;
  //     const matchesSearch =
  //       !q ||
  //       p.title.toLowerCase().includes(q) ||
  //       p.productType.toLowerCase().includes(q) ||
  //       p.material.toLowerCase().includes(q) ||
  //       p.category.toLowerCase().includes(q);
  //     return matchesCat && matchesSearch;
  //   });
  // });

  readonly filteredProducts = computed(() => {
    const cat = this.categoryFilter();
    const q = this.searchQuery().trim().toLowerCase();
    const length = this.lengthFilter();
    const priceRange = this.priceFilter();

    return this.products().filter((p) => {
      const matchesCat = cat === 'all' || p.category === cat;

      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.productType.toLowerCase().includes(q) ||
        p.material.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);

      const normalizedLength = (p.cloth_length || '').trim().toLowerCase();
      const matchesLength = length === 'all' || normalizedLength === length;

      const price = Number(p.priceInr) || 0;
      const matchesPrice =
        priceRange === 'all' ||
        (priceRange === 'under-1000' && price < 1000) ||
        (priceRange === '1000-2500' && price >= 1000 && price <= 2500) ||
        (priceRange === 'above-2500' && price > 2500);

      return matchesCat && matchesSearch && matchesLength && matchesPrice;
    });
  });

  ngOnInit(): void {
    if (this.initialCategory()) {
      this.categoryFilter.set(this.initialCategory());
    }
    void this.loadProducts();
  }

  private normalizeProduct(row: any): any {
    return {
      id: Number(row.id),
      title: String(row.title ?? ''),
      category: String(row.category ?? ''),
      productType: String(row.productType ?? row.product_type ?? ''),
      material: String(row.material ?? ''),
      description: String(row.description ?? ''),
      priceInr: Number(row.priceInr ?? row.price_inr ?? 0),
      stockQuantity: Number(row.stockQuantity ?? row.stock_quantity ?? 0),
      imageUrl: String(row.imageUrl ?? row.image_url ?? ''),
      isActive: Boolean(row.isActive ?? row.is_active ?? 1),
      cloth_length: String(row.clothLength ?? row.cloth_length ?? ''),
    };
  }

  async loadProducts(): Promise<void> {
    this.loadingProducts.set(true);
    this.catalogError.set('');

    try {
      const rows = await this.storeService.fetchProducts();
      const list = Array.isArray(rows) ? rows : [];
      console.log("list", list)
      this.products.set(list.map((row) => this.normalizeProduct(row)));
    } catch (err: unknown) {
      const msg =
        (err as { error?: { error?: string }; message?: string })?.error?.error ||
        (err instanceof Error ? err.message : 'Unable to reach product catalog.');
      this.catalogError.set(msg);
    } finally {
      this.loadingProducts.set(false);
    }
  }

  onSelectCategory(cat: string): void {
    this.categoryFilter.set(cat as ProductCategoryFilter);
  }

  onAddToBag(product: StoreProductItem, quantity = 1): void {
    if (product.stockQuantity <= 0) {
      return;
    }
    // this.addToCart.emit({ product, quantity: 1 });
    this.cart.addItem(product, quantity);
  }

  onViewDetails(product: any): void {
    this.router.navigate(['/products', product.id], {
      state: { product }
    });
  }



  readonly lengthFilter = signal<any>('all');
  readonly priceFilter = signal<any>('all');

  resetFilters(): void {
    this.searchQuery.set('');
    this.lengthFilter.set('all');
    this.priceFilter.set('all');
  }

  readonly quantities = signal<Record<number, number>>({});

  quantityFor(product: StoreProductItem): number {
    return this.quantities()[product.id] ?? 1;
  }

  increaseQuantity(product: StoreProductItem): void {
    const next = Math.min(this.quantityFor(product) + 1, product.stockQuantity);
    this.quantities.update((q) => ({ ...q, [product.id]: next }));
  }

  decreaseQuantity(product: StoreProductItem): void {
    const next = Math.max(this.quantityFor(product) - 1, 1);
    this.quantities.update((q) => ({ ...q, [product.id]: next }));
  }
}
