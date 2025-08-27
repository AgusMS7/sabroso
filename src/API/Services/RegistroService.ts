/**
 * Servicio unificado para el proceso de registro completo
 * Coordina la creación de usuario, cliente y domicilio
 * Basado en la documentación de endpoints del backend
 */

import UsuarioService from './UsuarioService';
import ClienteService from './ClienteService';
import DomicilioService from './DomicilioService';
import { 
  DatosRegistroCompleto,
  ResultadoRegistro,
  ProgresoRegistro,
  ValidacionRegistro,
  VerificacionExistencia,
  ConfiguracionRegistro,
  EstadoRegistro,
  RespuestaRegistroUsuario,
  RespuestaRegistroCliente,
  RespuestaRegistroDomicilio
} from '../Types/registro.types';
import { CreateUsuarioDto, UsuarioDto } from '../Types/usuario.types';
import { CreateClienteDto, ClienteDto } from '../Types/cliente.types';
import { CreateDomicilioDto, DomicilioDto } from '../Types/domicilio.types';

export class RegistroService {
  private static instance: RegistroService;
  private usuarioService = UsuarioService;
  private clienteService = ClienteService;
  private domicilioService = DomicilioService;
  private configuracionPorDefecto: ConfiguracionRegistro = {
    verificarExistenciaPrevia: true,
    crearDomicilioPorDefecto: false,
    enviarEmailBienvenida: true,
    activarCuentaAutomaticamente: true,
    asignarRolPorDefecto: 'cliente',
    validacionEstricta: true
  };

  constructor() {
    // Los servicios ya están inicializados como propiedades de clase
  }

  public static getInstance(): RegistroService {
    if (!RegistroService.instance) {
      RegistroService.instance = new RegistroService();
    }
    return RegistroService.instance;
  }

  // ================================
  // REGISTRO COMPLETO
  // ================================
  /**
   * Proceso de registro completo
   */
  async registroCompleto(
    datos: DatosRegistroCompleto, 
    configuracion?: Partial<ConfiguracionRegistro>,
    token?: string
  ): Promise<ResultadoRegistro> {
    console.log('🔄 Iniciando registro completo:', datos.usuario.email);
    
    const config = { ...this.configuracionPorDefecto, ...configuracion };
    const tiempoInicio = Date.now();

    try {
      // Validar datos antes de proceder
      const validacion = this.validarDatosRegistro(datos);
      if (!validacion.general.esValido) {
        return {
          exito: false,
          estado: EstadoRegistro.ERROR,
          errores: validacion.general.errores,
          mensajes: [],
          tiempoRegistro: Date.now() - tiempoInicio
        };
      }

      const resultado = await this.ejecutarRegistroCompleto(datos, config, token);
      return {
        ...resultado,
        tiempoRegistro: Date.now() - tiempoInicio
      };
    } catch (error: any) {
      console.error('❌ Error en registro completo:', error);
      return {
        exito: false,
        estado: EstadoRegistro.ERROR,
        errores: [error.message || 'Error desconocido en el registro'],
        mensajes: [],
        tiempoRegistro: Date.now() - tiempoInicio
      };
    }
  }
  /**
   * Ejecutar el flujo completo de registro
   */
  private async ejecutarRegistroCompleto(
    datos: DatosRegistroCompleto,
    config: ConfiguracionRegistro,
    token?: string
  ): Promise<ResultadoRegistro> {
    let resultado: Partial<ResultadoRegistro> = {
      exito: false,
      estado: EstadoRegistro.INICIADO,
      errores: [],
      mensajes: ['Iniciando proceso de registro...']
    };

    try {
      // Paso 1: Verificar existencia si está configurado
      if (config.verificarExistenciaPrevia) {
        const verificacion = await this.verificarExistencia(datos, token);
        
        if (verificacion.usuario.existe) {
          resultado.mensajes!.push('Usuario existente encontrado');
          const respuestaUsuario = await this.procesarUsuarioExistente(datos, verificacion, config, token);
          resultado.usuario = respuestaUsuario.usuario;
          resultado.estado = EstadoRegistro.USUARIO_CREADO;
          resultado.mensajes!.push(respuestaUsuario.mensaje);
        } else {
          const respuestaUsuario = await this.crearNuevoUsuario(datos, config, token);
          resultado.usuario = respuestaUsuario.usuario;
          resultado.estado = EstadoRegistro.USUARIO_CREADO;
          resultado.mensajes!.push(respuestaUsuario.mensaje);
        }
      } else {
        const respuestaUsuario = await this.crearNuevoUsuario(datos, config, token);
        resultado.usuario = respuestaUsuario.usuario;
        resultado.estado = EstadoRegistro.USUARIO_CREADO;
        resultado.mensajes!.push(respuestaUsuario.mensaje);
      }

      // Paso 2: Procesar cliente
      const respuestaCliente = await this.procesarCliente(datos, resultado.usuario!, config, token);
      resultado.cliente = respuestaCliente.cliente;
      resultado.estado = EstadoRegistro.CLIENTE_CREADO;
      resultado.mensajes!.push(respuestaCliente.mensaje);

      // Paso 3: Procesar domicilio si está presente
      if (datos.domicilio) {
        const respuestaDomicilio = await this.procesarDomicilio(datos, respuestaCliente.cliente, config, token);
        resultado.domicilio = respuestaDomicilio.domicilio;
        resultado.estado = EstadoRegistro.DOMICILIO_CREADO;
        resultado.mensajes!.push(respuestaDomicilio.mensaje);
      }

      resultado.exito = true;
      resultado.estado = EstadoRegistro.COMPLETADO;
      resultado.mensajes!.push('Registro completado exitosamente');

      return resultado as ResultadoRegistro;
    } catch (error: any) {
      console.error('❌ Error durante el registro:', error);
      return {
        ...resultado,
        exito: false,
        estado: EstadoRegistro.ERROR,
        errores: [...(resultado.errores || []), error.message || 'Error durante el registro']
      } as ResultadoRegistro;
    }
  }

