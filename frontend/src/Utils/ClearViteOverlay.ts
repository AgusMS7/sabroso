// Limpiar overlay de Vite manualmente
export const clearViteOverlay = () => {
  try {
    // Buscar y remover el overlay de errores de Vite
    const overlay = document.querySelector('vite-error-overlay');
    if (overlay) {
      overlay.remove();
      console.log('✅ Overlay de Vite removido');
    }

    // También limpiar cualquier shadow DOM del overlay
    const shadowHosts = document.querySelectorAll('*');
    shadowHosts.forEach((host) => {
      if (host.shadowRoot) {
        const overlayInShadow = host.shadowRoot.querySelector('vite-error-overlay');
        if (overlayInShadow) {
          overlayInShadow.remove();
          console.log('✅ Overlay en shadow DOM removido');
        }
      }
    });

    // No limpiar la consola automáticamente - permite ver errores de debugging
    // if (typeof console.clear === 'function') {
    //   console.clear();
    // }
  } catch (error) {
    console.warn('Error al limpiar overlay:', error);
  }
};

// Auto-ejecutar cada 1 segundo si detecta overlay
const autoCleanInterval = setInterval(() => {
  const overlay = document.querySelector('vite-error-overlay');
  if (overlay) {
    clearViteOverlay();
  } else {
    // Si no hay overlay, parar el intervalo
    clearInterval(autoCleanInterval);
  }
}, 1000);

// Limpiar al cargar
if (typeof window !== 'undefined') {
  window.addEventListener('load', clearViteOverlay);
  document.addEventListener('DOMContentLoaded', clearViteOverlay);

  // Limpiar inmediatamente
  setTimeout(clearViteOverlay, 100);
}
