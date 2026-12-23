// Todo lo que la app lee o guarda pasa por aquí. Con Supabase configurado usa la base real;
// en modo demo usa localStorage para poder probar el flujo sin cuenta.
import { disablePush } from './push';
import { supabase, DEMO } from './supabase';
import { linkSlug } from './data';

const ERRORS = [
  [/invalid login credentials/i, 'Correo o contraseña incorrectos.'],
  [/already registered|already been registered/i, 'Ese correo ya tiene cuenta. Inicia sesión.'],
  [/email not confirmed/i, 'Confirma tu correo con el enlace que te mandamos y vuelve a entrar.'],
  [/password should be at least/i, 'La contraseña debe tener al menos 8 caracteres.'],
  [/rate limit|too many/i, 'Demasiados intentos. Espera un momento y vuelve a probar.'],
  [/specialists_slug_key|duplicate key/i, 'Ya hay una marca registrada con ese nombre. Cámbialo un poco.'],
  [/failed to fetch|network/i, 'No hay conexión. Revisa tu internet y vuelve a intentar.'],
];
export function friendly(err) {
  const msg = (err && (err.message || err.error_description)) || String(err || '');
  const hit = ERRORS.find(([re]) => re.test(msg));
  return hit ? hit[1] : msg || 'Algo salió mal. Vuelve a intentar.';
}
const must = ({ data, error }) => { if (error) throw error; return data; };

// ───────────── modo demo ─────────────
const KEY = 'rolpi-demo-v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = (db) => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* sin almacenamiento */ } };
const demoDb = () => ({ users: {}, specialists: [], leads: [], events: [], session: null, ...load() });
const listeners = new Set();
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const fileToDataUrl = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });

// ───────────── sesión ─────────────
export async function getUser() {
  if (DEMO) { const db = demoDb(); return db.session ? { id: db.session, email: db.users[db.session]?.email } : null; }
  const { data } = await supabase.auth.getSession();
  return data.session ? data.session.user : null;
}

export function onAuthChange(cb) {
  if (DEMO) { listeners.add(cb); return () => listeners.delete(cb); }
  const { data } = supabase.auth.onAuthStateChange((_e, session) => cb(session ? session.user : null));
  return () => data.subscription.unsubscribe();
}

export async function signUp(email, password) {
  if (DEMO) {
    const db = demoDb();
    if (Object.values(db.users).some((u) => u.email === email)) throw new Error('already registered');
    const id = uid();
    db.users[id] = { email, password, admin: /@olpros\./i.test(email) };
    db.session = id; save(db);
    listeners.forEach((l) => l({ id, email }));
    return { needsConfirmation: false };
  }
  const data = must(await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } }));
  return { needsConfirmation: !data.session };
}

export async function signIn(email, password) {
  if (DEMO) {
    const db = demoDb();
    const hit = Object.entries(db.users).find(([, u]) => u.email === email && u.password === password);
    if (!hit) throw new Error('Invalid login credentials');
    db.session = hit[0]; save(db);
    listeners.forEach((l) => l({ id: hit[0], email }));
    return;
  }
  must(await supabase.auth.signInWithPassword({ email, password }));
}

export async function signOut() {
  await disablePush(); // este aparato deja de recibir los avisos de esta cuenta
  if (DEMO) { const db = demoDb(); db.session = null; save(db); listeners.forEach((l) => l(null)); return; }
  await supabase.auth.signOut();
}

export async function sendPasswordReset(email) {
  if (DEMO) return;
  must(await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin }));
}

export async function isAdmin(user) {
  if (!user) return false;
  if (DEMO) return !!demoDb().users[user.id]?.admin;
  const { data } = await supabase.from('admins').select('user_id').eq('user_id', user.id).maybeSingle();
  return !!data;
}

// ───────────── especialistas ─────────────
const clean = (d) => {
  const doors = (d.doors || []).filter((x) => (x.name || '').trim()).slice(0, 3).map((x) => ({ name: x.name.trim().slice(0, 60), desc: (x.desc || '').trim().slice(0, 160), kind: x.kind || 'cotizacion', amount: x.kind === 'precio' ? String(Number(x.amount) || '') : '', unit: x.unit || 'por proyecto' }));
  const priced = doors.find((x) => x.kind === 'precio' && Number(x.amount) > 0);
  const portfolio = d.portfolio || [];
  return {
  name: d.name.trim(),
  specialty: (d.specialty || '').trim(),
  category: d.category,
  about: (d.about || '').trim(),
  services: doors.map((x) => x.name),
  doors,
  price_unit: priced ? priced.unit : 'A la medida',
  price_amount: priced ? Number(priced.amount) : null,
  links: Object.fromEntries(Object.entries(d.links || {}).map(([k, v]) => [k, (v || '').trim()]).filter(([, v]) => v)),
  portfolio,
  portfolio_notes: portfolio.map((_, i) => ((d.portfolio_notes || [])[i] || '').trim().slice(0, 100)),
  testimonials: d.testimonials || [],
  };
};
// Si todavía no se corrió paso7.sql, la base no conoce las columnas nuevas: guardamos sin ellas para no estorbar.
const NEW_COLS = ['doors', 'portfolio_notes'];
const missingCol = (e) => /doors|portfolio_notes/.test(String((e && e.message) || e)) && /column|schema cache/i.test(String((e && e.message) || e));
const withoutNew = (row) => Object.fromEntries(Object.entries(row).filter(([k]) => !NEW_COLS.includes(k)));

