import { UsuarioService, ClienteService, RegistroService } from './index';
import { UsuarioDto as Usuario, CreateUsuarioDto, UpdateUsuarioDto } from '../Types/usuario.types';
import { ClienteDto as Cliente, CreateClienteDto } from '../Types/cliente.types';
import { DatosRegistroCompleto } from '../Types/registro.types';

export interface Auth0User {
  sub: string;
  email: string;
  email_verified: boolean;
  name?: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
  nickname?: string;
  updated_at?: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: Auth0User | null;
  token: string | null;
  usuario: Usuario | null;
  cliente: Cliente | null;
  error: string | null;
}

export interface LoginResult {
  needsRegistration: boolean;
  usuario?: Usuario;
  cliente?: Cliente;
  isNewUser: boolean;
}

class AuthenticationService {
  private static instance: AuthenticationService;

  private constructor() {}

  public static getInstance(): AuthenticationService {
    if (!AuthenticationService.instance) {
      AuthenticationService.instance = new AuthenticationService();
    }
    return AuthenticationService.instance;
  }

  /**
   * Procesa el login del usuario después de la autenticación con Auth0
   */
  async processLogin(auth0User: Auth0User, token: string): Promise<LoginResult> {
    try {
      console.log('[AuthService] Procesando login para:', auth0User.email);

      // 1. Verificar si el usuario ya existe en nuestra base de datos
      const usuarioExiste = await UsuarioService.verificarExistencia(
        auth0User.email,
        auth0User.sub
      );

      if (usuarioExiste) {
        console.log('[AuthService] Usuario existente encontrado');

        // 2. Obtener datos completos del usuario
        const usuario = await this.obtenerUsuarioPorAuth0Id(auth0User.sub, token);

        if (usuario) {
          // 3. Obtener datos del cliente asociado
          let cliente: Cliente | null = null;
          try {
            cliente = await ClienteService.buscarPorAuth0Id(auth0User.sub, token);
          } catch (error) {
            console.log('[AuthService] Cliente no encontrado, se creará posteriormente');
          }

          return {
            needsRegistration: !cliente,
            usuario,
            cliente: cliente || undefined,
            isNewUser: false,
          };
        }
      }

      console.log('[AuthService] Usuario nuevo, necesita registro completo');
      return {
        needsRegistration: true,
        isNewUser: true,
      };
    } catch (error) {
      console.error('[AuthService] Error en processLogin:', error);
      throw new Error('Error al procesar el login del usuario');
    }
  }

  /**
   * Registra un nuevo usuario completo (Usuario + Cliente + Domicilio)
   */
  async registrarUsuarioCompleto(
    auth0User: Auth0User,
    datosCliente: Partial<CreateClienteDto>,
    datosDomicilio: any,
    token: string
  ): Promise<{ usuario: Usuario; cliente: Cliente; domicilio: any }> {
    try {
      console.log('[AuthService] Iniciando registro completo para:', auth0User.email);

      const usuarioData: CreateUsuarioDto = {
        auth0Id: auth0User.sub,
        email: auth0User.email,
        username: auth0User.nickname || auth0User.email.split('@')[0],
        role: 'cliente',
      };

      const datos: DatosRegistroCompleto = {
        usuario: {
          auth0Id: usuarioData.auth0Id,
          userName: usuarioData.username,
          email: usuarioData.email,
          telefono: datosCliente.telefono,
        },
        cliente: {
          nombre: datosCliente.nombre || auth0User.given_name || '',
          apellido: datosCliente.apellido || auth0User.family_name || '',
          telefono: datosCliente.telefono || '',
          email: auth0User.email,
          fechaNacimiento:
            datosCliente.fechaNacimiento instanceof Date
              ? datosCliente.fechaNacimiento.toISOString()
              : datosCliente.fechaNacimiento,
        },
        domicilio: datosDomicilio,
      };

      // Usar el servicio de registro unificado
      const resultado = await RegistroService.registroCompleto(datos, undefined, token);

      if (!resultado.usuario || !resultado.cliente) {
        throw new Error('El registro no devolvió usuario y cliente');
      }

      console.log('[AuthService] Registro completo exitoso');
      return {
        usuario: resultado.usuario,
        cliente: resultado.cliente,
        domicilio: resultado.domicilio,
      };
    } catch (error) {
      console.error('[AuthService] Error en registro completo:', error);
      throw new Error('Error al registrar el usuario');
    }
  }

  /**
   * Completa el registro de un usuario existente que solo tiene datos básicos
   */
  async completarRegistro(
    usuario: Usuario,
    datosCliente: Partial<CreateClienteDto>,
    datosDomicilio: any,
    token: string
  ): Promise<{ cliente: Cliente; domicilio: any }> {
    try {
      console.log('[AuthService] Completando registro para usuario:', usuario.id);

      // Crear el cliente
      const clienteData: CreateClienteDto = {
        nombre: datosCliente.nombre || '',
        apellido: datosCliente.apellido || '',
        telefono: datosCliente.telefono || '',
        email: datosCliente.email || usuario.email,
        fechaNacimiento: datosCliente.fechaNacimiento,
        usuarioId: usuario.id,
        domicilioId: datosCliente.domicilioId,
      };

      const cliente = await ClienteService.createCliente(clienteData, token);

      // Crear el domicilio asociado al cliente
      const domicilio = await this.crearDomicilioParaCliente(cliente.id, datosDomicilio, token);

      console.log('[AuthService] Registro completado exitosamente');
      return { cliente, domicilio };
    } catch (error) {
      console.error('[AuthService] Error al completar registro:', error);
      throw new Error('Error al completar el registro del usuario');
    }
  }

