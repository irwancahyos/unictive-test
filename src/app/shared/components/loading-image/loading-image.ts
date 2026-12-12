import { Component, computed, input, signal } from '@angular/core';

@Component({
  selector: 'app-loading-image',
  host: { class: 'relative block h-full w-full overflow-hidden' },
  template: `
    @if (status() === 'loading') {
      <span data-image-loader class="absolute inset-0 flex items-center justify-center bg-surface-muted" aria-hidden="true">
        <img src="/image/shopease-loading.webp" alt="" class="h-12 w-12 max-h-2/3 max-w-2/3 animate-pulse object-contain motion-reduce:animate-none" />
      </span>
    } @else if (status() === 'error') {
      <span class="absolute inset-0 flex items-center justify-center bg-surface-muted px-1 text-center text-xs text-content-subtle">Image unavailable</span>
    }
    <img [src]="src()" [alt]="alt()" [attr.loading]="lazy() ? 'lazy' : null" (load)="imageState.set({ src: src(), status: 'loaded' })" (error)="imageState.set({ src: src(), status: 'error' })" class="h-full w-full object-contain" [class.opacity-0]="status() !== 'loaded'" />
  `,
})
export class LoadingImage {
  readonly src = input.required<string>();
  readonly alt = input.required<string>();
  readonly lazy = input(false);
  readonly imageState = signal<{ src: string; status: 'loaded' | 'error' } | null>(null);
  readonly status = computed(() => this.imageState()?.src === this.src() ? this.imageState()!.status : 'loading');
}
