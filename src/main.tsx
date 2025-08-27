import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.tsx';
import './index.css';
import { UserProvider } from './context/UserProvider';
import { SucursalProvider } from './context/SucursalProvider';
import { Auth0ProviderWithNavigate } from './components/Auth0/Auth0ProviderWithNavigate';
import { DevModeProvider } from './context/DevModeProvider';
import axios from 'axios';
import { configureMockAPI, initMockBackend } from './Utils/MockBackend';
import { initMercadoPago } from '@mercadopago/sdk-react';
import { initializeDevMode } from './Utils/devModeInit';

// Inicializar configuración del modo desarrollo
initializeDevMode();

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

// Configurar MercadoPago en el frontend
const mercadoPagoPublicKey = import.meta.env.VITE_MERCADOPAGO_PUBLIC_KEY;

if (mercadoPagoPublicKey) {
  console.log('🔧 Configurando MercadoPago SDK con PUBLIC_KEY...');
  initMercadoPago(mercadoPagoPublicKey);
  console.log('✅ MercadoPago SDK configurado correctamente');
} else {
  console.error('❌ VITE_MERCADOPAGO_PUBLIC_KEY no está configurado en .env');
  console.error('💡 Agrega VITE_MERCADOPAGO_PUBLIC_KEY=TEST-tu_public_key en sabroso-front/.env');
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(

  <React.StrictMode>
    <BrowserRouter>
      <DevModeProvider>
        <Auth0ProviderWithNavigate>
          <UserProvider>
            <SucursalProvider>
              <App />
            </SucursalProvider>
          </UserProvider>
        </Auth0ProviderWithNavigate>
      </DevModeProvider>
    </BrowserRouter>
  </React.StrictMode>
);
