
import { Timestamp } from 'firebase/firestore';

// Roles Globales
export type GlobalRole = 'Administrator' | 'Businessman' | 'Rancher' | 'Employee';

// Roles de Empresa (Membresía)
export type CompanyRole = 'Company_Admin' | 'Finca_Manager' | 'Third_Party_Read';

// Relaciones de Tercero
export type TerceroRelacion = 
  | 'PROPIETARIO' 
  | 'SOCIO' 
  | 'VETERINARIO' 
  | 'ADMINISTRADOR' 
  | 'MAYORDOMO' 
  | 'PROVEEDOR' 
  | 'CLIENTE' 
  | 'EMPLEADO' 
  | 'OTRO';

// Empresa (Cliente)
export interface Empresa {
  id?: string;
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
  codigo: number;
  nombre: string;
  propietario: string;
  direccion: string;
  nit: string;
  telefono: string;
  fechaInicio: string | Timestamp;
  localizacion?: string;
  empresaId: string;
  activo: boolean;
}

// Tercero
export interface Tercero {
  id?: string;
  interno: number;
  identificacion: string;
  nombres: string;
  apellidos: string;
  nombreCompleto: string;
  email?: string;
  telefono?: string;
  relacion: TerceroRelacion;
  tipo: 'PERSONA' | 'SOCIEDAD';
  empresaId: string;
  activo: boolean;
}

// Empleado (Nómina/Costos)
export interface Empleado {
  id?: string;
  interno: number;
  identificacion: string;
  nombres: string;
  apellidos: string;
  nombreCompleto: string;
  tipoContrato: 'INDEFINIDO' | 'TEMPORAL' | 'PRESTACION_SERVICIOS';
  salarioMinimo: number;
  salarioBasico: number;
  auxilioTransporte: number;
  totalIngresos: number;
  estado: 'ACTIVO' | 'INACTIVO' | 'LICENCIA';
  fechaContratacion?: string | Timestamp;
  fechaTerminacion?: string | Timestamp;
  cargo?: string;
  empresaId: string;
  fincaIdActual: string;
  activo: boolean;
}

// Usuario de Empresa (Membresía)
export interface UsuarioEmpresa {
  id?: string;
  email: string;
  nombre: string;
  rol: CompanyRole;
  terceroId?: string;
  fincasAsignadas: string[];
  permisos: {
    lectura: boolean;
    escritura: boolean;
    eliminar: boolean;
  };
  activo: boolean;
  eliminado?: boolean;
  fechaCreacion: string | Timestamp;
}
