// main.jsx - point de départ : affiche l'application dans la page
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* BrowserRouter permet d'avoir plusieurs pages avec des adresses différentes */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
