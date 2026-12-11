import React from 'react';
import { friendly, getStats } from '../lib/api';

const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '—');
const PERIODS = [[7, '7 días'], [30, '30 días'], [90, '90 días']];

// Solo para administradores: cuánta gente abre el link, empieza y termina el diagnóstico, y cuántos dejan sus datos.
export default function Stats() {
  const [days, setDays] = React.useState(30);
  const [rows, setRows] = React.useState(null);
  const [error, setError] = React.useState('');
  React.useEffect(() => {
    setRows(null); setError('');
    getStats(days).then(setRows).catch((e) => { setError(friendly(e)); setRows([]); });
  }, [days]);
  const sum = (k) => (rows || []).reduce((a, r) => a + Number(r[k] || 0), 0);
  const tot = { opens: sum('opens'), starts: sum('starts'), dones: sum('dones'), leads: sum('leads') };
  const cell = { padding: '10px 4px', textAlign: 'right', font: '600 14px var(--font-body)' };
  const head = { ...cell, font: '700 10px var(--font-body)', letterSpacing: '0.02em', textTransform: 'uppercase', color: 'var(--muted)' };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <h1 className="h1">Estadísticas</h1>
      <div style={{ display: 'flex', gap: 6 }} role="group" aria-label="Periodo">
        {PERIODS.map(([d, l]) => (
          <button type="button" key={d} onClick={() => setDays(d)} aria-pressed={days === d}
            style={{ minHeight: 40, padding: '7px 14px', borderRadius: 999, font: '600 14px var(--font-body)', border: `1.5px solid ${days === d ? 'var(--olpros-navy)' : 'var(--olpros-gray-200)'}`, background: days === d ? 'var(--olpros-navy)' : '#fff', color: days === d ? '#fff' : 'var(--olpros-navy)' }}>{l}</button>
        ))}
      </div>
      {error && <div className="error" role="alert">{error}</div>}
      {rows === null && <div className="muted" role="status">Cargando…</div>}
      {rows && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {[['Abrieron el link', tot.opens], ['Empezaron', tot.starts], ['Terminaron', tot.dones], ['Dejaron sus datos', tot.leads]].map(([l, n]) => (
              <div key={l} style={{ background: 'var(--olpros-gray-100)', borderRadius: 16, padding: '12px 14px' }}>
                <div style={{ font: '800 28px/1.1 var(--font-display)', color: 'var(--olpros-navy)' }}>{n}</div>
                <div className="muted" style={{ fontSize: 13 }}>{l}</div>
              </div>
            ))}
          </div>
          <div className="muted" style={{ fontSize: 14 }}>De cada 100 que abren el link, {tot.opens ? Math.round((tot.dones / tot.opens) * 100) : 0} terminan el diagnóstico y {tot.opens ? Math.round((tot.leads / tot.opens) * 100) : 0} dejan sus datos.</div>
          {rows.length === 0 ? <div className="muted">Todavía no hay visitas en este periodo.</div> : (
            <div style={{ overflowX: 'auto', border: '1px solid var(--olpros-gray-200)', borderRadius: 16 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 0 }}>
                <thead><tr><th style={{ ...head, textAlign: 'left', paddingLeft: 12 }}>Link</th><th style={head}>Abren</th><th style={head}>Inician</th><th style={head}>Terminan</th><th style={head}>Datos</th><th style={head}>%</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.slug || 'directo'} style={{ borderTop: '1px solid var(--olpros-gray-200)' }}>
                      <td style={{ ...cell, textAlign: 'left', paddingLeft: 12, color: 'var(--olpros-navy)', wordBreak: 'break-all', font: '600 13px var(--font-body)' }}>{r.slug ? `/r/${r.slug}` : 'Sin marca'}</td>
                      <td style={cell}>{r.opens}</td><td style={cell}>{r.starts}</td><td style={cell}>{r.dones}</td><td style={cell}>{r.leads}</td>
                      <td style={{ ...cell, color: 'var(--muted)' }}>{pct(Number(r.leads), Number(r.opens))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="muted" style={{ fontSize: 12 }}>"%" es cuántos de los que abren el link terminan dejando sus datos. Cuenta personas distintas, no visitas repetidas.</div>
        </>
      )}
    </div>
  );
}
