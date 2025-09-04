import { Dashboard } from '../../components/Dashboard/Dashboard';
import { useUser } from '../../context/UserProvider';
import { employeeRoles } from '../../Utils/Constants/UserRoles';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export const EmployeeMain = () => {
  const { userRole } = useUser();
  const navigate = useNavigate();

  useEffect(() => {
    console.log('🔍 [EmployeeMain] Verificando acceso:', {
      userRole,
      employeeRolesValues: Object.values(employeeRoles),
      isEmployeeRole: Object.values(employeeRoles).includes(userRole),
      shouldRedirect: !Object.values(employeeRoles).includes(userRole)
    });

    // Si es cliente, redirigir al inicio
    if (!Object.values(employeeRoles).includes(userRole)) {
      console.log('🔍 [EmployeeMain] Redirigiendo a inicio - usuario no es empleado');
      navigate('/', { replace: true });
    } else {
      console.log('🔍 [EmployeeMain] Usuario autorizado para dashboard');
      // Si es delivery, redirigir a su dashboard específico
      if (userRole === employeeRoles.DELIVERY) {
        navigate('/employee/delivery', { replace: true });
      }
    }
  }, [userRole, navigate]);

  // Si no es empleado, no renderizar nada (mientras redirige)
  if (!Object.values(employeeRoles).includes(userRole)) {
    return null;
  }

  return (
    <div className="bg-dark-primary pt-8 pb-20 min-h-screen">
      <Dashboard />
    </div>
  );
};
