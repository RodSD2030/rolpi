import React from 'react';
import { Btn, Field, Icon, TextInput, TopBar } from '../components/ui.jsx';
import { Olpi } from '../components/Olpi.jsx';
import { DEMO } from '../lib/supabase';
import { friendly, sendPasswordReset, signIn, signUp } from '../lib/api';

export default function Auth() {
  const [mode, setMode] = React.useState('choose');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const [notice, setNotice] = React.useState('');
  const signup = mode === 'signup';
  const emailOk = /\S+@\S+\.\S+/.test(email);

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setError(''); setNotice('');
    if (!emailOk) { setError('Escribe tu correo completo, por ejemplo tu@correo.com.'); return; }
    if (!password || (signup && password.length < 8)) { setError(signup ? 'La contraseña necesita al menos 8 caracteres.' : 'Escribe tu contraseña.'); return; }
    setBusy(true);
    try {
      if (signup) {
        const r = await signUp(email.trim(), password);
        if (r.needsConfirmation) { setNotice('Te mandamos un correo para confirmar tu cuenta. Ábrelo y vuelve a entrar aquí.'); setMode('signin'); }
      } else await signIn(email.trim(), password);
    } catch (err) { setError(friendly(err)); }
    setBusy(false);
  }

  async function reset() {
    setError(''); setNotice('');
    if (!emailOk) { setError('Escribe tu correo arriba y vuelve a tocar aquí.'); return; }
    try { await sendPasswordReset(email.trim()); setNotice('Te mandamos un correo para cambiar tu contraseña.'); } catch (err) { setError(friendly(err)); }
  }

  if (mode === 'choose') {
    const card = { display: 'flex', alignItems: 'center', gap: 14, width: '100%', textAlign: 'left', borderRadius: 20, padding: '16px 16px', border: '2px solid var(--olpros-navy)', minHeight: 88 };
    return (
      <>
        <TopBar />
        <div className="screen" style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center', gap: 16 }}>
          <Olpi expression="waving" size={140} />
          <div>
            <h1 className="h1">¡Hola! Soy Rolpi</h1>
            <div className="muted" style={{ maxWidth: 330, marginTop: 6 }}>Trabajo con OLPROS para conectar negocios con los especialistas que los ayudan a vender más en marketplaces.</div>
          </div>
          <div style={{ width: '100%', font: '700 16px var(--font-body)', color: 'var(--olpros-navy)', textAlign: 'left' }}>¿Qué quieres hacer?</div>
          <button type="button" style={{ ...card, background: 'var(--olpros-navy)', color: '#fff' }} onClick={() => { window.location.href = `/r/olpros${DEMO ? '?demo' : ''}`; }}>
            <Icon name="MessageCircle" size={28} color="var(--olpros-teal)" />
            <span style={{ flex: 1 }}><span style={{ display: 'block', font: '800 18px var(--font-display)' }}>Busco ayuda para mi negocio</span><span style={{ display: 'block', font: '400 14px/1.4 var(--font-body)', marginTop: 3, opacity: 0.9 }}>Contesta 5 preguntas y te digo qué necesita tu marca.</span></span>
            <Icon name="ArrowRight" size={22} color="#fff" />
          </button>
          <button type="button" style={{ ...card, background: '#fff', color: 'var(--olpros-navy)' }} onClick={() => setMode('signup')}>
            <Icon name="Users" size={28} color="var(--olpros-navy)" />
            <span style={{ flex: 1 }}><span style={{ display: 'block', font: '800 18px var(--font-display)' }}>Quiero sumar mi marca a la red</span><span style={{ display: 'block', font: '400 14px/1.4 var(--font-body)', marginTop: 3, color: 'var(--muted)' }}>Para quien ofrece servicios a otras marcas: marketplaces, identidad, registro de marca o CRM.</span></span>
            <Icon name="ArrowRight" size={22} color="var(--olpros-navy)" />
          </button>
          <button type="button" className="link" style={{ minHeight: 44 }} onClick={() => setMode('signin')}>Ya tengo cuenta</button>
        </div>
      </>
    );
  }

  return (
    <>
      <TopBar />
      <form className="screen" onSubmit={submit} noValidate>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center', padding: '8px 0 4px' }}>
          <Olpi expression="waving" pose="waving" size={150} />
          <h1 className="h1">{signup ? 'Suma tu marca a la red' : 'Qué bueno verte de nuevo'}</h1>
          {!signup && <div className="muted" style={{ maxWidth: 320 }}>Entra para ver tu perfil y tu link.</div>}
        </div>
        {signup && (
          <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }} aria-label="Cómo funciona">
            {[['Crea tu cuenta', 'Con tu correo y una contraseña.'], ['Registra tu marca', 'Son 5 pasos cortos, como 2 minutos.'], ['OLPROS la revisa', 'Cuando la aprueban, recibes tu link.'], ['Recibes clientes', 'Quien abra tu link te puede escribir.']].map(([t, d], i) => (
              <li key={t} style={{ display: 'flex', gap: 12, alignItems: 'center', textAlign: 'left' }}>
                <span style={{ width: 30, height: 30, borderRadius: 15, background: 'var(--olpros-teal)', color: 'var(--olpros-navy)', font: '800 15px var(--font-display)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{i + 1}</span>
                <span style={{ font: '400 15px/1.35 var(--font-body)', color: 'var(--olpros-navy)' }}><b>{t}.</b> {d}</span>
              </li>
            ))}
          </ol>
        )}
        <Field label="Correo"><TextInput type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" /></Field>
        <Field label="Contraseña" hint={signup ? 'Mínimo 8 caracteres.' : undefined}><TextInput type="password" autoComplete={signup ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        {error && <div className="error" role="alert">{error}</div>}
        {notice && <div role="status" style={{ background: 'var(--olpros-teal-pale)', color: 'var(--olpros-navy)', borderRadius: 14, padding: '12px 14px', font: '500 14px/1.45 var(--font-body)' }}>{notice}</div>}
        <Btn type="submit" disabled={busy} icon="ArrowRight">{busy ? 'Un momento…' : signup ? 'Crear cuenta' : 'Entrar'}</Btn>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
          <button type="button" className="link" onClick={() => { setMode(signup ? 'signin' : 'signup'); setError(''); setNotice(''); }}>{signup ? 'Ya tengo cuenta' : 'Crear una cuenta nueva'}</button>
          {!signup && <button type="button" className="link" onClick={reset}>Olvidé mi contraseña</button>}
          <button type="button" className="link" onClick={() => { setMode('choose'); setError(''); setNotice(''); }}>Volver al inicio</button>
        </div>
      </form>
    </>
  );
}
