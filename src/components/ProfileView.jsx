import React from 'react';
import { Avatar, Eyebrow, Icon } from './ui.jsx';
import { CATS, SPEC_LINKS, TESTI_KINDS, doorPrice, doorsOf } from '../lib/data';

// Así ve el cliente el perfil de una marca.
export default function ProfileView({ s, badge, door, onDoor }) {
  const doors = doorsOf(s);
  const section = (t, kids) => <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}><Eyebrow>{t}</Eyebrow>{kids}</div>;
  const links = SPEC_LINKS.filter((l) => (s.links || {})[l.k]);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        <Avatar name={s.name} size={68} />
        <div style={{ minWidth: 0 }}>
          <div style={{ font: '800 22px/1.15 var(--font-display)', color: 'var(--olpros-navy)' }}>{s.name}</div>
          <div style={{ font: '500 15px var(--font-body)', color: 'var(--muted)', marginTop: 3 }}>{s.specialty || CATS[s.category]}</div>
          {badge && <div style={{ marginTop: 8 }}>{badge}</div>}
        </div>
      </div>
      {s.about && <div style={{ font: '400 16px/1.5 var(--font-body)' }}>{s.about}</div>}
      {doors.length > 0 && section(onDoor ? '¿Qué necesitas?' : 'Cómo te puede ayudar', <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{doors.map((x, i) => {
        const on = onDoor && door === x.name;
        const inner = (<>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
            <span style={{ font: '800 17px/1.25 var(--font-display)', color: on ? '#fff' : 'var(--olpros-navy)' }}>{x.name}</span>
            {onDoor ? <span style={{ width: 24, height: 24, borderRadius: 12, flexShrink: 0, border: `2px solid ${on ? 'var(--olpros-teal)' : 'var(--olpros-gray-200)'}`, background: on ? 'var(--olpros-teal)' : '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--olpros-navy)' }}>{on && <Icon name="Check" size={14} stroke={3} />}</span>
              : i === 0 && doors.length > 1 && <span style={{ font: '700 11px var(--font-body)', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--olpros-teal-shade)', flexShrink: 0 }}>Principal</span>}
          </div>
          {x.desc && <div style={{ font: '400 15px/1.45 var(--font-body)', color: on ? '#fff' : 'var(--olpros-navy)' }}>{x.desc}</div>}
          <div style={{ font: '700 14px var(--font-body)', color: on ? 'var(--olpros-teal)' : 'var(--olpros-teal-shade)' }}>{doorPrice(x)}</div>
        </>);
        const box = { display: 'flex', flexDirection: 'column', gap: 5, textAlign: 'left', borderRadius: 16, padding: '13px 15px', border: `1.5px solid ${on ? 'var(--olpros-navy)' : 'var(--olpros-gray-200)'}`, background: on ? 'var(--olpros-navy)' : '#fff', width: '100%' };
        return onDoor ? <button type="button" key={x.name} aria-pressed={!!on} onClick={() => onDoor(x.name)} style={box}>{inner}</button> : <div key={x.name} style={box}>{inner}</div>;
      })}</div>)}
      {links.length > 0 && section('Encuéntralos en', <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{links.map((l) => (
        <div key={l.k} style={{ display: 'flex', gap: 10, alignItems: 'center', font: '500 15px var(--font-body)', color: 'var(--olpros-navy)', minWidth: 0 }}>
          <span style={{ width: 32, height: 32, borderRadius: 16, background: 'var(--olpros-gray-100)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon name={l.icon} size={16} /></span>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.links[l.k]}</span>
        </div>
      ))}</div>)}
      {s.portfolio.length > 0 && section('Portafolio', <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>{s.portfolio.map((p, i) => (
        <figure key={p} style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 5 }}>
          <img src={p} alt={(s.portfolio_notes || [])[i] || `Trabajo ${i + 1} de ${s.name}`} style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 14, background: 'var(--olpros-gray-100)' }} />
          {(s.portfolio_notes || [])[i] && <figcaption style={{ font: '500 13px/1.35 var(--font-body)', color: 'var(--olpros-navy)' }}>{s.portfolio_notes[i]}</figcaption>}
        </figure>
      ))}</div>)}
      {s.testimonials.length > 0 && section('Lo que dicen sus clientes', <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{s.testimonials.map((t, i) => (
        <div key={i} style={{ background: 'var(--olpros-gray-100)', borderRadius: 16, padding: '14px 16px' }}>
          {TESTI_KINDS[t.kind] && <div style={{ font: '700 11px var(--font-body)', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--olpros-teal-shade)', marginBottom: 6 }}>{TESTI_KINDS[t.kind]}</div>}
          <Icon name="Quote" size={18} color="var(--olpros-teal-shade)" />
          <div style={{ font: '400 15px/1.5 var(--font-body)', marginTop: 6 }}>{t.q}</div>
          <div style={{ font: '600 13px var(--font-body)', color: 'var(--muted)', marginTop: 8 }}>{t.by}</div>
        </div>
      ))}</div>)}
    </div>
  );
}
