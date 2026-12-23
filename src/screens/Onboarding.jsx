import React from 'react';
import { Avatar, Btn, Chip, Field, Icon, OlpiSays, Tag, TextInput, iconBtn } from '../components/ui.jsx';
import { CATS, DOOR_KINDS, MAX_DOORS, SERVICE_SUGGESTIONS, SPEC_LINKS, TESTI_KINDS, UNIT_OPTS, doorPrice, doorsOf, emptyDoor, linkSlug } from '../lib/data';
import { friendly, saveSpecialist, signOut, uploadPortfolioPhoto } from '../lib/api';

// Registro de una marca en 4 pasos, guiado por Rolpi.
const TIPS = [
  { e: 'waving', t: 'Hola, soy Rolpi. Aquí armas tu perfil. Son 4 pasos cortos, como 2 minutos.' },
  { e: 'explaining', t: 'Máximo 3 puertas. Un cliente que ve pocas opciones claras decide más rápido que uno que ve diez.' },
  { e: 'thinking', t: 'Una imagen con antes y después se entiende mejor que una cifra sola. Ponle una línea que explique qué se hizo.' },
  { e: 'pleased', t: 'Pídele a tu cliente 3 frases. Si tienes de varios tipos, cada cliente nuevo se ve reflejado en uno.' },
];
const TITLE = { fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 26, lineHeight: 1.15, color: 'var(--olpros-navy)', margin: 0 };

