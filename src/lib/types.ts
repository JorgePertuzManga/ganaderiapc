
import { Timestamp } from 'firebase/firestore';

export type GlobalRole = 'Administrator' | 'Businessman' | 'Rancher' | 'Employee';
export type CompanyRole = 'Company_Admin' | 'Finca_Manager' | 'Third_Party_Read';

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

export interface NominaRegistro {
  id?: string;
  terceroId: string;
  terceroNombre: string;
  fincaId: string;
  fincaNombre: string;
  periodo: string;
  salarioBasico: number;
  diasTrabajados: number;
  auxilioTransporte: number;
  deduccionSalud: number;
  deduccionPension: number;
  otrosIngresos: number;
  otrosDescuentos: number;
  devengado: number;
  netoPagar: number;
  costoTotalEmpresa: number;
  fechaProceso: string | Timestamp;
  estado: 'BORRADOR' | 'PAGADO';
  // Desglose de carga prestacional
  prestaciones: {
    prima: number;
    cesantias: number;
    interesesCesantias: number;
    vacaciones: number;
  };
  seguridadSocialEmpresa: {
    salud: number;
    pension: number;
    arl: number;
  };
  parafiscales: {
    sena: number;
    icbf: number;
    cajaCompensacion: number;
  };
}

export interface GlobalConfig {
  smmlv: number;
  auxTransporte: number;
  // Deducciones Empleado
  pctSaludEmpleado: number;
  pctPensionEmpleado: number;
  // Carga Patrón
  pctSaludPatron: number;
  pctPensionPatron: number;
  pctARL: number;
  pctSena: number;
  pctICBF: number;
  pctCajaCompensacion: number;
  // Prestaciones
  pctPrima: number;
  pctCesantias: number;
  pctInteresesCesantias: number;
  pctVacaciones: number;
  limiteAuxilio: number;
  ultimaActualizacion: string | Timestamp;
}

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
