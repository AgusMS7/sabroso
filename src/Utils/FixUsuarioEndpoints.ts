/**
 * Fix temporal para corregir endpoints de usuarios
 * Este script reemplaza automáticamente las URLs incorrectas de usuarios
 */

// Mapeo de endpoints incorrectos a correctos
const endpointMapping = {
  '/v1/usuarios/auth0/': '/usuarios/auth0/',
  '/v1/usuarios/local': '/usuarios/local',
  '/v1/usuarios/': '/usuarios/',
  '/v1/usuarios': '/usuarios',
  '/users/auth0/': '/usuarios/auth0/',
  '/users/local': '/usuarios/local',
  '/users/': '/usuarios/',
  '/users': '/usuarios',
} as const;

/**
 * Interceptor para corregir URLs de usuarios automáticamente
 */
export const fixUsuarioUrl = (url: string): string => {
  let fixedUrl = url;

  // Aplicar correcciones de endpoints
  Object.entries(endpointMapping).forEach(([incorrect, correct]) => {
    if (fixedUrl.includes(incorrect)) {
      fixedUrl = fixedUrl.replace(incorrect, correct);
      console.log(`🔧 [URL Fix] ${incorrect} → ${correct}`);
    }
  });

  return fixedUrl;
};

// Interceptor global para axios (automático)
if (typeof window !== 'undefined') {
  import('axios')
    .then(({ default: axios }) => {
      // Interceptor de requests
      axios.interceptors.request.use((config: any) => {
        if (config.url) {
          const originalUrl = config.url;
          config.url = fixUsuarioUrl(config.url);

          if (originalUrl !== config.url) {
            console.log(`🔧 [Auto-fix] URL corregida: ${originalUrl} → ${config.url}`);
          }
        }
        return config;
      });

      console.log('✅ Interceptor de endpoints de usuarios activado');
    })
    .catch((err) => {
      console.warn('No se pudo cargar interceptor de axios:', err);
    });
}

export default fixUsuarioUrl;
