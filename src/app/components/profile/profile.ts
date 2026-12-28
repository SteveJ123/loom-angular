// src/app/components/profile/profile.component.ts
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { StoreService } from '../../services/store.service';

export interface UserProfile {
  fullName: string;
  mobileNumber: string;
  email: string;
  address: { addressLine1: string; city: string; state: string; pincode: string };
}

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule],
  templateUrl: './profile.html',
})
export class Profile implements OnInit {
  private readonly account = inject(StoreService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly user = signal<UserProfile | null>(null);
  readonly mode = signal<'view' | 'edit' | 'delete'>('view');
  readonly busy = signal(false);
  readonly error = signal('');
  readonly message = signal('');

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    mobileNumber: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
    addressLine1: ['', [Validators.required, Validators.minLength(5)]],
    city: ['', [Validators.required, Validators.minLength(2)]],
    state: ['', [Validators.required, Validators.minLength(2)]],
    pincode: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  readonly fields = [
    { key: 'fullName', label: 'Full name' },
    { key: 'mobileNumber', label: 'Mobile number' },
    { key: 'addressLine1', label: 'Street address' },
    { key: 'city', label: 'City' },
    { key: 'state', label: 'State' },
    { key: 'pincode', label: 'PIN code' },
  ] as const;

  readonly password = this.fb.nonNullable.control('', Validators.required);

  ngOnInit(): void {
    if (!this.auth.getToken()) {
      void this.router.navigate(['/signin']);
      return;
    }
    void this.run(async () => {
      const res = await firstValueFrom(this.account.getProfile());
      this.user.set(res.user);
    });
  }

  edit(): void {
    const u = this.user();
    if (!u) return;
    this.form.reset({ fullName: u.fullName, mobileNumber: u.mobileNumber, ...u.address });
    this.setMode('edit');
  }

  setMode(mode: 'view' | 'edit' | 'delete'): void {
    this.error.set('');
    this.message.set('');
    this.password.reset();
    this.mode.set(mode);
  }

  async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    await this.run(async () => {
      const res = await firstValueFrom(this.account.updateProfile(this.form.getRawValue()));
      this.user.set(res.user);
      this.auth.updateUser(res.user);
      this.setMode('view');
      this.message.set('Profile updated.');
    });
  }

  async deleteAccount(): Promise<void> {
    if (this.password.invalid) return;
    await this.run(async () => {
      await firstValueFrom(this.account.removeProfile(this.password.value));
      this.auth.logout();
      await this.router.navigate(['/']);
    });
  }

  private async run(task: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      await task();
    } catch (err: any) {
      if (err?.status === 401) {
        this.auth.logout();
        void this.router.navigate(['/signin']);
        return;
      }
      this.error.set(err?.error?.error ?? 'Something went wrong. Please try again.');
    } finally {
      this.busy.set(false);
    }
  }
}