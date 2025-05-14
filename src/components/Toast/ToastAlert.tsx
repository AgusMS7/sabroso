import { useTheme } from '../../context/ThemeProvider';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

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

export const notify = (message: string, type: string) => {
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
    pauseOnHover: true
  };

  return (
    <ToastContainer
      {...commonProps}
      theme={isDarkMode ? "dark" : "light"}
    />
  );
};
