import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const forceDemo = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('demo');

// Sin llaves (o con ?demo en la dirección) la app corre en modo demo: todo se guarda solo en este navegador.
export const DEMO = forceDemo || !url || !key;
export const supabase = DEMO ? null : createClient(url, key);
