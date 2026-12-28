import { Component, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { AdminNotificationsService } from '../../../services/admin-notifications.service';


@Component({
  imports: [CommonModule, CurrencyPipe, DatePipe],
  selector: 'app-admin-purchases',
  styleUrl: './admin-purchases.css',
  templateUrl: './admin-purchases.html',
})
export class AdminPurchases {
  readonly notifier = inject(AdminNotificationsService);

  @Input() open = false;
  @Input() orders: any[] = [];
  @Output() close = new EventEmitter<void>();

  readonly expandedId = signal<number | null>(null);

  toggleExpand(orderId: number): void {
    this.expandedId.set(this.expandedId() === orderId ? null : orderId);
  }

  toggleSound(): void {
    const next = !this.notifier.soundEnabled();
    this.notifier.soundEnabled.set(next);
    if (next) {
      this.notifier.unlockAudio();
      this.notifier.playChime();
    }
  }
}