  // ================================
  // PROCESAMIENTO POR PASOS
  // ================================
  /**
   * Crear nuevo usuario
   */
  private async crearNuevoUsuario(
    datos: DatosRegistroCompleto,
    config: ConfiguracionRegistro,
    token?: string
  ): Promise<RespuestaRegistroUsuario> {
    console.log('👤 Creando nuevo usuario:', datos.usuario.email);    const usuarioData: CreateUsuarioDto = {
      auth0Id: datos.usuario.auth0Id,
      username: datos.usuario.userName,
      email: datos.usuario.email,
      role: config.asignarRolPorDefecto as 'cliente' | 'administrador' | 'cajero' | 'cocinero' | 'delivery'
    };

    try {
      const usuario = await this.usuarioService.createUsuario(usuarioData, token);
      return {
        usuario,
        esNuevo: true,
        mensaje: 'Usuario creado exitosamente'
      };
    } catch (error: any) {
      console.error('❌ Error creando usuario:', error);
      throw error;
    }
  }
  /**
   * Procesar usuario existente
   */  private async procesarUsuarioExistente(
    datos: DatosRegistroCompleto,
    verificacion: VerificacionExistencia,
    config: ConfiguracionRegistro,
    token?: string
  ): Promise<RespuestaRegistroUsuario> {
    console.log('👤 Procesando usuario existente');

    if (verificacion.usuario.usuarioExistente) {
      // En el futuro se podrían actualizar otros campos del usuario
      const usuario = verificacion.usuario.usuarioExistente;

      return {
        usuario,
        esNuevo: false,
        mensaje: 'Usuario existente encontrado'
      };
    } else {
      return this.crearNuevoUsuario(datos, config, token);
    }
  }
  /**
   * Procesar cliente
   */  private async procesarCliente(
    datos: DatosRegistroCompleto,
    usuario: UsuarioDto,
    _config: ConfiguracionRegistro,
    token?: string
  ): Promise<RespuestaRegistroCliente> {
    console.log('👥 Procesando cliente para usuario:', usuario.id);

    try {
      // Verificar si ya existe un cliente para este usuario
      const clienteExistente = await this.clienteService.getClienteByAuth0Id(usuario.auth0Id, token);
      
      if (clienteExistente) {
        return {
          cliente: clienteExistente,
          esNuevo: false,
          mensaje: 'Cliente existente encontrado',
          usuarioAsociado: usuario
        };
      }
    } catch (error: any) {
      // Si no se encuentra cliente (404), crear uno nuevo
      if (error.status !== 404) {
        console.error('Error al buscar cliente existente:', error);
      }
    }

    // Crear nuevo cliente
    const clienteData: CreateClienteDto = {
      nombre: datos.cliente.nombre,
      apellido: datos.cliente.apellido,
      telefono: datos.cliente.telefono,
      email: datos.cliente.email,
      fechaNacimiento: datos.cliente.fechaNacimiento,
      usuarioId: usuario.id
    };

    try {
      const nuevoCliente = await this.clienteService.createCliente(clienteData, token);
      return {
        cliente: nuevoCliente,
        esNuevo: true,
        mensaje: 'Cliente creado exitosamente',
        usuarioAsociado: usuario
      };
    } catch (error: any) {
      console.error('❌ Error creando cliente:', error);
      throw error;
    }
  }
  /**
   * Procesar domicilio
   */  private async procesarDomicilio(
    datos: DatosRegistroCompleto,
    cliente: ClienteDto,
    _config: ConfiguracionRegistro,
    token?: string
  ): Promise<RespuestaRegistroDomicilio> {
    console.log('🏠 Procesando domicilio para cliente:', cliente.id);

    if (!datos.domicilio) {
      return {
        domicilio: {} as DomicilioDto,
        esPrincipal: false,
        mensaje: 'No se proporcionaron datos de domicilio'
      };
    }    const domicilioData: CreateDomicilioDto = {
      calle: datos.domicilio.calle,
      numero: datos.domicilio.numero,
      localidad: datos.domicilio.localidad,
      codigoPostal: datos.domicilio.codigoPostal || '',
      numeroDpto: datos.domicilio.departamento ? parseInt(datos.domicilio.departamento) : undefined,
      pisoDpto: datos.domicilio.piso ? parseInt(datos.domicilio.piso) : undefined,
      clienteId: cliente.id
    };

    try {
      const nuevoDomicilio = await this.domicilioService.createDomicilio(domicilioData, token);
      return {
        domicilio: nuevoDomicilio,
        esPrincipal: datos.domicilio.esPrincipal !== false, // Calculado localmente
        mensaje: 'Domicilio creado exitosamente'
      };
    } catch (error: any) {
      console.error('❌ Error creando domicilio:', error);
      throw error;
    }
  }

