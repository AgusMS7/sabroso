import { useAuth0 } from '@auth0/auth0-react';
import { backend_url } from '../../../Utils/ConstUtils';

const ProtectedApiCall = () => {
  const { getAccessTokenSilently } = useAuth0();

  const callApi = async () => {
    try {
      const token = await getAccessTokenSilently({
        authorizationParams: {
          // audience: import.meta.env.VITE_AUTH0_AUDIENCE, // Comentado temporalmente para evitar errores de autorización
        },
      });

      console.log(token);
    } catch (error) {
      console.error('Error al obtener el token:', error);
    }
  };

  return (
    <div>
      <button onClick={callApi}>Llamar a API Protegida</button>
    </div>
  );
};