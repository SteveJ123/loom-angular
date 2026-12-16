import { Component, inject, signal } from '@angular/core';
import { StoreService } from '../../services/store.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  imports: [CommonModule, FormsModule],
  selector: 'app-contact',
  styleUrl: './contact.css',
  templateUrl: './contact.html',
})
export class Contact {
  private readonly storeService = inject(StoreService);
  

  // Contact form state
  readonly contactName = signal<string>('');
  readonly contactEmail = signal<string>('');
  readonly contactMobile = signal<string>('');
  readonly contactSubject = signal<string>('');
  readonly contactMessage = signal<string>('');
  readonly contactError = signal<string>('');
  readonly contactSending = signal<boolean>(false);
  readonly contactSuccess = signal<string>('');
  
  
async handleContactSubmit(): Promise<void> {
    this.contactError.set('');
    this.contactSuccess.set('');
    this.contactSending.set(true);

    try {
      await this.storeService.sendContactInquiry({
        name: this.contactName(),
        email: this.contactEmail(),
        mobile: this.contactMobile(),
        subject: this.contactSubject(),
        message: this.contactMessage(),
      });

      this.contactSuccess.set('Thank you. Your inquiry has been received by our studio team.');
      this.contactName.set('');
      this.contactEmail.set('');
      this.contactMobile.set('');
      this.contactSubject.set('');
      this.contactMessage.set('');
    } catch (err: unknown) {
      const msg =
        (err as { error?: { error?: string }; message?: string })?.error?.error ||
        (err instanceof Error ? err.message : 'Failed to send message.');
      this.contactError.set(msg);
    } finally {
      this.contactSending.set(false);
    }
  }

}
