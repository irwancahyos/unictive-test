import { describe, expect, it } from 'vitest';
import { supabaseConfig } from './supabase.config';
import { restHeaders } from './rest-headers';

describe('restHeaders', () => {
  it('builds authenticated REST headers from the current access token', () => {
    const headers = restHeaders('user-access-token');
    expect(headers.get('apikey')).toBe(supabaseConfig.publishableKey);
    expect(headers.get('Authorization')).toBe('Bearer user-access-token');
  });
});
