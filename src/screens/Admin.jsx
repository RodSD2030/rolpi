import React from 'react';
import { Avatar, Btn, Dot, Field, Icon, Tag, TextInput, WhatsAppIcon, iconBtn } from '../components/ui.jsx';
import ProfileView from '../components/ProfileView.jsx';
import { CATS, STATUS_LABEL, whatsappUrl } from '../lib/data';
import { friendly, listForReview, reviewSpecialist } from '../lib/api';

// Pantalla de OLPROS: revisar, aprobar o pedir cambios a las marcas que se registran.
export default function Admin({ onBack, onLeads, onStats }) {
  const [rows, setRows] = React.useState(null);
  const [open, setOpen] = React.useState(null);
  const [note, setNote] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');

  const refresh = React.useCallback(async () => {
    try { setRows(await listForReview()); } catch (err) { setError(friendly(err)); setRows([]); }
  }, []);
  React.useEffect(() => { refresh(); }, [refresh]);

  async function decide(status) {
    setBusy(true); setError('');
    try { await reviewSpecialist(open.id, status, status === 'rejected' ? note.trim() : ''); setOpen(null); setNote(''); await refresh(); } catch (err) { setError(friendly(err)); }
    setBusy(false);
  }

  const header = (title, back) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '10px 12px 6px 8px', minHeight: 56 }}>
      <button type="button" style={iconBtn} onClick={back} aria-label="Atrás"><Icon name="ChevronLeft" size={26} /></button>
      <div style={{ font: '700 19px var(--font-display)', color: 'var(--olpros-navy)' }}>{title}</div>
    </div>
  );

  if (open) {
    return (
      <>
        {header('Revisar marca', () => { setOpen(null); setNote(''); setError(''); })}
        <div className="screen">
          <ProfileView s={open} badge={<Tag tone={open.status}>{STATUS_LABEL[open.status]}</Tag>} />
          <div className="muted">Cuenta: {open.contact_email || 'sin correo'} · Link: /r/{open.slug}</div>
          {open.whatsapp && <a href={whatsappUrl(open.whatsapp)} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, font: '700 15px var(--font-body)', color: 'var(--olpros-navy)', minHeight: 44 }}><WhatsAppIcon size={18} color="#17784a" />WhatsApp: {open.whatsapp}</a>}
          <Field label="Nota para la marca (solo si pides cambios)"><TextInput area value={note} maxLength={400} onChange={(e) => setNote(e.target.value)} placeholder="Ej. Falta el precio y al menos una foto de portafolio." /></Field>
          {error && <div className="error" role="alert">{error}</div>}
        </div>
        <div className="footer" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Btn variant="accent" icon="Check" disabled={busy || open.status === 'approved'} onClick={() => decide('approved')}>{open.status === 'approved' ? 'Ya está aprobada' : 'Aprobar'}</Btn>
          <Btn variant="outline" disabled={busy || !note.trim()} onClick={() => decide('rejected')}>{open.status === 'approved' ? 'Retirar y pedir cambios' : 'Pedir cambios'}</Btn>
        </div>
      </>
    );
  }

  const groups = [['pending', 'Por revisar'], ['rejected', 'Con cambios pedidos'], ['approved', 'Aprobadas']];
  return (
    <>
      {header('Marcas de la red', onBack)}
      <div className="screen">
        <div style={{ display: 'flex', gap: 10 }}>
          <Btn variant="outline" icon="Users" onClick={onLeads} style={{ minHeight: 48, fontSize: 15, padding: '8px 14px' }}>Clientes</Btn>
          <Btn variant="outline" icon="BarChart3" onClick={onStats} style={{ minHeight: 48, fontSize: 15, padding: '8px 14px' }}>Estadísticas</Btn>
        </div>
        {rows === null && <div className="muted" role="status">Cargando…</div>}
        {error && <div className="error" role="alert">{error}</div>}
        {rows && rows.length === 0 && !error && <div className="muted">Todavía no se registra ninguna marca.</div>}
        {rows && groups.map(([st, title]) => {
          const list = rows.filter((r) => r.status === st);
          if (!list.length) return null;
          return (
            <div key={st} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h2 className="h2" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{title} ({list.length}){st === 'pending' && <Dot n={list.length} />}</h2>
              {list.map((r) => (
                <button type="button" key={r.id} onClick={() => setOpen(r)} style={{ display: 'flex', gap: 12, alignItems: 'center', textAlign: 'left', background: '#fff', border: '1px solid var(--olpros-gray-200)', borderLeft: `8px solid ${st === 'pending' ? 'var(--st-new)' : st === 'approved' ? 'var(--st-won)' : 'var(--st-lost)'}`, borderRadius: 18, padding: 14 }}>
                  <Avatar name={r.name} size={46} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ font: '700 16px var(--font-body)', color: 'var(--olpros-navy)' }}>{r.name}</div>
                    <div style={{ font: '400 14px var(--font-body)', color: 'var(--muted)' }}>{r.specialty || CATS[r.category]}</div>
                  </div>
                  <span style={{ background: st === 'pending' ? 'var(--st-new-bg)' : st === 'approved' ? 'var(--st-won-bg)' : 'var(--st-lost-bg)', color: st === 'pending' ? 'var(--st-new)' : st === 'approved' ? 'var(--st-won)' : 'var(--st-lost)', borderRadius: 999, padding: '3px 10px', font: '800 12px var(--font-body)', flexShrink: 0 }}>{st === 'pending' ? 'Revisar' : st === 'approved' ? 'Aprobada' : 'Con cambios'}</span>
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </>
  );
}
