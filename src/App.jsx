import React from 'react';
import Auth from './screens/Auth.jsx';
import Onboarding from './screens/Onboarding.jsx';
import Home, { Loading } from './screens/Home.jsx';
import Admin from './screens/Admin.jsx';
import Client from './screens/Client.jsx';
import Leads from './screens/Leads.jsx';
import Stats from './screens/Stats.jsx';
import { Btn, Dot, TopBar, iconBtn, Icon } from './components/ui.jsx';
import { Olpi } from './components/Olpi.jsx';
import { DEMO } from './lib/supabase';
import { EMPTY_DRAFT } from './lib/data';
import usePending from './lib/usePending';
import PushToggle from './components/PushToggle.jsx';
import InstallPrompt from './components/InstallPrompt.jsx';
import { getMySpecialist, getUser, isAdmin, onAuthChange, signOut } from './lib/api';

const toDraft = (s) => ({ ...EMPTY_DRAFT, ...s, price_amount: s.price_amount ? String(s.price_amount) : '' });

// Los clientes entran por /r/<marca> y no necesitan cuenta; todo lo demás es el panel de marcas.
export default function App() {
  const m = window.location.pathname.match(/^\/r\/([a-z0-9]{2,40})\/?$/);
  if (m) return <div className="shell">{DEMO && <div className="banner">Modo demo: lo que captures se guarda solo en este navegador.</div>}<Client slug={m[1]} /></div>;
  return <Panel />;
}

function Panel() {
  const [user, setUser] = React.useState(undefined);
  const [state, setState] = React.useState({ loading: true, specialist: null, admin: false });
  const [view, setView] = React.useState('home');

  React.useEffect(() => {
    getUser().then(setUser).catch(() => setUser(null));
    return onAuthChange((u) => setUser((prev) => (prev && u && prev.id === u.id ? prev : u)));
  }, []);

  React.useEffect(() => {
    if (!user) { setState({ loading: false, specialist: null, admin: false }); setView('home'); return undefined; }
    let live = true;
    setState((s) => ({ ...s, loading: true }));
    Promise.all([getMySpecialist(user), isAdmin(user)])
      .then(([specialist, admin]) => { if (live) setState({ loading: false, specialist, admin }); })
      .catch(() => { if (live) setState({ loading: false, specialist: null, admin: false, failed: true }); });
    return () => { live = false; };
  }, [user]);

  let body;
  if (user === undefined || (user && state.loading)) body = <Loading />;
  else if (!user) body = <Auth />;
  else if (state.failed) body = (
    <div className="screen" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <Olpi expression="alert" size={120} />
      <div className="h2">No pude cargar tu información</div>
      <div className="muted">Revisa tu conexión y vuelve a intentar.</div>
      <Btn onClick={() => window.location.reload()}>Reintentar</Btn>
    </div>
  );
  else if (view === 'admin' && state.admin) body = <Admin onBack={() => setView('home')} onLeads={() => setView('leads')} onStats={() => setView('stats')} />;
  else if (view === 'stats' && state.admin) body = (
    <>
      <TopBar right={<button type="button" style={iconBtn} onClick={() => setView('admin')} aria-label="Atrás"><Icon name="ChevronLeft" /></button>} />
      <div className="screen"><Stats /></div>
    </>
  );
  else if (view === 'leads' && state.admin) body = (
    <>
      <TopBar right={<button type="button" style={iconBtn} onClick={() => setView('admin')} aria-label="Atrás"><Icon name="ChevronLeft" /></button>} />
      <div className="screen"><Leads title="Clientes de la red" emptyText="Todavía no llega ningún cliente por los links." /></div>
    </>
  );
  else if (state.specialist && view === 'edit') body = (
    <Onboarding user={user} existing={state.specialist} initial={toDraft(state.specialist)} onCancel={() => setView('home')} onDone={(s) => { setState((p) => ({ ...p, specialist: s })); setView('home'); }} />
  );
  else if (state.specialist) body = <Home specialist={state.specialist} admin={state.admin} onEdit={() => setView('edit')} onAdmin={() => setView('admin')} />;
  else if (state.admin && view !== 'register') body = <AdminLanding onView={setView} />;
  else body = (
    <Onboarding user={user} initial={EMPTY_DRAFT} onCancel={state.admin ? () => setView('home') : undefined} onDone={(s) => { setState((p) => ({ ...p, specialist: s })); setView('home'); }} />
  );

  return (
    <div className="shell">
      {DEMO && <div className="banner">Modo demo: lo que captures se guarda solo en este navegador.</div>}
      {body}
    </div>
  );
}

function AdminLanding({ onView }) {
  const p = usePending({ admin: true, hasBrand: true });
  const face = p.ready && p.count > 0 ? p.mood : 'neutral';
  return (
    <>
      <TopBar right={<button type="button" style={iconBtn} onClick={signOut} aria-label="Cerrar sesión"><Icon name="LogOut" /></button>} />
      <div className="screen" style={{ justifyContent: 'center', textAlign: 'center', alignItems: 'center' }}>
        <Olpi expression={face} size={130} />
        <h1 className="h1">Panel de OLPROS</h1>
        <div className="muted">{p.ready && p.count > 0 ? p.text : 'Revisa las marcas que se registran, o registra la marca de OLPROS.'}</div>
        <InstallPrompt />
        <PushToggle />
        <Btn icon="ShieldCheck" onClick={() => onView('admin')}>Revisar marcas{p.brandsCount > 0 && <Dot n={p.brandsCount} />}</Btn>
        <Btn variant="outline" icon="Users" onClick={() => onView('leads')}>Ver clientes{p.leadsCount > 0 && <Dot n={p.leadsCount} />}</Btn>
        <Btn variant="outline" icon="BarChart3" onClick={() => onView('stats')}>Estadísticas</Btn>
        <Btn variant="outline" onClick={() => onView('register')}>Registrar mi marca</Btn>
      </div>
    </>
  );
}
