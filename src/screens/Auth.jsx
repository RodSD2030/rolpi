import React from 'react';
import { Btn, Field, TextInput, TopBar } from '../components/ui.jsx';
import { Olpi } from '../components/Olpi.jsx';
import { friendly, sendPasswordReset, signIn, signUp } from '../lib/api';

export default function Auth() {
  const [mode, setMode] = React.useState('signup');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const [notice, setNotice] = React.useState('');
  const signup = mode === 'signup';
  const ok = /\S+@\S+\.\S+/.test(email) && password.length >= 8;

  async function submit(e) {
    e.preventDefault();
    if (!ok || busy) return;
    setBusy(true); setError(''); setNotice('');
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
    if (!/\S+@\S+\.\S+/.test(email)) { setError('Escribe tu correo arriba y vuelve a tocar aquí.'); return; }
    try { await sendPasswordReset(email.trim()); setNotice('Te mandamos un correo para cambiar tu contraseña.'); } catch (err) { setError(friendly(err)); }
  }

  return (
    <>
      <TopBar />
      <form className="screen" onSubmit={submit} noValidate>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center', padding: '8px 0 4px' }}>
          <Olpi expression="waving" pose="waving" size={150} />
          <h1 className="h1">{signup ? 'Suma tu marca a la red' : 'Qué bueno verte de nuevo'}</h1>
          <div className="muted" style={{ maxWidth: 320 }}>{signup ? 'Soy Rolpi. Crea tu cuenta y te ayudo a registrar tu marca en dos minutos.' : 'Entra para ver tu perfil y tu link.'}</div>
        </div>
        <Field label="Correo"><TextInput type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" /></Field>
        <Field label="Contraseña" hint={signup ? 'Mínimo 8 caracteres.' : undefined}><TextInput type="password" autoComplete={signup ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        {error && <div className="error" role="alert">{error}</div>}
        {notice && <div role="status" style={{ background: 'var(--olpros-teal-pale)', color: 'var(--olpros-navy)', borderRadius: 14, padding: '12px 14px', font: '500 14px/1.45 var(--font-body)' }}>{notice}</div>}
        <Btn type="submit" disabled={!ok || busy} icon="ArrowRight">{busy ? 'Un momento…' : signup ? 'Crear cuenta' : 'Entrar'}</Btn>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
          <button type="button" className="link" onClick={() => { setMode(signup ? 'signin' : 'signup'); setError(''); setNotice(''); }}>{signup ? 'Ya tengo cuenta' : 'Crear una cuenta nueva'}</button>
          {!signup && <button type="button" className="link" onClick={reset}>Olvidé mi contraseña</button>}
        </div>
      </form>
    </>
  );
}