  // ================================
  // VALIDACIONES
  // ================================

  /**
   * Validar datos de registro
   */
  validarDatosRegistro(datos: DatosRegistroCompleto): ValidacionRegistro {
    const validacionUsuario = this.validarDatosUsuario(datos.usuario);
    const validacionCliente = this.validarDatosCliente(datos.cliente);
    const validacionDomicilio = datos.domicilio 
      ? this.validarDatosDomicilio(datos.domicilio)
      : { esValido: true, errores: [] };

    const erroresGenerales: string[] = [];
      // Validaciones cruzadas
    if (datos.usuario.email !== datos.cliente.email) {
      erroresGenerales.push('El email del usuario y cliente debe coincidir');
    }

    // Nota: Se omite la validación de teléfono ya que UsuarioDto no tiene campo telefono

    const validacionGeneral = {
      esValido: validacionUsuario.esValido && validacionCliente.esValido && validacionDomicilio.esValido && erroresGenerales.length === 0,
      errores: [...erroresGenerales]
    };

    return {
      usuario: validacionUsuario,
      cliente: validacionCliente,
      domicilio: validacionDomicilio,
      general: validacionGeneral
    };
  }

  /**
   * Validar datos de usuario
   */
  private validarDatosUsuario(usuario: DatosRegistroCompleto['usuario']): { esValido: boolean; errores: string[] } {
    const errores: string[] = [];

    if (!usuario.auth0Id) errores.push('Auth0 ID es requerido');
    if (!usuario.userName) errores.push('Nombre de usuario es requerido');
    if (!usuario.email) errores.push('Email del usuario es requerido');
    
    if (usuario.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(usuario.email)) {
      errores.push('Email del usuario no es válido');
    }

    return { esValido: errores.length === 0, errores };
  }

  /**
   * Validar datos de cliente
   */
  private validarDatosCliente(cliente: DatosRegistroCompleto['cliente']): { esValido: boolean; errores: string[] } {
    const errores: string[] = [];

    if (!cliente.nombre) errores.push('Nombre del cliente es requerido');
    if (!cliente.apellido) errores.push('Apellido del cliente es requerido');
    if (!cliente.telefono) errores.push('Teléfono del cliente es requerido');
    if (!cliente.email) errores.push('Email del cliente es requerido');

    if (cliente.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cliente.email)) {
      errores.push('Email del cliente no es válido');
    }

    if (cliente.telefono && !/^\+?[\d\s\-\(\)]+$/.test(cliente.telefono)) {
      errores.push('Teléfono del cliente no es válido');
    }

