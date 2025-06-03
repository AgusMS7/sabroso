import React from 'react';
import { Loader } from '../Loader/Loader';

type Props = {
  component: React.ElementType;
  roles?: string[];
};

/**
 * Este componente actualmente no verifica autenticación
 * y simplemente renderiza el componente recibido.
 * En el futuro, puede restaurarse la lógica de protección.
 */
export const AuthenticationGuard = ({ component }: Props) => {
  // Protección desactivada: simplemente renderiza el componente recibido sin verificar autenticación
  const Component = component;
  return <Component />;
};
