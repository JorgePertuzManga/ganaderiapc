import { Timestamp } from 'firebase/firestore';

// Empresa (Cliente)
export interface Empresa {
  id?: string;
  empresaId: string;
  razonSocial: string;
  nit: string;
  email: string;
  telefono: string;
  direccion: string;
  fechaRegistro: string | Timestamp;
  estado: 'ACTIVO' | 'SUSPENDIDO' | 'CANCELADO';
  tipoLicencia: 'BASICO' | 'PREMIUM' | 'EMPRESARIAL';
  maxFincas: number;
  fechaVencimiento: string | Timestamp;
}

// Finca
export interface Finca {
  id?: string;
  fincaId: string;
  codigo: number;
  nombre: string;
  propietario: string;
  direccion: string;
  nit: string;
  criador?: string;
  telefono: string;
  fechaInicio: string | Timestamp;
  fechaUltimaVisita?: string | Timestamp;
  fechaUltimaEntrada?: string | Timestamp;
  localizacion?: string;
  interno?: boolean;
  empresaId: string;
  activo: boolean;
}

// Configuración de Finca
export interface FincaConfiguracion {
  id?: string;
  configId: string;
  novillaEdadMeses: number;
  novillaPesoKg: number;
  machoEdadMeses: number;
  machoPesoKg: number;
  categorizarNovillaPor: 'EDAD' | 'PESO' | 'AMBOS';
  categorizarMachoPor: 'EDAD' | 'PESO' | 'AMBOS';
  precioLitroLeche: number;
  precioKgCarne: number;
  diasGestacion: number;
  iniciarOrdeño: number;
  primerOrdeño: number;
  divisorIndiceVaca: number;
}

// Tercero
export interface Tercero {
  id?: string;
  terceroId: string;
  interno: number;
  identificacion: string;
  nombres: string;
  apellidos: string;
  nombreCompleto: string;
  email?: string;
  telefono?: string;
  direccion?: string;
  ciudad?: string;
  departamento?: string;
  pais?: string;
  relacion: string;
  hierro?: string;
  rutaHierro?: string;
  tipo: 'PERSONA' | 'SOCIEDAD';
  empresaId: string;
  activo: boolean;
}

// Usuario del sistema (dentro de una empresa)
export interface UsuarioEmpresa {
  id?: string;
  usuarioId: string;
  email: string;
  nombre: string;
  rol: 'Company_Admin' | 'Finca_Manager' | 'Third_Party_Read';
  terceroId?: string;
  fincasAsignadas: string[];
  permisos: {
    lectura: boolean;
    escritura: boolean;
    eliminar: boolean;
  };
  activo: boolean;
  eliminado?: boolean; // Borrado lógico exclusivo del administrador
  fechaCreacion: string | Timestamp;
  ultimoAcceso: string | Timestamp;
}
