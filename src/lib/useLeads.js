import React from 'react';
import { friendly, listLeads } from './api';

// Carga las solicitudes de clientes una vez y deja que varias pantallas las compartan.
export default function useLeads(enabled = true) {
  const [rows, setRows] = React.useState(null);
  const [error, setError] = React.useState('');
  React.useEffect(() => {
    if (!enabled) return;
    listLeads().then(setRows).catch((e) => { setError(friendly(e)); setRows([]); });
  }, [enabled]);
  return { rows, setRows, error };
}
