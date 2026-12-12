import { describe, expect, it } from 'vitest';
import { formatPrice } from './format-price';

describe('formatPrice', () => {
  it('formats catalog and cart amounts as dollars with two decimals', () => {
    expect(formatPrice(19)).toBe('$19.00');
    expect(formatPrice(79.99)).toBe('$79.99');
  });
});
