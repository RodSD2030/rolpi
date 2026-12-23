import React from 'react';
import { Avatar, Btn, Chip, Field, Icon, OlpiSays, Tag, TextInput, iconBtn } from '../components/ui.jsx';
import { Olpi } from '../components/Olpi.jsx';
import ProfileView from '../components/ProfileView.jsx';
import { CATS, LEVEL_LABEL, OLPROS_SLUG, QUESTIONS, diagnose, doorsOf } from '../lib/data';
import { friendly, listApproved, submitLead, trackEvent } from '../lib/api';

const NAVY = 'var(--olpros-navy)';

// Lo que ve un cliente que abre el link de una marca. No necesita cuenta.
export default function Client({ slug }) {
  const [brands, setBrands] = React.useState(null);
  const [step, setStep] = React.useState('welcome'); // welcome | about | q | result | profile | contact | done
  const [k, setK] = React.useState(0);
  const [ans, setAns] = React.useState({});
  const [pick, setPick] = React.useState(null);
  const [door, setDoor] = React.useState('');
  const [about, setAbout] = React.useState('');
  const [form, setForm] = React.useState({ name: '', phone: '', email: '', message: '' });
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const [trap, setTrap] = React.useState(''); // campo escondido: solo los robots lo llenan
  const opened = React.useRef(0);
  const [routeNote, setRouteNote] = React.useState('');
  const [sent, setSent] = React.useState({}); // paso (área) -> nombre de la marca a la que ya le escribió

  React.useEffect(() => { trackEvent(slug, 'open'); }, [slug]);
  React.useEffect(() => { if (step === 'result') trackEvent(slug, 'done'); }, [step, slug]);
  React.useEffect(() => { listApproved().then(setBrands).catch(() => setBrands([])); }, []);

  // Cada pantalla es una entrada del historial: el botón "atrás" del teléfono regresa a la pantalla anterior.
  const brandsRef = React.useRef([]);
  brandsRef.current = brands || [];
  const nav = (to, nk = 0, p = null, replace = false) => {
    window.history[replace ? 'replaceState' : 'pushState']({ rolpi: 1, step: to, k: nk, pick: p ? p.id : null }, '');
    setStep(to); setK(nk); setPick(p);
    window.scrollTo(0, 0);
  };
  const back = () => window.history.back();
  React.useEffect(() => {
    window.history.replaceState({ rolpi: 1, step: 'welcome', k: 0, pick: null }, '');
    const onPop = (e) => {
      const st = e.state;
      if (!st || !st.rolpi) return;
      const b = st.pick ? brandsRef.current.find((x) => x.id === st.pick) || null : null;
      const needsPick = ['profile', 'contact', 'done'].includes(st.step);
      setStep(needsPick && !b ? 'result' : st.step); setK(st.k); setPick(b);
      setError(''); window.scrollTo(0, 0);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const referrer = (brands || []).find((b) => b.slug === slug);
  const areas = React.useMemo(() => diagnose(ans, brands || [], referrer && referrer.id), [ans, brands, referrer]);
  const q = QUESTIONS[k];

  const doorKind = ((pick && doorsOf(pick).find((x) => x.name === door)) || {}).kind;
  // Guarda la ruta: abre el menú de compartir del celular (WhatsApp, notas, correo…) o la copia.
  async function saveRoute() {
    const lines = areas.map((a, n) => `${n + 1}. ${a.title}${a.specialists[0] ? ` → ${a.specialists[0].name}` : ''}`);
    const text = `Mi ruta con Rolpi para que mi marca avance:\n${lines.join('\n')}\n\nHaz tu diagnóstico: ${window.location.origin}/r/${slug}`;
    try {
      if (navigator.share) { await navigator.share({ title: 'Mi ruta con Rolpi', text }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); setRouteNote('Ruta copiada. Pégala en tus notas o WhatsApp.'); }
    catch { window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener'); }
    setTimeout(() => setRouteNote(''), 5000);
  }
  function openProfile(b) { setDoor((doorsOf(b)[0] || {}).name || ''); nav('profile', k, b); }
  function startContact() {
    const area = areas.find((a) => a.specialists.some((s) => s.id === pick.id));
    setForm((f) => ({ ...f, message: `Hola, Rolpi me recomendó con ustedes${door ? ` y ${doorKind === 'llamada' ? 'quiero agendar una llamada para' : 'me interesa'}: ${door}` : area ? ` para ${area.title.toLowerCase()}` : ''}. ¿Me dan más información?` }));
    setError(''); opened.current = Date.now(); nav('contact', k, pick);
  }
  async function send() {
    // Un robot llena el campo escondido o envía en menos de 3 segundos: le decimos que salió bien y no guardamos nada.
    if (trap || Date.now() - opened.current < 3000) { nav('done', k, pick, true); return; }
    setBusy(true); setError('');
    try {
      await submitLead({ slug, wantsId: pick.id, name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim(), message: form.message.trim(), answers: { ...ans, ...(door ? { door } : {}), ...(about.trim() ? { about: about.trim() } : {}) }, areas: areas.map((a) => a.cat) });
      const stepArea = areas.find((a) => a.specialists.some((x) => x.id === pick.id));
      if (stepArea) setSent((m) => ({ ...m, [stepArea.cat]: pick.name }));
      nav('done', k, pick, true);
    } catch (err) { setError(friendly(err)); }
    setBusy(false);
  }

  const bar = (back) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '10px 12px 6px 8px', minHeight: 56 }}>
      {back ? <button type="button" style={iconBtn} onClick={back} aria-label="Atrás"><Icon name="ChevronLeft" size={26} /></button> : <span style={{ width: 12 }} />}
      <img src="/olpros-logo.png" alt="OLPROS" style={{ height: 20 }} />
    </div>
  );

  if (brands === null) return <div className="screen" style={{ alignItems: 'center', justifyContent: 'center' }}><Olpi expression="thinking" size={120} /><div className="muted" role="status">Cargando…</div></div>;

  if (step === 'welcome') return (
    <>
      {bar()}
      <div className="screen" style={{ justifyContent: 'center', textAlign: 'center', alignItems: 'center' }}>
        <Olpi expression="waving" size={150} />
        <h1 className="h1">¡Hola! Soy Rolpi</h1>
        <div className="muted" style={{ maxWidth: 320 }}>
          {referrer && referrer.slug !== OLPROS_SLUG ? `${referrer.name} te recomendó conmigo. ` : ''}Me cuentas de tu marca, contestas 5 preguntas rápidas (1 minuto) y te digo en qué enfocarte para que tu marca venda más, en Amazon, Mercado Libre y más.
        </div>
      </div>
      <div className="footer"><Btn icon="ArrowRight" onClick={() => { trackEvent(slug, 'start'); nav('about', 0); }}>Hacer mi diagnóstico</Btn></div>
    </>
  );

  if (step === 'about') return (
    <>
      {bar(back)}
      <div className="screen">
        <div style={{ display: 'flex', justifyContent: 'center' }}><Olpi expression="thinking" size={110} /></div>
        <h1 className="h2" style={{ textAlign: 'center' }}>Cuéntame de tu marca</h1>
        <div className="muted" style={{ textAlign: 'center', marginTop: -10 }}>¿A qué se dedica y qué vendes? Con dos o tres líneas basta. Así el especialista llega sabiendo de ti.</div>
        <TextInput area value={about} maxLength={400} onChange={(e) => setAbout(e.target.value)} placeholder="Ej. Hacemos velas de soya hechas a mano. Vendemos por Instagram y queremos entrar a Mercado Libre." aria-label="De qué trata tu marca" />
        <div className="muted" style={{ textAlign: 'right', fontSize: 13, marginTop: -8 }}>{about.length}/400</div>
      </div>
      <div className="footer"><Btn icon="ArrowRight" onClick={() => nav('q', 0)}>{about.trim() ? 'Siguiente' : 'Saltar por ahora'}</Btn></div>
    </>
  );

  if (step === 'q') return (
    <>
      {bar(back)}
      <div className="screen">
        <div style={{ font: '600 13px var(--font-body)', color: 'var(--muted)' }}>Pregunta {k + 1} de {QUESTIONS.length}</div>
        <div style={{ display: 'flex', gap: 6 }} aria-hidden="true">{QUESTIONS.map((x, i) => <span key={x.key} style={{ flex: 1, height: 5, borderRadius: 3, background: i <= k ? 'var(--olpros-teal)' : 'var(--olpros-gray-200)' }} />)}</div>
        <div style={{ display: 'flex', justifyContent: 'center' }}><Olpi expression={q.expr} size={110} /></div>
        <h1 className="h2" style={{ textAlign: 'center' }}>{q.title}</h1>
        {q.sub && <div className="muted" style={{ textAlign: 'center', marginTop: -10 }}>{q.sub}</div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {q.opts.map((o) => (
            <button type="button" key={o.id} onClick={() => setAns({ ...ans, [q.key]: o.id })} aria-pressed={ans[q.key] === o.id}
              style={{ minHeight: 56, textAlign: 'left', padding: '12px 16px', borderRadius: 16, font: '600 16px var(--font-body)', border: `1.5px solid ${ans[q.key] === o.id ? NAVY : 'var(--olpros-gray-200)'}`, background: ans[q.key] === o.id ? NAVY : '#fff', color: ans[q.key] === o.id ? '#fff' : NAVY, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              {o.label}{ans[q.key] === o.id && <Icon name="Check" size={18} />}
            </button>
          ))}
        </div>
      </div>
      <div className="footer"><Btn disabled={!ans[q.key]} icon="ArrowRight" onClick={() => (k === QUESTIONS.length - 1 ? nav('result', k) : nav('q', k + 1))}>{k === QUESTIONS.length - 1 ? 'Ver mi diagnóstico' : 'Siguiente'}</Btn></div>
    </>
  );

  if (step === 'result') return (
    <>
      {bar(back)}
      <div className="screen">
        <OlpiSays expression="pleased" talkKey="res">
          {areas.length === 1 ? 'Encontré un paso para que tu marca avance.' : `Tu ruta tiene ${areas.length} pasos. Ve uno a la vez: en cada paso te conecto con quien te ayuda.`}
        </OlpiSays>
        {areas.map((a, i) => (
          <div key={a.cat} style={{ background: '#fff', border: `1.5px solid ${i === 0 ? NAVY : 'var(--olpros-gray-200)'}`, borderRadius: 20, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ width: 30, height: 30, borderRadius: 15, background: sent[a.cat] ? 'var(--st-won)' : NAVY, color: '#fff', font: '800 15px var(--font-display)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{sent[a.cat] ? <Icon name="Check" size={16} stroke={3} /> : i + 1}</span>
              <span style={{ font: '700 12px var(--font-body)', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--muted)' }}>Paso {i + 1}</span>
              <Tag tone={a.level === 3 ? 'pending' : 'pale'}>{LEVEL_LABEL[a.level]}</Tag>
            </div>
            <div style={{ font: '800 19px/1.2 var(--font-display)', color: NAVY }}>{a.title}</div>
            {sent[a.cat] && <div style={{ font: '700 14px var(--font-body)', color: 'var(--st-won)' }}>Ya le escribiste a {sent[a.cat]}. Te va a contactar.</div>}
            <div style={{ font: '400 15px/1.5 var(--font-body)' }}>{a.why}</div>
            {a.specialists.length > 0 && <div style={{ font: '700 12px var(--font-body)', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--muted)', marginTop: 4 }}>Te ayuda</div>}
            {a.specialists.map((b) => (
              <button type="button" key={b.id} onClick={() => openProfile(b)} style={{ display: 'flex', gap: 12, alignItems: 'center', textAlign: 'left', background: 'var(--olpros-gray-100)', border: 'none', borderRadius: 16, padding: 12 }}>
                <Avatar name={b.name} size={42} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ font: '700 16px var(--font-body)', color: NAVY }}>{b.name}</div>
                  <div style={{ font: '400 13px var(--font-body)', color: 'var(--muted)' }}>{(doorsOf(b)[0] || {}).name || b.specialty || CATS[b.category]}</div>
                </div>
                <Icon name="ArrowRight" size={18} color={NAVY} />
              </button>
            ))}
          </div>
        ))}
        <Btn type="button" variant="outline" icon="Send" onClick={saveRoute}>{routeNote || 'Guardar mi ruta'}</Btn>
        <div className="muted" style={{ textAlign: 'center' }}>Rolpi te dice qué atender. Cada especialista te explica cómo resolverlo.</div>
      </div>
    </>
  );

  if (step === 'profile') return (
    <>
      {bar(back)}
      <div className="screen"><ProfileView s={pick} door={door} onDoor={doorsOf(pick).length > 1 ? setDoor : undefined} /></div>
      <div className="footer"><Btn icon="MessageCircle" onClick={startContact}>{doorKind === 'llamada' ? `Pedir una llamada con ${pick.name}` : pick.slug === OLPROS_SLUG ? 'Hablar con OLPROS' : `Escribirle a ${pick.name}`}</Btn></div>
    </>
  );

  if (step === 'contact') return (
    <>
      {bar(back)}
      <div className="screen">
        <OlpiSays expression="explaining" talkKey="contact">Déjame tus datos y {pick.name} te contacta.</OlpiSays>
        <Field label="Tu nombre"><TextInput value={form.name} maxLength={80} autoComplete="name" onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Tu WhatsApp o teléfono" hint="Con lada, para que te puedan escribir."><TextInput inputMode="tel" value={form.phone} maxLength={30} autoComplete="tel" onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="55 1234 5678" /></Field>
        <Field label="Tu correo (opcional)"><TextInput type="email" value={form.email} maxLength={120} autoComplete="email" onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        <div aria-hidden="true" style={{ position: 'absolute', left: -9999, width: 1, height: 1, overflow: 'hidden' }}>
          <label>No llenes este campo<input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></label>
        </div>
        <Field label="Tu mensaje"><TextInput area value={form.message} maxLength={600} onChange={(e) => setForm({ ...form, message: e.target.value })} /></Field>
        {error && <div className="error" role="alert">{error}</div>}
      </div>
      <div className="footer">
        {(!form.name.trim() || form.phone.replace(/\D/g, '').length < 8) && <div className="muted" role="status" style={{ textAlign: 'center', marginBottom: 8 }}>Para enviar falta: {[!form.name.trim() && 'tu nombre', form.phone.replace(/\D/g, '').length < 8 && 'tu teléfono (con lada)'].filter(Boolean).join(' y ')}.</div>}
        <Btn icon="Send" disabled={busy || !form.name.trim() || form.phone.replace(/\D/g, '').length < 8} onClick={send}>{busy ? 'Enviando…' : 'Enviar mensaje'}</Btn>
      </div>
    </>
  );

  const nextStep = areas.find((a) => !sent[a.cat] && a.specialists.length > 0);
  return (
    <>
      {bar()}
      <div className="screen" style={{ justifyContent: 'center', textAlign: 'center', alignItems: 'center' }}>
        <Olpi expression="pleased" size={140} />
        <h1 className="h1">¡Listo, {form.name.trim().split(' ')[0]}!</h1>
        <div className="muted" style={{ maxWidth: 320 }}>Le avisé a {pick.name}. Te va a contactar al {form.phone}.</div>
        {nextStep && <div style={{ background: 'var(--olpros-gray-100)', borderRadius: 18, padding: '14px 16px', maxWidth: 340, textAlign: 'left', font: '400 15px/1.45 var(--font-body)', color: NAVY }}><b>Sigue tu ruta.</b> Cuando quieras, el paso {areas.indexOf(nextStep) + 1} es: {nextStep.title}.</div>}
      </div>
      <div className="footer"><Btn variant={nextStep ? 'primary' : 'outline'} onClick={() => nav('result', k)}>{nextStep ? `Ver el paso ${areas.indexOf(nextStep) + 1}` : 'Volver a mi ruta'}</Btn></div>
    </>
  );
}