export default function Onboarding({ user, initial, existing, onDone, onCancel }) {
  const [d, setD] = React.useState(() => ({ ...initial, doors: doorsOf(initial).length ? doorsOf(initial) : [emptyDoor()], portfolio_notes: initial.portfolio.map((_, k) => (initial.portfolio_notes || [])[k] || '') }));
  const [i, setI] = React.useState(0);
  const [tq, setTq] = React.useState('');
  const [tb, setTb] = React.useState('');
  const [tk, setTk] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const fileRef = React.useRef(null);
  const set = (k, v) => setD((p) => ({ ...p, [k]: v }));
  const waOk = String(d.whatsapp || '').replace(/\D/g, '').length >= 10;
  const named = d.doors.filter((x) => x.name.trim());
  const doorOk = (x) => x.kind !== 'precio' || Number(x.amount) > 0;
  const photosOk = d.portfolio.every((_, k) => (d.portfolio_notes[k] || '').trim());
  const testiTyped = tq.trim().length > 0;
  const can = [
    d.name.trim() && d.specialty.trim() && d.category && d.about.trim() && linkSlug(d.name).length >= 2 && waOk,
    named.length > 0 && named.every(doorOk),
    photosOk,
    !testiTyped || !!tk,
  ][i];
  const setDoor = (k, patch) => setD((p) => ({ ...p, doors: p.doors.map((x, j) => (j === k ? { ...x, ...patch } : x)) }));
  const addDoor = () => setD((p) => (p.doors.length >= MAX_DOORS ? p : { ...p, doors: [...p.doors, emptyDoor()] }));
  const useIdea = (name) => setD((p) => {
    if (p.doors.some((x) => x.name === name)) return p;
    const free = p.doors.findIndex((x) => !x.name.trim());
    if (free >= 0) return { ...p, doors: p.doors.map((x, j) => (j === free ? { ...x, name } : x)) };
    return p.doors.length >= MAX_DOORS ? p : { ...p, doors: [...p.doors, { ...emptyDoor(), name }] };
  });
  const rmDoor = (k) => setD((p) => ({ ...p, doors: p.doors.length === 1 ? [emptyDoor()] : p.doors.filter((_, j) => j !== k) }));

  // Consejos de Rolpi según lo que va escribiendo.
  const advice = (() => {
    if (!named.length) return null;
    if (d.category === 'registro' && named.some((x) => /registro/i.test(x.name)) && !named.some((x) => /factibilidad|anterioridad/i.test(x.name))) return 'Para registrar una marca primero hay que saber si se puede. Te conviene incluir el estudio de factibilidad dentro del registro, y ofrecerlo también solo, para quien ya tiene quién registre.';
    const mixed = named.find((x) => / y | \+ |,/.test(x.name));
    if (mixed) return `"${mixed.name}" parece juntar varias cosas. ¿Lo dejamos como un solo paquete con nombre claro, o lo separamos en dos puertas?`;
    const longName = named.find((x) => x.name.length > 48);
    if (longName) return `"${longName.name.slice(0, 30)}…" es largo. Un nombre corto se entiende de un vistazo; lo que incluye va en la línea de abajo.`;
    const noDesc = named.find((x) => !x.desc.trim());
    if (noDesc) return `Cuéntale al cliente en una línea qué incluye "${noDesc.name}". Sin eso no sabe qué está pidiendo.`;
    if (named.length > 1 && named.every((x) => x.kind === 'cotizacion')) return 'Si alguna puerta lleva "Desde $…", el cliente sabe si le alcanza y te llegan clientes más listos.';
    if (named.length === 1) return 'Con una puerta ya puedes seguir. Una segunda, más pequeña (como un diagnóstico), ayuda a quien aún no se decide.';
    if (named.length === MAX_DOORS) return 'Tres es lo ideal: una principal, una más ligera y una para casos grandes.';
    return null;
  })();

  async function addPhoto(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true); setError('');
    try { const url = await uploadPortfolioPhoto(user, file); setD((p) => ({ ...p, portfolio: [...p.portfolio, url], portfolio_notes: [...p.portfolio_notes, ''] })); } catch (err) { setError(friendly(err)); }
    setBusy(false);
  }

  async function next() {
    setError('');
    let draft = d;
    if (i === 1) draft = { ...draft, doors: d.doors.filter((x) => x.name.trim()) };
    if (i === 3 && tq.trim()) {
      draft = { ...draft, testimonials: [...draft.testimonials, { q: tq.trim(), by: tb.trim() || 'Cliente', kind: tk }].slice(0, 3) };
      setTq(''); setTb(''); setTk('');
    }
    setD(draft);
    if (i < 3) { setI(i + 1); window.scrollTo(0, 0); return; }
    setBusy(true);
    try { onDone(await saveSpecialist(user, draft, existing)); } catch (err) { setError(friendly(err)); setBusy(false); }
  }

  const missing = [
    [!d.name.trim() && 'el nombre de tu marca', !d.specialty.trim() && 'tu especialidad', !d.category && 'el área', !d.about.trim() && 'tu frase', !waOk && 'tu WhatsApp con lada (10 dígitos)', d.name.trim() && linkSlug(d.name).length < 2 && 'un nombre con al menos 2 letras o números'].filter(Boolean),
    [!named.length && 'el nombre de tu primera puerta', named.length && !named.every(doorOk) && 'el precio "desde" de cada puerta que lo lleve'].filter(Boolean),
    ['el pie de foto de cada imagen'].filter(() => !photosOk),
    ['qué tipo de cliente es el testimonio'].filter(() => testiTyped && !tk),
  ][i];
  const tip = TIPS[i];
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 16px 4px 8px' }}>
        <button type="button" onClick={() => (i > 0 ? setI(i - 1) : onCancel && onCancel())} style={{ ...iconBtn, visibility: i > 0 || onCancel ? 'visible' : 'hidden' }} aria-label="Atrás"><Icon name="ChevronLeft" size={26} /></button>
        <div style={{ flex: 1, display: 'flex', gap: 5 }} aria-hidden="true">{[0, 1, 2, 3].map((k) => <div key={k} style={{ flex: 1, height: 6, borderRadius: 3, background: k <= i ? 'var(--olpros-teal)' : 'var(--olpros-gray-200)' }} />)}</div>
        <div style={{ font: '600 13px var(--font-body)', color: 'var(--muted)', marginLeft: 8 }}>{i + 1} de 4</div>
        <button type="button" onClick={signOut} style={{ ...iconBtn, width: 40, height: 40 }} aria-label="Cerrar sesión"><Icon name="LogOut" size={20} /></button>
      </div>
      <div className="screen" style={{ paddingTop: 14 }}>
        <OlpiSays expression={tip.e} talkKey={i}>{tip.t}</OlpiSays>

        {i === 0 && <>
          <h1 style={TITLE}>Tu marca</h1>
          <Field label="Nombre de la marca" hint={existing ? 'El nombre define tu link, por eso ya no se puede cambiar aquí.' : undefined}><TextInput value={d.name} disabled={!!existing} maxLength={80} onChange={(e) => set('name', e.target.value)} placeholder="Ej. Branding Bestie" /></Field>
          <Field label="Tu WhatsApp" hint="Con lada, 10 dígitos. Solo lo ve OLPROS, para contactarte. Tus clientes no lo ven."><TextInput type="tel" inputMode="tel" autoComplete="tel" value={d.whatsapp || ''} maxLength={20} onChange={(e) => set('whatsapp', e.target.value)} placeholder="Ej. 55 1234 5678" /></Field>
          <Field label="Especialidad"><TextInput value={d.specialty} onChange={(e) => set('specialty', e.target.value)} placeholder="Ej. Identidad de marca" /></Field>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <span style={{ font: '700 15px var(--font-body)', color: 'var(--olpros-navy)' }}>Área</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{Object.entries(CATS).map(([k, v]) => <Chip key={k} active={d.category === k} onClick={() => set('category', k)}>{v}</Chip>)}</div>
          </div>
          <Field label="Tu giro principal, en una frase" hint="Lo primero que lee el cliente. Ej. Una marca que se recuerde y que se venda."><TextInput value={d.about} maxLength={120} onChange={(e) => set('about', e.target.value)} placeholder="Ej. Te ayudo a vender más en Mercado Libre" /></Field>
          {d.about.trim() && (d.about.length > 100 || /de todo|todo tipo|cualquier/i.test(d.about)) && <div role="note" style={{ background: 'var(--olpros-gray-100)', borderRadius: 16, padding: '12px 14px', font: '400 15px/1.45 var(--font-body)', color: 'var(--olpros-navy)' }}><b>Rolpi sugiere:</b> Mejor una sola cosa clara: a quién ayudas y qué logra. "De todo" no le dice nada al cliente.</div>}
        </>}

        {i === 1 && <>
          <h1 style={TITLE}>Tus puertas</h1>
          <div className="muted">Lo que le ofreces al cliente: máximo 3, cada una con su nombre y su precio. La primera es tu principal.</div>
          {(SERVICE_SUGGESTIONS[d.category] || []).length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <span style={{ font: '700 14px var(--font-body)', color: 'var(--olpros-navy)' }}>Ideas (toca una para usarla)</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{SERVICE_SUGGESTIONS[d.category].map((x) => <Chip key={x} active={d.doors.some((y) => y.name === x)} onClick={() => useIdea(x)}>{x}</Chip>)}</div>
            </div>
          )}
          {d.doors.map((x, k) => (
            <div key={k} style={{ border: `2px solid ${k === 0 ? 'var(--olpros-navy)' : 'var(--olpros-gray-200)'}`, borderRadius: 20, padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ font: '700 12px var(--font-body)', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--olpros-teal-shade)' }}>{k === 0 ? 'Puerta 1 · Principal' : `Puerta ${k + 1}`}</span>
                {(d.doors.length > 1 || x.name) && <button type="button" onClick={() => rmDoor(k)} style={{ ...iconBtn, width: 36, height: 36 }} aria-label={`Quitar puerta ${k + 1}`}><Icon name="X" size={18} /></button>}
              </div>
              <Field label="Nombre"><TextInput value={x.name} maxLength={60} onChange={(e) => setDoor(k, { name: e.target.value })} placeholder={k === 0 ? 'Ej. Lanzamiento de tu cuenta en Mercado Libre' : k === 1 ? 'Ej. Diagnóstico y plan de acción' : 'Ej. Consultoría 360'} /></Field>
              <Field label="¿Qué incluye? (una línea)"><TextInput value={x.desc} maxLength={160} onChange={(e) => setDoor(k, { desc: e.target.value })} placeholder="Ej. Te dejo tu cuenta lista para vender" /></Field>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <span style={{ font: '700 15px var(--font-body)', color: 'var(--olpros-navy)' }}>Cómo cobras</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{Object.entries(DOOR_KINDS).map(([v, l]) => <Chip key={v} active={x.kind === v} onClick={() => setDoor(k, { kind: v })}>{l}</Chip>)}</div>
              </div>
              {x.kind === 'precio' && <>
                <Field label="Desde (pesos)">
                  <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: 14, top: 14, font: '600 17px var(--font-body)', color: 'var(--olpros-navy)' }}>$</span>
                    <TextInput inputMode="numeric" value={x.amount} onChange={(e) => setDoor(k, { amount: e.target.value.replace(/[^0-9]/g, '').slice(0, 8) })} style={{ paddingLeft: 30, fontSize: 18, fontWeight: 600 }} />
                  </div>
                </Field>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{UNIT_OPTS.map((u) => <Chip key={u} active={x.unit === u} onClick={() => setDoor(k, { unit: u })}>{u}</Chip>)}</div>
              </>}
              {x.name.trim() && <div style={{ background: 'var(--olpros-teal-pale)', borderRadius: 14, padding: '10px 14px', font: '700 15px var(--font-body)', color: 'var(--olpros-navy)' }}>El cliente lo verá: {doorPrice(x)}</div>}
            </div>
          ))}
          {d.doors.length < MAX_DOORS && d.doors.every((x) => x.name.trim()) && <Btn type="button" variant="outline" icon="Plus" onClick={() => addDoor()}>Agregar otra puerta</Btn>}
          {advice && <div role="note" style={{ background: 'var(--olpros-gray-100)', borderRadius: 16, padding: '12px 14px', font: '400 15px/1.45 var(--font-body)', color: 'var(--olpros-navy)' }}><b>Rolpi sugiere:</b> {advice}</div>}
        </>}

        {i === 2 && <>
          <h1 style={TITLE}>Tu trabajo y redes</h1>
          <div className="muted">Hasta 4 imágenes. Mejor si se ve el cambio: antes y después. Cada una lleva una línea que explique qué se hizo.</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {d.portfolio.map((p, k) => (
              <div key={p} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  <img src={p} alt={`Imagen ${k + 1}`} style={{ width: 110, height: 110, objectFit: 'cover', borderRadius: 14, display: 'block' }} />
                  <button type="button" onClick={() => setD((q) => ({ ...q, portfolio: q.portfolio.filter((_, j) => j !== k), portfolio_notes: q.portfolio_notes.filter((_, j) => j !== k) }))} aria-label={`Quitar imagen ${k + 1}`} style={{ ...iconBtn, position: 'absolute', top: 4, right: 4, width: 32, height: 32, background: '#fff', boxShadow: '0 1px 4px rgba(17,46,92,0.25)' }}><Icon name="X" size={16} /></button>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Field label="Pie de foto" hint={k === 0 ? 'Ej. Ventas de Ruth\'s Brownies, antes y después de trabajar juntos.' : undefined}><TextInput area value={d.portfolio_notes[k] || ''} maxLength={100} onChange={(e) => setD((q) => ({ ...q, portfolio_notes: q.portfolio_notes.map((n, j) => (j === k ? e.target.value : n)) }))} style={{ minHeight: 72 }} /></Field>
                </div>
              </div>
            ))}
            {d.portfolio.length < 4 && (
              <button type="button" disabled={busy} onClick={() => fileRef.current && fileRef.current.click()} style={{ height: 96, borderRadius: 14, background: 'var(--olpros-gray-100)', border: '1.5px dashed #9aa3ad', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, color: 'var(--olpros-navy)' }}>
                <Icon name="ImagePlus" size={22} /><span style={{ font: '600 14px var(--font-body)' }}>{busy ? 'Subiendo…' : 'Agregar imagen'}</span>
              </button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={addPhoto} hidden />
          <div className="muted">JPG o PNG, máximo 5 MB cada una. Pide permiso a tu cliente antes de mostrar su nombre o sus cifras.</div>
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

        {i === 3 && <>
          <h1 style={TITLE}>Testimonios</h1>
          <div className="muted">Opcional, hasta 3. Mejor cortos: 2 o 3 frases. Y si son de distintos tipos de cliente, mejor: así cada cliente nuevo se ve reflejado.</div>
          {d.testimonials.length > 0 && d.testimonials.length < 3 && (() => { const have = new Set(d.testimonials.map((t) => t.kind)); const miss = Object.entries(TESTI_KINDS).find(([v]) => !have.has(v)); return miss ? <div role="note" style={{ background: 'var(--olpros-gray-100)', borderRadius: 16, padding: '12px 14px', font: '400 15px/1.45 var(--font-body)', color: 'var(--olpros-navy)' }}><b>Rolpi sugiere:</b> Agrega uno de tipo "{miss[1]}". Así más clientes se ven reflejados.</div> : null; })()}
          {d.testimonials.map((t, k) => (
            <div key={k} style={{ background: 'var(--olpros-gray-100)', borderRadius: 16, padding: '14px 16px', display: 'flex', gap: 10 }}>
              <div style={{ flex: 1 }}>{TESTI_KINDS[t.kind] && <Tag>{TESTI_KINDS[t.kind]}</Tag>}<div style={{ font: '400 15px/1.5 var(--font-body)', marginTop: 4 }}>"{t.q}"</div><div style={{ font: '600 13px var(--font-body)', color: 'var(--muted)', marginTop: 6 }}>{t.by}</div></div>
              <button type="button" onClick={() => set('testimonials', d.testimonials.filter((_, j) => j !== k))} style={{ ...iconBtn, width: 40, height: 40 }} aria-label="Quitar testimonio"><Icon name="X" size={18} /></button>
            </div>
          ))}
          {d.testimonials.length < 3 && <>
            <Field label="Lo que dijo tu cliente" hint="En 2 o 3 frases."><TextInput area value={tq} maxLength={240} onChange={(e) => setTq(e.target.value)} placeholder="Ej. Desde que trabajo con ella mis ventas han ido subiendo y aprendí a hacer mis listings." /></Field>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <span style={{ font: '700 15px var(--font-body)', color: 'var(--olpros-navy)' }}>Este cliente…</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{Object.entries(TESTI_KINDS).map(([v, l]) => <Chip key={v} active={tk === v} onClick={() => setTk(v)}>{l}</Chip>)}</div>
            </div>
            <Field label="Nombre y negocio"><TextInput value={tb} maxLength={80} onChange={(e) => setTb(e.target.value)} placeholder="Ej. Laura M., Pastelería Luna" /></Field>
            <Btn type="button" variant="outline" icon="Plus" disabled={!tq.trim() || !tk} onClick={() => { set('testimonials', [...d.testimonials, { q: tq.trim(), by: tb.trim() || 'Cliente', kind: tk }]); setTq(''); setTb(''); setTk(''); }}>Agregar testimonio</Btn>
          </>}
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', background: 'var(--olpros-teal-pale)', borderRadius: 18, padding: 14 }}>
            <Avatar name={d.name} size={48} />
            <div style={{ minWidth: 0, font: '400 14px/1.45 var(--font-body)', color: 'var(--olpros-navy)' }}>Pide permiso a tu cliente antes de poner su nombre. Al terminar, OLPROS revisa tu perfil antes de que aparezca en los diagnósticos.</div>
          </div>
        </>}

        {error && <div className="error" role="alert">{error}</div>}
      </div>
      <div className="footer">
        {!can && missing.length > 0 && <div className="muted" role="status" style={{ textAlign: 'center', marginBottom: 8 }}>Para seguir falta: {missing.join(', ')}.</div>}
        <Btn type="button" disabled={!can || busy} onClick={next} icon="ArrowRight">{i === 3 ? (busy ? 'Guardando…' : existing ? 'Guardar cambios' : 'Enviar a revisión') : 'Siguiente'}</Btn>
      </div>
    </>
  );
}
