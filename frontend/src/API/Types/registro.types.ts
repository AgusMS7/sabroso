/**
 * Interfaces para el flujo de registro unificado
 * Consolida los procesos de registro de usuario, cliente y domicilio
 */

import { CreateUsuarioDto, UsuarioDto } from './usuario.types';
import { CreateClienteDto, ClienteDto } from './cliente.types';
import { CreateDomicilioDto, DomicilioDto } from './domicilio.types';

// Enums para el flujo de registro
export enum TipoRegistro {
  COMPLETO = 'COMPLETO',
  USUARIO_SOLO = 'USUARIO_SOLO',
  CLIENTE_EXISTENTE = 'CLIENTE_EXISTENTE'
}

export enum EstadoRegistro {
  INICIADO = 'INICIADO',
  USUARIO_CREADO = 'USUARIO_CREADO',
  CLIENTE_CREADO = 'CLIENTE_CREADO',
  DOMICILIO_CREADO = 'DOMICILIO_CREADO',
  COMPLETADO = 'COMPLETADO',
  ERROR = 'ERROR'
}

// Interfaces principales
export interface DatosRegistroCompleto {
  // Datos de usuario
  usuario: {
    auth0Id: string;
    userName: string;
    email: string;
    telefono?: string;
  };
  
  // Datos de cliente
  cliente: {
    nombre: string;
    apellido: string;
    telefono: string;
    email: string;
    fechaNacimiento?: string;
  };
  
  // Datos de domicilio (opcional)
  domicilio?: {
    calle: string;
    numero: number;
    localidad: string;
    provincia: string;
    codigoPostal?: string;
    piso?: string;
    departamento?: string;
    observaciones?: string;
    esLocal?: boolean;
    esPrincipal?: boolean;
  };
  
  // Configuraciones adicionales
  configuracion?: {
    newsletter?: boolean;
    notificaciones?: boolean;
    terminos?: boolean;
  };
}

export interface ResultadoRegistro {
  exito: boolean;
  estado: EstadoRegistro;
  usuario?: UsuarioDto;
  cliente?: ClienteDto;
  domicilio?: DomicilioDto;
  errores: string[];
  mensajes: string[];
  tiempoRegistro?: number;
}

export interface ProgresoRegistro {
  pasoActual: number;
  totalPasos: number;
  descripcionPaso: string;
  porcentaje: number;
  estado: EstadoRegistro;
}

// Interfaces para validación
export interface ValidacionRegistro {
  usuario: {
    esValido: boolean;
    errores: string[];
  };
  cliente: {
    esValido: boolean;
    errores: string[];
  };
  domicilio: {
    esValido: boolean;
    errores: string[];
  };
  general: {
    esValido: boolean;
    errores: string[];
  };
}

// Interfaces para verificación de existencia
export interface VerificacionExistencia {
  usuario: {
    existe: boolean;
    porAuth0Id?: boolean;
    porEmail?: boolean;
    usuarioExistente?: UsuarioDto;
  };
  cliente: {
    existe: boolean;
    porEmail?: boolean;
    porTelefono?: boolean;
    clienteExistente?: ClienteDto;
  };
}

// Interfaces para configuración del registro
export interface ConfiguracionRegistro {
  verificarExistenciaPrevia: boolean;
  crearDomicilioPorDefecto: boolean;
  enviarEmailBienvenida: boolean;
  activarCuentaAutomaticamente: boolean;
  asignarRolPorDefecto: string;
  validacionEstricta: boolean;
}

// Interfaces para respuestas específicas
export interface RespuestaRegistroUsuario {
  usuario: UsuarioDto;
  esNuevo: boolean;
  mensaje: string;
}

export interface RespuestaRegistroCliente {
  cliente: ClienteDto;
  esNuevo: boolean;
  mensaje: string;
  usuarioAsociado?: UsuarioDto;
}

export interface RespuestaRegistroDomicilio {
  domicilio: DomicilioDto;
  esPrincipal: boolean;
  mensaje: string;
}
