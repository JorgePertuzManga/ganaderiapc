
"use client";

import { useState, useMemo, useEffect } from "react";
import { useFirestore } from "@/firebase";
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
import { DollarSign, Calendar, Edit, Trash2, Calculator, AlertTriangle, Briefcase, ShieldCheck, ChevronDown, ChevronUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

interface NominaTabProps {
  empresaId: string;
  nomina: NominaRegistro[];
  terceros: Tercero[];
  fincas: Finca[];
  globalConfig: GlobalConfig | null;
  isReadOnly: boolean;
}

export function NominaTab({ empresaId, nomina, terceros, fincas, globalConfig, isReadOnly }: NominaTabProps) {
  const db = useFirestore();
  const { toast } = useToast();
  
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
    dias: 15,
    otrosIngresos: 0,
    otrosDescuentos: 0,
    año: new Date().getFullYear(),
    mes: new Date().getMonth() + 1,
    tipoPeriodo: "Q1"
  });

  // Efecto para inicializar el salario con el SMMLV global cuando se abre para CREAR
  useEffect(() => {
    if (isNominaOpen && !isEditOpen) {
      setFormData({
        terceroId: "",
        fincaId: "",
        salario: globalConfig?.smmlv || 1300000,
        dias: 15,
        otrosIngresos: 0,
        otrosDescuentos: 0,
        año: new Date().getFullYear(),
        mes: new Date().getMonth() + 1,
        tipoPeriodo: "Q1"
      });
    }
  }, [isNominaOpen, isEditOpen, globalConfig]);

  // Efecto para cargar datos cuando se abre para EDITAR
  useEffect(() => {
    if (isEditOpen && selectedRecord) {
      const periodoParts = (selectedRecord.periodo || "").split("-");
      setFormData({
        terceroId: selectedRecord.terceroId || "",
        fincaId: selectedRecord.fincaId || "",
        salario: selectedRecord.salarioBasico || 0,
        dias: selectedRecord.diasTrabajados || 0,
        otrosIngresos: selectedRecord.otrosIngresos || 0,
        otrosDescuentos: selectedRecord.otrosDescuentos || 0,
        año: Number(periodoParts[0]) || new Date().getFullYear(),
        mes: Number(periodoParts[1]) || new Date().getMonth() + 1,
        tipoPeriodo: periodoParts[2] || "MES"
      });
    }
  }, [isEditOpen, selectedRecord]);

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    nomina.forEach(n => {
      const year = n.periodo?.split('-')[0];
      if (year) years.add(year);
    });
    years.add(new Date().getFullYear().toString());
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [nomina]);

  const calculated = useMemo(() => {
    const config = globalConfig || { 
      smmlv: 1300000, 
      auxTransporte: 162000, 
      pctSaludEmpleado: 4, 
      pctPensionEmpleado: 4, 
      pctSaludPatron: 8.5,
      pctPensionPatron: 12,
      pctARL: 0.522,
      pctSena: 2,
      pctICBF: 3,
      pctCajaCompensacion: 4,
      pctPrima: 8.33,
      pctCesantias: 8.33,
      pctInteresesCesantias: 1,
      pctVacaciones: 4.17,
      limiteAuxilio: 2 
    };

    // Bases
    const basico = (formData.salario / 30) * formData.dias;
    const tieneAuxilio = formData.salario <= (config.smmlv * config.limiteAuxilio);
    const auxTrans = tieneAuxilio ? (config.auxTransporte / 30) * formData.dias : 0;
    
    // Deducciones Empleado
    const saludEmp = basico * (config.pctSaludEmpleado / 100);
    const pensionEmp = basico * (config.pctPensionEmpleado / 100);
    const devengado = basico + auxTrans + Number(formData.otrosIngresos);
    const neto = devengado - saludEmp - pensionEmp - Number(formData.otrosDescuentos);

    // Carga Prestacional (Provisiones sobre Basico + AuxTrans)
    const basePrestaciones = basico + auxTrans;
    const prima = basePrestaciones * (config.pctPrima / 100);
    const cesantias = basePrestaciones * (config.pctCesantias / 100);
    const intCesantias = cesantias * (config.pctInteresesCesantias / 100);
    const vacaciones = basico * (config.pctVacaciones / 100);

    // Seguridad Social Empresa (Sobre Basico)
    const saludPatron = basico * (config.pctSaludPatron / 100);
    const pensionPatron = basico * (config.pctPensionPatron / 100);
    const arl = basico * (config.pctARL / 100);

    // Parafiscales (Sobre Basico)
    const ccf = basico * (config.pctCajaCompensacion / 100);
    const sena = basico * (config.pctSena / 100);
    const icbf = basico * (config.pctICBF / 100);

    const cargaTotal = prima + cesantias + intCesantias + vacaciones + saludPatron + pensionPatron + arl + ccf + sena + icbf;
    const costoTotal = basico + auxTrans + Number(formData.otrosIngresos) + cargaTotal;

    return { 
      basico, auxTrans, saludEmp, pensionEmp, devengado, neto, 
      prestaciones: { prima, cesantias, intCesantias, vacaciones },
      seguridadSocial: { saludPatron, pensionPatron, arl },
      parafiscales: { ccf, sena, icbf },
      costoTotal
    };
  }, [formData, globalConfig]);

  const filteredNomina = useMemo(() => {
    return nomina.filter(n => {
      const matchesSearch = n.terceroNombre?.toLowerCase().includes(search.toLowerCase()) || n.periodo?.includes(search);
      const [year, month] = (n.periodo || "").split("-");
      const matchesYear = yearFilter === "ALL" || year === yearFilter;
      const matchesMonth = monthFilter === "ALL" || Number(month) === Number(monthFilter);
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
      
      const payload = {
        terceroId: formData.terceroId,
        terceroNombre: selectedTercero?.nombreCompleto || "N/A",
        fincaId: formData.fincaId,
        fincaNombre: selectedFinca?.nombre || "N/A",
        periodo: `${formData.año}-${formData.mes}-${formData.tipoPeriodo}`,
        salarioBasico: Number(formData.salario),
        diasTrabajados: Number(formData.dias),
        auxilioTransporte: calculated.auxTrans,
        deduccionSalud: calculated.saludEmp,
        deduccionPension: calculated.pensionEmp,
        otrosIngresos: Number(formData.otrosIngresos),
        otrosDescuentos: Number(formData.otrosDescuentos),
        devengado: calculated.devengado,
        netoPagar: calculated.neto,
        costoTotalEmpresa: calculated.costoTotal,
        prestaciones: {
          prima: calculated.prestaciones.prima,
          cesantias: calculated.prestaciones.cesantias,
          interesesCesantias: calculated.prestaciones.intCesantias,
          vacaciones: calculated.prestaciones.vacaciones
        },
        seguridadSocialEmpresa: {
          salud: calculated.seguridadSocial.saludPatron,
          pension: calculated.seguridadSocial.pensionPatron,
          arl: calculated.seguridadSocial.arl
        },
        parafiscales: {
          sena: calculated.parafiscales.sena,
          icbf: calculated.parafiscales.icbf,
          cajaCompensacion: calculated.parafiscales.ccf
        },
        fechaProceso: isEdit ? selectedRecord?.fechaProceso : serverTimestamp(),
        ultimaActualizacion: serverTimestamp(),
        estado: 'PAGADO',
      };

      if (isEdit && selectedRecord?.id) {
        await updateDoc(doc(db, `empresas/${empresaId}/nomina`, selectedRecord.id), payload);
        toast({ title: "Registro Actualizado" });
        setIsEditOpen(false);
      } else {
        await addDoc(collection(db, `empresas/${empresaId}/nomina`), payload);
        toast({ title: "Nómina Registrada" });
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

  return (
    <Card className="border-none shadow-sm overflow-hidden bg-white">
      <DataTableFilterBar searchValue={search} onSearchChange={setSearch} onClear={() => { setSearch(""); setYearFilter("ALL"); setMonthFilter("ALL"); }}>
        <Select value={yearFilter} onValueChange={setYearFilter}><SelectTrigger className="w-[100px] h-9 text-xs font-bold"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="ALL">Todo</SelectItem>{availableYears.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent></Select>
        <Button size="sm" onClick={() => setIsNominaOpen(true)} disabled={isReadOnly} className="gap-2 bg-primary font-bold"><Calendar className="w-4 h-4" /> Registrar Nómina</Button>
      </DataTableFilterBar>

      <Table>
        <TableHeader className="bg-muted/30">
          <TableRow>
            <TableHead className="font-bold text-[10px] uppercase">Periodo</TableHead>
            <TableHead className="font-bold text-[10px] uppercase">Empleado</TableHead>
            <TableHead className="text-right font-bold text-[10px] uppercase">Neto Pagar</TableHead>
            <TableHead className="text-right font-bold text-[10px] uppercase">Costo Total</TableHead>
            <TableHead className="w-24 text-center font-bold text-[10px] uppercase">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginatedNomina.map(n => (
            <TableRow key={n.id} className="text-xs">
              <TableCell className="font-data font-bold text-primary">{n.periodo}</TableCell>
              <TableCell><div className="font-bold">{n.terceroNombre}</div><div className="text-[10px] opacity-60">{n.fincaNombre}</div></TableCell>
              <TableCell className="text-right font-data font-bold text-secondary">${(n.netoPagar || 0).toLocaleString()}</TableCell>
              <TableCell className="text-right font-data font-bold text-primary">${(n.costoTotalEmpresa || 0).toLocaleString()}</TableCell>
              <TableCell>
                <div className="flex justify-center gap-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setSelectedRecord(n); setIsEditOpen(true); }} disabled={isReadOnly}><Edit className="w-3.5 h-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setSelectedRecord(n); setIsDeleteAlertOpen(true); }} disabled={isReadOnly}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <DataTablePagination totalItems={filteredNomina.length} pageSize={pageSize} onPageSizeChange={setPageSize} currentPage={currentPage} onPageChange={setCurrentPage} label="registros" />

      {/* DIALOGO ROBUSTO */}
      <Dialog open={isNominaOpen || isEditOpen} onOpenChange={(v) => { if(!v) { setIsNominaOpen(false); setIsEditOpen(false); } }}>
        <DialogContent className="sm:max-w-[850px] max-h-[90vh] overflow-y-auto">
          <form onSubmit={(e) => { e.preventDefault(); handleSave(isEditOpen); }}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-2xl font-headline">
                <Calculator className="w-6 h-6 text-accent" />
                Nómina de Precisión
              </DialogTitle>
              <DialogDescription>Cálculos automáticos de prestaciones, seguridad social y parafiscales.</DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 py-6">
              {/* IZQUIERDA: Entradas */}
              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase font-bold">Colaborador</Label>
                    <Select value={formData.terceroId} onValueChange={(v) => setFormData({...formData, terceroId: v})} required disabled={isEditOpen}>
                      <SelectTrigger><SelectValue placeholder="Seleccione..." /></SelectTrigger>
                      <SelectContent>{terceros.map(t => <SelectItem key={t.id} value={t.id!}>{t.nombreCompleto}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase font-bold">Finca</Label>
                    <Select value={formData.fincaId} onValueChange={(v) => setFormData({...formData, fincaId: v})} required>
                      <SelectTrigger><SelectValue placeholder="Seleccione..." /></SelectTrigger>
                      <SelectContent>{fincas.map(f => <SelectItem key={f.id} value={f.id!}>{f.nombre}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 bg-muted/20 p-3 rounded-lg">
                  <div className="space-y-1"><Label className="text-[10px] uppercase">Año</Label><Input type="number" value={formData.año} onChange={e => setFormData({...formData, año: Number(e.target.value)})} /></div>
                  <div className="space-y-1"><Label className="text-[10px] uppercase">Mes</Label><Input type="number" min="1" max="12" value={formData.mes} onChange={e => setFormData({...formData, mes: Number(e.target.value)})} /></div>
                  <div className="space-y-1"><Label className="text-[10px] uppercase">Periodo</Label><Select value={formData.tipoPeriodo} onValueChange={(v) => setFormData({...formData, tipoPeriodo: v})}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Q1">Q1</SelectItem><SelectItem value="Q2">Q2</SelectItem><SelectItem value="MES">Mes</SelectItem></SelectContent></Select></div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase font-bold text-accent">Salario Base (Mes)</Label>
                    <Input type="number" className="font-data" value={formData.salario} onChange={e => setFormData({...formData, salario: Number(e.target.value)})} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase font-bold text-accent">Días Laborados</Label>
                    <Input type="number" max="30" value={formData.dias} onChange={e => setFormData({...formData, dias: Number(e.target.value)})} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1"><Label className="text-[10px] uppercase">Otros Ingresos</Label><Input type="number" value={formData.otrosIngresos} onChange={e => setFormData({...formData, otrosIngresos: Number(e.target.value)})} /></div>
                  <div className="space-y-1"><Label className="text-[10px] uppercase">Otros Descuentos</Label><Input type="number" value={formData.otrosDescuentos} onChange={e => setFormData({...formData, otrosDescuentos: Number(e.target.value)})} /></div>
                </div>
              </div>

              {/* DERECHA: Resumen Financiero */}
              <div className="lg:col-span-5 bg-primary/5 p-4 rounded-xl border space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-center"><span className="text-xs text-muted-foreground">Pago Neto Empleado:</span><span className="text-xl font-data font-bold text-secondary">${calculated.neto.toLocaleString()}</span></div>
                  <div className="flex justify-between items-center pt-2 border-t border-dashed"><span className="text-xs font-bold text-primary">Costo Total Empresa:</span><span className="text-xl font-data font-bold text-primary">${calculated.costoTotal.toLocaleString()}</span></div>
                </div>

                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="prestaciones">
                    <AccordionTrigger className="text-[10px] uppercase font-black text-primary"><Briefcase className="w-3 h-3 mr-2" /> Prestaciones</AccordionTrigger>
                    <AccordionContent className="space-y-1 text-[11px]">
                      <div className="flex justify-between"><span>Prima:</span><span>${calculated.prestaciones.prima.toLocaleString()}</span></div>
                      <div className="flex justify-between"><span>Cesantías:</span><span>${calculated.prestaciones.cesantias.toLocaleString()}</span></div>
                      <div className="flex justify-between"><span>Vacaciones:</span><span>${calculated.prestaciones.vacaciones.toLocaleString()}</span></div>
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="seguridad">
                    <AccordionTrigger className="text-[10px] uppercase font-black text-primary"><ShieldCheck className="w-3 h-3 mr-2" /> Seg. Social & Paraf.</AccordionTrigger>
                    <AccordionContent className="space-y-1 text-[11px]">
                      <div className="flex justify-between"><span>Pensión Patrón:</span><span>${calculated.seguridadSocial.pensionPatron.toLocaleString()}</span></div>
                      <div className="flex justify-between"><span>Salud Patrón:</span><span>${calculated.seguridadSocial.saludPatron.toLocaleString()}</span></div>
                      <div className="flex justify-between"><span>ARL (Riesgo I):</span><span>${calculated.seguridadSocial.arl.toLocaleString()}</span></div>
                      <div className="flex justify-between border-t pt-1"><span>CCF (4%):</span><span>${calculated.parafiscales.ccf.toLocaleString()}</span></div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>
            </div>

            <DialogFooter><Button type="submit" className="bg-primary hover:bg-secondary font-bold px-10">{saving ? "Guardando..." : (isEditOpen ? "Actualizar Registro" : "Confirmar y Pagar")}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteAlertOpen} onOpenChange={setIsDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>¿Eliminar registro?</AlertDialogTitle><AlertDialogDescription>Se borrará el histórico de pago de <strong>{selectedRecord?.terceroNombre}</strong>.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Volver</AlertDialogCancel><AlertDialogAction onClick={handleDelete} className="bg-destructive">Eliminar</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
