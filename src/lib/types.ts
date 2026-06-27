
import { Timestamp } from 'firebase/firestore';

export type GlobalRole = 'Administrator' | 'Businessman' | 'Rancher' | 'Employee';
export type CompanyRole = 'Company_Admin' | 'Finca_Manager' | 'Third_Party_Read';

export type SexoAnimal = 'MACHO' | 'HEMBRA' | 'AMBOS';
export type PropositoCategoria = 'LECHE' | 'CARNE' | 'DOBLE PROPÓSITO';
export type TipoOferta = 'VENTA' | 'SUBASTA' | 'REPRODUCCION';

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
  maxUsuarios: number;
  maxAnimales: number;
  fechaVencimiento: string | Timestamp;
}

export interface Animal {
  id?: string;
  consecutivo: number;
  numeroIdentificacion?: string;
  nombre?: string;
  fechaNacimiento: string | Timestamp;
  sexo: 'MACHO' | 'HEMBRA';
  esReproductor: boolean;
  categoriaId: string;
  categoriaNombre?: string;
  categoriaAbreviatura?: string;
  colorId: string;
  colorNombre?: string;
  hierroId?: string;
  hierroIniciales?: string;
  fechaEntrada: string | Timestamp;
  criadorId?: string;
  criadorNombre?: string;
  propietarioId: string;
  propietarioNombre?: string;
  fincaId: string;
  fincaNombre?: string;
  potreroId?: string;
  potreroNombre?: string;
  loteId?: string;
  loteNombre?: string;
  grupoId?: string;
  grupoNombre?: string;
  padreId?: string;
  madreId?: string;
  observaciones?: string;
  fotos: string[];
  enOferta: boolean;
  tipoOferta?: TipoOferta;
  activo: boolean;
  fechaRegistro: string | Timestamp;
  ultimaActualizacion: string | Timestamp;
  empresaId: string;
}

export interface AnimalOfertado {
  id?: string;
  animalId: string;
  empresaId: string;
  fincaId: string;
  consecutivo: number;
  numeroIdentificacion?: string;
  nombre?: string;
  sexo: 'MACHO' | 'HEMBRA';
  tipoOferta: TipoOferta;
  categoriaNombre: string;
  razaNombre?: string;
  pesoActual?: number;
  precioSugerido?: number;
  fotos: string[];
  fechaOferta: string | Timestamp;
  ubicacionNombre: string; // Hacienda
}

export interface ConfiguracionCategoriaEmpresa {
  id?: string;
  categoriaGlobalId: string;
  abreviatura: string;
  nombre: string;
  edadMinimaMeses: number;
  edadMaximaMeses: number;
  pesoMinimoKg: number;
  pesoMaximoKg: number;
  activoEnEmpresa: boolean;
  cambioAutomaticoEdad: boolean;
  cambioAutomaticoPeso: boolean;
  ultimaActualizacion: string | Timestamp;
}

export interface Marquilla {
  id?: string;
  terceroId: string;
  terceroNombre: string;
  iniciales: string;
  descripcion?: string;
  fotoUrl?: string;
  activo: boolean;
  empresaId: string;
  fechaCreacion: string | Timestamp;
  ultimaActualizacion?: string | Timestamp;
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
  año: number;
  mes: number;
  periodo: 'Q1' | 'Q2' | 'MES';
  estado: 'BORRADOR' | 'APROBADO' | 'PAGADO';
  salarioBasico: number;
  diasTrabajados: number;
  ingresos: {
    sueldoDevengado: number;
    auxilioTransporte: number;
    otrosIngresos: number;
  };
  deducciones: {
    saludEmpleado: number;
    pensionEmpleado: number;
    otrosDescuentos: number;
  };
  costoPatronal: {
    seguridadSocial: {
      saludPatron: number;
      pensionPatron: number;
      arl: number;
    };
    parafiscales: {
      cajaCompensacion: number;
      sena: number;
      icbf: number;
    };
    prestacionesSociales: {
      prima: number;
      cesantias: number;
      interesesCesantias: number;
      vacaciones: number;
    };
  };
  netoPagar: number;
  costoTotalEmpresa: number;
  configSnapshot?: GlobalConfig;
  fechaProceso: string | Timestamp;
  ultimaActualizacion?: string | Timestamp;
}

