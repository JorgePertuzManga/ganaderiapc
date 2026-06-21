
"use client";

import { useState, useMemo, useEffect } from "react";
import { useFirestore, useCollection, useDoc } from "@/firebase";
import { NominaRegistro, Tercero, Finca, GlobalConfig } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { collection, addDoc, serverTimestamp, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { DataTableFilterBar } from "@/components/DataTableFilterBar";
import { DataTablePagination } from "@/components/DataTablePagination";
import { Calculator, Briefcase, ShieldCheck, Edit, Trash2, Calendar, DollarSign, Filter, BadgeCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export default function LiquidationPage() {
  const db = useFirestore();
  const { toast } = useToast();
  
  // Empresa ID Dinámico (aquí fijo por el prototipo)
  const empresaId = "6xLa1pEjoGcfDxiS9kIt";
  
  const { data: nominaRaw, loading: loadingNomina } = useCollection(`empresas/${empresaId}/nomina`);
  const { data: tercerosRaw } = useCollection(`empresas/${empresaId}/terceros`);
  const { data: fincasRaw } = useCollection(`empresas/${empresaId}/fincas`);
  const { data: globalConfigRaw } = useDoc('configuracion/global');

  const globalConfig = globalConfigRaw as GlobalConfig;
  const nomina = (nominaRaw as NominaRegistro[]).sort((a, b) => b.año - a.año || b.mes - a.mes);
  const terceros = tercerosRaw as Tercero[];
  const fincas = fincasRaw as Finca[];

  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState("ALL");
  const [monthFilter, setMonthFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  
  const [isNominaOpen, setIsNominaOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<NominaRegistro | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    terceroId: "",
    fincaId: "",
    salario: 0,
    dias: 30,
    otrosIngresos: 0,
    otrosDescuentos: 0,
    año: new Date().getFullYear(),
    mes: new Date().getMonth() + 1,
    periodo: "MES" as const,
    estado: "BORRADOR" as const
  });

  useEffect(() => {
    if (globalConfig && isNominaOpen && !isEditOpen) {
      setFormData(prev => ({ ...prev, salario: globalConfig.smmlv || 1300000 }));
    }
  }, [globalConfig, isNominaOpen, isEditOpen]);

  useEffect(() => {
    if (isEditOpen && selectedRecord) {
      setFormData({
        terceroId: selectedRecord.terceroId,
        fincaId: selectedRecord.fincaId,
        salario: selectedRecord.salarioBasico,
        dias: selectedRecord.diasTrabajados,
        otrosIngresos: selectedRecord.ingresos.otrosIngresos,
        otrosDescuentos: selectedRecord.deducciones.otrosDescuentos,
        año: selectedRecord.año,
        mes: selectedRecord.mes,
        periodo: selectedRecord.periodo,
        estado: selectedRecord.estado
      });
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

    const costoTotal = devengado + prima + cesantias + intCesantias + vacaciones + saludPatron + pensionPatron + arl + ccf + sena + icbf;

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
      const matchesYear = yearFilter === "ALL" || n.año.toString() === yearFilter;
      const matchesMonth = monthFilter === "ALL" || n.mes.toString() === monthFilter;
      return matchesSearch && matchesYear && matchesMonth;
    });
  }, [nomina, search, yearFilter, monthFilter]);

  const paginatedNomina = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredNomina.slice(start, start + pageSize);
  }, [filteredNomina, currentPage, pageSize]);

  const handleSave = async (isEdit: boolean) => {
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
        // Opción B: Congelación de parámetros legales
        configSnapshot: globalConfig,
        fechaProceso: isEdit ? selectedRecord?.fechaProceso || serverTimestamp() : serverTimestamp(),
        ultimaActualizacion: serverTimestamp()
      };

      if (isEdit && selectedRecord?.id) {
        await updateDoc(doc(db, `empresas/${empresaId}/nomina`, selectedRecord.id), payload);
        toast({ title: "Registro Actualizado" });
        setIsEditOpen(false);
      } else {
        await addDoc(collection(db, `empresas/${empresaId}/nomina`), payload);
        toast({ title: "Nómina Registrada con Snapshot Legal" });
        setIsNominaOpen(false);
      }
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!selectedRecord?.id) return;
    setSaving(true);
    try {
      await deleteDoc(doc(db, `empresas/${empresaId}/nomina`, selectedRecord.id));
      toast({ title: "Registro Eliminado" });
      setIsDeleteAlertOpen(false);
    } finally { setSaving(false); }
  };

  const meses = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Liquidación Periódica</h1>
          <p className="text-muted-foreground">Emisión de colillas y registro de egresos por mano de obra.</p>
        </div>
        <Button onClick={() => setIsNominaOpen(true)} className="bg-secondary hover:bg-secondary/90 text-white font-bold gap-2">
          <Calculator className="w-4 h-4" /> Nueva Liquidación
        </Button>
      </div>

      <Card className="border-none shadow-sm overflow-hidden">
        <DataTableFilterBar searchValue={search} onSearchChange={setSearch} onClear={() => { setSearch(""); setYearFilter("ALL"); setMonthFilter("ALL"); }}>
          <Select value={yearFilter} onValueChange={setYearFilter}>
            <SelectTrigger className="w-[100px] h-9 text-xs font-bold"><SelectValue placeholder="Año" /></SelectTrigger>
            <SelectContent><SelectItem value="ALL">Años</SelectItem><SelectItem value="2024">2024</SelectItem><SelectItem value="2023">2023</SelectItem></SelectContent>
          </Select>
          <Select value={monthFilter} onValueChange={setMonthFilter}>
            <SelectTrigger className="w-[120px] h-9 text-xs font-bold"><SelectValue placeholder="Mes" /></SelectTrigger>
            <SelectContent><SelectItem value="ALL">Meses</SelectItem>{meses.map((m, i) => <SelectItem key={i} value={(i+1).toString()}>{m}</SelectItem>)}</SelectContent>
          </Select>
        </DataTableFilterBar>

        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow>
              <TableHead className="text-[10px] uppercase font-black">Periodo / Estado</TableHead>
              <TableHead className="text-[10px] uppercase font-black">Colaborador</TableHead>
              <TableHead className="text-right text-[10px] uppercase font-black">Neto a Pagar</TableHead>
              <TableHead className="text-right text-[10px] uppercase font-black">Costo Empresa</TableHead>
              <TableHead className="w-24 text-center text-[10px] uppercase font-black">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedNomina.map(n => (
              <TableRow key={n.id} className="text-xs">
                <TableCell>
                  <div className="flex flex-col gap-1">
                    <span className="font-data font-bold">{meses[n.mes-1]} {n.año} - {n.periodo}</span>
                    <Badge variant="outline" className={cn("text-[9px] w-fit", n.estado === 'PAGADO' ? 'text-secondary border-secondary/20 bg-secondary/5' : 'text-accent border-accent/20 bg-accent/5')}>
                      {n.estado}
                    </Badge>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col">
                    <span className="font-bold text-sm text-primary">{n.terceroNombre}</span>
                    <span className="text-[10px] text-muted-foreground uppercase">{n.fincaNombre}</span>
                  </div>
                </TableCell>
                <TableCell className="text-right font-data font-bold text-secondary text-sm">
                  ${(n.netoPagar || 0).toLocaleString()}
                </TableCell>
                <TableCell className="text-right font-data font-bold text-primary text-sm">
                  ${(n.costoTotalEmpresa || 0).toLocaleString()}
                </TableCell>
                <TableCell>
                  <div className="flex justify-center gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setSelectedRecord(n); setIsEditOpen(true); }}><Edit className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => { setSelectedRecord(n); setIsDeleteAlertOpen(true); }}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <DataTablePagination totalItems={filteredNomina.length} pageSize={pageSize} onPageSizeChange={setPageSize} currentPage={currentPage} onPageChange={setCurrentPage} />
      </Card>

      {/* DIALOGO DE LIQUIDACION */}
      <Dialog open={isNominaOpen || isEditOpen} onOpenChange={(v) => { if(!v) { setIsNominaOpen(false); setIsEditOpen(false); } }}>
        <DialogContent className="sm:max-w-[850px] max-h-[90vh] overflow-y-auto">
          <form onSubmit={(e) => { e.preventDefault(); handleSave(isEditOpen); }}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-2xl font-headline">
                <Calculator className="w-6 h-6 text-secondary" />
                {isEditOpen ? 'Editar Liquidación' : 'Nueva Liquidación de Nómina'}
              </DialogTitle>
              <DialogDescription>Cálculos de precisión con snapshot de parámetros legales.</DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 py-6">
              <div className="lg:col-span-7 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Tercero</Label>
                    <Select value={formData.terceroId} onValueChange={(v) => setFormData({...formData, terceroId: v})} required disabled={isEditOpen}>
                      <SelectTrigger className="h-11 border-primary/20"><SelectValue placeholder="Seleccione persona..." /></SelectTrigger>
                      <SelectContent>{terceros.map(t => <SelectItem key={t.id} value={t.id!}>{t.nombreCompleto}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Finca Actual</Label>
                    <Select value={formData.fincaId} onValueChange={(v) => setFormData({...formData, fincaId: v})} required>
                      <SelectTrigger className="h-11 border-primary/20"><SelectValue placeholder="Seleccione finca..." /></SelectTrigger>
                      <SelectContent>{fincas.map(f => <SelectItem key={f.id} value={f.id!}>{f.nombre}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 bg-muted/20 p-4 rounded-xl border border-dashed border-primary/20">
                  <div className="space-y-1"><Label className="text-[10px] font-bold">Año</Label><Input type="number" className="h-9 font-data" value={formData.año} onChange={e => setFormData({...formData, año: Number(e.target.value)})} /></div>
                  <div className="space-y-1"><Label className="text-[10px] font-bold">Mes</Label><Input type="number" className="h-9 font-data" min="1" max="12" value={formData.mes} onChange={e => setFormData({...formData, mes: Number(e.target.value)})} /></div>
                  <div className="space-y-1">
                    <Label className="text-[10px] font-bold">Periodo</Label>
                    <Select value={formData.periodo} onValueChange={(v: any) => setFormData({...formData, periodo: v})}>
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="Q1">Q1</SelectItem><SelectItem value="Q2">Q2</SelectItem><SelectItem value="MES">Mes</SelectItem></SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-primary">Salario Base Pactado</Label>
                    <div className="relative"><DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><Input type="number" className="pl-9 h-11 font-data font-bold text-lg" value={formData.salario} onChange={e => setFormData({...formData, salario: Number(e.target.value)})} /></div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-primary">Días Laborados</Label>
                    <Input type="number" className="h-11 font-data font-bold text-lg" max="30" value={formData.dias} onChange={e => setFormData({...formData, dias: Number(e.target.value)})} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground">Otros Ingresos (Extras/Bonos)</Label><Input type="number" className="h-10" value={formData.otrosIngresos} onChange={e => setFormData({...formData, otrosIngresos: Number(e.target.value)})} /></div>
                  <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground">Otros Descuentos</Label><Input type="number" className="h-10" value={formData.otrosDescuentos} onChange={e => setFormData({...formData, otrosDescuentos: Number(e.target.value)})} /></div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-accent">Estado de Liquidación</Label>
                  <Select value={formData.estado} onValueChange={(v: any) => setFormData({...formData, estado: v})}>
                    <SelectTrigger className="h-10 font-bold"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="BORRADOR">Borrador</SelectItem><SelectItem value="APROBADO">Aprobado</SelectItem><SelectItem value="PAGADO">Pagado (Cierre Financiero)</SelectItem></SelectContent>
                  </Select>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col gap-4">
                <div className="bg-secondary p-5 rounded-2xl text-white shadow-lg border-b-4 border-secondary/50">
                  <p className="text-[10px] uppercase font-black text-white/70 mb-1 tracking-widest">Neto a Pagar</p>
                  <p className="text-4xl font-data font-bold">${calculated.neto.toLocaleString()}</p>
                </div>
                <div className="bg-primary p-5 rounded-2xl text-white shadow-lg border-b-4 border-primary/50">
                  <p className="text-[10px] uppercase font-black text-white/70 mb-1 tracking-widest">Costo Total Empresa</p>
                  <p className="text-4xl font-data font-bold">${calculated.costoTotal.toLocaleString()}</p>
                  <p className="text-[9px] mt-2 opacity-60 italic">Incluye sueldo + prestaciones + seg. social + parafiscales.</p>
                </div>

                <Accordion type="single" collapsible className="w-full space-y-2">
                  <AccordionItem value="prestaciones" className="border rounded-xl bg-white px-4">
                    <AccordionTrigger className="text-[11px] uppercase font-black text-primary hover:no-underline py-3">
                      <div className="flex items-center gap-2"><Briefcase className="w-4 h-4 text-accent" /> Provisiones Prestacionales</div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-2 pb-4 text-xs font-medium border-t border-dashed pt-3">
                      <div className="flex justify-between items-center"><span className="text-muted-foreground">Prima (8.33%):</span><span className="font-bold text-primary">${calculated.prestaciones.prima.toLocaleString()}</span></div>
                      <div className="flex justify-between items-center"><span className="text-muted-foreground">Cesantías (8.33%):</span><span className="font-bold text-primary">${calculated.prestaciones.cesantias.toLocaleString()}</span></div>
                      <div className="flex justify-between items-center"><span className="text-muted-foreground">Int. Cesantías (1%):</span><span className="font-bold text-primary">${calculated.prestaciones.intCesantias.toLocaleString()}</span></div>
                      <div className="flex justify-between items-center"><span className="text-muted-foreground">Vacaciones (4.17%):</span><span className="font-bold text-primary">${calculated.prestaciones.vacaciones.toLocaleString()}</span></div>
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="seguridad" className="border rounded-xl bg-white px-4">
                    <AccordionTrigger className="text-[11px] uppercase font-black text-primary hover:no-underline py-3">
                      <div className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-secondary" /> Seg. Social & Parafiscales</div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-2 pb-4 text-xs font-medium border-t border-dashed pt-3">
                      <div className="flex justify-between items-center"><span className="text-muted-foreground">Pensión Patrón:</span><span className="font-bold text-primary">${calculated.seguridadSocial.pensionPatron.toLocaleString()}</span></div>
                      <div className="flex justify-between items-center"><span className="text-muted-foreground">Salud Patrón:</span><span className="font-bold text-primary">${calculated.seguridadSocial.saludPatron.toLocaleString()}</span></div>
                      <div className="flex justify-between items-center"><span className="text-muted-foreground">ARL:</span><span className="font-bold text-primary">${calculated.seguridadSocial.arl.toLocaleString()}</span></div>
                      <div className="flex justify-between items-center pt-2 border-t mt-2 text-secondary"><span className="font-bold">Total Parafiscales:</span><span className="font-black">${(calculated.parafiscales.ccf + calculated.parafiscales.sena + calculated.parafiscales.icbf).toLocaleString()}</span></div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
                
                {globalConfig && (
                  <div className="bg-muted/30 p-3 rounded-xl border border-primary/10 flex items-center gap-3">
                    <BadgeCheck className="w-5 h-5 text-secondary" />
                    <div>
                      <p className="text-[10px] font-black uppercase text-primary">Snapshot Legal Activo</p>
                      <p className="text-[9px] text-muted-foreground">SMMLV: ${globalConfig.smmlv.toLocaleString()} | Aux: ${globalConfig.auxTransporte.toLocaleString()}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="gap-2 border-t pt-4">
              <Button type="button" variant="outline" onClick={() => { setIsNominaOpen(false); setIsEditOpen(false); }}>Cancelar</Button>
              <Button type="submit" className="bg-secondary hover:bg-secondary/90 font-bold px-10" disabled={saving}>
                {saving ? "Procesando..." : (isEditOpen ? "Actualizar Liquidación" : "Confirmar y Registrar")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteAlertOpen} onOpenChange={setIsDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar registro de nómina?</AlertDialogTitle>
            <AlertDialogDescription>Esta acción eliminará el histórico financiero de <strong>{selectedRecord?.terceroNombre}</strong> para el periodo {selectedRecord?.año}-{selectedRecord?.mes}. Esta acción no se puede deshacer.</AlertDialogDescription>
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
