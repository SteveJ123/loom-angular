import { Component, inject, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
    AbstractControl,
    FormBuilder,
    ReactiveFormsModule,
    ValidationErrors,
    Validators,
} from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';

export interface AuthPayload {
    mode: 'signin' | 'signup';
    fullName?: string;
    mobileNumber?: string;
    email: string;
    password: string;
    address?: {
        addressLine1: string;
        city: string;
        state: string;
        pincode: string;
    };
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
    templateUrl: './signin.html',
})
export class Signin {
    private readonly router = inject(Router);
    private readonly fb = inject(FormBuilder);

    readonly submittedAuth = output<AuthPayload>();

    readonly mode = signal<'signin' | 'signup'>('signin');
    readonly showPassword = signal(false);
    readonly isSubmitted = signal(false);

    readonly form = this.fb.nonNullable.group(
        {
            fullName: [''],
            mobileNumber: [''],
            email: ['', [Validators.required, Validators.email]],
            addressLine1: [''],
            city: [''],
            pincode: [''],
            state: [''],
            password: ['', [Validators.required, Validators.minLength(6)]],
            confirmPassword: [''],
        },
        { validators: passwordMatchValidator }
    );

    setMode(next: 'signin' | 'signup'): void {
        this.mode.set(next);
        this.isSubmitted.set(false);

        const nameCtrl = this.form.controls.fullName;
        const mobileCtrl = this.form.controls.mobileNumber;
        const addressLine1Ctrl = this.form.controls.addressLine1;
        const cityCtrl = this.form.controls.city;
        const pincodeCtrl = this.form.controls.pincode;
        const stateCtrl = this.form.controls.state;
        const confirmCtrl = this.form.controls.confirmPassword;

        if (next === 'signup') {
            nameCtrl.setValidators([Validators.required, Validators.minLength(2)]);
            mobileCtrl.setValidators([
                Validators.required,
                Validators.pattern(/^[6-9]\d{9}$/),
            ]);
            addressLine1Ctrl.setValidators([
                Validators.required,
                Validators.minLength(5),
            ]);
            cityCtrl.setValidators([Validators.required, Validators.minLength(2)]);
            pincodeCtrl.setValidators([
                Validators.required,
                Validators.pattern(/^\d{6}$/),
            ]);
            stateCtrl.setValidators([Validators.required, Validators.minLength(2)]);
            confirmCtrl.setValidators([Validators.required]);
        } else {
            const signupOnlyControls = [
                nameCtrl,
                mobileCtrl,
                addressLine1Ctrl,
                cityCtrl,
                pincodeCtrl,
                stateCtrl,
                confirmCtrl,
            ];
            for (const ctrl of signupOnlyControls) {
                ctrl.clearValidators();
                ctrl.setValue('');
            }
        }

        nameCtrl.updateValueAndValidity();
        mobileCtrl.updateValueAndValidity();
        addressLine1Ctrl.updateValueAndValidity();
        cityCtrl.updateValueAndValidity();
        pincodeCtrl.updateValueAndValidity();
        stateCtrl.updateValueAndValidity();
        confirmCtrl.updateValueAndValidity();
        this.form.updateValueAndValidity();
    }

    togglePassword(): void {
        this.showPassword.update((v) => !v);
    }

    hasError(name: keyof typeof this.form.controls): boolean {
        const ctrl = this.form.controls[name];
        return ctrl.invalid && (ctrl.touched || this.isSubmitted());
    }

    //   onSubmit(): void {
    //     this.isSubmitted.set(true);

    //     if (this.form.invalid) {
    //       this.form.markAllAsTouched();
    //       return;
    //     }

    //     const {
    //       fullName,
    //       mobileNumber,
    //       email,
    //       addressLine1,
    //       city,
    //       pincode,
    //       state,
    //       password,
    //     } = this.form.getRawValue();

    //     if (this.mode() === 'signup') {
    //       this.submittedAuth.emit({
    //         mode: 'signup',
    //         fullName: fullName.trim(),
    //         mobileNumber: mobileNumber.trim(),
    //         email: email.trim(),
    //         password,
    //         address: {
    //           addressLine1: addressLine1.trim(),
    //           city: city.trim(),
    //           state: state.trim(),
    //           pincode: pincode.trim(),
    //         },
    //       });
    //     } else {
    //       this.submittedAuth.emit({
    //         mode: 'signin',
    //         email: email.trim(),
    //         password,
    //       });
    //     }
    //   }

    private readonly authService = inject(AuthService);

    readonly isSubmitting = signal(false);
    readonly authError = signal<string | null>(null);
    readonly authSuccess = output<any>();

    async onSubmit(): Promise<void> {
        this.isSubmitted.set(true);
        this.authError.set(null);

        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return;
        }

        const {
            fullName,
            mobileNumber,
            email,
            addressLine1,
            city,
            pincode,
            state,
            password,
        } = this.form.getRawValue();

        const payload: AuthPayload =
            this.mode() === 'signup'
                ? {
                    mode: 'signup',
                    fullName: fullName.trim(),
                    mobileNumber: mobileNumber.trim(),
                    email: email.trim(),
                    password,
                    address: {
                        addressLine1: addressLine1.trim(),
                        city: city.trim(),
                        state: state.trim(),
                        pincode: pincode.trim(),
                    },
                }
                : {
                    mode: 'signin',
                    email: email.trim(),
                    password,
                };

        this.isSubmitting.set(true);
        try {
            const res = await this.authService.authenticate(payload);
            this.submittedAuth.emit(payload);
            this.authSuccess.emit(res);
            await this.router.navigate(['/products']);
        } catch (err: any) {
            this.authError.set(
                err?.error?.error || 'Authentication failed. Please check your details.'
            );
        } finally {
            this.isSubmitting.set(false);
        }
    }
}