export async function getMySpecialist(user) {
  if (DEMO) return demoDb().specialists.find((s) => s.owner === user.id) || null;
  const sp = must(await supabase.from('specialists').select('*').eq('owner', user.id).maybeSingle());
  if (!sp) return null;
  const pv = await supabase.from('specialist_private').select('whatsapp').eq('specialist_id', sp.id).maybeSingle();
  return { ...sp, whatsapp: (pv.data && pv.data.whatsapp) || '' };
}
const digits = (v) => String(v || '').replace(/\D/g, '').slice(0, 15);

export async function saveSpecialist(user, draft, existing) {
  const row = clean(draft);
  if (DEMO) {
    const db = demoDb();
    if (existing) {
      const i = db.specialists.findIndex((s) => s.id === existing.id);
      const status = db.specialists[i].status === 'rejected' ? 'pending' : db.specialists[i].status;
      db.specialists[i] = { ...db.specialists[i], ...row, whatsapp: digits(draft.whatsapp), status };
      save(db); return db.specialists[i];
    }
    const slug = linkSlug(row.name);
    if (db.specialists.some((s) => s.slug === slug)) throw new Error('duplicate key specialists_slug_key');
    const s = { id: uid(), owner: user.id, slug, contact_email: user.email, status: 'pending', review_note: '', created_at: new Date().toISOString(), ...row, whatsapp: digits(draft.whatsapp) };
    db.specialists.push(s); save(db); return s;
  }
  const run = (r) => (existing
    ? supabase.from('specialists').update(r).eq('id', existing.id).select().single()
    : supabase.from('specialists').insert({ ...r, owner: user.id, slug: linkSlug(row.name), contact_email: user.email }).select().single());
  let res = await run(row);
  if (res.error && missingCol(res.error)) res = await run(withoutNew(row));
  const saved = must(res);
  // El WhatsApp es privado: va en otra tabla que solo ven la marca y OLPROS (paso10.sql). Si aún no existe, no estorba.
  const wa = digits(draft.whatsapp);
  const pv = await supabase.from('specialist_private').upsert({ specialist_id: saved.id, whatsapp: wa });
  if (pv.error && !/specialist_private|schema cache|relation/i.test(pv.error.message || '')) throw pv.error;
  return { ...saved, whatsapp: wa };
}

export async function uploadPortfolioPhoto(user, file) {
  if (file.size > 5 * 1024 * 1024) throw new Error('La foto pesa más de 5 MB. Elige una más ligera.');
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Usa una foto en JPG, PNG o WebP.');
  if (DEMO) return fileToDataUrl(file);
  const ext = file.type.split('/')[1].replace('jpeg', 'jpg');
  const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  must(await supabase.storage.from('portfolio').upload(path, file, { contentType: file.type }));
  return supabase.storage.from('portfolio').getPublicUrl(path).data.publicUrl;
}

// ───────────── revisión de OLPROS ─────────────
export async function listForReview() {
  if (DEMO) return [...demoDb().specialists].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  const rows = must(await supabase.from('specialists').select('*').order('created_at', { ascending: false }));
  const pv = await supabase.from('specialist_private').select('specialist_id, whatsapp');
  const wa = new Map((pv.data || []).map((x) => [x.specialist_id, x.whatsapp]));
  return rows.map((x) => ({ ...x, whatsapp: wa.get(x.id) || '' }));
}

export async function reviewSpecialist(id, status, note = '') {
  if (DEMO) {
    const db = demoDb();
    const i = db.specialists.findIndex((s) => s.id === id);
    db.specialists[i] = { ...db.specialists[i], status, review_note: note, reviewed_at: new Date().toISOString() };
    save(db); return db.specialists[i];
  }
  return must(await supabase.from('specialists').update({ status, review_note: note }).eq('id', id).select().single());
}

// ───────────── clientes (link público /r/<marca>) ─────────────
// Marcas aprobadas: es lo único que ve alguien sin cuenta.
export async function listApproved() {
  if (DEMO) return demoDb().specialists.filter((s) => s.status === 'approved');
  return must(await supabase.from('specialists').select('*').eq('status', 'approved'));
}