export type NovedadTipo = 'INCAPACIDAD' | 'LICENCIA' | 'VACACIONES' | 'HORAS_EXTRAS' | 'ANTICIPO' | 'BONIFICACION';

export interface NominaNovedad {
  id?: string;
  terceroId: string;
  terceroNombre: string;
  fincaId: string;
  fincaNombre: string;
  tipo: NovedadTipo;
  subtipo: string;
  fechaInicio: string;
  cantidad: number;
  montoCalculado: number;
  impacto: 'SUMA' | 'RESTA';
  estado: 'PENDIENTE' | 'APLICADA';
  nominaRegistroId?: string | null;
  año: number;
  mes: number;
  periodoDestino: 'Q1' | 'Q2' | 'MES';
  fechaCreacion: string | Timestamp;
}

export interface GlobalConfig {
  smmlv: number;
  auxTransporte: number;
  pctSaludEmpleado: number;
  pctPensionEmpleado: number;
  pctSaludPatron: number;
  pctPensionPatron: number;
  pctARL: number;
  pctSena: number;
  pctICBF: number;
  pctCajaCompensacion: number;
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
  empresaId: string; 
}

export interface FincaConfiguracion {
  precioLitroLeche: number;
  precioKgCarne: number;
  diasGestacion: number;
  iniciarOrdeño: number;
  primerOrdeño: number;
  divisorIndiceVaca: number;
}

export type TipoPotrero = 
  | 'LECHE' 
  | 'ENGORDE' 
  | 'PASTO DE CORTE' 
  | 'GESTACIÓN' 
  | 'VACAS SECAS' 
  | 'CRÍAS' 
  | 'PARIDAS' 
  | 'MACHOS' 
  | 'OTRO';

export type Tipografia = 
  | 'LLANO' 
  | 'COLINADO' 
  | 'ONDULADO' 
  | 'FUERTEMENTE ONDULADO' 
  | 'SUAVEMENTE ONDULADO' 
  | 'MONTAÑOSO' 
  | 'SOBACADO' 
  | 'FUERTEMENTE SOBACADO';

export type EstadoCercas = 
  | 'BUENAS' 
  | 'MALAS' 
  | 'REGULARES' 
  | 'VIEJAS' 
  | 'NUEVAS' 
  | 'NO HAY' 
  | 'EN REPARACIÓN' 
  | 'FRAUDADAS';

export interface Potrero {
  id?: string;
  codigo: number;
  nombre: string;
  tipo: TipoPotrero;
  hectareas: number;
  fechaCreacion?: string | Timestamp;
  observacion?: string;
  porcentajeForraje?: number;
  porcentajeMaleza?: number;
  tipografia: Tipografia;
  capacidadCarga?: number;
  cargaActual?: number;
  arbolesLeguminosas?: string;
  arbolesOtros?: string;
  diasEntradaAnimal?: number;
  diasDescanso?: number;
  estadoCercas?: EstadoCercas;
  empresaId: string;
  fincaId: string;
  activo: boolean;
  fechaRegistro: string | Timestamp;
  ultimaActualizacion: string | Timestamp;
}

export type ControlDe = 'LECHE' | 'CARNE';

export interface AsignacionPotrero {
  potreroId: string;
  nombre: string;
  fechaAsignacion: string | Timestamp;
  activo: boolean;
  fechaFin?: string | Timestamp;
}

export interface AsignacionLote {
  loteId: string;
  nombre: string;
  fechaAsignacion: string | Timestamp;
  activo: boolean;
}

export interface Lote {
  id?: string;
  codigo: number;
  nombre: string;
  fechaCreacion: string | Timestamp;
  controlDe: ControlDe;
  detalle?: string;
  cargaActual?: number;
  potrerosAsignados: AsignacionPotrero[];
  empresaId: string;
  fincaId: string;
  activo: boolean;
  fechaRegistro: string | Timestamp;
  ultimaActualizacion: string | Timestamp;
}

