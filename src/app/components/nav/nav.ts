import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ChangeDetectorRef, Component, computed, DestroyRef, effect, ElementRef, HostListener, inject, input, output, PLATFORM_ID, signal, viewChild } from '@angular/core';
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

  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  private audioCtx: AudioContext | null = null;
  private lastAlertKey: string | null = null;
  private hasInitializedAlertEffect = false;

  // readonly soundEnabled = signal<boolean>(true);
  // readonly audioUnlocked = signal<boolean>(false);

  // constructor() {
  //   effect(() => {
  //     const alert = this.notify.latestPurchaseAlert();
  //     if (!alert) return;
  //     // if (alert) {
  //     //   this.purchaseReceived.emit(alert);
  //     // }
  //     const alertKey = String(
  //       alert?.id ?? alert?.order?.id ?? alert?.timestamp ?? JSON.stringify(alert)
  //     );

  //     // Skip initial/replayed signal state on mount so it only chimes on *new* alerts
  //     if (!this.hasInitializedAlertEffect) {
  //       this.hasInitializedAlertEffect = true;
  //       this.lastAlertKey = alertKey;
  //       return;
  //     }

  //     if (alertKey === this.lastAlertKey) return;
  //     this.lastAlertKey = alertKey;

  //     this.purchaseReceived.emit(alert);

  //     if (this.soundEnabled() && this.adminSession().isLoggedIn) {
  //       void this.playAlertChime();
  //     }
  //   });

  //   this.notify.adminSession$
  //     .pipe(takeUntilDestroyed(this.destroyRef))
  //     .subscribe((session) => {
  //       this.adminSession.set(session);
  //     });
  // }

  
  // @HostListener('document:pointerdown')
  // @HostListener('document:keydown')
  // unlockAudio(): void {
  //   if (!this.isBrowser) return;

  //   const AudioCtx =
  //     window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  //   if (!AudioCtx) return;

  //   if (!this.audioCtx) {
  //     this.audioCtx = new AudioCtx();
  //   }

  //   if (this.audioCtx.state === 'suspended') {
  //     void this.audioCtx.resume().then(() => {
  //       this.audioUnlocked.set(true);
  //     });
  //   } else {
  //     this.audioUnlocked.set(true);
  //   }
  // }

  // toggleAlertSound(): void {
  //   this.soundEnabled.update((v) => !v);
  //   if (this.soundEnabled()) {
  //     this.unlockAudio();
  //     void this.playAlertChime();
  //   }
  // }

  // private async playAlertChime(): Promise<void> {
  //   if (!this.isBrowser) return;

  //   const AudioCtx =
  //     window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  //   if (!AudioCtx) return;

  //   if (!this.audioCtx) {
  //     this.audioCtx = new AudioCtx();
  //   }

  //   if (this.audioCtx.state === 'suspended') {
  //     try {
  //       await this.audioCtx.resume();
  //     } catch {
  //       return;
  //     }
  //   }

  //   const now = this.audioCtx.currentTime;
  //   const notes = [
  //     { freq: 880, start: 0, duration: 0.14 },     // A5
  //     { freq: 1174.66, start: 0.14, duration: 0.24 }, // D6
  //   ];

  //   for (const note of notes) {
  //     const osc = this.audioCtx.createOscillator();
  //     const gain = this.audioCtx.createGain();

  //     osc.type = 'sine';
  //     osc.frequency.setValueAtTime(note.freq, now + note.start);

  //     gain.gain.setValueAtTime(0.0001, now + note.start);
  //     gain.gain.exponentialRampToValueAtTime(0.14, now + note.start + 0.02);
  //     gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.duration);

  //     osc.connect(gain);
  //     gain.connect(this.audioCtx.destination);

  //     osc.start(now + note.start);
  //     osc.stop(now + note.start + note.duration + 0.02);
  //   }
  // }

  // constructor() {
  //   effect(() => {
  //     const alert = this.notify.latestPurchaseAlert();
  //     if (!alert) return;

  //     const alertKey = String(
  //       alert?.id ?? alert?.order?.id ?? alert?.timestamp ?? JSON.stringify(alert)
  //     );

  //     // Skip initial/replayed signal state on mount so it only chimes on *new* alerts
  //     if (!this.hasInitializedAlertEffect) {
  //       this.hasInitializedAlertEffect = true;
  //       this.lastAlertKey = alertKey;
  //       return;
  //     }

  //     if (alertKey === this.lastAlertKey) return;
  //     this.lastAlertKey = alertKey;

  //     this.purchaseReceived.emit(alert);

  //     if (this.adminSession().isLoggedIn) {
  //       void this.playAlertChime();
  //     }
  //   });

  //   this.notify.adminSession$
  //     .pipe(takeUntilDestroyed(this.destroyRef))
  //     .subscribe((session) => {
  //       this.adminSession.set(session);
  //     });
  // }

    private lastPlayedSeq = 0;

  constructor() {
    effect(() => {
      const trigger = (this.notify as any).alertSoundTrigger?.();
      if (trigger) {
        if (trigger.seq === this.lastPlayedSeq) return;
        this.lastPlayedSeq = trigger.seq;

        const alert = trigger.alert;
        this.lastAlertKey = this.getAlertKey(alert);
        this.purchaseReceived.emit(alert);

        if (this.adminSession().isLoggedIn) {
          void this.playAlertChime();
        }
        return;
      }

      const alert = this.notify.latestPurchaseAlert();
      if (!alert) return;

      const key = this.getAlertKey(alert);
      if (key === this.lastAlertKey) return;
      this.lastAlertKey = key;

      this.purchaseReceived.emit(alert);

      if (this.adminSession().isLoggedIn) {
        void this.playAlertChime();
      }
    });

    this.notify.adminSession$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((session: any) => {
        const wasLoggedIn = this.adminSession().isLoggedIn;
        this.adminSession.set(session);

        if (session.isLoggedIn && !wasLoggedIn) {
          this.notify.loadFromDashboard();
          this.notify.connectStream();
        } else if (!session.isLoggedIn && wasLoggedIn) {
          this.notify.disconnectStream();
        }
      });

      const session = this.adminSession();
  if (session.isLoggedIn && session.token) {
    this.notify.loadNotifications(session.token);
    this.notify.connectStream(); // reconnect SSE if you use one
  }
  }

  ngOnInit(): void {
    this.notify.loadFromDashboard();
    this.notify.connectStream();    
  }

  openOrderFromNotification(item: any): void {
    const orderId = item?.order_id ?? item?.orderId ?? item?.order?.id ?? null;

    if (item?.id && !item?.is_read) {
      const token = localStorage.getItem('token');
      if (token) {
        void this.notify.markNotificationRead(token, item.id);
      }
      this.notify.notifications.update((list) =>
        list.map((n) => (n.id === item.id ? { ...n, is_read: 1 } : n))
      );
    }

    this.drawerOpen.set(false);
    this.mobileMenuOpen.set(false);

    void this.router.navigate(['/admin/orders'], {
      queryParams: orderId ? { highlightOrderId: orderId } : {},
    });
  }

  // Silently unlocks AudioContext on the admin's first click/keypress
  // (required by browsers before programmatic audio can play)
  // @HostListener('document:pointerdown')
  // @HostListener('document:keydown')
  // unlockAudio(): void {
  //   if (!this.isBrowser) return;

  //   const AudioCtx =
  //     window.AudioContext ||
  //     (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  //   if (!AudioCtx) return;

  //   if (!this.audioCtx) {
  //     this.audioCtx = new AudioCtx();
  //   }

  //   if (this.audioCtx.state === 'suspended') {
  //     void this.audioCtx.resume();
  //   }
  // }

  // private async playAlertChime(): Promise<void> {
  //   if (!this.isBrowser) return;

  //   const AudioCtx =
  //     window.AudioContext ||
  //     (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  //   if (!AudioCtx) return;

  //   if (!this.audioCtx) {
  //     this.audioCtx = new AudioCtx();
  //   }

  //   if (this.audioCtx.state === 'suspended') {
  //     try {
  //       await this.audioCtx.resume();
  //     } catch {
  //       return;
  //     }
  //   }

  //   const now = this.audioCtx.currentTime;
  //   const notes = [
  //     { freq: 880, start: 0, duration: 0.14 },        // A5
  //     { freq: 1174.66, start: 0.14, duration: 0.24 }, // D6
  //   ];

  //   for (const note of notes) {
  //     const osc = this.audioCtx.createOscillator();
  //     const gain = this.audioCtx.createGain();

  //     osc.type = 'sine';
  //     osc.frequency.setValueAtTime(note.freq, now + note.start);

  //     gain.gain.setValueAtTime(0.0001, now + note.start);
  //     gain.gain.exponentialRampToValueAtTime(0.16, now + note.start + 0.02);
  //     gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.duration);

  //     osc.connect(gain);
  //     gain.connect(this.audioCtx.destination);

  //     osc.start(now + note.start);
  //     osc.stop(now + note.start + note.duration + 0.02);
  //   }
  // }

  @HostListener('document:pointerdown')
  @HostListener('document:keydown')
  unlockAudio(): void {
    if (!this.isBrowser) return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.audioCtx) {
      this.audioCtx = new AudioCtx();
    }

    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume();
    }
  }

  private getAlertKey(alert: any): string {
    return String(
      alert?.id ?? alert?.order?.id ?? alert?.order_id ?? alert?.timestamp ?? JSON.stringify(alert)
    );
  }

  private async playAlertChime(): Promise<void> {
    if (!this.isBrowser) return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.audioCtx) {
      this.audioCtx = new AudioCtx();
    }

    if (this.audioCtx.state === 'suspended') {
      try {
        await this.audioCtx.resume();
      } catch {
        return;
      }
    }

    const now = this.audioCtx.currentTime;
    const notes = [
      { freq: 880, start: 0, duration: 0.14 },        // A5
      { freq: 1174.66, start: 0.14, duration: 0.24 }, // D6
    ];

    for (const note of notes) {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.start);

      gain.gain.setValueAtTime(0.0001, now + note.start);
      gain.gain.exponentialRampToValueAtTime(0.16, now + note.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.duration);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      osc.start(now + note.start);
      osc.stop(now + note.start + note.duration + 0.02);
    }
  }

  markAdminNotificationsRead(): void {
    this.notify.markAllRead();  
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
  
// openOrderFromNotification(item: any): void {
//   const orderId = item?.order_id ?? item?.orderId ?? item?.order?.id ?? null;

//   if (item?.id && !item?.is_read) {
//     const token = localStorage.getItem('token');
//     if (token) {
//       void this.notify.markNotificationRead(token, item.id);
//     }
//     this.notify.notifications.update((list) =>
//       list.map((n) => (n.id === item.id ? { ...n, is_read: 1 } : n))
//     );
//   }

//   this.drawerOpen.set(false);
//   this.mobileMenuOpen.set(false);

//   void this.router.navigate(['/admin/orders'], {
//     queryParams: orderId ? { highlightOrderId: orderId } : {},
//   });
// }

testAlertSound(): void {
  this.notify.latestPurchaseAlert.set({
    id: `sound-check-${Date.now()}`,
    message: 'Test order alert',
    order: { items: [], customer_mobile: '9999999999' },
  });
}

onNotificationClick(item: { id: number; is_read?: boolean | number; order_id?: number }) {
  if (!item.is_read) {
    this.notify.markAsRead(item.id);
  }
  this.openOrderFromNotification(item);
}

}
