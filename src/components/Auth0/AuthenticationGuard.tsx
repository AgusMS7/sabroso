import { withAuthenticationRequired } from '@auth0/auth0-react';
import { Loader } from '../Loader/Loader';

type Props = {
  component: React.ComponentType<object>;
};

export const AuthenticationGuard = ({ component }: Props) => {
  // Desactivamos la protección de autenticación
  // Simplemente devolvemos el componente sin wrapping
  const Component = component;
  
  /* Código original comentado
  const Component = withAuthenticationRequired(component, {
    onRedirecting: () => (
      <Loader texto='Redireccionando' showCloseLoading={false} />
    ),
  });
  */

  return <Component />;
};
