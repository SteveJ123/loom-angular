import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { StoreService } from '../../services/store.service';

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
    imageUrl: raw.imageUrl ?? raw.image_url ?? '',
    color: raw.color ?? '',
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
  private storeService = inject(StoreService);

  product = signal<any | null>(null);
  loading = signal<boolean>(true);
  error = signal<string | null>(null);

  // Image zoom state
  zoomScale = signal<number>(1);
  originX = signal<number>(50); // percentage 0 - 100
  originY = signal<number>(50); // percentage 0 - 100

  isZoomed = computed(() => this.zoomScale() > 1);


  constructor() {
    // const navProduct = history.state?.product as any | undefined;
    // if (navProduct) {
    //   this.product.set(normalizeProduct(navProduct));     
    //   this.loading.set(false);
    // }    
  }

  ngOnInit(): void {
    const idParam = Number(this.route.snapshot.paramMap.get('id'));
    if (idParam) {
      this.fetchProductById(idParam);
    } else if (!idParam && !this.product()) {
      this.loading.set(false);
      this.error.set('Product not found.');
    }
  }

  private async fetchProductById(id: number): Promise<void> {
    this.loading.set(true);
    try {
      let found = await this.storeService.fetchProductById(id);
      console.log("found", found);
      if (!found) {
        this.error.set('Product not found.');
        this.product.set(null);
        this.variants.set([]);
        return;
      }
      this.loadVariantsByTitle(found.title);

      const normalized = normalizeProduct(found);
      this.product.set(normalized);


      const allRows = await this.storeService.fetchProducts();
      const targetTitle = normalized.title.trim().toLowerCase();
      const matches = allRows
        .filter((row) => String(row?.title ?? '').trim().toLowerCase() === targetTitle)
        .map(normalizeProduct);

      const list = matches.length > 0 ? matches : [normalized];
      this.variants.set(list);

      const currentIdx = list.findIndex((p) => p.id === normalized.id);
      this.activeIndex.set(currentIdx >= 0 ? currentIdx : 0);
      this.resetZoom();
    } catch {
      this.error.set('Unable to load product details.');
    } finally {
      this.loading.set(false);
    }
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

  // onPointerMove(event: PointerEvent): void {
  //   if (!this.isZoomed()) return;
  //   const el = event.currentTarget as HTMLElement;
  //   const rect = el.getBoundingClientRect();
  //   const x = ((event.clientX - rect.left) / rect.width) * 100;
  //   const y = ((event.clientY - rect.top) / rect.height) * 100;

  //   this.originX.set(Math.max(0, Math.min(100, x)));
  //   this.originY.set(Math.max(0, Math.min(100, y)));
  // }

  goBack(): void {
    this.router.navigate(['/products']);
  }

  private readonly cart = inject(CartService);
  onAddToBag(product: any, quantity: number): void {
    if (product.stockQuantity <= 0) {
      return;
    }
    // this.addToCart.emit({ product, quantity: 1 });
    this.cart.addItem(product, quantity);
  }

  readonly variants = signal<any[]>([]);
  readonly activeIndex = signal(0);

  readonly activeProduct = computed<any | null>(() => {
    const list = this.variants();
    if (list.length > 0) {
      return list[this.activeIndex()] ?? list[0];
    }
    return this.product();
  });

  // private loadVariantsByTitle(baseProduct: any): void {
  //   this.storeService.fetchProductsByTitle(baseProduct.title).subscribe((items) => {
  //     const list = items.length ? items : [baseProduct];
  //     this.variants.set(list);
  //     const idx = Math.max(0, list.findIndex((p) => p.id === baseProduct.id));
  //     this.activeIndex.set(idx);
  //     this.resetZoom();
  //   });
  // }

  private async loadVariantsByTitle(baseProduct: any): Promise<void> {
    try {
      const rawItems = await this.storeService.fetchProductsByTitle(baseProduct.title);
      console.log("rawItems", rawItems);
      const items = Array.isArray(rawItems) ? rawItems.map(normalizeProduct) : [];

      const list = items.length > 0 ? items : [baseProduct];
      const hasBase = list.some((p) => Number(p.id) === Number(baseProduct.id));
      const finalList = hasBase ? list : [baseProduct, ...list];

      this.variants.set(finalList);
      const idx = Math.max(
        0,
        finalList.findIndex((p) => Number(p.id) === Number(baseProduct.id))
      );
      this.activeIndex.set(idx);
      this.resetZoom();
    } catch {
      this.variants.set([baseProduct]);
      this.activeIndex.set(0);
      this.resetZoom();
    }
  }


  selectVariant(index: number): void {
    const len = this.variants().length;
    if (len === 0) return;
    this.activeIndex.set(((index % len) + len) % len);
    this.resetZoom();
  }

  prevVariant(): void {
    this.selectVariant(this.activeIndex() - 1);
  }

  nextVariant(): void {
    this.selectVariant(this.activeIndex() + 1);
  }

  readonly quantity = signal(1);

  decreaseQuantity(): void {
    this.quantity.update((q) => Math.max(1, q - 1));
  }

  increaseQuantity(): void {
    const maxStock = Math.max(1, this.activeProduct()?.stockQuantity ?? 1);
    this.quantity.update((q) => Math.min(maxStock, q + 1));
  }

  private lastPointer = 'mouse';

  onPointerEnter(event: PointerEvent): void {
    this.lastPointer = event.pointerType;
    if (event.pointerType === 'mouse') {
      this.zoomScale.set(2);   // change to 2.5 or 3 for more zoom
    }
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.isZoomed()) return;
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 100;
    const y = ((event.clientY - box.top) / box.height) * 100;
    this.originX.set(Math.min(100, Math.max(0, x)));
    this.originY.set(Math.min(100, Math.max(0, y)));
  }

  onPointerLeave(event: PointerEvent): void {
    if (event.pointerType === 'mouse') this.resetZoom();
  }

  onImageClick(): void {
    // a mouse already zooms on hover, so only taps toggle
    if (this.lastPointer !== 'mouse') this.toggleZoom();
  }

  readonly hoveredIndex = signal<number | null>(null);

readonly colorLabel = computed(() => {
  console.log("this.variants()", this.variants());
  const variant = this.variants()[this.hoveredIndex() ?? this.activeIndex()];
  return variant?.color?.trim() || variant?.title || 'Not specified';
});
}
