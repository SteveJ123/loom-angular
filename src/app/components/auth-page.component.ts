import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../services/auth.service';
// import type { CustomerProfile, OrderRecord } from '../models/store.models';

@Component({
  selector: 'app-auth-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './auth-page.component.html',
})
export class AuthPageComponent implements OnInit {
  private readonly authService = inject(AuthService);

  readonly initialMode = input<'signin' | 'signup'>('signin');
  readonly fromCheckout = input<boolean>(false);
  readonly showGoogleButton = input<boolean>(false);

  readonly authSuccess = output<{ user: any; orders: any[] }>();
  readonly googleSignIn = output<void>();
  readonly back = output<void>();

  readonly mode = signal<'signin' | 'signup'>('signin');

  // Sign In state
  readonly signinEmail = signal<string>('');
  readonly signinPassword = signal<string>('');

  // Sign Up state
  readonly name = signal<string>('');
  readonly email = signal<string>('');
  readonly mobileNumber = signal<string>('');
  readonly defaultAddress = signal<string>('');
  readonly password = signal<string>('');
  readonly confirmPassword = signal<string>('');

  readonly submitting = signal<boolean>(false);
  readonly googleBusy = signal<boolean>(false);
  readonly error = signal<string>('');

  ngOnInit(): void {
    this.mode.set(this.initialMode());
  }

  setMode(nextMode: 'signin' | 'signup'): void {
    this.mode.set(nextMode);
    this.error.set('');
  }

  private extractError(err: unknown, fallback: string): string {
    const httpErr = err as { error?: { error?: string }; message?: string };
    return httpErr?.error?.error || (err instanceof Error ? err.message : fallback);
  }

  async handleSignIn(): Promise<void> {
    this.error.set('');
    this.submitting.set(true);
    try {
      const data = await this.authService.signIn(
        this.signinEmail(),
        this.signinPassword()
      );
      this.authService.setSessionToken(data.token);
      this.authSuccess.emit({
        user: data.user,
        orders: data.orders ?? [],
      });
    } catch (err: unknown) {
      this.error.set(this.extractError(err, 'Sign in failed.'));
    } finally {
      this.submitting.set(false);
    }
  }

  async handleSignUp(): Promise<void> {
    this.error.set('');

    if (this.password() !== this.confirmPassword()) {
      this.error.set('Passwords do not match.');
      return;
    }

    this.submitting.set(true);
    try {
      const data = await this.authService.signUp({
        name: this.name(),
        email: this.email(),
        mobileNumber: this.mobileNumber(),
        defaultAddress: this.defaultAddress(),
        password: this.password(),
      });
      this.authService.setSessionToken(data.token);
      this.authSuccess.emit({
        user: data.user,
        orders: data.orders ?? [],
      });
    } catch (err: unknown) {
      this.error.set(this.extractError(err, 'Sign up failed.'));
    } finally {
      this.submitting.set(false);
    }
  }

  async handleGoogle(): Promise<void> {
    this.error.set('');
    this.googleBusy.set(true);
    try {
      this.googleSignIn.emit();
    } catch (err: unknown) {
      this.error.set(this.extractError(err, 'Google sign-in failed.'));
    } finally {
      this.googleBusy.set(false);
    }
  }
}