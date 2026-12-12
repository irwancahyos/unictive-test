import { Component, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-form-field',
  imports: [ReactiveFormsModule],
  templateUrl: './form-field.html',
})
export class FormField {
  readonly id = input.required<string>();
  readonly label = input.required<string>();
  readonly type = input<'email' | 'password' | 'text'>('text');
  readonly placeholder = input('');
  readonly autocomplete = input('off');
  readonly error = input<string | null>(null);
  readonly control = input.required<FormControl<string>>();
  readonly showPassword = signal(false);
}
