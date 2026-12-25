import { Component, signal, inject, output } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpHeaders } from '@angular/common/http';
import { AdminService } from '../../../services/admin.service';
import { Router } from '@angular/router';

// Future categories: 'saree' | 'blouse' | 'household'
export type ProductCategory = 'blouse';
export type ClothLengthOption = '1m' | '0.5m';

export interface StudioPreset {
  label: string;
  url: string;
}

export interface SavedProduct {
  id: string | number;
  title: string;
  category: ProductCategory;
  productType: string;
  clothLength?: ClothLengthOption;
  material?: string;
  description: string;
  price_inr: number;
  stock_quantity: number;
  image_url: string;
}

const DEFAULT_BLOUSE_IMAGE = '';

@Component({
  imports: [CommonModule, FormsModule],
  selector: 'app-adminproduct',
  styleUrl: './adminproduct.css',
  templateUrl: './adminproduct.html',
})
export class Adminproduct {
  private readonly service = inject(AdminService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router);

  readonly productSaved = output<SavedProduct>();

  readonly prodFeatured = signal(false);
  readonly editingProductId = signal<string | number | null>(null);
  readonly prodCategory = signal<ProductCategory>('blouse');
  readonly prodType = signal('');
  readonly prodColor = signal('');
  readonly prodClothLength = signal<ClothLengthOption>('1m');
  readonly prodTitle = signal('');
  readonly prodPrice = signal<number | null>(null);
  readonly prodQty = signal<number>(10);
  readonly prodMaterial = signal('');
  readonly prodDescription = signal('');
  readonly prodImageUrl = signal(DEFAULT_BLOUSE_IMAGE);

  readonly savingProduct = signal(false);
  readonly formError = signal<string | null>(null);
  readonly formSuccess = signal<string | null>(null);

  readonly clothLengthOptions: ReadonlyArray<{ value: ClothLengthOption; label: string }> = [
    { value: '1m', label: '1 Meter' },
    { value: '0.5m', label: 'Half Meter (0.5m)' },
  ];

  // Kept Record<ProductCategory, ...> so re-enabling 'saree' / 'household' later is straightforward
  readonly typeSuggestions: Record<ProductCategory, string[]> = {
    blouse: ['Zardosi Blouse', 'Raw Silk Brocade', 'Cotton Mulmul'],
  };

  readonly studioPresets: StudioPreset[] = [
    { label: 'Zardosi Blouse', url: DEFAULT_BLOUSE_IMAGE },
  ];

  private authHeaders(): HttpHeaders {
    if (!isPlatformBrowser(this.platformId)) {
      return new HttpHeaders();
    }
    const token = localStorage.getItem('token');
    return token && token !== 'null' && token !== 'undefined'
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : new HttpHeaders();
  }

  constructor() {
    const navState =
      (this.router.getCurrentNavigation()?.extras.state as {
        productToEdit?: any;
      } | undefined) ??
      (typeof window !== 'undefined'
        ? (window.history.state as { productToEdit?: any } | undefined)
        : undefined);

    if (navState?.productToEdit) {
      this.populateFormForEdit(navState.productToEdit);
    }
  }

  populateFormForEdit(product: any): void {
    this.editingProductId.set(product.id);
    this.prodFeatured.set(!!(product.isFeatured ?? product.is_featured));
    this.prodCategory.set('blouse');
    this.prodType.set(product.productType ?? product.product_type ?? '');
    this.prodColor.set(product.color ?? product.product_color ?? '');
    this.prodClothLength.set(
      product.clothLength === '0.5m' || product.cloth_length === '0.5m' ? '0.5m' : '1m'
    );
    this.prodTitle.set(product.title ?? '');
    this.prodPrice.set(product.priceInr ?? product.price_inr ?? null);
    this.prodQty.set(product.stockQuantity ?? product.stock_quantity ?? null);
    this.prodMaterial.set(product.material ?? '');
    this.prodDescription.set(product.description ?? '');
    this.prodImageUrl.set(product.imageUrl ?? product.image_url ?? DEFAULT_BLOUSE_IMAGE);
  }

