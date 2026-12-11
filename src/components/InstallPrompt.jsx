import React from 'react';
import { Btn, Icon } from './ui.jsx';
import { canPromptInstall, dismiss, isAndroid, isIOS, isIOSSafari, isStandalone, promptInstall, subscribe, wasDismissed } from '../lib/install';

// Recuadro que explica cómo instalar Rolpi en el celular. Solo sale en celulares donde todavía no está instalada.
export default function InstallPrompt() {
  const [, force] = React.useReducer((n) => n + 1, 0);
  const [hidden, setHidden] = React.useState(wasDismissed());
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => subscribe(force), []);

  const ios = isIOS();
  if (hidden || isStandalone() || !(ios || isAndroid())) return null;

  const box = { background: 'var(--olpros-teal-pale)', borderRadius: 18, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10, font: '400 14px/1.5 var(--font-body)', color: 'var(--olpros-navy)' };
  const step = (n, t) => <li key={n} style={{ marginBottom: 6 }}>{t}</li>;
  const close = () => { dismiss(); setHidden(true); };

  return (
    <div style={box} role="region" aria-label="Instalar Rolpi">
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
        <div><b style={{ fontSize: 16 }}>Instala Rolpi en tu celular</b><div style={{ marginTop: 2 }}>Así la abres como app y te llegan los avisos cuando tengas algo pendiente.</div></div>
        <button type="button" onClick={close} aria-label="Cerrar" style={{ background: 'none', border: 0, padding: 8, margin: -8, color: 'var(--olpros-navy)', flexShrink: 0 }}><Icon name="X" size={20} /></button>
      </div>

      {!ios && canPromptInstall() && <Btn variant="accent" icon="Download" onClick={async () => { if (await promptInstall()) setHidden(true); }}>Instalar Rolpi</Btn>}

      {(ios || !canPromptInstall()) && !open && <Btn variant="outline" onClick={() => setOpen(true)}>Ver cómo</Btn>}
      {(ios || !canPromptInstall()) && open && (
        <div>
          {ios && !isIOSSafari() && <div style={{ background: '#fff', borderRadius: 12, padding: '10px 12px', marginBottom: 10 }}><b>Primero ábrela en Safari.</b> Copia este link, pégalo en Safari y sigue desde ahí; en otros navegadores no aparece la opción de instalar.</div>}
          <ol style={{ margin: 0, paddingLeft: 20 }}>
            {ios ? [
              step(1, <>Abre Rolpi en <b>Safari</b>.</>),
              step(2, <>Toca el icono de <b>tres rayitas (≡)</b> a la izquierda de la dirección, o el botón <b>Compartir</b> (un cuadro con una flecha hacia arriba).</>),
              step(3, <>Toca <b>Compartir</b> y desliza hacia arriba hasta <b>“Añadir a pantalla de inicio”</b>. Si no la ves, toca “Ver más”.</>),
              step(4, <>Toca <b>Añadir</b> y abre Rolpi desde el icono nuevo, no desde Safari.</>),
            ] : [
              step(1, <>Abre Rolpi en <b>Chrome</b>.</>),
              step(2, <>Toca los <b>tres puntitos (⋮)</b> arriba a la derecha.</>),
              step(3, <>Toca <b>“Instalar app”</b> o <b>“Agregar a pantalla de inicio”</b>.</>),
              step(4, <>Confirma y abre Rolpi desde el icono nuevo.</>),
            ]}
          </ol>
        </div>
      )}
    </div>
  );
}