export interface Grupo {
  id?: string;
  codigo: number;
  nombre: string;
  descripcion?: string;
  fechaCreacion: string | Timestamp;
  proposito: string;
  cargaActual: number;
  lotesAsignados: AsignacionLote[];
  potrerosAsignados: AsignacionPotrero[];
  empresaId: string;
  fincaId: string;
  activo: boolean;
  fechaRegistro: string | Timestamp;
  ultimaActualizacion: string | Timestamp;
}

export interface CategoriaAnimal {
  id?: string;
  abreviatura: string;
  nombre: string;
  sexo: SexoAnimal;
  descripcion?: string;
  edadMinimaMeses?: number;
  edadMaximaMeses?: number;
  pesoMinimoKg?: number;
  pesoMaximoKg?: number;
  proposito?: PropositoCategoria;
  estadoPredeterminado?: string;
  activo: boolean;
  orden?: number;
  fechaCreacion: string | Timestamp;
  ultimaActualizacion: string | Timestamp;
  creadoPor: string;
}

export type CategoriaColor = 'CLARO' | 'OSCURO' | 'ROJIZO' | 'AMARILLO' | 'VERDE' | 'AZUL' | 'MARRON' | 'GRIS' | 'OTRO';

export interface Color {
  id?: string;
  nombre: string;
  nombreNormalizado: string;
  descripcion?: string;
  codigoHex?: string;
  categoria?: CategoriaColor;
  activo: boolean;
  esSistema: boolean;
  fechaCreacion: string | Timestamp;
  creadoPor: string;
  creadoPorEmail?: string;
  ultimaActualizacion: string | Timestamp;
}

export type CategoriaDiagnostico = 'GESTACIÓN' | 'REPRODUCTIVO' | 'SANITARIO' | 'PATOLOGÍA' | 'QUIRÚRGICO' | 'OTRO';
export type TipoDiagnostico = 'NORMAL' | 'ANORMAL' | 'PATOLOGÍA' | 'LESIÓN' | 'INFECCIÓN';
export type GravedadDiagnostico = 'BAJA' | 'MEDIA' | 'ALTA' | 'CRÍTICA';

export interface Diagnostico {
  id?: string;
  diagnosticoId?: string;
  codigoInterno?: number;
  codigo: string;
  descripcion: string;
  categoria?: CategoriaDiagnostico;
  tipo?: TipoDiagnostico;
  requiereTratamiento?: boolean;
  gravedad?: GravedadDiagnostico;
  activo: boolean;
  esSistema: boolean;
  fechaCreacion: string | Timestamp;
  creadoPor: string;
  creadoPorEmail?: string;
  ultimaActualizacion: string | Timestamp;
}

export interface Raza {
  id?: string;
  razaId?: string;
  nombre: string;
  nombreNormalizado: string;
  especie: EspecieRaza;
  proposito?: PropositoRaza;
  origen?: string;
  descripcion?: string;
  colorPredominante?: string;
  pesoPromedio?: number;
  alturaPromedio?: number;
  produccionLechePromedio?: number;
  gananciaDiariaPeso?: number;
  fertilidad?: FertilidadRaza;
  dificultadParto?: DificultadParto;
  temperamento?: TemperamentoRaza;
  activo: boolean;
  esSistema: boolean;
  fechaCreacion: string | Timestamp;
  creadoPor: string;
  creadoPorEmail?: string;
  ultimaActualizacion: string | Timestamp;
}

export type EspecieRaza = 'BOVINO' | 'OVINO' | 'PORCINO' | 'CAPRINO' | 'EQUINO' | 'AVÍCOLA' | 'OTRO';
export type PropositoRaza = 'LECHE' | 'CARNE' | 'DOBLE PROPÓSITO' | 'TRABAJO' | 'COMPAÑÍA' | 'OTRO';
export type FertilidadRaza = 'ALTA' | 'MEDIA' | 'BAJA';
export type TemperamentoRaza = 'DOCIL' | 'NORMAL' | 'AGRESIVO';
export type DificultadParto = 'BAJA' | 'MEDIA' | 'ALTA';
