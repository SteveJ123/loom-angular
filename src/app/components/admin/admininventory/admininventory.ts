import { Component, OnInit, computed, inject, output, PLATFORM_ID, signal } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AdminService } from '../../../services/admin.service';

export interface InventoryProduct {
  id: number;
  title: string;
  category: string;
  productType: string;
  material?: string;
  description?: string;
  price_inr: number;
  stock_quantity: number;
  image_url: string;
  isActive?: boolean;
}

export interface InlineEditValues {
  price_inr: number;
  stock_quantity: number;
}

@Component({
  imports: [CommonModule, FormsModule],
  selector: 'app-admininventory',
  styleUrl: './admininventory.css',
  templateUrl: './admininventory.html',
})
export class Admininventory {
  private readonly adminService = inject(AdminService);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);

  readonly editProduct = output<InventoryProduct>();
  readonly inventoryChanged = output<void>();

  readonly inventory = signal<InventoryProduct[]>([]);
  readonly inventoryFilter = signal<string>('all');
  readonly loadingDash = signal<boolean>(false);
  readonly dashError = signal<string | null>(null);
  readonly dashSuccess = signal<string | null>(null);

  private readonly inlineEdits = signal<Record<string, InlineEditValues>>({});

  readonly filteredInventory = computed(() => {
    const filter = this.inventoryFilter();
    const list = this.inventory();
    if (filter === 'all') {
      return list;
    }
    return list.filter((item) => item.category === filter);
  });

  ngOnInit(): void {
    void this.loadInventory();
  }

  private getToken(): string | null {
    if (!isPlatformBrowser(this.platformId)) {
      return null;
    }
    const token = localStorage.getItem('token');
    return token && token !== 'null' && token !== 'undefined' ? token : null;
  }

  async loadInventory(): Promise<void> {
    const token = this.getToken();
    if (!token) {
      this.dashError.set('Admin token missing. Please sign in again.');
      return;
    }

    this.loadingDash.set(true);
    this.dashError.set(null);

    try {
      const dashboard = await this.adminService.getDashboard(token);
      const list = Array.isArray(dashboard)
        ? dashboard
        : (dashboard?.products ?? dashboard?.inventory ?? []);

      this.inventory.set(list);
    } catch {
      this.dashError.set('Unable to load live inventory.');
    } finally {
      this.loadingDash.set(false);
    }
  }

  getInlineEdit(product: InventoryProduct): InlineEditValues {
    const key = String(product.id);
    return (
      this.inlineEdits()[key] ?? {
        price_inr: product.price_inr,
        stock_quantity: product.stock_quantity,
      }
    );
  }

  setInlineField(
    product: InventoryProduct,
    field: keyof InlineEditValues,
    value: number
  ): void {
    const key = String(product.id);
    const current = this.getInlineEdit(product);
    this.inlineEdits.update((prev) => ({
      ...prev,
      [key]: {
        ...current,
        [field]: Number(value),
      },
    }));
  }

  async handleInlineSave(product: InventoryProduct): Promise<void> {
    this.dashError.set(null);
    this.dashSuccess.set(null);

    const token = this.getToken();
    if (!token) {
      this.dashError.set('Admin session expired. Please sign in again.');
      return;
    }

    const values = this.getInlineEdit(product);
    const price = Number(values.price_inr);
    const qty = Number(values.stock_quantity);

    if (!Number.isFinite(price) || price < 1 || !Number.isFinite(qty) || qty < 0) {
      this.dashError.set('Enter a valid price (₹1+) and quantity (0+).');
      return;
    }

    try {
      await this.adminService.inlineUpdateProduct(token, Number(product.id), {
        price_inr: price,
        stock_quantity: qty,
      });

      this.inventory.update((items) =>
        items.map((item) =>
          item.id === product.id
            ? { ...item, price_inr: price, stock_quantity: qty }
            : item
        )
      );

      this.dashSuccess.set(`Updated stock & price for "${product.title}".`);
      this.inventoryChanged.emit();
    } catch {
      this.dashError.set(`Failed to update "${product.title}".`);
    }
  }

  startEditProduct(product: InventoryProduct): void {
    this.editProduct.emit(product);
    void this.router.navigate(['/admin/products'], {
      state: { productToEdit: product },
    });
  }

  protected readonly productToDelete = signal<InventoryProduct | null>(null);
protected readonly isDeleting = signal(false);

protected openDeleteModal(product: InventoryProduct): void {
  this.productToDelete.set(product);
}

protected closeDeleteModal(): void {
  if (!this.isDeleting()) {
    this.productToDelete.set(null);
  }
}

protected async confirmDeleteProduct(): Promise<void> {
  const product = this.productToDelete();
  if (!product || this.isDeleting()) return;

  this.isDeleting.set(true);
  try {
    await this.handleDeleteProduct(product);
    this.productToDelete.set(null);
  } finally {
    this.isDeleting.set(false);
  }
}


  async handleDeleteProduct(product: InventoryProduct): Promise<void> {
    this.dashError.set(null);
    this.dashSuccess.set(null);

    const token = this.getToken();
    if (!token) {
      this.dashError.set('Admin session expired. Please sign in again.');
      return;
    }

    try {
      const result = await this.adminService.deleteProduct(token, Number(product.id));
      if (result?.archived) {
        this.inventory.update((items) =>
          items.map((item) =>
            item.id === product.id ? { ...item, isActive: false } : item
          )
        );
        this.dashSuccess.set(`Archived "${product.title}".`);
      } else {
        this.inventory.update((items) => items.filter((item) => item.id !== product.id));
        this.dashSuccess.set(`Deleted "${product.title}".`);
      }
      this.inventoryChanged.emit();
    } catch {
      this.dashError.set(`Failed to delete "${product.title}".`);
    }
  }
}
