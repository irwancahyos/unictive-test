import { Component, input } from '@angular/core';

@Component({
  selector: 'app-product-rating',
  template: `
    @if (rating() !== null && count() > 0) {
      <div class="mt-2 flex flex-wrap items-center gap-1.5 text-xs" [attr.aria-label]="rating() + ' out of 5 stars from ' + count() + ' reviews'">
        <span aria-hidden="true" class="relative inline-block tracking-[0.06em] text-slate-300">★★★★★<span class="absolute inset-0 overflow-hidden whitespace-nowrap text-amber-400" [style.width.%]="rating()! * 20">★★★★★</span></span>
        <span class="text-slate-500">({{ count() }}@if (!compact()) { {{ count() === 1 ? 'review' : 'reviews' }}})</span>
      </div>
    }
  `,
})
export class ProductRating {
  readonly rating = input<number | null>(null);
  readonly count = input(0);
  readonly compact = input(false);
}
