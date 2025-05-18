import { Loader } from '../Loader/Loader';

type Props = {
  component: React.ComponentType<object>;
};

export const AuthenticationGuard = ({ component }: Props) => {
  // Protección desactivada: simplemente renderiza el componente recibido
  const Component = component;
  return <Component />;
};
