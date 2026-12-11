import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/exo/700.css';
import '@fontsource/exo/800.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import './styles.css';
import './lib/install'; // captura el aviso de instalación de Android desde el inicio
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<App />);