    return { esValido: errores.length === 0, errores };
  }

  /**
   * Validar datos de domicilio
   */
  private validarDatosDomicilio(domicilio: NonNullable<DatosRegistroCompleto['domicilio']>): { esValido: boolean; errores: string[] } {
    const errores: string[] = [];

    if (!domicilio.calle) errores.push('Calle es requerida');
    if (!domicilio.numero) errores.push('Número es requerido');
    if (!domicilio.localidad) errores.push('Localidad es requerida');
    if (!domicilio.provincia) errores.push('Provincia es requerida');

    if (domicilio.numero && domicilio.numero <= 0) {
      errores.push('Número debe ser mayor a 0');
    }

    return { esValido: errores.length === 0, errores };
  }

  // ================================
  // VERIFICACIONES DE EXISTENCIA
  // ================================
  /**
   * Verificar existencia de usuario y cliente
   */  async verificarExistencia(datos: DatosRegistroCompleto, token?: string): Promise<VerificacionExistencia> {
    console.log('🔍 Verificando existencia previa:', datos.usuario.email);

    try {
      // Verificar usuario solo por Auth0 ID ya que getUsuarioByEmail no existe
      const [usuarioPorAuth0Id] = await Promise.allSettled([
        this.usuarioService.getUsuarioByAuth0Id(datos.usuario.auth0Id, token)
      ]);

      // No verificamos cliente por email ya que getClienteByEmail no existe
      // En su lugar, verificaremos por auth0Id si es necesario

      const verificacionUsuario = {
        existe: usuarioPorAuth0Id.status === 'fulfilled',
        porAuth0Id: usuarioPorAuth0Id.status === 'fulfilled',
        porEmail: false, // No podemos verificar por email
        usuarioExistente: usuarioPorAuth0Id.status === 'fulfilled' ? usuarioPorAuth0Id.value : undefined
      };

      const verificacionCliente = {
        existe: false, // No podemos verificar por email
        porEmail: false,
        clienteExistente: undefined
      };

      return {
        usuario: verificacionUsuario,
        cliente: verificacionCliente
      };
    } catch (error: any) {
      console.error('❌ Error verificando existencia:', error);
      return {
        usuario: { existe: false, porAuth0Id: false, porEmail: false, usuarioExistente: undefined },
        cliente: { existe: false, porEmail: false, clienteExistente: undefined }
      };
    }
  }

  // ================================
  // UTILIDADES
  // ================================

  /**
   * Obtener progreso del registro
   */
  obtenerProgreso(estado: EstadoRegistro): ProgresoRegistro {
    const pasos = {
      [EstadoRegistro.INICIADO]: { paso: 1, descripcion: 'Iniciando registro...' },
      [EstadoRegistro.USUARIO_CREADO]: { paso: 2, descripcion: 'Usuario creado' },
      [EstadoRegistro.CLIENTE_CREADO]: { paso: 3, descripcion: 'Cliente creado' },
      [EstadoRegistro.DOMICILIO_CREADO]: { paso: 4, descripcion: 'Domicilio creado' },
      [EstadoRegistro.COMPLETADO]: { paso: 5, descripcion: 'Registro completado' },
      [EstadoRegistro.ERROR]: { paso: 0, descripcion: 'Error en el registro' }
    };

    const totalPasos = 5;
    const pasoInfo = pasos[estado] || pasos[EstadoRegistro.ERROR];

    return {
      pasoActual: pasoInfo.paso,
      totalPasos,
      descripcionPaso: pasoInfo.descripcion,
      porcentaje: Math.round((pasoInfo.paso / totalPasos) * 100),
      estado
    };
  }

  /**
   * Limpiar datos sensibles del resultado
   */
  limpiarResultado(resultado: ResultadoRegistro): ResultadoRegistro {
    const resultadoLimpio = { ...resultado };
    
    // Remover información sensible si es necesario
    if (resultadoLimpio.usuario) {
      // No mostrar información sensible en logs
      delete (resultadoLimpio.usuario as any).password;
    }

    return resultadoLimpio;
  }

  /**
   * Generar resumen del registro
   */
  generarResumen(resultado: ResultadoRegistro): string {
    const partes: string[] = [];
    
    if (resultado.usuario) {
      partes.push(`Usuario: ${resultado.usuario.email}`);
    }
    
    if (resultado.cliente) {
      partes.push(`Cliente: ${resultado.cliente.nombre} ${resultado.cliente.apellido}`);
    }
    
    if (resultado.domicilio) {
      partes.push(`Domicilio: ${resultado.domicilio.calle} ${resultado.domicilio.numero}`);
    }

    const tiempo = resultado.tiempoRegistro ? `en ${resultado.tiempoRegistro}ms` : '';
    
    return `Registro ${resultado.exito ? 'exitoso' : 'fallido'} ${tiempo}: ${partes.join(', ')}`;
  }

  /**
   * Configurar servicio con nuevas opciones
   */
  configurar(configuracion: Partial<ConfiguracionRegistro>): void {
    this.configuracionPorDefecto = { ...this.configuracionPorDefecto, ...configuracion };
    console.log('⚙️ Configuración del registro actualizada:', this.configuracionPorDefecto);
  }

  /**
   * Obtener configuración actual
   */
  obtenerConfiguracion(): ConfiguracionRegistro {
    return { ...this.configuracionPorDefecto };
  }
}

// Exportar instancia singleton
export const registroService = new RegistroService();
export default registroService;