  onCategorySelect(categoryId: string): void {
    // Locked to 'blouse' until 'saree' and 'household' are re-enabled
    void categoryId;
    this.prodCategory.set('blouse');
  }

  onClothLengthSelect(length: ClothLengthOption): void {
    console.log("length", length)
    this.prodClothLength.set(length);
  }

  handleImageFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    this.formError.set(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.prodImageUrl.set(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  loadProductForEdit(product: any): void {
    this.editingProductId.set(product.id);
    this.prodCategory.set('blouse');
    this.prodType.set(product.productType);
    this.prodClothLength.set(product.clothLength === '0.5m' ? '0.5m' : '1m');
    this.prodTitle.set(product.title);
    this.prodPrice.set(product.price_inr);
    this.prodQty.set(product.stock_quantity);
    this.prodMaterial.set(product.material ?? '');
    this.prodDescription.set(product.description);
    this.prodImageUrl.set(product.image_url || DEFAULT_BLOUSE_IMAGE);
    this.formError.set(null);
    this.formSuccess.set(null);
    this.prodFeatured.set(!!product.isFeatured);
    this.prodColor.set((product as any).color ?? '');
  }

  resetProductForm(): void {
    this.editingProductId.set(null);
    this.prodCategory.set('blouse');
    this.prodType.set('');
    this.prodClothLength.set('1m');
    this.prodTitle.set('');
    this.prodPrice.set(null);
    this.prodQty.set(10);
    this.prodMaterial.set('');
    this.prodDescription.set('');
    this.prodImageUrl.set(DEFAULT_BLOUSE_IMAGE);
    this.formError.set(null);
    this.prodFeatured.set(false);
    this.prodColor.set('');
  }

  async handleSaveProduct(): Promise<void> {
    this.formError.set(null);
    this.formSuccess.set(null);

    const price = Number(this.prodPrice());
    const qty = Number(this.prodQty());
    const color = this.prodColor();

    if (!this.prodTitle().trim() || !this.prodType().trim() || !Number.isFinite(price) || price <= 0) {
      this.formError.set('Please provide product type, title, and a valid price (₹).');
      return;
    }

    if (!Number.isFinite(qty) || qty < 0) {
      this.formError.set('Quantity must be 0 or greater.');
      return;
    }

    const token = isPlatformBrowser(this.platformId) ? localStorage.getItem('token') : null;
    if (!token) {
      this.formError.set('Admin session expired. Please sign in again.');
      return;
    }

    this.savingProduct.set(true);
    const clothLength = this.prodClothLength();
    const payload = {
      title: this.prodTitle().trim(),
      category: 'blouse' as ProductCategory,
      productType: this.prodType().trim(),      
      cloth_length: clothLength,
      material: this.prodMaterial().trim(),
      description: this.prodDescription().trim(),
      priceInr: price,
      stockQuantity: qty,
      imageUrl: this.prodImageUrl().trim(),
      color: color,
      isFeatured: this.prodFeatured(),
    };

    try {
      const rawEditId = this.editingProductId();
      const editingId = rawEditId !== null ? Number(rawEditId) : null;

      const response = await this.service.saveProduct(token, payload, editingId);
      const saved = (response?.product ?? response) as SavedProduct;

      this.formSuccess.set(
        editingId !== null
          ? `Updated "${saved.title}".`
          : `Uploaded "${saved.title}" to store catalog.`
      );
      this.resetProductForm();
      this.productSaved.emit(saved);
    } catch (err: unknown) {
      this.formError.set(
        (err as { error?: { message?: string } })?.error?.message ??
          'Unable to save product. Please try again.'
      );
    } finally {
      this.savingProduct.set(false);
    }
  }
}