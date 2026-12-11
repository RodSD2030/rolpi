import React from 'react';
import { Btn, Field, TextInput, TopBar } from '../components/ui.jsx';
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
    return (
      <>
        <TopBar />
        <div className="screen" style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
          <Olpi expression="waving" size={150} />
          <h1 className="h1">¡Hola! Soy Rolpi</h1>
          <div className="muted" style={{ maxWidth: 320 }}>¿Qué quieres hacer?</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%' }}>
            <Btn icon="ArrowRight" onClick={() => { window.location.href = `/r/olpros${DEMO ? '?demo' : ''}`; }}>Busco ayuda para mi negocio</Btn>
            <Btn variant="outline" onClick={() => setMode('signup')}>Quiero sumar mi marca a la red</Btn>
            <div className="muted" style={{ fontSize: 13, lineHeight: 1.45 }}>Sumar tu marca es para negocios que ofrecen servicios a otras marcas: marketplaces, identidad, registro de marca o CRM.</div>
          </div>
          <button type="button" className="link" onClick={() => setMode('signin')}>Ya tengo cuenta</button>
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
          <div className="muted" style={{ maxWidth: 320 }}>{signup ? 'Esta cuenta es para negocios que ofrecen servicios a otras marcas. Créala y te ayudo a registrar tu marca en dos minutos.' : 'Entra para ver tu perfil y tu link.'}</div>
        </div>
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
