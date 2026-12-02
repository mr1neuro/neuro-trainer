import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

export const configured = !SUPABASE_URL.includes('ВСТАВЬТЕ') && !SUPABASE_ANON_KEY.includes('ВСТАВЬТЕ');

// Заглушка нужна, чтобы страница открылась и показала понятную подсказку, пока config.js не заполнен
export const sb = createClient(
  configured ? SUPABASE_URL : 'https://placeholder.supabase.co',
  configured ? SUPABASE_ANON_KEY : 'placeholder'
);

export async function getUser() {
  if (!configured) return null;
  const { data } = await sb.auth.getSession();
  return data.session?.user ?? null;
}

export const signUp = (email, password) => sb.auth.signUp({ email, password });
export const signIn = (email, password) => sb.auth.signInWithPassword({ email, password });
export const signOut = () => sb.auth.signOut();

export async function saveSession(game, { score, accuracy, durationMs, details }) {
  const { error } = await sb.from('sessions').insert({
    game,
    score,
    accuracy,
    duration_ms: Math.round(durationMs),
    details: details ?? {},
  });
  return error ? { ok: false, error } : { ok: true };
}

export async function loadSessions() {
  const { data, error } = await sb
    .from('sessions')
    .select('game, score, accuracy, duration_ms, details, created_at')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data;
}

export async function publicStats() {
  if (!configured) return [];
  const { data } = await sb.rpc('public_stats');
  return data ?? [];
}
