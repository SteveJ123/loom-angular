import { Component, signal, inject, output  } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AdminService } from '../../../services/admin.service';
import { Router } from '@angular/router';
export type ProductCategory = 'saree' | 'blouse' | 'household';

export interface StudioPreset {
  label: string;
  url: string;
}

export interface SavedProduct {
  id: string | number;
  title: string;
  category: ProductCategory;
  productType: string;
  material?: string;
  description: string;
  price_inr: number;
  stock_quantity: number;
  image_url: string;
}

@Component({
  imports: [CommonModule, FormsModule],
  selector: 'app-adminproduct',
  styleUrl: './adminproduct.css',
  templateUrl: './adminproduct__.html',
})
export class Adminproduct {  
  private readonly service = inject(AdminService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router);

  readonly productSaved = output<SavedProduct>();

  readonly editingProductId = signal<string | number | null>(null);
  readonly prodCategory = signal<ProductCategory>('saree');
  readonly prodType = signal('');
  readonly prodTitle = signal('');
  readonly prodPrice = signal<number | null>(null);
  readonly prodQty = signal<number>(10);
  readonly prodMaterial = signal('');
  readonly prodDescription = signal('');
  readonly prodImageUrl = signal('/images/hero_silk_saree_atelier_1797269874945.jpg');

  readonly savingProduct = signal(false);
  readonly formError = signal<string | null>(null);
  readonly formSuccess = signal<string | null>(null);

  readonly typeSuggestions: Record<ProductCategory, string[]> = {
    saree: ['Kanjivaram Silk', 'Banarasi Organza', 'Soft Silk', 'Tussar Weave'],
    blouse: ['Zardosi Blouse', 'Raw Silk Brocade', 'Cotton Mulmul'],
    household: ['Brassware', 'Copperware', 'Handloom Linens'],
  };

  readonly studioPresets: StudioPreset[] = [
    { label: 'Kanjivaram Silk', url: '/images/hero_silk_saree_atelier_1797269874945.jpg' },
    { label: 'Zardosi Blouse', url: '/images/blouse_atelier_preset.jpg' },
    { label: 'Brass Living', url: '/images/brass_living_preset.jpg' },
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
    console.log("product", product);
    this.editingProductId.set(product.id);
    this.prodCategory.set(product.category ?? 'saree');
    this.prodType.set(product.category ?? '');
    this.prodTitle.set(product.title ?? '');
    this.prodPrice.set(product.price_inr ?? null);
    this.prodQty.set(product.stock_quantity ?? null);
    this.prodMaterial.set(product.material ?? '');
    this.prodDescription.set(product.description ?? '');
    this.prodImageUrl.set(product.image_url ?? '');
  }

  onCategorySelect(categoryId: string): void {
    const nextCat = categoryId as ProductCategory;
    this.prodCategory.set(nextCat);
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

  loadProductForEdit(product: SavedProduct): void {
    this.editingProductId.set(product.id);
    this.prodCategory.set(product.category);
    this.prodType.set(product.productType);
    this.prodTitle.set(product.title);
    this.prodPrice.set(product.price_inr);
    this.prodQty.set(product.stock_quantity);
    this.prodMaterial.set(product.material ?? '');
    this.prodDescription.set(product.description);
    this.prodImageUrl.set(product.image_url);
    this.formError.set(null);
    this.formSuccess.set(null);
  }

  resetProductForm(): void {
    this.editingProductId.set(null);
    this.prodCategory.set('saree');
    this.prodType.set('');
    this.prodTitle.set('');
    this.prodPrice.set(null);
    this.prodQty.set(10);
    this.prodMaterial.set('');
    this.prodDescription.set('');
    this.prodImageUrl.set('/images/hero_silk_saree_atelier_1797269874945.jpg');
    this.formError.set(null);
  }

  // async handleSaveProduct(): Promise<void> {
  //   this.formError.set(null);
  //   this.formSuccess.set(null);

  //   const price = Number(this.prodPrice());
  //   const qty = Number(this.prodQty());

  //   if (!this.prodTitle().trim() || !this.prodType().trim() || !Number.isFinite(price) || price <= 0) {
  //     this.formError.set('Please provide product type, title, and a valid price (₹).');
  //     return;
  //   }

  //   if (!Number.isFinite(qty) || qty < 0) {
  //     this.formError.set('Quantity must be 0 or greater.');
  //     return;
  //   }

  //   this.savingProduct.set(true);
  //   const payload = {
  //     category: this.prodCategory(),
  //     productType: this.prodType().trim(),
  //     title: this.prodTitle().trim(),
  //     price_inr: price,
  //     stock_quantity: qty,
  //     material: this.prodMaterial().trim() || undefined,
  //     description: this.prodDescription().trim(),
  //     image_url: this.prodImageUrl().trim(),
  //   };

  //   try {
  //     const editId = this.editingProductId();
  //     const saved =
  //       editId !== null
  //         ? await firstValueFrom(
  //             this.http.put<SavedProduct>(`/api/admin/products/${editId}`, payload, {
  //               headers: this.authHeaders(),
  //             })
  //           )
  //         : await firstValueFrom(
  //             // this.http.post<SavedProduct>('/api/admin/products', payload, {
  //             //   headers: this.authHeaders(),
  //             // })
  //             this.service.saveProduct(payload);
  //           );

  //     this.formSuccess.set(
  //       editId !== null
  //         ? `Updated "${saved.title}".`
  //         : `Uploaded "${saved.title}" to store catalog.`
  //     );
  //     this.resetProductForm();
  //     this.productSaved.emit(saved);
  //   } catch (err: unknown) {
  //     this.formError.set(
  //       (err as { error?: { message?: string } })?.error?.message ??
  //         'Unable to save product. Please try again.'
  //     );
  //   } finally {
  //     this.savingProduct.set(false);
  //   }
  // }

  async handleSaveProduct(): Promise<void> {
  this.formError.set(null);
  this.formSuccess.set(null);

  const price = Number(this.prodPrice());
  const qty = Number(this.prodQty());

  if (!this.prodTitle().trim() || !this.prodType().trim() || !Number.isFinite(price) || price <= 0) {
    this.formError.set('Please provide product type, title, and a valid price (₹).');
    return;
  }

  if (!Number.isFinite(qty) || qty < 0) {
    this.formError.set('Quantity must be 0 or greater.');
    return;
  }

  const token = localStorage.getItem("token"); // or this.adminToken()
  if (!token) {
    this.formError.set('Admin session expired. Please sign in again.');
    return;
  }

  this.savingProduct.set(true);
  const payload = {
    title: this.prodTitle().trim(),
    category: this.prodCategory(),
    productType: this.prodType().trim(),
    material: this.prodMaterial().trim(),
    description: this.prodDescription().trim(),
    priceInr: price,
    stockQuantity: qty,
    imageUrl: this.prodImageUrl().trim(),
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
