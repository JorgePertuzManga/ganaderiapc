
"use client";

import { useState, useMemo } from "react";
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
import { DollarSign, Calendar, Edit, Trash2, Eye, Calculator, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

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
  
  // Estados de UI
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

  // Estados de formulario (Creación/Edición)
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

  // Extraer años únicos de los registros reales para el filtro
  const availableYears = useMemo(() => {
    const years = new Set<string>();
    nomina.forEach(n => {
      const year = n.periodo?.split('-')[0];
      if (year) years.add(year);
    });
    // Aseguramos que el año actual esté si no hay datos
    years.add(new Date().getFullYear().toString());
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [nomina]);

  // Cálculos de ley dinámicos
  const calculated = useMemo(() => {
    const config = globalConfig || { smmlv: 1300000, auxTransporte: 162000, pctSalud: 4, pctPension: 4, limiteAuxilio: 2 };
    const basico = (formData.salario / 30) * formData.dias;
    const tieneAuxilio = formData.salario <= (config.smmlv * config.limiteAuxilio);
    const auxTrans = tieneAuxilio ? (config.auxTransporte / 30) * formData.dias : 0;
    const salud = basico * (config.pctSalud / 100);
    const pension = basico * (config.pctPension / 100);
    const devengado = basico + auxTrans + Number(formData.otrosIngresos);
    const neto = devengado - salud - pension - Number(formData.otrosDescuentos);
    return { basico, auxTrans, salud, pension, devengado, neto };
  }, [formData, globalConfig]);

  // Filtrado avanzado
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

  // Handlers
  const resetForm = () => {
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
  };

  const handleOpenCreate = () => {
    resetForm();
    setIsNominaOpen(true);
  };

  const handleOpenEdit = (record: NominaRegistro) => {
    const parts = record.periodo.split("-");
    const year = parts[0];
    const month = parts[1];
    const q = parts[2] || "MES";
    
    setSelectedRecord(record);
    setFormData({
      terceroId: record.terceroId,
      fincaId: record.fincaId,
      salario: record.salarioBasico || 0,
      dias: record.diasTrabajados || 0,
      otrosIngresos: record.otrosIngresos || 0,
      otrosDescuentos: record.otrosDescuentos || 0,
      año: Number(year),
      mes: Number(month),
      tipoPeriodo: q
    });
    setIsEditOpen(true);
  };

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
        deduccionSalud: calculated.salud,
        deduccionPension: calculated.pension,
        otrosIngresos: Number(formData.otrosIngresos),
        otrosDescuentos: Number(formData.otrosDescuentos),
        devengado: calculated.devengado,
        netoPagar: calculated.neto,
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
        toast({ title: "Nómina Registrada con éxito" });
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
      <DataTableFilterBar 
        searchValue={search} 
        onSearchChange={setSearch} 
        onClear={() => { setSearch(""); setYearFilter("ALL"); setMonthFilter("ALL"); }}
        placeholder="Buscar por empleado o periodo..."
      >
        <Select value={yearFilter} onValueChange={setYearFilter}>
          <SelectTrigger className="w-[100px] h-9 text-xs font-bold"><SelectValue placeholder="Año" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todo</SelectItem>
            {availableYears.map(year => (
              <SelectItem key={year} value={year}>{year}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={monthFilter} onValueChange={setMonthFilter}>
          <SelectTrigger className="w-[120px] h-9 text-xs font-bold"><SelectValue placeholder="Mes" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todos los Meses</SelectItem>
            {Array.from({length: 12}).map((_, i) => (
              <SelectItem key={i+1} value={(i+1).toString()}>
                {new Intl.DateTimeFormat('es', { month: 'long' }).format(new Date(2024, i))}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button size="sm" onClick={handleOpenCreate} disabled={isReadOnly} className="gap-2 shrink-0 bg-primary hover:bg-secondary font-bold">
          <Calendar className="w-4 h-4" /> Generar Nómina
        </Button>
      </DataTableFilterBar>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow>
              <TableHead className="font-bold text-[10px] uppercase">Periodo</TableHead>
              <TableHead className="font-bold text-[10px] uppercase">Empleado</TableHead>
              <TableHead className="font-bold text-[10px] uppercase">Finca</TableHead>
              <TableHead className="text-right font-bold text-[10px] uppercase">Devengado</TableHead>
              <TableHead className="text-right font-bold text-[10px] uppercase">Deducciones</TableHead>
              <TableHead className="text-right font-bold text-[10px] uppercase">Neto a Pagar</TableHead>
              <TableHead className="w-24 text-center font-bold text-[10px] uppercase">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedNomina.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="h-32 text-center text-muted-foreground italic">No hay registros de nómina que coincidan.</TableCell></TableRow>
            ) : (
              paginatedNomina.map(n => (
                <TableRow key={n.id} className="hover:bg-muted/10 group transition-colors">
                  <TableCell className="font-data text-xs font-bold text-primary">{n.periodo}</TableCell>
                  <TableCell className="text-xs">
                    <div className="font-bold text-primary">{n.terceroNombre}</div>
                    <div className="text-[10px] text-muted-foreground opacity-70">Salario: ${n.salarioBasico?.toLocaleString()}</div>
                  </TableCell>
                  <TableCell className="text-xs font-medium text-muted-foreground">{n.fincaNombre}</TableCell>
                  <TableCell className="text-right font-data text-xs text-primary/80">${(n.devengado || 0).toLocaleString()}</TableCell>
                  <TableCell className="text-right font-data text-xs text-destructive">-${((n.deduccionSalud || 0) + (n.deduccionPension || 0) + (n.otrosDescuentos || 0)).toLocaleString()}</TableCell>
                  <TableCell className="text-right font-data text-sm font-bold text-secondary">
                    ${(n.netoPagar || 0).toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-center gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleOpenEdit(n)} disabled={isReadOnly}>
                        <Edit className="w-3.5 h-3.5 text-primary" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setSelectedRecord(n); setIsDeleteAlertOpen(true); }} disabled={isReadOnly}>
                        <Trash2 className="w-3.5 h-3.5 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <DataTablePagination 
        totalItems={filteredNomina.length} 
        pageSize={pageSize} 
        onPageSizeChange={setPageSize} 
        currentPage={currentPage} 
        onPageChange={setCurrentPage} 
        label="registros" 
      />

      {/* DIALOG DE CREACIÓN / EDICIÓN */}
      <Dialog open={isNominaOpen || isEditOpen} onOpenChange={(v) => { if(!v) { setIsNominaOpen(false); setIsEditOpen(false); } }}>
        <DialogContent className="sm:max-w-[750px] overflow-hidden">
          <form onSubmit={(e) => { e.preventDefault(); handleSave(isEditOpen); }}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-2xl font-headline">
                <Calculator className="w-6 h-6 text-accent" />
                {isEditOpen ? 'Editar Nómina' : 'Procesar Nueva Nómina'}
              </DialogTitle>
              <DialogDescription>
                Cálculos de ley automáticos basados en el SMMLV global actual.
              </DialogDescription>
            </DialogHeader>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-6 border-y my-4 bg-muted/5 -mx-6 px-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Colaborador</Label>
                  <Select value={formData.terceroId} onValueChange={(v) => setFormData({...formData, terceroId: v})} required disabled={isEditOpen}>
                    <SelectTrigger className="h-11"><SelectValue placeholder="Seleccione un tercero..." /></SelectTrigger>
                    <SelectContent>
                      {terceros.map(t => <SelectItem key={t.id} value={t.id!}>{t.nombreCompleto}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Hacienda / Destino del Costo</Label>
                  <Select value={formData.fincaId} onValueChange={(v) => setFormData({...formData, fincaId: v})} required>
                    <SelectTrigger className="h-11"><SelectValue placeholder="Seleccione una finca..." /></SelectTrigger>
                    <SelectContent>
                      {fincas.map(f => <SelectItem key={f.id} value={f.id!}>{f.nombre}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase font-bold">Año</Label>
                    <Input type="number" value={formData.año} onChange={e => setFormData({...formData, año: Number(e.target.value)})} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase font-bold">Mes</Label>
                    <Input type="number" min="1" max="12" value={formData.mes} onChange={e => setFormData({...formData, mes: Number(e.target.value)})} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase font-bold">Periodo</Label>
                    <Select value={formData.tipoPeriodo} onValueChange={(v) => setFormData({...formData, tipoPeriodo: v})}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Q1">Q1</SelectItem>
                        <SelectItem value="Q2">Q2</SelectItem>
                        <SelectItem value="MES">Mes</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <div className="space-y-4 bg-white p-5 rounded-2xl border shadow-sm">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase font-bold text-accent">Salario Base (Mes)</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">$</span>
                      <Input type="number" className="pl-6 font-data" value={formData.salario} onChange={e => setFormData({...formData, salario: Number(e.target.value)})} />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase font-bold text-accent">Días Laborados</Label>
                    <Input type="number" max="30" value={formData.dias} onChange={e => setFormData({...formData, dias: Number(e.target.value)})} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase font-bold">Otros Ingresos</Label>
                    <Input type="number" value={formData.otrosIngresos} onChange={e => setFormData({...formData, otrosIngresos: Number(e.target.value)})} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase font-bold">Otros Descuentos</Label>
                    <Input type="number" value={formData.otrosDescuentos} onChange={e => setFormData({...formData, otrosDescuentos: Number(e.target.value)})} />
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t-2 border-dashed space-y-2.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Básico Proporcional ({formData.dias}d):</span>
                    <span className="font-data font-bold">${calculated.basico.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Auxilio Transporte:</span>
                    <span className="font-data font-bold text-secondary">+${calculated.auxTrans.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Deducciones (Salud+Pens):</span>
                    <span className="font-data font-bold text-destructive">-${(calculated.salud + calculated.pension).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center font-bold text-primary pt-3 border-t">
                    <span className="text-sm uppercase tracking-tighter">Neto a Pagar:</span>
                    <span className="text-2xl font-data text-secondary">${calculated.neto.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>
            
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => { setIsNominaOpen(false); setIsEditOpen(false); }}>Cancelar</Button>
              <Button type="submit" disabled={saving || !formData.terceroId || !formData.fincaId} className="bg-primary hover:bg-secondary font-bold px-10">
                {saving ? "Procesando..." : (isEditOpen ? "Guardar Cambios" : "Confirmar y Registrar")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ALERT DIALOG ELIMINAR */}
      <AlertDialog open={isDeleteAlertOpen} onOpenChange={setIsDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-destructive" />
              ¿Eliminar registro de nómina?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. El registro de <strong>{selectedRecord?.terceroNombre}</strong> por valor de <strong>${selectedRecord?.netoPagar?.toLocaleString()}</strong> será borrado permanentemente de los costos de la empresa.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Eliminar Definitivamente</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
