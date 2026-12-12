import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { toast } from 'ngx-sonner';
import { FormField } from '../../shared/components/form-field/form-field';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-login-page',
  host: { class: 'flex min-h-dvh flex-1 flex-col bg-surface md:min-h-0 md:bg-transparent' },
  imports: [ReactiveFormsModule, FormField],
  templateUrl: './login-page.html',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly pending = signal(false);
  readonly form = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    remember: new FormControl(false, { nonNullable: true }),
  });

  get emailError(): string | null {
    const control = this.form.controls.email;
    if (!control.touched || !control.invalid) return null;
    return control.hasError('required') ? 'Enter your email address' : 'Enter a valid email address';
  }

  get passwordError(): string | null {
    const control = this.form.controls.password;
    return control.touched && control.invalid ? 'Enter your password' : null;
  }

  submit(): void {
    if (this.pending()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.pending.set(true);
    const { email, password, remember } = this.form.getRawValue();
    this.auth.login(email.trim(), password, remember).pipe(finalize(() => this.pending.set(false))).subscribe({
      next: () => {
        toast.success('Signed in successfully.');
        void this.router.navigateByUrl('/home');
      },
      error: (error: HttpErrorResponse) => toast.error(error.status === 400 || error.status === 401
        ? 'Email or password is incorrect. Please try again.'
        : 'Unable to sign in right now. Please try again later.'),
    });
  }
}
