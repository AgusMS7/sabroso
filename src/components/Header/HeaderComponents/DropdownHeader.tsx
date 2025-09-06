import { Fragment } from 'react';
import { Menu, Transition } from '@headlessui/react';
import { ChevronDownIcon } from '@heroicons/react/20/solid';
import { Link } from 'react-router-dom';
import { DropdownProps } from '../../../Interfaces/NavigationInterfaces/NavigationInterface';
import { useUser } from '../../../context/UserProvider';
import { employeeRoles } from '../../../Utils/Constants/UserRoles';

function classNames(...classes: string[]) {
  return classes.filter(Boolean).join(' ');
}

export const DropdownHeader = ({ routes }: DropdownProps) => {
  return (
    <Menu as="div" className="relative inline-block pl-3 text-left">
      <div>
        <Menu.Button className="flex w-full items-center justify-center gap-x-1.5 rounded-md p-2 transition-all duration-300 hover:bg-sabroso-500/10 dark:hover:bg-sabroso-500/20 group">
          <span className="text-base lg:text-lg font-medium text-sabroso-500 dark:text-sabroso-400">
            Dashboard
          </span>
          <ChevronDownIcon 
            className="h-5 w-5 text-sabroso-500 dark:text-sabroso-400 transition-transform duration-300 group-hover:rotate-180" 
            aria-hidden="true" 
          />
        </Menu.Button>
      </div>

      <Transition
        as={Fragment}
        enter="transition ease-out duration-200"
        enterFrom="transform opacity-0 scale-95 -translate-y-2"
        enterTo="transform opacity-100 scale-100 translate-y-0"
        leave="transition ease-in duration-150"
        leaveFrom="transform opacity-100 scale-100 translate-y-0"
        leaveTo="transform opacity-0 scale-95 -translate-y-2"
      >
        <Menu.Items
          className="absolute right-0 z-10 mt-2 w-52 min-w-max origin-top-right rounded-lg bg-white dark:bg-neutral-800 shadow-lg ring-1 ring-black/5 dark:ring-white/5 focus:outline-none overflow-hidden"
        >
          <div className="py-1">
            {routes.map((route, index) => (
              <Menu.Item key={'Ruta' + index}>
                {({ active }) => (
                  <Link
                    to={`/employee/${route.type}/${route.route}`}
                    className={classNames(
                      active ? 'bg-neutral-100 dark:bg-neutral-700 text-sabroso-600 dark:text-sabroso-400' : 'text-neutral-700 dark:text-neutral-200',
                      'block whitespace-nowrap px-4 py-2.5 text-sm transition-all duration-200 border-l-0 hover:border-l-4 hover:border-l-sabroso-500 hover:pl-[calc(1rem-1px)]'
                    )}
                  >
                    {route.dropdown}
                  </Link>
                )}
              </Menu.Item>
            ))}
          </div>
        </Menu.Items>
      </Transition>
    </Menu>
  );
};

// Botón Dashboard que redirige directamente a /employee - Solo para empleados
export const DashboardHeaderButton = () => {
  const { userRole } = useUser();

  // Solo mostrar para roles de empleado (no para cliente)
  if (!Object.values(employeeRoles).includes(userRole)) {
    return null;
  }

  return (
    <div className="relative inline-block pl-3 text-left">
      <Link
        to={userRole === employeeRoles.DELIVERY
          ? "/employee/delivery"
          : userRole === employeeRoles.COCINERO
            ? "/cocinero"
            : userRole === employeeRoles.ADMINISTRADOR
              ? "/employee"
              : "/employee/cajero-extendido"}
        className="flex w-full items-center justify-center gap-x-1.5 rounded-md p-2 transition-all duration-300 hover:bg-sabroso-500/10 dark:hover:bg-sabroso-500/20 group text-base lg:text-lg font-medium text-sabroso-500 dark:text-sabroso-400"
      >
        Dashboard
      </Link>
    </div>
  );
};
