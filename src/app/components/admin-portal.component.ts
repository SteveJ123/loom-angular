import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../services/admin.service';
import { Router } from '@angular/router';
// import type {
//   AdminNotification,
//   AdminOrderRecord,
//   AdminTab,
//   ContactInquiry,
//   Product,
//   ProductCategory,
// } from '../models/store.models';

const TYPE_SUGGESTIONS: Record<any, string[]> = {
  saree: ['Kanjivaram Silk', 'Banarasi Organza', 'Chanderi Cotton', 'Tussar Silk', 'Pochampally Ikat'],
  blouse: ['Zardosi Raw Silk', 'Banarasi Brocade', 'Kalamkari Cotton', 'Aari Embroidered', 'Tissue Silk'],
  household: ['Brass & Copperware', 'Handloom Table Linen', 'Dabu Cushion Covers', 'Cane Decor', 'Puja Essentials'],
};

const STUDIO_PRESETS: Array<{ label: string; url: string }> = [
  { label: 'Kanjivaram Saree', url: '/images/product_kanjivaram_saree_1797269876735.jpg' },
  { label: 'Banarasi Saree', url: '/images/product_banarasi_saree_1797269876797.jpg' },
  { label: 'Zardosi Blouse', url: '/images/product_embroidered_blouse_1797269874717.jpg' },
  { label: 'Brass & Copperware', url: 'images/product_brass_diya_set_1797269876955.jpg' },
  { label: 'Handloom Linen', url: '/images/product_handloom_linen_1797269876852.jpg' },
];

async function compressImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        const maxDim = 760;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas compression unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

