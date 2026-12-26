import { Injectable, computed, signal } from '@angular/core';

export interface CartProduct {
  id: string | number;
  title: string;
  priceInr: number;
  imageUrl: string;
  category?: string;
  productType?: string;
  stockQuantity: number;
  color?: string;
  material?: string;
  description?: string;
}

export interface CartItem {
  product: CartProduct;
  quantity: number;
}

const STORAGE_KEY = 'cvr_cart_items_v1';

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly itemsSignal = signal<CartItem[]>(this.loadFromStorage());
  
  readonly items = this.itemsSignal.asReadonly();
  readonly isOpen = signal(false);

  readonly count = computed(() =>
    this.itemsSignal().reduce((sum, item) => sum + item.quantity, 0)
  );

  readonly subtotalInr = computed(() =>
    this.itemsSignal().reduce(
      (sum, item) => sum + item.product.priceInr * item.quantity,
      0
    )
  );

  addItem(product: CartProduct, qty = 1): void {
    if (product.stockQuantity <= 0) return;

    this.itemsSignal.update((current) => {
      const idx = current.findIndex((i) => i.product.id === product.id);
      let next: CartItem[];

      if (idx >= 0) {
        const existing = current[idx];
        const cappedQty = Math.min(product.stockQuantity, existing.quantity + qty);
        next = current.map((item, i) =>
          i === idx ? { ...item, quantity: cappedQty } : item
        );
      } else {
        next = [
          ...current,
          { product, quantity: Math.min(product.stockQuantity, qty) },
        ];
      }

      this.saveToStorage(next);
      return next;
    });
  }

  updateQuantity(productId: string | number, quantity: number): void {
    this.itemsSignal.update((current) => {
      const next =
        quantity <= 0
          ? current.filter((i) => i.product.id !== productId)
          : current.map((i) =>
              i.product.id === productId
                ? { ...i, quantity: Math.min(i.product.stockQuantity, quantity) }
                : i
            );
      this.saveToStorage(next);
      return next;
    });
  }

  removeItem(productId: string | number): void {
    this.itemsSignal.update((current) => {
      const next = current.filter((i) => i.product.id !== productId);
      this.saveToStorage(next);
      return next;
    });
  }

  clear(): void {
    this.itemsSignal.set([]);
    this.saveToStorage([]);
  }

  open(): void {
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
  }

  private loadFromStorage(): CartItem[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  }

  private saveToStorage(items: CartItem[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota / SSR errors
    }
  }
}
