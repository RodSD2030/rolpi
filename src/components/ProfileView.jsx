import React from 'react';
import { Avatar, Eyebrow, Icon } from './ui.jsx';
import { CATS, SPEC_LINKS, priceLabel } from '../lib/data';

// Así ve el cliente el perfil de una marca.
export default function ProfileView({ s, badge }) {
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
      {s.services.length > 0 && section('Servicios', <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>{s.services.map((x) => (
        <div key={x} style={{ display: 'flex', gap: 10, alignItems: 'center', font: '400 15px var(--font-body)' }}>
          <span style={{ width: 24, height: 24, borderRadius: 12, background: 'var(--olpros-teal-pale)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--olpros-navy)', flexShrink: 0 }}><Icon name="Check" size={14} stroke={2.6} /></span>{x}
        </div>
      ))}</div>)}
      {section('Precio', <div style={{ font: '700 18px var(--font-display)', color: 'var(--olpros-navy)' }}>{priceLabel(s)}</div>)}
      {links.length > 0 && section('Encuéntralos en', <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{links.map((l) => (
        <div key={l.k} style={{ display: 'flex', gap: 10, alignItems: 'center', font: '500 15px var(--font-body)', color: 'var(--olpros-navy)', minWidth: 0 }}>
          <span style={{ width: 32, height: 32, borderRadius: 16, background: 'var(--olpros-gray-100)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon name={l.icon} size={16} /></span>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.links[l.k]}</span>
        </div>
      ))}</div>)}
      {s.portfolio.length > 0 && section('Portafolio', <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>{s.portfolio.map((p, i) => (
        <img key={p} src={p} alt={`Trabajo ${i + 1} de ${s.name}`} style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 14, background: 'var(--olpros-gray-100)' }} />
      ))}</div>)}
      {s.testimonials.length > 0 && section('Lo que dicen sus clientes', <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{s.testimonials.map((t, i) => (
        <div key={i} style={{ background: 'var(--olpros-gray-100)', borderRadius: 16, padding: '14px 16px' }}>
          <Icon name="Quote" size={18} color="var(--olpros-teal-shade)" />
          <div style={{ font: '400 15px/1.5 var(--font-body)', marginTop: 6 }}>{t.q}</div>
          <div style={{ font: '600 13px var(--font-body)', color: 'var(--muted)', marginTop: 8 }}>{t.by}</div>
        </div>
      ))}</div>)}
    </div>
  );
}
