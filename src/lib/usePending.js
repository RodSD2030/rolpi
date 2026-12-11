import React from 'react';
import { listForReview } from './api';
import { ageHours, moodFor, setBadge } from './mood';
import useLeads from './useLeads';

// Lo que está esperando a esta persona y la cara de Rolpi que le toca.
// Marca: clientes con estado "Nuevo". OLPROS (admin): además, marcas por revisar.
export default function usePending({ admin, hasBrand = true }) {
  const leadsState = useLeads(hasBrand);
  const [pendingBrands, setPendingBrands] = React.useState(null);
  React.useEffect(() => {
    if (!admin) { setPendingBrands([]); return; }
    listForReview().then((r) => setPendingBrands(r.filter((s) => s.status === 'pending'))).catch(() => setPendingBrands([]));
  }, [admin]);

  const rows = leadsState.rows;
  const ready = (rows !== null || !hasBrand) && pendingBrands !== null;
  const newLeads = (rows || []).filter((l) => (l.status || 'new') === 'new');
  const brands = pendingBrands || [];
  const hours = ageHours([...newLeads.map((l) => l.created_at), ...brands.map((b) => b.created_at)]);
  const info = moodFor(admin ? 'admin' : 'brand', { leads: newLeads.length, brands: brands.length, hours });
  const count = newLeads.length + brands.length;

  React.useEffect(() => { if (ready) setBadge(count); }, [ready, count]);
  return { ...info, count, ready, leadsState, leadsCount: newLeads.length, brandsCount: brands.length };
}
