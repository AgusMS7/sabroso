// Fix temporal para problemas de HMR de Vite
export const handleViteError = () => {
  // Prevenir errores de frame undefined en ErrorOverlay
  if (typeof window !== 'undefined' && window.location.search.includes('reload=')) {
    // Si hay un parámetro reload, refrescar sin él
    const url = new URL(window.location.href);
    url.searchParams.delete('reload');
    window.history.replaceState({}, '', url.toString());
  }
};

// Ejecutar fix al cargar
if (typeof window !== 'undefined') {
  handleViteError();
}
