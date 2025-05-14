import { ABMRoutes } from '../../Interfaces/NavigationInterfaces/Routes';
import { useUser } from '../../context/UserProvider';
import { ImageLink } from '../../components/ImageLink/ImageLink';
import {
  ABMRoles,
  employeeRoles,
  facturaRoles,
  pedidoRoles,
} from '../../Utils/Constants/UserRoles';

export const EmployeeMain = () => {
  const { userRole } = useUser();

  return (
    <div className="bg-neutral-100 pt-3 pb-10 dark:bg-neutral-800">
      <div className="mx-auto max-w-screen-2xl px-4 md:px-8">
        <h1 className="mb-4 text-center text-2xl font-bold text-neutral-800 dark:text-neutral-100">
          Panel de Administrador
        </h1>
        <div className="relative grid gap-6 sm:grid-cols-2">
          {/* Mostrar todas las secciones de ABM independientemente del rol */}
          {ABMRoutes.map((route) => (
            <ImageLink
              key={route.name}
              dropdown={route.dropdown}
              imagen={route.imagen}
              name={route.name}
              type={route.type}
              route={route.route}
            />
          ))}
          
          {/* Mostrar opción de Pedidos */}
          <ImageLink
            key={'pedidoItem'}
            dropdown={'Pedidos'}
            imagen={'/pedido.jpg'}
            name={'Pedidos'}
            type={'Planilla'}
            route={'Pedidos'}
          />
          
          {/* Mostrar opción de Facturas */}
          <ImageLink
            key={'facturaItem'}
            dropdown={'Facturas'}
            imagen={'/facturas.jpg'}
            name={'Facturas'}
            type={'Planilla'}
            route={'Facturas'}
          />
          
          {/* Mostrar opción de Ranking de Productos */}
          <ImageLink
            key={'ranking'}
            dropdown={'Ranking Productos'}
            imagen={'/ranking.jpg'}
            name={'Ranking Productos'}
            type={'Ranking'}
            route={'Productos'}
          />
        </div>
      </div>
    </div>
  );
};
