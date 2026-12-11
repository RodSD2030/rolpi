import React from 'react';
import { Avatar, Btn, Chip, Field, Icon, OlpiSays, TextInput, iconBtn } from '../components/ui.jsx';
import { CATS, CUSTOM_UNIT, PRICE_UNITS, SERVICE_SUGGESTIONS, SPEC_LINKS, linkSlug, priceLabel } from '../lib/data';
import { friendly, saveSpecialist, signOut, uploadPortfolioPhoto } from '../lib/api';

// Registro de una marca en 5 pasos, guiado por Rolpi.
const TIPS = [
  { e: 'waving', t: 'Hola, soy Rolpi. Aquí registras el servicio que ofreces a otras marcas. Te toma dos minutos.' },
  { e: 'explaining', t: 'Elige lo que más vendes. Así sé a qué clientes mandarte.' },
  { e: 'thinking', t: 'Si cotizas a la medida, está bien. Un "desde" ayuda al cliente a saber si le alcanza.' },
  { e: 'explaining', t: 'Agrega hasta 4 trabajos y dónde ver más de ti. Los clientes deciden más rápido cuando ven ejemplos.' },
  { e: 'pleased', t: 'Una frase de un cliente contento convence más que cualquier descripción.' },
];
const TITLE = { fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 26, lineHeight: 1.15, color: 'var(--olpros-navy)', margin: 0 };