export async function submitLead({ slug, wantsId, name, phone, email, message, answers, areas }) {
  if (DEMO) {
    const db = demoDb();
    const ref = db.specialists.find((s) => s.slug === slug && s.status === 'approved');
    db.leads.push({ id: uid(), status: 'new', referrer: ref ? { name: ref.name } : null, referrer_id: ref ? ref.id : null, wants: (db.specialists.find((s) => s.id === wantsId) || null) && { name: db.specialists.find((s) => s.id === wantsId).name }, wants_id: wantsId || null, name, phone, email, message, answers, areas, created_at: new Date().toISOString() });
    save(db); return;
  }
  must(await supabase.rpc('submit_lead', { p_slug: slug || '', p_wants: wantsId || null, p_name: name, p_phone: phone, p_email: email || '', p_message: message || '', p_answers: answers || {}, p_areas: areas || [] }));
}

// Solicitudes que ve cada quien: la marca ve las suyas y OLPROS ve todas (lo decide la base de datos).
// Cada marca ve su propio estado: quien recibe al cliente usa `status`; quien compartió el link usa `referrer_status`.
const myStatus = (l, own) => (own.has(l.wants_id) || !own.has(l.referrer_id) ? l.status : (l.referrer_status || 'new'));
// Nombre de la marca de quien mira: es la que firma el primer mensaje.
const myBrand = (l, own) => (own.has(l.wants_id) || !own.has(l.referrer_id) ? (l.wants && l.wants.name) || (l.referrer && l.referrer.name) : l.referrer && l.referrer.name) || '';
export async function listLeads() {
  if (DEMO) {
    const db = demoDb();
    const own = new Set(db.specialists.filter((x) => x.owner === db.session).map((x) => x.id));
    return [...db.leads].reverse().map((l) => ({ ...l, status: myStatus(l, own), my_brand: myBrand(l, own) }));
  }
  const rows = must(await supabase.from('leads').select('*, referrer:specialists!referrer_id(name), wants:specialists!wants_id(name)').order('created_at', { ascending: false }));
  const user = await getUser();
  const mine = user ? must(await supabase.from('specialists').select('id').eq('owner', user.id)) : [];
  const own = new Set(mine.map((x) => x.id));
  return rows.map((l) => ({ ...l, status: myStatus(l, own), my_brand: myBrand(l, own) }));
}

// ───────────── seguimiento y estadísticas ─────────────
export async function setLeadStatus(id, status) {
  if (DEMO) {
    const db = demoDb(); const l = db.leads.find((x) => x.id === id);
    if (l) {
      const own = new Set(db.specialists.filter((x) => x.owner === db.session).map((x) => x.id));
      let done = false;
      if (own.has(l.wants_id)) { l.status = status; done = true; }
      if (own.has(l.referrer_id)) { l.referrer_status = status; done = true; }
      if (!done) l.status = status;
    }
    save(db); return;
  }
  const r = await supabase.rpc('set_lead_status', { p_id: id, p_status: status });
  // Mientras no se corra paso9.sql la función no existe: usamos el método anterior.
  if (r.error && /set_lead_status|function|schema cache/i.test(r.error.message || '')) { must(await supabase.from('leads').update({ status }).eq('id', id)); return; }
  must(r);
}

const sessionId = () => {
  try {
    let id = sessionStorage.getItem('rolpi-sid');
    if (!id) { id = `${uid()}${uid()}`.slice(0, 32); sessionStorage.setItem('rolpi-sid', id); }
    return id;
  } catch { return uid() + uid(); }
};

// Cuenta cuántos abren, empiezan y terminan el diagnóstico. Nunca debe estorbar al cliente.
export function trackEvent(slug, kind) {
  try {
    if (DEMO) { const db = demoDb(); const sid = sessionId(); if (!db.events.some((e) => e.sid === sid && e.kind === kind && e.slug === slug)) { db.events.push({ sid, kind, slug, at: Date.now() }); save(db); } return; }
    supabase.rpc('track_event', { p_slug: slug || '', p_kind: kind, p_session: sessionId() }).then(() => {}, () => {});
  } catch { /* sin estadísticas, el diagnóstico sigue igual */ }
}

export async function getStats(days) {
  if (DEMO) {
    const db = demoDb(); const since = Date.now() - days * 864e5; const by = {};
    const row = (slug) => (by[slug] = by[slug] || { slug, opens: 0, starts: 0, dones: 0, leads: 0 });
    db.events.filter((e) => e.at > since).forEach((e) => { row(e.slug)[{ open: 'opens', start: 'starts', done: 'dones' }[e.kind]] += 1; });
    db.leads.filter((l) => new Date(l.created_at).getTime() > since).forEach((l) => { const sp = db.specialists.find((s) => s.id === l.referrer_id); row(sp ? sp.slug : '').leads += 1; });
    return Object.values(by).sort((a, b) => b.opens - a.opens);
  }
  return must(await supabase.rpc('event_stats', { p_days: days }));
}
