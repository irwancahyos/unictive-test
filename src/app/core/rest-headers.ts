import { HttpHeaders } from '@angular/common/http';
import { supabaseConfig } from './supabase.config';

export function restHeaders(token: string): HttpHeaders {
  return new HttpHeaders({ apikey: supabaseConfig.publishableKey, Authorization: `Bearer ${token}` });
}