export default function Onboarding({ user, initial, existing, onDone, onCancel }) {
  const [d, setD] = React.useState(initial);
  const [i, setI] = React.useState(0);
  const [newSvc, setNewSvc] = React.useState('');
  const [tq, setTq] = React.useState('');
  const [tb, setTb] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const fileRef = React.useRef(null);
  const set = (k, v) => setD((p) => ({ ...p, [k]: v }));
  const can = [d.name.trim() && d.specialty.trim() && d.category && linkSlug(d.name).length >= 2, d.services.length > 0 || newSvc.trim().length > 0, d.price_unit === CUSTOM_UNIT || Number(d.price_amount) > 0, true, true][i];
  const addSvc = (extra = d.services) => {
    const v = newSvc.trim();
    setNewSvc('');
    if (!v || extra.includes(v)) return extra;
    const next = [...extra, v];
    set('services', next);
    return next;
  };
  const toggleSvc = (s) => set('services', d.services.includes(s) ? d.services.filter((x) => x !== s) : [...d.services, s]);

  async function addPhoto(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true); setError('');
    try { const url = await uploadPortfolioPhoto(user, file); setD((p) => ({ ...p, portfolio: [...p.portfolio, url] })); } catch (err) { setError(friendly(err)); }
    setBusy(false);
  }

  async function next() {
    setError('');
    let draft = d;
    if (i === 1 && newSvc.trim()) draft = { ...draft, services: addSvc(d.services) };
    if (i === 4 && tq.trim()) {
      draft = { ...draft, testimonials: [...draft.testimonials, { q: tq.trim(), by: tb.trim() || 'Cliente' }].slice(0, 3) };
      setD(draft); setTq(''); setTb('');
    }
    if (i < 4) { setI(i + 1); return; }
    setBusy(true);
    try { onDone(await saveSpecialist(user, draft, existing)); } catch (err) { setError(friendly(err)); setBusy(false); }
  }

  const missing = [
    [!d.name.trim() && 'el nombre de tu marca', !d.specialty.trim() && 'tu especialidad', !d.category && 'el área', d.name.trim() && linkSlug(d.name).length < 2 && 'un nombre con al menos 2 letras o números'].filter(Boolean),
    ['al menos un servicio'].filter(() => !can),
    ['cuánto cobras (o elige "A la medida")'].filter(() => !can),
    [], [],
  ][i];
  const tip = TIPS[i];
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 16px 4px 8px' }}>
        <button type="button" onClick={() => (i > 0 ? setI(i - 1) : onCancel && onCancel())} style={{ ...iconBtn, visibility: i > 0 || onCancel ? 'visible' : 'hidden' }} aria-label="Atrás"><Icon name="ChevronLeft" size={26} /></button>
        <div style={{ flex: 1, display: 'flex', gap: 5 }} aria-hidden="true">{[0, 1, 2, 3, 4].map((k) => <div key={k} style={{ flex: 1, height: 6, borderRadius: 3, background: k <= i ? 'var(--olpros-teal)' : 'var(--olpros-gray-200)' }} />)}</div>
        <div style={{ font: '600 13px var(--font-body)', color: 'var(--muted)', marginLeft: 8 }}>{i + 1} de 5</div>
        <button type="button" onClick={signOut} style={{ ...iconBtn, width: 40, height: 40 }} aria-label="Cerrar sesión"><Icon name="LogOut" size={20} /></button>
      </div>
      <div className="screen" style={{ paddingTop: 14 }}>
        <OlpiSays expression={tip.e} talkKey={i}>{tip.t}</OlpiSays>

        {i === 0 && <>
          <h1 style={TITLE}>Tu marca</h1>
          <Field label="Nombre de la marca" hint={existing ? 'El nombre define tu link, por eso ya no se puede cambiar aquí.' : undefined}><TextInput value={d.name} disabled={!!existing} maxLength={80} onChange={(e) => set('name', e.target.value)} placeholder="Ej. Branding Bestie" /></Field>
          <Field label="Especialidad"><TextInput value={d.specialty} onChange={(e) => set('specialty', e.target.value)} placeholder="Ej. Identidad de marca" /></Field>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <span style={{ font: '600 14px var(--font-body)', color: 'var(--olpros-navy)' }}>Área</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{Object.entries(CATS).map(([k, v]) => <Chip key={k} active={d.category === k} onClick={() => set('category', k)}>{v}</Chip>)}</div>
          </div>
          <Field label="En una frase, ¿cómo ayudas a tus clientes?"><TextInput value={d.about} maxLength={160} onChange={(e) => set('about', e.target.value)} placeholder="Ej. Te hacemos todo tu manual de identidad" /></Field>
        </>}

        {i === 1 && <>
          <h1 style={TITLE}>Tus servicios</h1>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {[...new Set([...(SERVICE_SUGGESTIONS[d.category] || []), ...d.services])].map((s) => <Chip key={s} big active={d.services.includes(s)} onClick={() => toggleSvc(s)}>{s}</Chip>)}
          </div>
          <Field label="¿Falta alguno?">
            <div style={{ display: 'flex', gap: 8 }}>
              <TextInput value={newSvc} onChange={(e) => setNewSvc(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSvc(); } }} enterKeyHint="done" placeholder="Escribe otro servicio" />
              <button type="button" onClick={() => addSvc()} style={{ ...iconBtn, width: 50, height: 50, borderRadius: 14, background: 'var(--olpros-navy)', color: '#fff' }} aria-label="Agregar servicio"><Icon name="Plus" size={22} /></button>
            </div>
          </Field>
        </>}

        {i === 2 && <>
          <h1 style={TITLE}>Tu rango de precios</h1>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <span style={{ font: '600 14px var(--font-body)', color: 'var(--olpros-navy)' }}>Se cobra</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{PRICE_UNITS.map((u) => <Chip key={u} big active={d.price_unit === u} onClick={() => set('price_unit', u)}>{u}</Chip>)}</div>
          </div>
          {d.price_unit !== CUSTOM_UNIT && <Field label="Desde (pesos)">
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: 14, top: 14, font: '600 17px var(--font-body)', color: 'var(--olpros-navy)' }}>$</span>
              <TextInput inputMode="numeric" value={d.price_amount} onChange={(e) => set('price_amount', e.target.value.replace(/[^0-9]/g, '').slice(0, 8))} style={{ paddingLeft: 30, fontSize: 18, fontWeight: 600 }} />
            </div>
          </Field>}
          <div style={{ background: 'var(--olpros-teal-pale)', borderRadius: 16, padding: '14px 16px' }}>
            <div style={{ font: '600 13px var(--font-body)', color: 'var(--olpros-navy)' }}>Así lo verá el cliente</div>
            <div style={{ font: '800 21px var(--font-display)', color: 'var(--olpros-navy)', marginTop: 4 }}>{priceLabel(d)}</div>
          </div>
        </>}

        {i === 3 && <>
          <h1 style={TITLE}>Tu trabajo y redes</h1>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {d.portfolio.map((p, k) => (
              <div key={p} style={{ position: 'relative' }}>
                <img src={p} alt={`Trabajo ${k + 1}`} style={{ width: '100%', height: 130, objectFit: 'cover', borderRadius: 14, display: 'block' }} />
                <button type="button" onClick={() => set('portfolio', d.portfolio.filter((x) => x !== p))} aria-label={`Quitar trabajo ${k + 1}`} style={{ ...iconBtn, position: 'absolute', top: 6, right: 6, width: 36, height: 36, background: '#fff', boxShadow: '0 1px 4px rgba(17,46,92,0.25)' }}><Icon name="X" size={18} /></button>
              </div>
            ))}
            {d.portfolio.length < 4 && (
              <button type="button" disabled={busy} onClick={() => fileRef.current && fileRef.current.click()} style={{ height: 130, borderRadius: 14, background: 'var(--olpros-gray-100)', border: '1.5px dashed #9aa3ad', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, color: 'var(--olpros-navy)' }}>
                <Icon name="ImagePlus" size={22} /><span style={{ font: '600 13px var(--font-body)' }}>{busy ? 'Subiendo…' : 'Agregar foto'}</span>
              </button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={addPhoto} hidden />
          <div className="muted">Hasta 4 fotos, JPG o PNG, máximo 5 MB cada una.</div>
          <div>
            <h2 className="h2">Dónde encontrarte</h2>
            <div className="muted" style={{ marginTop: 2 }}>Opcional. Llena solo lo que tengas.</div>
          </div>
          {SPEC_LINKS.map((s) => (
            <div key={s.k} style={{ position: 'relative' }}>
              <Icon name={s.icon} size={19} color="var(--muted)" style={{ position: 'absolute', left: 14, top: 15 }} />
              <TextInput aria-label={s.ph} value={d.links[s.k] || ''} onChange={(e) => set('links', { ...d.links, [s.k]: e.target.value })} placeholder={s.ph} style={{ paddingLeft: 42 }} />
            </div>
          ))}
        </>}

        {i === 4 && <>
          <h1 style={TITLE}>Testimonios</h1>
          <div className="muted">Opcional. Puedes agregar hasta 3.</div>
          {d.testimonials.map((t, k) => (
            <div key={k} style={{ background: 'var(--olpros-gray-100)', borderRadius: 16, padding: '14px 16px', display: 'flex', gap: 10 }}>
              <div style={{ flex: 1 }}><div style={{ font: '400 15px/1.5 var(--font-body)' }}>"{t.q}"</div><div style={{ font: '600 13px var(--font-body)', color: 'var(--muted)', marginTop: 6 }}>{t.by}</div></div>
              <button type="button" onClick={() => set('testimonials', d.testimonials.filter((_, j) => j !== k))} style={{ ...iconBtn, width: 40, height: 40 }} aria-label="Quitar testimonio"><Icon name="X" size={18} /></button>
            </div>
          ))}
          {d.testimonials.length < 3 && <>
            <Field label="Lo que dijo tu cliente"><TextInput area value={tq} maxLength={280} onChange={(e) => setTq(e.target.value)} placeholder="Ej. Nos ayudó a duplicar las ventas." /></Field>
            <Field label="Nombre y negocio"><TextInput value={tb} maxLength={80} onChange={(e) => setTb(e.target.value)} placeholder="Ej. Laura M., Pastelería Luna" /></Field>
            <Btn type="button" variant="outline" icon="Plus" disabled={!tq.trim()} onClick={() => { set('testimonials', [...d.testimonials, { q: tq.trim(), by: tb.trim() || 'Cliente' }]); setTq(''); setTb(''); }}>Agregar testimonio</Btn>
          </>}
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', background: 'var(--olpros-teal-pale)', borderRadius: 18, padding: 14 }}>
            <Avatar name={d.name} size={48} />
            <div style={{ minWidth: 0, font: '400 14px/1.45 var(--font-body)', color: 'var(--olpros-navy)' }}>Al terminar, OLPROS revisa tu perfil antes de que aparezca en los diagnósticos.</div>
          </div>
        </>}

        {error && <div className="error" role="alert">{error}</div>}
      </div>
      <div className="footer">
        {!can && missing.length > 0 && <div className="muted" role="status" style={{ textAlign: 'center', marginBottom: 8 }}>Para seguir falta: {missing.join(', ')}.</div>}
        <Btn type="button" disabled={!can || busy} onClick={next} icon="ArrowRight">{i === 4 ? (busy ? 'Guardando…' : existing ? 'Guardar cambios' : 'Enviar a revisión') : 'Siguiente'}</Btn>
      </div>
    </>
  );
}