@Component({
  selector: 'app-admin-portal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-portal.component.html',
})
export class AdminPortalComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly router = inject(Router);

  readonly catalogChanged = output<void>();

  readonly typeSuggestions = TYPE_SUGGESTIONS;
  readonly studioPresets = STUDIO_PRESETS;

  // Keep admin token in component memory only
  readonly adminToken = signal<string>('');
  readonly authenticated = signal<boolean>(false);
  readonly adminEmailLabel = signal<string>('');
  readonly needsBootstrap = signal<boolean>(false);
  readonly hasEnvPasscode = signal<boolean>(false);
  readonly checkingAuth = signal<boolean>(true);

  // Login / Bootstrap form state
  readonly loginEmail = signal<string>('');
  readonly loginPassword = signal<string>('');
  readonly authError = signal<string>('');
  readonly authSubmitting = signal<boolean>(false);

  // Dashboard Data
  readonly activeTab = signal<any>('inventory');
  readonly products = signal<any[]>([]);
  readonly orders = signal<any[]>([]);
  readonly notifications = signal<any[]>([]);
  readonly inquiries = signal<any[]>([]);
  readonly adminNotifyEmail = signal<string>('');
  readonly adminNotifyWhatsapp = signal<string>('');
  readonly smtpConfigured = signal<boolean>(false);
  readonly whatsappApiConfigured = signal<boolean>(false);
  readonly loadingDash = signal<boolean>(false);
  readonly dashError = signal<string>('');
  readonly dashSuccess = signal<string>('');

  // Product Form State
  readonly editingProductId = signal<number | null>(null);
  readonly prodCategory = signal<any>('saree');
  readonly prodType = signal<string>('Kanjivaram Silk');
  readonly prodTitle = signal<string>('');
  readonly prodMaterial = signal<string>('');
  readonly prodDescription = signal<string>('');
  readonly prodPrice = signal<string>('');
  readonly prodQty = signal<string>('');
  readonly prodImageUrl = signal<string>(STUDIO_PRESETS[0].url);
  readonly savingProduct = signal<boolean>(false);

  // Inline edits & filter
  readonly inventoryFilter = signal<'all' | any>('all');
  readonly inlineEdits = signal<Record<number, { price_inr: string; stock_quantity: string }>>({});

  readonly unreadAlerts = computed(
    () => this.notifications().filter((n) => !n.isRead).length
  );

  readonly filteredInventory = computed(() => {
    const filter = this.inventoryFilter();
    return filter === 'all'
      ? this.products()
      : this.products().filter((p) => p.category === filter);
  });

  ngOnInit(): void {
    //  void this.checkAdminStatus();
    let token = localStorage.getItem("token")
    if(token){      
      this.authenticated.set(true);
      this.adminToken.set(token);      
      void this.router.navigate(['/admin']);
      
    }
  }

  private extractError(err: unknown, fallback: string): string {
    const httpErr = err as { error?: { error?: string }; message?: string };
    return httpErr?.error?.error || (err instanceof Error ? err.message : fallback);
  }

  async checkAdminStatus(): Promise<void> {
    this.checkingAuth.set(true);
    try {
      const data = await this.adminService.getStatus(this.adminToken());
      this.authenticated.set(Boolean(data.authenticated));
      this.adminEmailLabel.set(data.adminEmail || '');
      this.needsBootstrap.set(Boolean(data.needsBootstrap));
      this.hasEnvPasscode.set(Boolean(data.hasEnvPasscode));
      if (data.claimedAdminEmail && !this.loginEmail()) {
        this.loginEmail.set(data.claimedAdminEmail);
      }
      if (data.authenticated) {
        await this.fetchDashboard();
      }
    } catch {
      this.authenticated.set(false);
    } finally {
      this.checkingAuth.set(false);
    }
  }

  async fetchDashboard(): Promise<void> {
    this.loadingDash.set(true);
    this.dashError.set('');
    try {
      const data = await this.adminService.getDashboard(this.adminToken());
      const list = data.products ?? [];
      this.products.set(list);
      this.orders.set(data.orders ?? []);
      this.notifications.set(data.notifications ?? []);
      this.inquiries.set(data.inquiries ?? []);
      this.adminNotifyEmail.set(data.settings?.adminEmail || '');
      this.adminNotifyWhatsapp.set(data.settings?.adminWhatsapp || '');
      this.smtpConfigured.set(Boolean(data.channelStatus?.smtpConfigured));
      this.whatsappApiConfigured.set(Boolean(data.channelStatus?.whatsappApiConfigured));

      const map: any = {};
      for (const p of list) {
        map[p.id] = {
          price_inr: String(p.price_inr),
          stock_quantity: String(p.stock_quantity),
        };
      }
      this.inlineEdits.set(map);
    } catch (err: unknown) {
      this.dashError.set(this.extractError(err, 'Failed to load dashboard.'));
    } finally {
      this.loadingDash.set(false);
    }
  }

  async handleBootstrapOrLogin(): Promise<void> {
    this.authError.set('');
    this.authSubmitting.set(true);
    try {
      // this.needsBootstrap() ? '/api/admin/bootstrap' :
      const endpoint =  '/api/admin/login';
      const data = await this.adminService.bootstrapOrLogin(
        endpoint,
        this.loginEmail(),
        this.loginPassword()
      );
      console.log("data", data)
      this.adminToken.set(data.token);
      if(data.token){
        localStorage.setItem("token", data.token);
        this.authenticated.set(true);
        this.router.navigate(["/admin"])
      }
      this.adminEmailLabel.set(data.adminEmail || this.loginEmail());
      this.loginPassword.set('');
      
      this.needsBootstrap.set(false);
      await this.fetchDashboard();
    } catch (err: unknown) {
      this.authError.set(this.extractError(err, 'Authentication failed.'));
    } finally {
      this.authSubmitting.set(false);
    }
  }

  lockAdmin(): void {
    this.adminToken.set('');
    this.authenticated.set(false);
  }

  onCategorySelect(cat: any): void {
    this.prodCategory.set(cat);
    if (!this.editingProductId()) {
      this.prodType.set(this.typeSuggestions[cat][0]);
    }
  }

  async handleImageFileChange(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.dashError.set('');
    try {
      const compressed = await compressImageFileToDataUrl(file);
      this.prodImageUrl.set(compressed);
    } catch (err: unknown) {
      this.dashError.set(this.extractError(err, 'Could not process image file.'));
    }
  }

  resetProductForm(): void {
    this.editingProductId.set(null);
    this.prodTitle.set('');
    this.prodMaterial.set('');
    this.prodDescription.set('');
    this.prodPrice.set('');
    this.prodQty.set('');
    this.prodCategory.set('saree');
    this.prodType.set(this.typeSuggestions['saree'][0]);
    this.prodImageUrl.set(this.studioPresets[0].url);
  }

  startEditProduct(product: any): void {
    this.editingProductId.set(product.id);
    this.prodCategory.set(product.category);
    this.prodType.set(product.productType);
    this.prodTitle.set(product.title);
    this.prodMaterial.set(product.material);
    this.prodDescription.set(product.description);
    this.prodPrice.set((product.price_inr));
    this.prodQty.set(String(product.stock_quantity));
    this.prodImageUrl.set(product.imageUrl);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async handleSaveProduct(): Promise<void> {
    this.dashError.set('');
    this.dashSuccess.set('');
    this.savingProduct.set(true);
    this.checkingAuth.set(true);
    try {
      const editingId = this.editingProductId();
      const data = await this.adminService.saveProduct(
        this.adminToken(),
        {
          title: this.prodTitle().trim(),
          category: this.prodCategory(),
          productType: this.prodType().trim(),
          material: this.prodMaterial().trim(),
          description: this.prodDescription().trim(),
          priceInr: Number(this.prodPrice()),
          stockQuantity: Number(this.prodQty()),
          imageUrl: this.prodImageUrl().trim(),
        },
        editingId
      );
      this.dashSuccess.set(
        editingId
          ? `Updated "${data.product.title}".`
          : `Uploaded "${data.product.title}" to catalog.`
      );
      this.resetProductForm();
      await this.fetchDashboard();
      this.catalogChanged.emit();
    } catch (err: unknown) {
      this.dashError.set(this.extractError(err, 'Failed to save product.'));
    } finally {
      this.savingProduct.set(false);
    }
  }

  getInlineEdit(product: any): any {
    return (
      this.inlineEdits()[product.id] || {
        price_inr: String(product.price_inr),
        stock_quantity: String(product.stock_quantity),
      }
    );
  }

  setInlineField(
    product: any,
    field: 'price_inr' | 'stock_quantity',
    value: string
  ): void {
    const current = this.getInlineEdit(product);
    this.inlineEdits.update((prev) => ({
      ...prev,
      [product.id]: { ...current, [field]: value },
    }));
  }

  async handleInlineSave(product: any): Promise<void> {
    const edit = this.getInlineEdit(product);
    this.dashError.set('');
    this.dashSuccess.set('');
    try {
      await this.adminService.inlineUpdateProduct(this.adminToken(), product.id, {
        price_inr: Number(edit.price_inr),
        stock_quantity: Number(edit.stock_quantity),
      });
      this.dashSuccess.set(`Saved price & quantity for "${product.title}".`);
      await this.fetchDashboard();
      this.catalogChanged.emit();
    } catch (err: unknown) {
      this.dashError.set(this.extractError(err, 'Update failed.'));
    }
  }

  async handleDeleteProduct(product: any): Promise<void> {
    this.dashError.set('');
    this.dashSuccess.set('');
    try {
      const data = await this.adminService.deleteProduct(this.adminToken(), product.id);
      this.dashSuccess.set(
        data.archived
          ? `"${product.title}" was archived because it appears in past orders.`
          : `Removed "${product.title}".`
      );
      await this.fetchDashboard();
      this.catalogChanged.emit();
    } catch (err: unknown) {
      this.dashError.set(this.extractError(err, 'Failed to delete product.'));
    }
  }

  async handleUpdateOrderStatus(orderId: number, status: string): Promise<void> {
    this.dashError.set('');
    try {
      const data = await this.adminService.updateOrderStatus(this.adminToken(), orderId, status);
      this.orders.update((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: data.order.status } : o))
      );
    } catch (err: unknown) {
      this.dashError.set(this.extractError(err, 'Failed to update order status.'));
    }
  }

  async handleMarkNotificationRead(id: number): Promise<void> {
    try {
      await this.adminService.markNotificationRead(this.adminToken(), id);
      this.notifications.update((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
    } catch {
      // ignore
    }
  }

  async handleSaveSettings(): Promise<void> {
    this.dashError.set('');
    this.dashSuccess.set('');
    try {
      await this.adminService.saveSettings(this.adminToken(), {
        adminEmail: this.adminNotifyEmail().trim(),
        adminWhatsapp: this.adminNotifyWhatsapp().trim(),
      });
      this.dashSuccess.set('Admin Email and WhatsApp alert recipients saved.');
    } catch (err: unknown) {
      this.dashError.set(this.extractError(err, 'Could not update settings.'));
    }
  }

  buildWhatsAppUrl(note: any): string {
    const digits = note.recipientWhatsapp.replace(/[^0-9]/g, '');
    return `https://wa.me/${digits}?text=${encodeURIComponent(note.messageBody)}`;
  }

  buildMailUrl(note: any): string {
    return `mailto:${encodeURIComponent(note.recipientEmail)}?subject=${encodeURIComponent(
      note.emailSubject
    )}&body=${encodeURIComponent(note.messageBody)}`;
  }
}