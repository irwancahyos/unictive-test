import { TestBed } from '@angular/core/testing';
import { LoadingImage } from './loading-image';

describe('LoadingImage', () => {
  it('shows the supplied loading artwork until the photo loads', () => {
    const fixture = TestBed.createComponent(LoadingImage);
    fixture.componentRef.setInput('src', 'https://example.com/one.webp');
    fixture.componentRef.setInput('alt', 'Watch');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('[data-image-loader]')).not.toBeNull();
    expect(root.querySelector<HTMLImageElement>('img[alt="Watch"]')?.alt).toBe('Watch');
    root.querySelector<HTMLImageElement>('img[alt="Watch"]')!.dispatchEvent(new Event('load'));
    fixture.detectChanges();
    expect(root.querySelector('[data-image-loader]')).toBeNull();
    expect(root.querySelector('img[alt="Watch"]')?.classList.contains('opacity-0')).toBe(false);
  });

  it('shows loading again when the selected photo changes', () => {
    const fixture = TestBed.createComponent(LoadingImage);
    fixture.componentRef.setInput('src', 'https://example.com/one.webp');
    fixture.componentRef.setInput('alt', 'Watch');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector('img[alt="Watch"]')!.dispatchEvent(new Event('load'));
    fixture.detectChanges();
    fixture.componentRef.setInput('src', 'https://example.com/two.webp');
    fixture.detectChanges();
    expect(root.querySelector('[data-image-loader]')).not.toBeNull();
    expect(root.querySelector('img[alt="Watch"]')?.classList.contains('opacity-0')).toBe(true);
  });

  it('replaces a failed photo with a readable unavailable state', () => {
    const fixture = TestBed.createComponent(LoadingImage);
    fixture.componentRef.setInput('src', 'https://example.com/missing.webp');
    fixture.componentRef.setInput('alt', 'Watch');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector('img[alt="Watch"]')!.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(root.textContent).toContain('Image unavailable');
    expect(root.querySelector('[data-image-loader]')).toBeNull();
    expect(root.querySelector('img[alt="Watch"]')?.classList.contains('opacity-0')).toBe(true);
  });
});
