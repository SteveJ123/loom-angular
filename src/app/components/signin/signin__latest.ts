import { Component, inject, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';

export interface AuthPayload {
  mode: 'signin' | 'signup';
  fullName?: string;
  email: string;
  password: string;
}

function passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirmPassword = group.get('confirmPassword')?.value;
  if (!confirmPassword) return null;
  return password === confirmPassword ? null : { passwordMismatch: true };
}

@Component({
  imports: [CommonModule, ReactiveFormsModule],
  selector: 'app-signin',
  styleUrl: './signin.css',
  templateUrl: './signin____latest.html',
})
export class Signin {
   private readonly fb = inject(FormBuilder);

  readonly submittedAuth = output<AuthPayload>();

  readonly mode = signal<'signin' | 'signup'>('signin');
  readonly showPassword = signal(false);
  readonly isSubmitted = signal(false);

  readonly form = this.fb.nonNullable.group(
    {
      fullName: [''],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: [''],
    },
    { validators: passwordMatchValidator }
  );

  setMode(next: 'signin' | 'signup'): void {
    this.mode.set(next);
    this.isSubmitted.set(false);

    const nameCtrl = this.form.controls.fullName;
    const confirmCtrl = this.form.controls.confirmPassword;

    if (next === 'signup') {
      nameCtrl.setValidators([Validators.required, Validators.minLength(2)]);
      confirmCtrl.setValidators([Validators.required]);
    } else {
      nameCtrl.clearValidators();
      confirmCtrl.clearValidators();
      nameCtrl.setValue('');
      confirmCtrl.setValue('');
    }

    nameCtrl.updateValueAndValidity();
    confirmCtrl.updateValueAndValidity();
  }

  togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  hasError(name: keyof typeof this.form.controls): boolean {
    const ctrl = this.form.controls[name];
    return ctrl.invalid && (ctrl.touched || this.isSubmitted());
  }

  onSubmit(): void {
    this.isSubmitted.set(true);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { fullName, email, password } = this.form.getRawValue();
    this.submittedAuth.emit({
      mode: this.mode(),
      fullName: this.mode() === 'signup' ? fullName.trim() : undefined,
      email: email.trim(),
      password,
    });
  }
}
