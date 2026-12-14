import React from 'react';
import { ArrowRight, BarChart3, AtSign, Bell, Download, Check, ChevronLeft, Clock, Facebook, Globe, ImagePlus, Instagram, MessageCircle, Phone, Send, Users, Link as LinkIcon, Linkedin, LogOut, Pencil, Plus, Quote, ShieldCheck, X } from 'lucide-react';
import { Olpi } from './Olpi.jsx';

const ICONS = { ArrowRight, BarChart3, AtSign, Bell, Download, Check, ChevronLeft, Clock, Facebook, Globe, ImagePlus, Instagram, Link: LinkIcon, MessageCircle, Phone, Send, Users, Linkedin, LogOut, Pencil, Plus, Quote, ShieldCheck, X };
export function Icon({ name, size = 22, color = 'currentColor', stroke = 2, style }) {
  const C = ICONS[name];
  if (!C) return <span style={{ display: 'inline-block', width: size, height: size, flexShrink: 0, ...style }} />;
  return <C size={size} color={color} strokeWidth={stroke} style={{ display: 'block', flexShrink: 0, ...style }} aria-hidden="true" />;
}

const NAVY = 'var(--olpros-navy)';
const MUTED = 'var(--muted)';

export function OlpiSays({ children, expression = 'explaining', size = 60, talkKey }) {
  const [talk, setTalk] = React.useState(false);
  React.useEffect(() => {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    setTalk(true);
    const t = setTimeout(() => setTalk(false), 1500);
    return () => clearTimeout(t);
  }, [talkKey]);
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
      <div style={{ flexShrink: 0, marginLeft: -4 }}><Olpi expression={expression} size={size} talking={talk} /></div>
      <div style={{ background: '#fff', border: '1px solid var(--olpros-gray-200)', borderRadius: '18px 18px 18px 4px', padding: '12px 14px', font: '400 16px/1.45 var(--font-body)', boxShadow: '0 4px 14px rgba(17,46,92,0.06)', minWidth: 0 }}>{children}</div>
    </div>
  );
}

const BTN = {
  primary: { background: NAVY, color: '#fff', borderColor: NAVY },
  accent: { background: 'var(--olpros-teal)', color: NAVY, borderColor: 'var(--olpros-teal)' },
  outline: { background: 'transparent', color: NAVY, borderColor: NAVY },
  ghost: { background: 'transparent', color: NAVY, borderColor: 'transparent' },
};
export function Btn({ variant = 'primary', children, icon, style, disabled, ...props }) {
  return (
    <button disabled={disabled} {...props} style={{ width: '100%', minHeight: 54, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '12px 24px', borderRadius: 999, border: '2px solid', font: '600 17px var(--font-body)', opacity: disabled ? 0.5 : 1, ...BTN[variant], ...style }}>
      {children}{icon && <Icon name={icon} size={20} />}
    </button>
  );
}

export function Chip({ active, onClick, children, big }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={!!active} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: big ? 46 : 40, padding: big ? '10px 15px' : '7px 14px', borderRadius: 999, border: `1.5px solid ${active ? NAVY : 'var(--olpros-gray-200)'}`, background: active ? NAVY : '#fff', color: active ? '#fff' : NAVY, font: `600 ${big ? 16 : 15}px var(--font-body)`, textAlign: 'left' }}>
      {active && <Icon name="Check" size={16} />}{children}
    </button>
  );
}

const inputBase = { height: 50, borderRadius: 14, border: '1.5px solid var(--olpros-gray-200)', padding: '0 14px', font: '400 16px var(--font-body)', color: 'var(--olpros-black)', background: '#fff', width: '100%' };
export function TextInput({ area, style, ...props }) {
  const s = { ...inputBase, ...(area ? { height: 'auto', minHeight: 96, padding: '12px 14px', lineHeight: 1.45, resize: 'none' } : {}), ...style };
  return area ? <textarea {...props} style={s} /> : <input {...props} style={s} />;
}

export function Field({ label, hint, children }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
      <span style={{ font: '700 15px var(--font-body)', color: NAVY }}>{label}</span>
      {children}
      {hint && <span style={{ font: '400 14px/1.4 var(--font-body)', color: MUTED }}>{hint}</span>}
    </label>
  );
}

export function Eyebrow({ children, style }) {
  return <div style={{ font: '700 12px var(--font-body)', letterSpacing: '0.1em', textTransform: 'uppercase', color: MUTED, ...style }}>{children}</div>;
}

const TONES = [['#112e5c', '#fff'], ['#04fdc2', '#112e5c'], ['#2b91d5', '#fff'], ['#c7fdec', '#112e5c'], ['#ffde58', '#112e5c'], ['#1c3c6a', '#fff']];
export function Avatar({ name, size = 48 }) {
  const n = (name || '?').trim();
  const [bg, fg] = TONES[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % TONES.length];
  const ini = n.split(' ').filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return <div aria-hidden="true" style={{ width: size, height: size, borderRadius: '50%', background: bg, color: fg, display: 'flex', alignItems: 'center', justifyContent: 'center', font: `700 ${Math.round(size * 0.36)}px var(--font-display)`, flexShrink: 0 }}>{ini}</div>;
}

const TAG = {
  pending: { background: 'var(--olpros-yellow)', color: NAVY },
  approved: { background: 'var(--olpros-teal)', color: NAVY },
  rejected: { background: 'var(--olpros-gray-100)', color: NAVY, border: `1.5px solid ${NAVY}` },
  pale: { background: 'var(--olpros-teal-pale)', color: NAVY },
};
export function Tag({ tone = 'pale', children }) {
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 999, font: '600 12px var(--font-body)', ...TAG[tone] }}>{children}</span>;
}

export const iconBtn = { width: 44, height: 44, borderRadius: 22, border: 'none', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', color: NAVY, flexShrink: 0, padding: 0 };

export function TopBar({ right }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px 6px 20px', minHeight: 56 }}>
      <img src="/olpros-logo.png" alt="OLPROS" style={{ height: 20 }} />
      {right}
    </div>
  );
}

// Círculo rojo con número (o solo punto) para lo que está pendiente. El rojo se reserva para esto.
export function Dot({ n, style }) {
  const base = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--danger)', color: '#fff', borderRadius: 999, flexShrink: 0, ...style };
  if (n === undefined) return <span aria-hidden="true" style={{ ...base, width: 12, height: 12 }} />;
  return <span aria-label={`${n} pendientes`} style={{ ...base, minWidth: 22, height: 22, padding: '0 6px', font: '700 13px var(--font-body)' }}>{n}</span>;
}

// Logo de WhatsApp (el glifo oficial, de un solo color).
export function WhatsAppIcon({ size = 18, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true" focusable="false">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  );
}
