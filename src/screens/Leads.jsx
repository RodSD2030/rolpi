import React from 'react';
import { Dot, Icon, WhatsAppIcon } from '../components/ui.jsx';
import { QUESTIONS } from '../lib/data';
import { friendly, setLeadStatus } from '../lib/api';
import useLeads from '../lib/useLeads';
import { answerLabel, firstMessage, whatsappUrl } from '../lib/data';

const TABS = [['open', 'Por atender'], ['won', 'Ganados'], ['lost', 'Perdidos']];
const tabOf = (r) => ({ won: 'won', lost: 'lost', closed: 'lost' }[r.status] || 'open');
const ST = { new: ['Nuevo', 'var(--st-new)', 'var(--st-new-bg)'], contacted: ['Contactado', 'var(--st-contacted)', 'var(--st-contacted-bg)'], won: ['Ganado', 'var(--st-won)', 'var(--st-won-bg)'], lost: ['Perdido', 'var(--st-lost)', 'var(--st-lost-bg)'], closed: ['Cerrado', 'var(--st-lost)', 'var(--st-lost-bg)'] };
const when = (iso) => new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
const act = { minHeight: 46, borderRadius: 23, padding: '0 16px', font: '700 15px var(--font-body)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, flex: 1, border: '2px solid' };

// Clientes que dejaron sus datos. Cada marca ve los suyos; OLPROS ve todos.
export default function Leads({ title = 'Clientes que te escribieron', emptyText, data }) {
  const own = useLeads(!data);
  const { rows, setRows, error: loadError } = data || own;
  const [error, setError] = React.useState('');
  const [tab, setTab] = React.useState('open');
  async function mark(id, status) {
    const before = rows;
    setRows(rows.map((r) => (r.id === id ? { ...r, status } : r)));
    try { await setLeadStatus(id, status); } catch (e) { setRows(before); setError(friendly(e)); }
  }
  if (rows === null) return <div className="muted" role="status">Cargando…</div>;
  const isNew = (r) => (r.status || 'new') === 'new';
  const nNew = rows.filter(isNew).length;
  const count = (t) => rows.filter((r) => tabOf(r) === t).length;
  const shown = rows.filter((r) => tabOf(r) === tab);
  const sorted = [...shown.filter(isNew), ...shown.filter((r) => !isNew(r))]; // lo pendiente primero
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h2 className="h2" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{title}{nNew > 0 && <Dot n={nNew} />}</h2>
      {(error || loadError) && <div className="error" role="alert">{error || loadError}</div>}
      {rows.length === 0 && !error && !loadError && <div className="muted">{emptyText || 'Todavía nadie te ha escrito. Comparte tu link y aquí aparecen.'}</div>}
      {rows.length > 0 && <div style={{ display: 'flex', borderBottom: '2px solid var(--olpros-gray-200)' }} role="tablist" aria-label="Filtrar clientes">{TABS.map(([k, l]) => (
        <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} style={{ flex: 1, minHeight: 48, background: 'none', border: 'none', borderBottom: `4px solid ${tab === k ? 'var(--olpros-navy)' : 'transparent'}`, marginBottom: -2, whiteSpace: 'nowrap', font: `${tab === k ? 800 : 600} 14px var(--font-body)`, color: tab === k ? 'var(--olpros-navy)' : 'var(--muted)' }}>
          {l} <span style={{ background: k === 'open' && count(k) > 0 ? 'var(--st-new)' : k === 'won' ? 'var(--st-won-bg)' : 'var(--st-lost-bg)', color: k === 'open' && count(k) > 0 ? '#fff' : k === 'won' ? 'var(--st-won)' : 'var(--st-lost)', borderRadius: 999, padding: '1px 8px', font: '800 13px var(--font-body)' }}>{count(k)}</span>
        </button>))}</div>}
      {rows.length > 0 && shown.length === 0 && <div className="muted">{tab === 'open' ? 'No tienes clientes por atender. Buen trabajo.' : tab === 'won' ? 'Aquí aparecen los clientes que cerraste.' : 'Aquí aparecen los que no se concretaron.'}</div>}
      {sorted.map((r) => {
        const st = r.status || 'new';
        const [label, fg, bg] = ST[st] || ST.new;
        const want = r.answers && r.answers.door;
        const note = r.message && !/^Hola, Rolpi me recomendó con ustedes/.test(r.message) ? r.message : '';
        return (
        <div key={r.id} style={{ background: '#fff', border: '1px solid var(--olpros-gray-200)', borderLeft: `8px solid ${fg}`, borderRadius: 18, padding: '14px 14px 14px 12px', display: 'flex', flexDirection: 'column', gap: 10, boxShadow: st === 'new' ? '0 2px 10px rgba(179,38,30,0.12)' : 'none' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
            <span style={{ background: bg, color: fg, borderRadius: 999, padding: '3px 11px', font: '800 13px var(--font-body)' }}>{label}</span>
            <span className="muted" style={{ fontSize: 13 }}>{when(r.created_at)}</span>
          </div>
          <div style={{ font: '800 20px/1.2 var(--font-display)', color: 'var(--olpros-navy)' }}>{r.name}</div>
          {r.answers && r.answers.about && <div style={{ font: '400 15px/1.45 var(--font-body)', background: 'var(--olpros-teal-pale)', borderRadius: 12, padding: '9px 12px' }}><b>Su marca:</b> {r.answers.about}</div>}
          {(want || r.wants) && <div style={{ font: '600 15px/1.35 var(--font-body)', color: 'var(--olpros-navy)' }}>{want ? <>Quiere: <b>{want}</b></> : <>Quiere hablar con <b>{r.wants.name}</b></>}</div>}
          {note && <div style={{ font: '400 15px/1.45 var(--font-body)', background: 'var(--olpros-gray-100)', borderRadius: 12, padding: '9px 12px' }}>"{note}"</div>}
          <div style={{ display: 'flex', gap: 8 }}>
            <a href={whatsappUrl(r.phone, firstMessage(r, r.my_brand))} target="_blank" rel="noreferrer" style={{ ...act, background: '#25d366', borderColor: '#25d366', color: '#0b3d1f', textDecoration: 'none' }}><WhatsAppIcon size={20} />WhatsApp</a>
            <a href={`tel:${r.phone}`} style={{ ...act, background: '#fff', borderColor: 'var(--olpros-navy)', color: 'var(--olpros-navy)', textDecoration: 'none' }}><Icon name="Phone" size={18} />Llamar</a>
          </div>
          <div style={{ display: 'flex', gap: 8 }} role="group" aria-label="Estado del cliente">
            {st === 'new' && <button type="button" onClick={() => mark(r.id, 'contacted')} style={{ ...act, background: 'var(--st-contacted)', borderColor: 'var(--st-contacted)', color: '#fff' }}>Ya lo contacté</button>}
            {st === 'contacted' && <>
              <button type="button" onClick={() => mark(r.id, 'won')} style={{ ...act, background: 'var(--st-won)', borderColor: 'var(--st-won)', color: '#fff' }}>Ganado</button>
              <button type="button" onClick={() => mark(r.id, 'lost')} style={{ ...act, background: '#fff', borderColor: 'var(--st-lost)', color: 'var(--st-lost)' }}>Perdido</button>
            </>}
            {!['new', 'contacted'].includes(st) && <button type="button" onClick={() => mark(r.id, 'contacted')} style={{ ...act, background: '#fff', borderColor: 'var(--olpros-gray-200)', color: 'var(--muted)' }}>Reabrir</button>}
          </div>
          {st === 'contacted' && <div className="muted" style={{ fontSize: 13 }}>Cuando termines de cotizar y dar seguimiento, márcalo Ganado o Perdido.</div>}
          <details>
            <summary style={{ font: '600 14px var(--font-body)', color: 'var(--olpros-navy)', minHeight: 32 }}>Ver sus respuestas{r.email ? ' y correo' : ''}</summary>
            <ul style={{ margin: '8px 0 0', paddingLeft: 18, font: '400 14px/1.5 var(--font-body)' }}>
              {QUESTIONS.map((q) => <li key={q.key}><strong>{q.title}</strong> {answerLabel(q, r.answers || {}) || 'Sin responder'}</li>)}
            </ul>
            {r.email && <a href={`mailto:${r.email}`} style={{ display: 'inline-block', marginTop: 6, font: '600 14px var(--font-body)', color: 'var(--olpros-navy)' }}>{r.email}</a>}
            {r.referrer && <div className="muted" style={{ fontSize: 13, marginTop: 6 }}>Llegó por {r.referrer.name}</div>}
          </details>
        </div>);
      })}
    </div>
  );
}
