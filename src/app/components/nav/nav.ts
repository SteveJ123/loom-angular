import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, computed, DestroyRef, effect, ElementRef, HostListener, inject, input, output, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { AdminService } from '../../services/admin.service';

@Component({
  imports: [CommonModule, RouterLink],
  selector: 'app-nav',
  styleUrl: './nav.css',
  templateUrl: './nav.html',
})
export class Nav {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly cartService = inject(CartService);
  private readonly cd = inject(ChangeDetectorRef);

  readonly activePage = input<'home' | 'products' | 'about' | 'contact' | 'admin' | 'cart'>('home');
  readonly cartCountOverride = input<number | null>(null, { alias: 'cartCount' });
  readonly cartCount = computed(() => {
    const override = this.cartCountOverride();
    if (override !== null) return override;

    // Example for a signal/getter on CartService:
    return this.cartService.count?.() ?? 0;
  });

  readonly openAccount = output<void>();
  readonly loggedOut = output<void>();
  readonly navigate = output<any>();

  // readonly isCustomerSignedIn = computed(() => this.authService.hasValidToken());

  // readonly customerEmailLabel = computed(() => {
  //   const user = this.authService.currentUser();
  //   return user?.email || user?.fullName || 'Account';
  // });

  //   private readonly session = toSignal(this.authService.session$, { requireSync: true });

  // readonly isCustomerSignedIn = computed(() => !!this.session().token);

  private readonly session = toSignal(this.authService.session$, { requireSync: true });

  readonly isCustomerSignedIn = computed(() => !!this.session().token);
  readonly customerEmailLabel = computed(
    () => this.session().user?.email || this.session().user?.fullName || 'Account'
  );

  // readonly customerEmailLabel = computed(() => {
  //   const user = this.session().user;
  //   return user?.email || user?.fullName || 'Account';
  // });

  private abortController: AbortController | null = null;

  readonly notifications = signal<any[]>([]);
  readonly unreadCount = signal<number>(0);
  readonly latestPurchaseAlert = signal<any | null>(null);
  readonly connected = signal<boolean>(false);

  readonly notify = inject(AdminService);
  readonly drawerOpen = signal<boolean>(false);
  readonly purchaseReceived = output<any>();
  readonly adminLogged = signal<string>('');

  private readonly destroyRef = inject(DestroyRef);

  readonly adminSession = signal<any>({
    isLoggedIn: false,
    email: '',
    token: '',
  });

  readonly unreadAdminNotifications = this.notify.unreadCount;
  readonly adminNotifications = this.notify.notifications;

  constructor() {
    effect(() => {
      const alert = this.notify.latestPurchaseAlert();
      if (alert) {
        this.purchaseReceived.emit(alert);
      }
    });

    this.notify.adminSession$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((session) => {
        this.adminSession.set(session);
      });
  }

  markAdminNotificationsRead(): void {
    this.notify.markAllRead();  
  }

  ngOnInit(): void {
    this.notify.loadFromDashboard();
    this.notify.connectStream();    
  }

  navigateTo(page: any): void {
    this.navigate.emit(page);

    const routeMap: Record<any, string> = {
      home: '/',
      products: '/products',
      about: '/about',
      contact: '/contact',
      adminlogin: '/adminlogin',
      cart: '/cart',
    };

    void this.router.navigate([routeMap[page]]);
  }

  onLogout(): void {
    this.authService.logout();
    this.loggedOut.emit();
    void this.router.navigate(['/signin']);
    this.cd.detectChanges();
  }

  readonly avatarUrl = computed<string | null>(() => {
    const user = this.session().user;
    return user?.avatarUrl || user?.profileImage || null;
  });

  readonly userInitials = computed(() => {
    const name = String(this.session().user?.fullName || '').trim();
    if (name) {
      const parts = name.split(/\s+/);
      return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'U';
    }
    const email = String(this.session().user?.email || '').trim();
    return (email[0] || 'U').toUpperCase();
  });

  private readonly profileMenuContainer = viewChild<ElementRef<HTMLElement>>('profileMenuContainer');
  readonly profileMenuOpen = signal(false);
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.profileMenuOpen()) return;
    const container = this.profileMenuContainer()?.nativeElement;
    if (container && !container.contains(event.target as Node)) {
      this.profileMenuOpen.set(false);
    }
  }

  toggleProfileMenu(): void {
    this.profileMenuOpen.update((open) => !open);
  }

  goToProfile(): void {
    this.profileMenuOpen.set(false);
    this.openAccount.emit();
    void this.router.navigate(['/profile']);
  }

  goToTransactions(): void {
    this.profileMenuOpen.set(false);
    void this.router.navigate(['/transaction-history']);
  }

  readonly mobileMenuOpen = signal(false);

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((v) => !v);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  ngOnDestroy(): void {
    this.notify.disconnectStream();
  }

  toggleDrawer(): void {
    this.drawerOpen.update((v) => !v);
  }

}
