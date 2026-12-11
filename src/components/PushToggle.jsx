import React from 'react';
import { Btn } from './ui.jsx';
import { disablePush, enablePush, pushState } from '../lib/push';

// Pide permiso para avisos (necesita un toque de la persona) y explica qué hacer según el aparato.
export default function PushToggle() {
  const [st, setSt] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  React.useEffect(() => { pushState().then(setSt); }, []);
  if (!st || st === 'unsupported') return null;

  async function on() { setBusy(true); setError(''); try { setSt(await enablePush()); } catch (e) { setError(e.message); } setBusy(false); }
  async function off() { setBusy(true); await disablePush(); setSt(await pushState()); setBusy(false); }

  const box = { background: 'var(--olpros-gray-100)', borderRadius: 16, padding: '12px 14px', font: '400 14px/1.45 var(--font-body)', display: 'flex', flexDirection: 'column', gap: 8 };
  if (st === 'needs-install') return <div style={box}><b>Avisos en tu iPhone</b>Para que Rolpi te avise, primero agrégalo a tu pantalla de inicio: toca el botón Compartir y luego “Agregar a pantalla de inicio”. Ábrelo desde ahí y aquí aparece el botón para activar los avisos.</div>;
  if (st === 'denied') return <div style={box}><b>Los avisos están bloqueados</b>Actívalos en los ajustes de notificaciones de tu navegador o de la app para este sitio y vuelve a abrir Rolpi.</div>;
  if (st === 'on') return <div style={{ ...box, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><span>Avisos activados en este aparato.</span><button type="button" onClick={off} disabled={busy} style={{ background: 'none', border: 0, color: 'var(--olpros-navy)', font: '600 13px var(--font-body)', textDecoration: 'underline', cursor: 'pointer', minHeight: 44 }}>Apagar</button></div>;
  return (
    <div style={box}>
      <span>Rolpi te avisa cuando tengas algo pendiente. Entre más tiempo pasa, más se preocupa.</span>
      <Btn variant="accent" icon="Bell" onClick={on} disabled={busy}>Activar avisos en este aparato</Btn>
      {error && <div className="error" role="alert">{error}</div>}
    </div>
  );
}
