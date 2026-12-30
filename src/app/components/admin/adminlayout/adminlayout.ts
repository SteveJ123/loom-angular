import { Component, OnDestroy, OnInit, PLATFORM_ID, effect, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { environment } from '../../../../environments/environment'; // adjust path

import { AdminNotificationsService } from '../../../services/admin-notifications.service';
import { AdminPurchases } from '../admin-purchases/admin-purchases';
import { AdminService } from '../../../services/admin.service';

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AdminPurchases],
  selector: 'app-adminlayout',
  styleUrl: './adminlayout.css',
  templateUrl: './adminlayout.html',
})
export class Adminlayout implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly http = inject(HttpClient);

  readonly notifier = inject(AdminNotificationsService);
  private readonly adminService = inject(AdminService);
  readonly adminLabel = signal<string>('Store Manager');
  readonly orders = signal<any[]>([]);
  readonly purchasesModalOpen = signal<boolean>(false);

  private lastPrependedOrderId: number | null = null;
protected readonly sidebarCollapsed = signal(false);
  constructor() {
    effect(() => {
      const incoming = this.notifier.latestOrder();
      if (!incoming || incoming.id === this.lastPrependedOrderId) {
        return;
      }
      this.lastPrependedOrderId = incoming.id;

      this.orders.update((current) => {
        const withoutDup = current.filter((o) => o.id !== incoming.id);
        return [incoming, ...withoutDup];
      });
    });
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const token = localStorage.getItem('token');
    if (token && token !== 'null' && token !== 'undefined') {
      const savedEmail = localStorage.getItem('adminEmail');
      if (savedEmail) {
        this.adminLabel.set(savedEmail);
      }

      this.loadDashboardOrders(token);
      this.notifier.connectStream();

      if (!this.router.url.startsWith('/admin')) {
        void this.router.navigate(['/admin/products']);
      }
    }
  }

  ngOnDestroy(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.notifier.disconnectStream();
    }
  }

  openPurchasesModal(): void {
    this.notifier.unlockAudio();
    this.purchasesModalOpen.set(true);

    if (isPlatformBrowser(this.platformId)) {
      const token = localStorage.getItem('token');
      if (token) {
        this.loadDashboardOrders(token);
      }
    }
  }

  logout(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.notifier.disconnectStream();
      this.adminService.logout();
    }

    void this.router.navigate(['/adminlogin']);
  }

  private loadDashboardOrders(token: string): void {
    const headers = new HttpHeaders({ 'X-Admin-Token': token });
    this.http
      .get<{ orders?: any[] }>(`${environment.apiBaseUrl}/api/admin/dashboard`, { headers })
      .subscribe({
        next: (res) => {
          if (Array.isArray(res?.orders)) {
            this.orders.set(res.orders);
          }
        },
        error: () => {
          // keep existing list if refresh fails
        },
      });
      
  }
   protected toggleSidebar(): void {
    this.sidebarCollapsed.update((collapsed) => !collapsed);
  }
}