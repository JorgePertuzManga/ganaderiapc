
"use client";

import { useState, useMemo, useEffect } from "react";
import { useFirestore, useCollection, useDoc, useUser } from "@/firebase";
import { NominaRegistro, Tercero, Finca, GlobalConfig, UsuarioEmpresa, NominaNovedad } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { collection, addDoc, serverTimestamp, doc, updateDoc, deleteDoc, query, where, getDocs, limit, writeBatch } from "firebase/firestore";
import { DataTableFilterBar } from "@/components/DataTableFilterBar";
import { DataTablePagination } from "@/components/DataTablePagination";
import { 
  Calculator, 
  Briefcase, 
  ShieldCheck, 
  Edit, 
  Trash2, 
  Calendar, 
  DollarSign, 
  BadgeCheck, 
  User,
  TrendingUp,
  ShieldAlert,
  Loader2,
  AlertCircle
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { AccessDeniedState } from "@/components/AccessDeniedState";

export default function LiquidationPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const { data: profile } = useDoc(user ? `users/${user.uid}` : null);
  
  const [empresaId, setEmpresaId] = useState<string | null>(null);
  const [assignedFincaIds, setAssignedFincaIds] = useState<string[]>([]);
  const [loadingContext, setLoadingContext] = useState(true);

  useEffect(() => {
    async function findLinkedEmpresa() {
      if (!user?.email || !db || !profile) {
        if (!user || (user && profile === null)) setLoadingContext(false);
        return;
      }
      try {
        const email = user.email.toLowerCase().trim();
        const q = query(collection(db, "vinculaciones"), where("email", "==", email), where("activo", "==", true));
        const snap = await getDocs(q);
        
        if (!snap.empty) {
          const vData = snap.docs[0].data() as UsuarioEmpresa;
          setEmpresaId(vData.empresaId);
          setAssignedFincaIds(vData.fincasAsignadas || []);
        } else if (profile?.role === 'Administrator') {
          const companiesSnap = await getDocs(query(collection(db, "empresas"), limit(1)));
          if (!companiesSnap.empty) {
            setEmpresaId(companiesSnap.docs[0].id);
            setAssignedFincaIds([]);
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingContext(false);
      }
    }
    findLinkedEmpresa();
  }, [user, db, profile]);
  
  const { data: nominaRaw, loading: loadingNomina } = useCollection(empresaId ? `empresas/${empresaId}/nomina` : null);
  const { data: tercerosRaw } = useCollection(empresaId ? `empresas/${empresaId}/terceros` : null);
  const { data: fincasRaw } = useCollection(empresaId ? `empresas/${empresaId}/fincas` : null);
  const { data: globalConfigRaw } = useDoc('configuracion/global');

  const globalConfig = globalConfigRaw as GlobalConfig;
  const isGlobalAdmin = profile?.role === 'Administrator';

  const formatCurrency = (value: number) => {
    return value.toLocaleString('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };
  
  const nomina = useMemo(() => {
    return ((nominaRaw as NominaRegistro[]) || []).filter(n => {
      if (isGlobalAdmin && assignedFincaIds.length === 0) return true;
      return assignedFincaIds.includes(n.fincaId);
    }).sort((a, b) => {
      const yearDiff = (b.año || 0) - (a.año || 0);
      if (yearDiff !== 0) return yearDiff;
      return (b.mes || 0) - (a.mes || 0);
    });
  }, [nominaRaw, isGlobalAdmin, assignedFincaIds]);

  const terceros = useMemo(() => {
    return ((tercerosRaw as Tercero[]) || []).filter(t => {
      if (!t.activo) return false;
      if (isGlobalAdmin && assignedFincaIds.length === 0) return true;
      // Para nómina, a menudo los terceros están vinculados a la finca, pero aquí listamos todos los de la empresa
      // que estén bajo la jurisdicción del usuario (todas las fincas de la empresa para Company_Admin o específicas para Finca_Manager)
      return true; 
    });
  }, [tercerosRaw, isGlobalAdmin, assignedFincaIds]);

  const fincas = useMemo(() => {
    return ((fincasRaw as Finca[]) || []).filter(f => {
      if (!f.activo) return false;
      if (isGlobalAdmin && assignedFincaIds.length === 0) return true;
      return assignedFincaIds.includes(f.id!);
    });
  }, [fincasRaw, isGlobalAdmin, assignedFincaIds]);

  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState("ALL");
  const [monthFilter, setMonthFilter] = useState("ALL");
  const [periodoTypeFilter, setPeriodoTypeFilter] = useState("ALL");
  
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  
  const [isNominaOpen, setIsNominaOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<NominaRegistro | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    terceroId: "",
    fincaId: "",
    salario: 0,
    dias: 15,
    otrosIngresos: 0,
    otrosDescuentos: 0,
    año: new Date().getFullYear(),
    mes: new Date().getMonth() + 1,
    periodo: "Q1" as 'Q1' | 'Q2' | 'MES',
    estado: "BORRADOR" as 'BORRADOR' | 'APROBADO' | 'PAGADO'
  });

  const [pendingNovedades, setPendingNovedades] = useState<NominaNovedad[]>([]);

  useEffect(() => {
    async function fetchNovedades() {
      if (!empresaId || !formData.terceroId || !formData.año || !formData.mes || isEditOpen) return;
      
      try {
        const q = query(
          collection(db, `empresas/${empresaId}/novedades`),
          where("terceroId", "==", formData.terceroId),
          where("año", "==", formData.año),
          where("mes", "==", formData.mes),
          where("periodoDestino", "==", formData.periodo),
          where("estado", "==", "PENDIENTE")
        );
        const snap = await getDocs(q);
        const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as NominaNovedad));
        setPendingNovedades(data);

        let extraIngresos = 0;
        let extraDescuentos = 0;
        let diasReduccion = 0;

        data.forEach(n => {
          if (n.impacto === 'SUMA') extraIngresos += n.montoCalculado;
          if (n.impacto === 'RESTA') extraDescuentos += n.montoCalculado;
          if (n.tipo === 'INCAPACIDAD' || n.tipo === 'VACACIONES' || n.tipo === 'LICENCIA') {
            diasReduccion += n.cantidad;
          }
        });

        const maxDias = formData.periodo === 'MES' ? 30 : 15;
        setFormData(prev => ({
          ...prev,
          dias: Math.max(0, maxDias - diasReduccion),
          otrosIngresos: extraIngresos,
          otrosDescuentos: extraDescuentos
        }));

      } catch (e) {
        console.error("Error cargando novedades:", e);
      }
    }
    fetchNovedades();
  }, [empresaId, formData.terceroId, formData.año, formData.mes, formData.periodo, db, isEditOpen]);

  useEffect(() => {
    if (globalConfig && isNominaOpen && !isEditOpen) {
      setFormData(prev => ({ 
        ...prev, 
        salario: globalConfig.smmlv || 1300000,
        año: new Date().getFullYear(),
        mes: new Date().getMonth() + 1
      }));
    }
  }, [globalConfig, isNominaOpen, isEditOpen]);

  useEffect(() => {
    if (isEditOpen && selectedRecord) {
      setFormData({
        terceroId: selectedRecord.terceroId,
        fincaId: selectedRecord.fincaId,
        salario: selectedRecord.salarioBasico,
        dias: selectedRecord.diasTrabajados,
        otrosIngresos: selectedRecord.ingresos?.otrosIngresos || 0,
        otrosDescuentos: selectedRecord.deducciones?.otrosDescuentos || 0,
        año: selectedRecord.año || new Date().getFullYear(),
        mes: selectedRecord.mes || (new Date().getMonth() + 1),
        periodo: selectedRecord.periodo,
        estado: selectedRecord.estado
      });
      setPendingNovedades([]);
    }
  }, [isEditOpen, selectedRecord]);

  const calculated = useMemo(() => {
    const config = globalConfig || { 
      smmlv: 1300000, auxTransporte: 162000, 
      pctSaludEmpleado: 4, pctPensionEmpleado: 4, 
      pctSaludPatron: 8.5, pctPensionPatron: 12, 
      pctARL: 0.522, pctSena: 2, pctICBF: 3, pctCajaCompensacion: 4,
      pctPrima: 8.33, pctCesantias: 8.33, pctInteresesCesantias: 1, pctVacaciones: 4.17,
      limiteAuxilio: 2 
    };

    const basicoProporcional = (formData.salario / 30) * formData.dias;
    const tieneAuxilio = formData.salario <= (config.smmlv * config.limiteAuxilio);
    const auxTransProporcional = tieneAuxilio ? (config.auxTransporte / 30) * formData.dias : 0;
    
    const saludEmp = basicoProporcional * (config.pctSaludEmpleado / 100);
    const pensionEmp = basicoProporcional * (config.pctPensionEmpleado / 100);
    const devengado = basicoProporcional + auxTransProporcional + Number(formData.otrosIngresos);
    const neto = devengado - saludEmp - pensionEmp - Number(formData.otrosDescuentos);

    const basePrestaciones = basicoProporcional + auxTransProporcional;
    const prima = basePrestaciones * (config.pctPrima / 100);
    const cesantias = basePrestaciones * (config.pctCesantias / 100);
    const intCesantias = cesantias * (config.pctInteresesCesantias / 100);
    const vacaciones = basicoProporcional * (config.pctVacaciones / 100);

    const saludPatron = basicoProporcional * (config.pctSaludPatron / 100);
    const pensionPatron = basicoProporcional * (config.pctPensionPatron / 100);
    const arl = basicoProporcional * (config.pctARL / 100);

    const ccf = basicoProporcional * (config.pctCajaCompensacion / 100);
    const sena = basicoProporcional * (config.pctSena / 100);
    const icbf = basicoProporcional * (config.pctICBF / 100);

    const costoCarga = prima + cesantias + intCesantias + vacaciones + saludPatron + pensionPatron + arl + ccf + sena + icbf;
    const costoTotal = devengado + costoCarga;

    return { 
      basicoProporcional, auxTransProporcional, saludEmp, pensionEmp, devengado, neto, 
      costoTotal,
      prestaciones: { prima, cesantias, intCesantias, vacaciones },
      seguridadSocial: { saludPatron, pensionPatron, arl },
      parafiscales: { ccf, sena, icbf }
    };
  }, [formData, globalConfig]);

  const filteredNomina = useMemo(() => {
    return nomina.filter(n => {
      const matchesSearch = n.terceroNombre?.toLowerCase().includes(search.toLowerCase());
      const matchesYear = yearFilter === "ALL" || n.año?.toString() === yearFilter;
      const matchesMonth = monthFilter === "ALL" || n.mes?.toString() === monthFilter;
      const matchesPeriodo = periodoTypeFilter === "ALL" || n.periodo === periodoTypeFilter;
      return matchesSearch && matchesYear && matchesMonth && matchesPeriodo;
    });
  }, [nomina, search, yearFilter, monthFilter, periodoTypeFilter]);

  const paginatedNomina = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredNomina.slice(start, start + pageSize);
  }, [filteredNomina, currentPage, pageSize]);

  const availableYears = useMemo(() => {
    const yearsSet = new Set<string>();
    nomina.forEach(n => {
      if (n.año) yearsSet.add(n.año.toString());
    });
    const years = Array.from(yearsSet);
    if (years.length === 0) years.push(new Date().getFullYear().toString());
    return years.sort((a, b) => b.localeCompare(a));
  }, [nomina]);

  const handleSave = async (isEdit: boolean) => {
    if (!empresaId) return;
    setSaving(true);
    try {
      const selectedTercero = terceros.find(t => t.id === formData.terceroId);
      const selectedFinca = fincas.find(f => f.id === formData.fincaId);
      
      const payload: Omit<NominaRegistro, 'id'> = {
        terceroId: formData.terceroId,
        terceroNombre: selectedTercero?.nombreCompleto || "N/A",
        fincaId: formData.fincaId,
        fincaNombre: selectedFinca?.nombre || "N/A",
        año: formData.año,
        mes: formData.mes,
        periodo: formData.periodo,
        estado: formData.estado,
        salarioBasico: Number(formData.salario),
        diasTrabajados: Number(formData.dias),
        ingresos: {
          sueldoDevengado: calculated.basicoProporcional,
          auxilioTransporte: calculated.auxTransProporcional,
          otrosIngresos: Number(formData.otrosIngresos)
        },
        deducciones: {
          saludEmpleado: calculated.saludEmp,
          pensionEmpleado: calculated.pensionEmp,
          otrosDescuentos: Number(formData.otrosDescuentos)
        },
        costoPatronal: {
          seguridadSocial: {
            saludPatron: calculated.seguridadSocial.saludPatron,
            pensionPatron: calculated.seguridadSocial.pensionPatron,
            arl: calculated.seguridadSocial.arl
          },
          parafiscales: {
            cajaCompensacion: calculated.parafiscales.ccf,
            sena: calculated.parafiscales.sena,
            icbf: calculated.parafiscales.icbf
          },
          prestacionesSociales: {
            prima: calculated.prestaciones.prima,
            cesantias: calculated.prestaciones.cesantias,
            interesesCesantias: calculated.prestaciones.intCesantias,
            vacaciones: calculated.prestaciones.vacaciones
          }
        },
        netoPagar: calculated.neto,
        costoTotalEmpresa: calculated.costoTotal,
        configSnapshot: globalConfig || null,
        fechaProceso: isEdit ? selectedRecord?.fechaProceso || serverTimestamp() : serverTimestamp(),
        ultimaActualizacion: serverTimestamp()
      };

      let registroId = selectedRecord?.id || "";

      if (isEdit && selectedRecord?.id) {
        await updateDoc(doc(db, `empresas/${empresaId}/nomina`, selectedRecord.id), payload);
      } else {
        const docRef = await addDoc(collection(db, `empresas/${empresaId}/nomina`), payload);
        registroId = docRef.id;
      }

      if (!isEdit && pendingNovedades.length > 0) {
        const batch = writeBatch(db);
        pendingNovedades.forEach(n => {
          if (n.id) {
            batch.update(doc(db, `empresas/${empresaId}/novedades`, n.id), {
              estado: 'APLICADA',
              nominaRegistroId: registroId
            });
          }
        });
        await batch.commit();
      }

      toast({ title: isEdit ? "Registro Actualizado" : "Nómina Registrada Exitosamente" });
      setIsNominaOpen(false);
      setIsEditOpen(false);
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!selectedRecord?.id || !empresaId) return;
    setSaving(true);
    try {
      await deleteDoc(doc(db, `empresas/${empresaId}/nomina`, selectedRecord.id));
      toast({ title: "Registro Eliminado" });
      setIsDeleteAlertOpen(false);
    } catch (e) {
      toast({ variant: "destructive", title: "Error al eliminar" });
    } finally { setSaving(false); }
  };

  const getSubmitButtonText = () => {
    if (saving) return "Procesando...";
    const prefix = isEditOpen ? "Actualizar y " : "Confirmar y ";
    switch (formData.estado) {
      case 'BORRADOR': return isEditOpen ? "Actualizar Borrador" : "Guardar como Borrador";
      case 'APROBADO': return prefix + "Aprobar";
      case 'PAGADO': return prefix + "Conciliar Pago";
      default: return prefix + "Liquidar";
    }
  };

  const meses = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

  if (loadingContext) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
        <p className="text-muted-foreground font-bold uppercase tracking-widest text-xs">Validando credenciales corporativas...</p>
      </div>
    );
  }

  if (!empresaId) {
    return (
      <AccessDeniedState 
        title="Acceso Denegado a Liquidación"
        description="No tienes una empresa vinculada. Solo los Gerentes asociados pueden gestionar pagos de nómina."
        userEmail={user?.email}
        icon={ShieldAlert}
        actionHref="/dashboard/admin/empresas"
        actionLabel="Consultar Mis Empresas"
      />
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Liquidación Periódica</h1>
          <p className="text-muted-foreground">Gestión financiera de colillas de pago y costos operativos.</p>
        </div>
        <Button onClick={() => { setIsNominaOpen(true); setPendingNovedades([]); }} className="bg-primary hover:bg-secondary text-white font-bold gap-2 h-11 px-6 rounded-xl shadow-md w-full md:w-auto">
          <Calculator className="w-4 h-4" /> Nueva Liquidación
        </Button>
      </div>

      <Card className="border-none shadow-sm overflow-hidden bg-white">
        <DataTableFilterBar 
          searchValue={search} 
          onSearchChange={setSearch} 
          placeholder="Buscar colaborador..."
          onClear={() => { 
            setSearch(""); 
            setYearFilter("ALL"); 
            setMonthFilter("ALL"); 
            setPeriodoTypeFilter("ALL");
          }}
        >
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 w-full lg:w-auto">
            <Select value={yearFilter} onValueChange={setYearFilter}>
              <SelectTrigger className="w-full sm:w-[90px] h-9 text-[10px] font-black uppercase bg-white"><SelectValue placeholder="Año" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Años</SelectItem>
                {availableYears.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={monthFilter} onValueChange={setMonthFilter}>
              <SelectTrigger className="w-full sm:w-[110px] h-9 text-[10px] font-black uppercase bg-white"><SelectValue placeholder="Mes" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Meses</SelectItem>
                {meses.map((m, i) => <SelectItem key={i} value={(i+1).toString()}>{m}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={periodoTypeFilter} onValueChange={setPeriodoTypeFilter}>
              <SelectTrigger className="w-full sm:w-[120px] h-9 text-[10px] font-black uppercase bg-white"><SelectValue placeholder="Periodo" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todo</SelectItem>
                <SelectItem value="Q1">Quincena 1</SelectItem>
                <SelectItem value="Q2">Quincena 2</SelectItem>
                <SelectItem value="MES">Mes</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </DataTableFilterBar>

        {/* VISTA DESKTOP: TABLA */}
        <div className="hidden md:block">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead className="text-[10px] uppercase font-black py-4">Periodo / Estado</TableHead>
                <TableHead className="text-[10px] uppercase font-black">Colaborador</TableHead>
                <TableHead className="text-right text-[10px] uppercase font-black">Neto a Pagar</TableHead>
                <TableHead className="text-right text-[10px] uppercase font-black">Costo Empresa</TableHead>
                <TableHead className="w-24 text-center text-[10px] uppercase font-black">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedNomina.map(n => (
                <TableRow key={n.id} className="group hover:bg-muted/10 transition-colors">
                  <TableCell className="py-5">
                    <div className="flex flex-col gap-1.5">
                      <span className="font-data font-bold text-primary text-sm flex items-center gap-1.5">
                        <Calendar className="w-3 h-3 opacity-40" />
                        {(n.año || '')}-{(n.mes || '')}-{n.periodo}
                      </span>
                      <Badge variant="outline" className={cn(
                        "text-[9px] w-fit font-black tracking-widest px-2 h-5", 
                        n.estado === 'PAGADO' ? 'text-secondary border-secondary/20 bg-secondary/5' : 
                        n.estado === 'APROBADO' ? 'text-primary border-primary/20 bg-primary/5' :
                        'text-accent border-accent/20 bg-accent/5'
                      )}>
                        {n.estado}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="bg-muted/50 p-2 rounded-lg"><User className="w-4 h-4 text-muted-foreground" /></div>
                      <div className="flex flex-col">
                        <span className="font-bold text-sm text-foreground">{n.terceroNombre}</span>
                        <span className="text-[10px] text-muted-foreground uppercase font-medium tracking-tight">{n.fincaNombre}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-data font-bold text-secondary text-sm">{formatCurrency(n.netoPagar || 0)}</TableCell>
                  <TableCell className="text-right font-data font-bold text-primary text-sm">{formatCurrency(n.costoTotalEmpresa || 0)}</TableCell>
                  <TableCell>
                    <div className="flex justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-white hover:shadow-sm" onClick={() => { setSelectedRecord(n); setIsEditOpen(true); }}><Edit className="w-3.5 h-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/5" onClick={() => { setSelectedRecord(n); setIsDeleteAlertOpen(true); }}><Trash2 className="w-3.5 h-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* VISTA MOBILE: CARDS */}
        <div className="grid grid-cols-1 gap-4 md:hidden p-4 bg-muted/5">
          {paginatedNomina.map(n => (
            <Card key={n.id} className="border shadow-none overflow-hidden bg-white">
              <CardContent className="p-4 space-y-4">
                <div className="flex justify-between items-start">
                  <div className="flex flex-col gap-1">
                    <span className="font-data font-bold text-primary text-sm flex items-center gap-1.5">
                      <Calendar className="w-3 h-3 text-accent" />
                      {(n.año || '')}-{(n.mes || '')}-{n.periodo}
                    </span>
                    <Badge variant="outline" className={cn(
                      "text-[9px] w-fit font-black tracking-widest uppercase h-5", 
                      n.estado === 'PAGADO' ? 'text-secondary border-secondary/20 bg-secondary/5' : 
                      n.estado === 'APROBADO' ? 'text-primary border-primary/20 bg-primary/5' :
                      'text-accent border-accent/20 bg-accent/5'
                    )}>
                      {n.estado}
                    </Badge>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-9 w-9 bg-muted/20" onClick={() => { setSelectedRecord(n); setIsEditOpen(true); }}><Edit className="w-4 h-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive bg-destructive/5" onClick={() => { setSelectedRecord(n); setIsDeleteAlertOpen(true); }}><Trash2 className="w-4 h-4" /></Button>
                  </div>
                </div>

                <div className="flex items-center gap-3 py-3 border-y border-dashed">
                  <div className="bg-muted p-2 rounded-lg"><User className="w-4 h-4 text-muted-foreground" /></div>
                  <div className="flex flex-col">
                    <span className="font-bold text-sm text-primary">{n.terceroNombre}</span>
                    <span className="text-[10px] text-muted-foreground uppercase font-black tracking-widest">{n.fincaNombre}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-[9px] uppercase font-bold text-muted-foreground">Neto a Pagar</p>
                    <p className="text-base font-data font-bold text-secondary leading-none">{formatCurrency(n.netoPagar || 0)}</p>
                  </div>
                  <div className="space-y-1 text-right">
                    <p className="text-[9px] uppercase font-bold text-muted-foreground">Costo Empresa</p>
                    <p className="text-base font-data font-bold text-primary leading-none">{formatCurrency(n.costoTotalEmpresa || 0)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {paginatedNomina.length === 0 && !loadingNomina && (
          <div className="h-40 flex flex-col items-center justify-center text-center p-8 text-muted-foreground italic">
            <AlertCircle className="w-12 h-12 mb-4 opacity-10" />
            No se encontraron registros de nómina.
          </div>
        )}

        <DataTablePagination 
          totalItems={filteredNomina.length} 
          pageSize={pageSize} 
          onPageSizeChange={setPageSize} 
          currentPage={currentPage} 
          onPageChange={setCurrentPage} 
          label="registros"
        />
      </Card>

      {/* DIALOGO DE REGISTRO / EDICION */}
      <Dialog open={isNominaOpen || isEditOpen} onOpenChange={(v) => { if(!v) { setIsNominaOpen(false); setIsEditOpen(false); } }}>
        <DialogContent className="sm:max-w-[850px] max-h-[95vh] overflow-y-auto">
          <form onSubmit={(e) => { e.preventDefault(); handleSave(isEditOpen); }}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-2xl font-headline">
                <Calculator className="w-6 h-6 text-secondary" />
                {isEditOpen ? 'Ajustar Liquidación' : 'Nueva Liquidación de Nómina'}
              </DialogTitle>
              <DialogDescription>Cálculos financieros automáticos con snapshot legal preventivo.</DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 py-6">
              <div className="lg:col-span-7 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-tighter">Colaborador (Tercero)</Label>
                    <Select value={formData.terceroId} onValueChange={(v) => setFormData({...formData, terceroId: v})} required disabled={isEditOpen}>
                      <SelectTrigger className="h-11"><SelectValue placeholder="Seleccione persona..." /></SelectTrigger>
                      <SelectContent className="max-h-64">{terceros.map(t => <SelectItem value={t.id!} key={t.id}>{t.nombreCompleto} ({t.relacion})</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-tighter">Hacienda / Finca</Label>
                    <Select value={formData.fincaId} onValueChange={(v) => setFormData({...formData, fincaId: v})} required>
                      <SelectTrigger className="h-11"><SelectValue placeholder="Seleccione finca..." /></SelectTrigger>
                      <SelectContent>{fincas.map(f => <SelectItem value={f.id!} key={f.id}>{f.nombre}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 bg-muted/20 p-4 rounded-xl border border-dashed border-primary/20">
                  <div className="space-y-1"><Label className="text-[10px] font-bold">Año</Label><Input type="number" className="h-9 font-data" value={formData.año} onChange={e => setFormData({...formData, año: Number(e.target.value)})} /></div>
                  <div className="space-y-1"><Label className="text-[10px] font-bold">Mes</Label><Input type="number" className="h-9 font-data" min="1" max="12" value={formData.mes} onChange={e => setFormData({...formData, mes: Number(e.target.value)})} /></div>
                  <div className="space-y-1">
                    <Label className="text-[10px] font-bold">Periodo</Label>
                    <Select value={formData.periodo} onValueChange={(v: any) => setFormData({...formData, periodo: v})}>
                      <SelectTrigger className="h-9 font-bold"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="Q1">Q1 (1-15)</SelectItem><SelectItem value="Q2">Q2 (16-30)</SelectItem><SelectItem value="MES">Mes</SelectItem></SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-primary">Salario Base (Mes)</Label>
                    <div className="relative"><DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><Input type="number" className="pl-9 h-11 font-data font-bold text-lg" value={formData.salario} onChange={e => setFormData({...formData, salario: Number(e.target.value)})} /></div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-primary">Días Laborados</Label>
                    <Input type="number" className="h-11 font-data font-bold text-lg" max="30" value={formData.dias} onChange={e => setFormData({...formData, dias: Number(e.target.value)})} /></div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Otros Ingresos</Label>
                    <Input type="number" className={cn("h-10", pendingNovedades.some(n => n.impacto === 'SUMA') && "border-secondary bg-secondary/5")} value={formData.otrosIngresos} onChange={e => setFormData({...formData, otrosIngresos: Number(e.target.value)})} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Otros Descuentos</Label>
                    <Input type="number" className={cn("h-10", pendingNovedades.some(n => n.impacto === 'RESTA') && "border-destructive bg-destructive/5")} value={formData.otrosDescuentos} onChange={e => setFormData({...formData, otrosDescuentos: Number(e.target.value)})} />
                  </div>
                </div>

                {pendingNovedades.length > 0 && (
                  <div className="p-3 bg-secondary/10 rounded-xl border border-secondary/20 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[11px] font-bold text-secondary uppercase leading-none mb-1">Novedades Detectadas</p>
                      <p className="text-[10px] text-muted-foreground italic">Se han importado {pendingNovedades.length} incidencias para este periodo. Los valores se ajustaron automáticamente.</p>
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-accent">Estado de Liquidación</Label>
                  <Select value={formData.estado} onValueChange={(v: any) => setFormData({...formData, estado: v})}>
                    <SelectTrigger className="h-10 font-bold"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="BORRADOR">Borrador</SelectItem><SelectItem value="APROBADO">Aprobado</SelectItem><SelectItem value="PAGADO">Pagado (Conciliado)</SelectItem></SelectContent>
                  </Select>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="bg-secondary p-5 rounded-2xl text-white shadow-lg relative overflow-hidden">
                  <DollarSign className="absolute -bottom-4 -right-4 w-24 h-24 opacity-10" />
                  <p className="text-[10px] uppercase font-black text-white/70 mb-1 tracking-widest">Neto a Pagar</p>
                  <p className="text-4xl font-data font-bold">{formatCurrency(calculated.neto)}</p>
                </div>
                <div className="bg-primary p-5 rounded-2xl text-white shadow-lg relative overflow-hidden">
                  <TrendingUp className="absolute -bottom-4 -right-4 w-24 h-24 opacity-10" />
                  <p className="text-[10px] uppercase font-black text-white/70 mb-1 tracking-widest">Costo Total Empresa</p>
                  <p className="text-4xl font-data font-bold">{formatCurrency(calculated.costoTotal)}</p>
                </div>

                <Accordion type="single" collapsible className="w-full space-y-2">
                  <AccordionItem value="prestaciones" className="border rounded-xl bg-white px-4">
                    <AccordionTrigger className="text-[11px] uppercase font-black text-primary hover:no-underline py-3">
                      <div className="flex items-center gap-2"><Briefcase className="w-4 h-4 text-accent" /> Prestaciones</div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-2 pb-4 text-xs font-medium pt-3">
                      <div className="flex justify-between items-center"><span className="text-muted-foreground">Prima:</span><span className="font-bold text-primary">{formatCurrency(calculated.prestaciones.prima)}</span></div>
                      <div className="flex justify-between items-center"><span className="text-muted-foreground">Cesantías:</span><span className="font-bold text-primary">{formatCurrency(calculated.prestaciones.cesantias)}</span></div>
                      <div className="flex justify-between items-center"><span className="text-muted-foreground">Vacaciones:</span><span className="font-bold text-primary">{formatCurrency(calculated.prestaciones.vacaciones)}</span></div>
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="seguridad" className="border rounded-xl bg-white px-4">
                    <AccordionTrigger className="text-[11px] uppercase font-black text-primary hover:no-underline py-3">
                      <div className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-secondary" /> Seg. Social & Parafiscales</div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-2 pb-4 text-xs font-medium pt-3">
                      <div className="flex justify-between items-center"><span className="text-muted-foreground">Pensión Patrón:</span><span className="font-bold text-primary">{formatCurrency(calculated.seguridadSocial.pensionPatron)}</span></div>
                      <div className="flex justify-between items-center"><span className="text-muted-foreground">Salud Patrón:</span><span className="font-bold text-primary">{formatCurrency(calculated.seguridadSocial.saludPatron)}</span></div>
                      <div className="flex justify-between items-center border-t border-dashed pt-2 mt-2 text-secondary font-black"><span className="uppercase">Total Parafiscales:</span><span>{formatCurrency(calculated.parafiscales.ccf + calculated.parafiscales.sena + calculated.parafiscales.icbf)}</span></div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
                
                {globalConfig && (
                  <div className="bg-muted/50 p-3 rounded-xl border border-primary/10 flex items-center gap-3">
                    <BadgeCheck className="w-5 h-5 text-secondary" />
                    <div>
                      <p className="text-[10px] font-black uppercase text-primary leading-none mb-1">Snapshot Legal Activo</p>
                      <p className="text-[9px] text-muted-foreground leading-tight">Cálculos basados en SMMLV de {formatCurrency(globalConfig.smmlv)}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="gap-2 border-t pt-4">
              <Button type="button" variant="ghost" onClick={() => { setIsNominaOpen(false); setIsEditOpen(false); }}>Cerrar</Button>
              <Button type="submit" className="bg-primary hover:bg-secondary font-bold px-10 min-w-[220px]" disabled={saving}>
                {getSubmitButtonText()}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteAlertOpen} onOpenChange={setIsDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar registro de nómina?</AlertDialogTitle>
            <AlertDialogDescription>Esta acción borrará el histórico financiero de <strong>{selectedRecord?.terceroNombre}</strong>. No es posible deshacer esta operación.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Volver</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90 text-white font-bold">Eliminar permanentemente</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
