import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';

export function normalizeProduct(raw: any): any {
  return {
    id: raw.id,
    title: raw.title,
    category: raw.category,
    productType: raw.productType ?? raw.product_type ?? '',
    material: raw.material ?? '',
    description: raw.description ?? '',
    priceInr: raw.priceInr ?? raw.price_inr ?? 0,
    stockQuantity: raw.stockQuantity ?? raw.stock_quantity ?? 0,
    imageUrl: raw.imageUrl ?? raw.image_url ?? ''
  };
}

@Component({
  imports: [CommonModule, DecimalPipe, RouterLink],
  selector: 'app-product-details',
  styleUrl: './product-details.css',
  templateUrl: './product-details.html',
})
export class ProductDetails {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private http = inject(HttpClient);

  product = signal<any | null>(null);
  loading = signal<boolean>(true);
  error = signal<string | null>(null);

  // Image zoom state
  zoomScale = signal<number>(1);
  originX = signal<number>(50); // percentage 0 - 100
  originY = signal<number>(50); // percentage 0 - 100

  isZoomed = computed(() => this.zoomScale() > 1);

  constructor() {
    const navProduct = history.state?.product as any | undefined;
    if (navProduct) {
      this.product.set(normalizeProduct(navProduct));
      this.loading.set(false);
    }

    const idParam = Number(this.route.snapshot.paramMap.get('id'));
    if (!navProduct && idParam) {
      this.fetchProductById(idParam);
    } else if (!navProduct) {
      this.loading.set(false);
      this.error.set('Product not found.');
    }
  }

  private fetchProductById(id: number): void {
    this.loading.set(true);
    this.http.get<{ products?: any[] } | any[]>('http://localhost:3000/api/products')
      .subscribe({
        next: (res) => {
          const list = Array.isArray(res) ? res : (res.products ?? []);
          const found = list.find((item) => Number(item.id) === id);
          if (found) {
            this.product.set(normalizeProduct(found));
          } else {
            this.error.set('Product not found.');
          }
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Unable to load product details.');
          this.loading.set(false);
        }
      });
  }

  toggleZoom(): void {
    if (this.isZoomed()) {
      this.resetZoom();
    } else {
      this.zoomScale.set(2);
    }
  }

  zoomIn(): void {
    this.zoomScale.update((v) => Math.min(3, Number((v + 0.5).toFixed(1))));
  }

  zoomOut(): void {
    this.zoomScale.update((v) => {
      const next = Math.max(1, Number((v - 0.5).toFixed(1)));
      if (next === 1) {
        this.originX.set(50);
        this.originY.set(50);
      }
      return next;
    });
  }

  resetZoom(): void {
    this.zoomScale.set(1);
    this.originX.set(50);
    this.originY.set(50);
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.isZoomed()) return;
    const el = event.currentTarget as HTMLElement;
    const rect = el.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;

    this.originX.set(Math.max(0, Math.min(100, x)));
    this.originY.set(Math.max(0, Math.min(100, y)));
  }

  goBack(): void {
    this.router.navigate(['/products']);
  }

  private readonly cart = inject(CartService);
onAddToBag(product: any): void {
    if (product.stockQuantity <= 0) {
      return;
    }
    // this.addToCart.emit({ product, quantity: 1 });
    this.cart.addItem(product, 1);
  }
}
