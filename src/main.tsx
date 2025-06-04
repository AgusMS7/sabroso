import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.tsx';
import './index.css';
import { UserProvider } from './context/UserProvider';
import { Auth0ProviderWithNavigate } from './components/Auth0/Auth0ProviderWithNavigate';
import axios from 'axios';
import { configureMockAPI, initMockBackend } from './Utils/MockBackend';

// Configurar el modo de desarrollo o producción
const isDevelopment = process.env.NODE_ENV === 'development';
// Cambiado a false para que las peticiones vayan directamente al backend real
const useMockBackend = false; 

// Inicializar backend simulado si estamos en desarrollo
if (useMockBackend) {
  console.log('🔧 Inicializando backend simulado para desarrollo...');
  initMockBackend();
  configureMockAPI(axios);
} else {
  console.log('🔌 Conectando con backend real...');
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  
  <React.StrictMode>
    <BrowserRouter>
      <Auth0ProviderWithNavigate>
        <UserProvider>
          <App />
        </UserProvider>
      </Auth0ProviderWithNavigate>
    </BrowserRouter>
  </React.StrictMode>
);
