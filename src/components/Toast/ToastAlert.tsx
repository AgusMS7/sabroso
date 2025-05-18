import { useTheme } from '../../context/ThemeProvider';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Estructura para almacenar mensajes recientes y evitar duplicados
interface RecentMessage {
  message: string;
  type: string;
  timestamp: number;
}

// Cache para almacenar mensajes recientes (últimos 10 segundos)
const recentMessages: RecentMessage[] = [];
const DUPLICATE_PREVENTION_TIME = 10000; // 10 segundos

// Configuración de notificaciones personalizadas
const toastConfig = {
  success: {
    autoClose: 7000, // Más tiempo para notificaciones de éxito
    style: { 
      fontSize: '1.1rem', // Texto más grande
      fontWeight: 'bold'  // Texto en negrita
    }
  },
  info: {
    autoClose: 5000
  },
  warning: {
    autoClose: 6000
  },
  error: {
    autoClose: 8000 // Más tiempo para errores
  }
};

// Función para limpiar mensajes antiguos del cache
const cleanupOldMessages = (): void => {
  const now = Date.now();
  while (
    recentMessages.length > 0 && 
    now - recentMessages[0].timestamp > DUPLICATE_PREVENTION_TIME
  ) {
    recentMessages.shift();
  }
};

// Función para verificar si un mensaje ya ha sido mostrado recientemente
const isRecentDuplicate = (message: string, type: string): boolean => {
  cleanupOldMessages();
  return recentMessages.some(
    item => item.message === message && item.type === type
  );
};

export const notify = (message: string, type: string) => {
  // Evitar mostrar mensajes duplicados en un corto periodo de tiempo
  if (isRecentDuplicate(message, type)) {
    return;
  }
  
  // Registrar este mensaje como reciente
  recentMessages.push({
    message,
    type,
    timestamp: Date.now()
  });
  
  // Mostrar notificación según el tipo
  switch (type) {
    case 'info':
      toast.info(message, toastConfig.info);
      break;
    case 'warning':
      toast.warning(message, toastConfig.warning);
      break;
    case 'error':
      toast.error(message, toastConfig.error);
      break;
    case 'success':
      toast.success(message, toastConfig.success);
      break;
    default:
      toast(message);
      break;
  }
};

export const ToastAlert = () => {
  const { isDarkMode } = useTheme();

  const commonProps = {
    position: "top-center" as const, // Cambiado a top-center para mejor visibilidad
    autoClose: 5000,
    hideProgressBar: false,
    newestOnTop: true,
    closeOnClick: true,
    rtl: false,
    pauseOnFocusLoss: true,
    draggable: true,
    pauseOnHover: true,
    limit: 3, // Limitar a mostrar solo 3 notificaciones a la vez
    style: { 
      zIndex: 9999 // Asegurar que las notificaciones estén siempre visibles
    }
  };

  return (
    <ToastContainer
      {...commonProps}
      theme={isDarkMode ? "dark" : "light"}
    />
  );
};