  /**
   * Obtiene un usuario por su Auth0 ID
   */
  private async obtenerUsuarioPorAuth0Id(auth0Id: string, token: string): Promise<Usuario | null> {
    try {
      // Primero intentamos buscar por auth0Id
      const usuarios = await UsuarioService.getUsuarios(undefined, token);
      const usuario = usuarios.find((u: Usuario) => u.auth0Id === auth0Id);

      if (usuario) {
        return usuario;
      }

      return null;
    } catch (error) {
      console.error('[AuthService] Error al obtener usuario por Auth0 ID:', error);
      return null;
    }
  }

  /**
   * Crea un domicilio para un cliente
   */
  private async crearDomicilioParaCliente(
    clienteId: string,
    datosDomicilio: any,
    token: string
  ): Promise<any> {
    try {
      // Usar el servicio de domicilio para crear
      const domicilio = await import('./DomicilioService').then((module) =>
        module.default.createDomicilio(
          {
            ...datosDomicilio,
            clienteId,
          },
          token
        )
      );

      return domicilio;
    } catch (error) {
      console.error('[AuthService] Error al crear domicilio:', error);
      throw error;
    }
  }

  /**
   * Actualiza los datos del usuario desde Auth0
   */
  async sincronizarDatosAuth0(
    auth0User: Auth0User,
    usuarioId: string,
    token: string
  ): Promise<Usuario> {
    try {
      console.log('[AuthService] Sincronizando datos de Auth0 para usuario:', usuarioId);

      const datosActualizados: UpdateUsuarioDto = {
        email: auth0User.email,
        username: auth0User.nickname || auth0User.name,
      };

      const usuarioActualizado = await UsuarioService.updateUsuario(usuarioId, datosActualizados, token);
      console.log('[AuthService] Datos sincronizados correctamente');

      return usuarioActualizado;
    } catch (error) {
      console.error('[AuthService] Error al sincronizar datos de Auth0:', error);
      throw error;
    }
  }

  /**
   * Verifica si un usuario necesita completar su perfil
   */
  async verificarPerfilCompleto(
    usuario: Usuario,
    token: string
  ): Promise<{
    perfilCompleto: boolean;
    cliente: Cliente | null;
    tienesDomicilio: boolean;
  }> {
    try {
      let cliente: Cliente | null = null;
      let tienesDomicilio = false;

      // Verificar si tiene cliente asociado
      try {
        if (usuario.auth0Id) {
          cliente = await ClienteService.buscarPorAuth0Id(usuario.auth0Id, token);
        }
      } catch (error) {
        console.log('[AuthService] Cliente no encontrado');
      }

      // Si tiene cliente, verificar si tiene domicilio
      if (cliente) {
        try {
          const domicilios = await import('./DomicilioService').then((module) =>
            module.default.getDomiciliosByClienteId(cliente!.id, token)
          );
          tienesDomicilio = domicilios && domicilios.length > 0;
        } catch (error) {
          console.log('[AuthService] Domicilios no encontrados');
        }
      }

      const perfilCompleto = Boolean(cliente && tienesDomicilio);

      return {
        perfilCompleto,
        cliente,
        tienesDomicilio,
      };
    } catch (error) {
      console.error('[AuthService] Error al verificar perfil completo:', error);
      return {
        perfilCompleto: false,
        cliente: null,
        tienesDomicilio: false,
      };
    }
  }

  /**
   * Maneja el cierre de sesión
   */
  async logout(): Promise<void> {
    try {
      console.log('[AuthService] Cerrando sesión');
      // Aquí se pueden limpiar datos locales, cache, etc.
      // La limpieza del token de Auth0 se maneja en el cliente Auth0
    } catch (error) {
      console.error('[AuthService] Error al cerrar sesión:', error);
    }
  }

  /**
   * Obtiene el perfil completo del usuario autenticado
   */
  async obtenerPerfilCompleto(
    auth0User: Auth0User,
    token: string
  ): Promise<{
    usuario: Usuario | null;
    cliente: Cliente | null;
    domicilios: any[];
  }> {
    try {
      const usuario = await this.obtenerUsuarioPorAuth0Id(auth0User.sub, token);
      let cliente: Cliente | null = null;
      let domicilios: any[] = [];

      if (usuario) {
        try {
          cliente = await ClienteService.buscarPorAuth0Id(auth0User.sub, token);

          if (cliente) {
            domicilios = await import('./DomicilioService').then((module) =>
              module.default.getDomiciliosByClienteId(cliente!.id, token)
            );
          }
        } catch (error) {
          console.log('[AuthService] Error al obtener datos del cliente');
        }
      }

      return { usuario, cliente, domicilios };
    } catch (error) {
      console.error('[AuthService] Error al obtener perfil completo:', error);
      return { usuario: null, cliente: null, domicilios: [] };
    }
  }
}

export default AuthenticationService.getInstance();
