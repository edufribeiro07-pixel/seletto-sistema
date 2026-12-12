import { createBrowserClient } from '@supabase/ssr';
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const MODO_DEMO = !url || !key;
let cli = null;
export const supabase = () => (cli ??= MODO_DEMO ? null : createBrowserClient(url, key));
