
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

// Configuración de Finca
export interface FincaConfiguracion {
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

// Registro de Nómina (Robusto)
export interface NominaRegistro {
  id?: string;
  terceroId: string;
  terceroNombre: string;
  fincaId: string;
  fincaNombre: string;
  periodo: string; // Ej: 2024-10-Q1
  salarioBasico: number;
  diasTrabajados: number;
  auxilioTransporte: number;
  deduccionSalud: number;
  deduccionPension: number;
  otrosIngresos: number;
  otrosDescuentos: number;
  devengado: number;
  netoPagar: number;
  fechaProceso: string | Timestamp;
  estado: 'BORRADOR' | 'PAGADO';
}

// Configuración Global del Sistema
export interface GlobalConfig {
  smmlv: number;
  auxTransporte: number;
  pctSalud: number;
  pctPension: number;
  limiteAuxilio: number; // Multiplo de SMMLV para calificar al auxilio
  ultimaActualizacion: string | Timestamp;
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
