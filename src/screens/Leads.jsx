import React from 'react';
import { Chip, Dot, Icon, Tag } from '../components/ui.jsx';
import { CATS, QUESTIONS } from '../lib/data';
import { friendly, setLeadStatus } from '../lib/api';
import useLeads from '../lib/useLeads';
import { answerLabel, whatsappUrl } from '../lib/data';

const STATUS = [['new', 'Nuevo'], ['contacted', 'Contactado'], ['won', 'Ganado'], ['lost', 'Perdido']];
const TABS = [['open', 'Por atender'], ['won', 'Ganados'], ['lost', 'Perdidos']];
const tabOf = (r) => ({ won: 'won', lost: 'lost', closed: 'lost' }[r.status] || 'open');
const when = (iso) => new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <h2 className="h2" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{title}{rows.length > 0 && ` (${rows.length})`}{nNew > 0 && <Dot n={nNew} />}</h2>
      {(error || loadError) && <div className="error" role="alert">{error || loadError}</div>}
      {rows.length === 0 && !error && !loadError && <div className="muted">{emptyText || 'Todavía nadie te ha escrito. Comparte tu link y aquí aparecen.'}</div>}
      {rows.length > 0 && <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }} role="tablist" aria-label="Filtrar clientes">{TABS.map(([k, l]) => <Chip key={k} active={tab === k} onClick={() => setTab(k)}>{l} ({count(k)})</Chip>)}</div>}
      {rows.length > 0 && shown.length === 0 && <div className="muted">{tab === 'open' ? 'No tienes clientes por atender. Buen trabajo.' : tab === 'won' ? 'Aquí aparecen los clientes que cerraste.' : 'Aquí aparecen los que no se concretaron.'}</div>}
      {sorted.map((r) => (
        <div key={r.id} style={{ background: isNew(r) ? '#fff' : r.status === 'won' ? 'var(--olpros-teal-pale)' : 'var(--olpros-gray-100)', border: '1px solid var(--olpros-gray-200)', borderLeft: isNew(r) ? '6px solid var(--danger)' : '1px solid var(--olpros-gray-200)', borderRadius: 18, padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline' }}>
            <div style={{ font: '700 17px var(--font-body)', color: 'var(--olpros-navy)', display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>{r.name}{isNew(r) && <span style={{ background: 'var(--danger)', color: '#fff', borderRadius: 999, padding: '2px 9px', font: '700 12px var(--font-body)' }}>Nuevo</span>}</div>
            <div className="muted" style={{ fontSize: 13 }}>{when(r.created_at)}</div>
          </div>
          <div className="muted" style={{ fontSize: 13 }}>
            {r.wants ? `Quiere hablar con ${r.wants.name}` : ''}{r.referrer ? `${r.wants ? ' · ' : ''}Llegó por ${r.referrer.name}` : ''}
          </div>
          {r.answers && r.answers.door && <div style={{ font: '700 14px var(--font-body)', color: 'var(--olpros-teal-shade)' }}>Le interesa: {r.answers.door}</div>}
          {r.message && <div style={{ font: '400 15px/1.45 var(--font-body)' }}>{r.message}</div>}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{(r.areas || []).map((a) => <Tag key={a}>{CATS[a] || a}</Tag>)}</div>
          <details>
            <summary style={{ font: '600 14px var(--font-body)', color: 'var(--olpros-navy)' }}>Sus respuestas</summary>
            <ul style={{ margin: '8px 0 0', paddingLeft: 18, font: '400 14px/1.5 var(--font-body)' }}>
              {QUESTIONS.map((q) => <li key={q.key}><strong>{q.title}</strong> {answerLabel(q, r.answers || {}) || 'Sin responder'}</li>)}
            </ul>
          </details>
          <div className="muted" style={{ fontSize: 13 }}>Contactado: ya hablaste con él (cotización, llamada…). Después márcalo Ganado o Perdido.</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }} role="group" aria-label="Estado del cliente">
            {STATUS.map(([k, label]) => <Chip key={k} active={(r.status || 'new') === k} onClick={() => mark(r.id, k)}>{label}</Chip>)}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <a href={whatsappUrl(r.phone)} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 14px', borderRadius: 999, background: 'var(--olpros-teal)', color: 'var(--olpros-navy)', font: '700 14px var(--font-body)', textDecoration: 'none' }}><Icon name="MessageCircle" size={16} />WhatsApp</a>
            <a href={`tel:${r.phone}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 14px', borderRadius: 999, border: '1.5px solid var(--olpros-navy)', color: 'var(--olpros-navy)', font: '700 14px var(--font-body)', textDecoration: 'none' }}><Icon name="Phone" size={16} />{r.phone}</a>
            {r.email && <a href={`mailto:${r.email}`} style={{ padding: '9px 14px', font: '600 14px var(--font-body)', color: 'var(--olpros-navy)' }}>{r.email}</a>}
          </div>
        </div>
      ))}
    </div>
  );
}
