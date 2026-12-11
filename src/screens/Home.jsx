import React from 'react';
import { Btn, Dot, Icon, OlpiSays, Tag, TopBar, iconBtn } from '../components/ui.jsx';
import { Olpi } from '../components/Olpi.jsx';
import ProfileView from '../components/ProfileView.jsx';
import { STATUS_LABEL, linkUrl } from '../lib/data';
import { signOut } from '../lib/api';
import Leads from './Leads.jsx';
import usePending from '../lib/usePending';
import PushToggle from '../components/PushToggle.jsx';
import InstallPrompt from '../components/InstallPrompt.jsx';

const MSG = {
  pending: { e: 'thinking', t: 'Ya tengo tu perfil. OLPROS lo está revisando; en cuanto lo aprueben te aparece aquí tu link.' },
  approved: { e: 'pleased', t: 'Tu marca ya está en la red. Este es tu link personal: es el mismo para todos tus clientes.' },
  rejected: { e: 'explaining', t: 'OLPROS te pide unos ajustes antes de publicar tu marca. Corrígelos y lo vuelven a revisar.' },
};

export default function Home({ specialist, admin, onEdit, onAdmin }) {
  const s = specialist;
  const m = MSG[s.status];
  const [copied, setCopied] = React.useState(false);
  const p = usePending({ admin, hasBrand: s.status === 'approved' });
  const url = linkUrl(s);
  async function copy() {
    try { await navigator.clipboard.writeText(`https://${url}`); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* el link sigue visible para copiarlo a mano */ }
  }
  return (
    <>
      <TopBar right={<div style={{ display: 'flex' }}>
        {admin && <button type="button" onClick={onAdmin} aria-label="Revisar marcas" style={{ ...iconBtn, position: 'relative' }}><Icon name="ShieldCheck" />{p.brandsCount > 0 && <Dot n={p.brandsCount} style={{ position: 'absolute', top: 2, right: 0, minWidth: 18, height: 18, fontSize: 11, padding: '0 4px' }} />}</button>}
        <button type="button" style={iconBtn} onClick={signOut} aria-label="Cerrar sesión"><Icon name="LogOut" /></button>
      </div>} />
      <div className="screen">
        <h1 className="h1">Hola, {s.name}</h1>
        {p.ready && p.count > 0
          ? <OlpiSays expression={p.mood} talkKey={p.mood + p.count}><b>{p.text}</b></OlpiSays>
          : <OlpiSays expression={m.e} talkKey={s.status}>{m.t}</OlpiSays>}
        <InstallPrompt />
        <PushToggle />

        {s.status === 'pending' && (
          <ol aria-label="Estado de tu registro" style={{ margin: 0, padding: 16, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 12, border: '1px solid var(--olpros-gray-200)', borderRadius: 20 }}>
            {[['Perfil enviado', 'Listo, ya lo tenemos.', 'done'], ['OLPROS lo revisa', 'Te avisamos cuando lo aprueben (normalmente en poco tiempo).', 'now'], ['Compartes tu link', 'Te damos un link para mandarlo a tus clientes.', 'next']].map(([t, d, st], i) => (
              <li key={t} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', opacity: st === 'next' ? 0.6 : 1 }}>
                <span style={{ width: 28, height: 28, borderRadius: 14, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: st === 'done' ? 'var(--olpros-teal)' : st === 'now' ? 'var(--olpros-navy)' : 'var(--olpros-gray-200)', color: st === 'now' ? '#fff' : 'var(--olpros-navy)', font: '800 14px var(--font-display)' }}>{st === 'done' ? <Icon name="Check" size={16} stroke={3} /> : i + 1}</span>
                <span style={{ font: '400 15px/1.4 var(--font-body)', color: 'var(--olpros-navy)' }}><b>{t}.</b> {d}</span>
              </li>
            ))}
          </ol>
        )}

        {s.status === 'approved' && (
          <div style={{ background: 'var(--olpros-navy)', borderRadius: 22, padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', color: '#fff', font: '700 16px var(--font-body)', background: 'rgba(255,255,255,0.12)', borderRadius: 14, padding: '12px 14px', minWidth: 0 }}>
              <Icon name="Link" size={18} color="var(--olpros-teal)" /><span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{url}</span>
            </div>
            <Btn variant="accent" onClick={copy}>{copied ? 'Link copiado' : 'Copiar mi link'}</Btn>
            <div style={{ color: '#fff', font: '400 14px/1.45 var(--font-body)' }}>Quien abra tu link contesta unas preguntas con Rolpi y puede escribirte. Sus datos aparecen aquí abajo.</div>
          </div>
        )}

        {s.status === 'rejected' && s.review_note && (
          <div style={{ background: 'var(--olpros-gray-100)', borderRadius: 16, padding: '14px 16px' }}>
            <div style={{ font: '600 13px var(--font-body)', color: 'var(--olpros-navy)' }}>Nota de OLPROS</div>
            <div style={{ font: '400 15px/1.5 var(--font-body)', marginTop: 4 }}>{s.review_note}</div>
          </div>
        )}

        {s.status === 'approved' && <Leads data={p.leadsState} />}

        <h2 className="h2" style={{ marginTop: 6 }}>{s.status === 'approved' ? 'Así te ven tus clientes' : 'Tu perfil'}</h2>
        <div style={{ background: 'var(--olpros-gray-100)', borderRadius: 22, padding: 18 }}>
          <ProfileView s={s} badge={<Tag tone={s.status}>{s.status === 'pending' && <Icon name="Clock" size={13} />}{STATUS_LABEL[s.status]}</Tag>} />
        </div>
        <Btn variant="outline" icon="Pencil" onClick={onEdit}>Editar mi perfil</Btn>
      </div>
    </>
  );
}

export function Loading() {
  return (
    <div className="screen" style={{ alignItems: 'center', justifyContent: 'center' }} role="status" aria-label="Cargando">
      <Olpi expression="thinking" size={120} />
    </div>
  );
}
