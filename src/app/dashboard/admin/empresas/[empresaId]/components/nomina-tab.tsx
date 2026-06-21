
"use client";

import { useState, useMemo } from "react";
import { useFirestore } from "@/firebase";
import { NominaRegistro, Tercero, Finca, GlobalConfig } from "@/lib/types";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { DataTableFilterBar } from "@/components/DataTableFilterBar";
import { DataTablePagination } from "@/components/DataTablePagination";
import { DollarSign, Calendar } from "lucide-react";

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
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [isNominaOpen, setIsNominaOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Estados de cálculo
  const [nominaTerceroId, setNominaTerceroId] = useState("");
  const [nominaFincaId, setNominaFincaId] = useState("");
  const [nominaSalario, setNominaSalario] = useState(globalConfig?.smmlv || 1300000); 
  const [nominaDias, setNominaDias] = useState(15);
  const [nominaOtrosIngresos, setNominaOtrosIngresos] = useState(0);
  const [nominaOtrosDescuentos, setNominaOtrosDescuentos] = useState(0);

  const calculated = useMemo(() => {
    const config = globalConfig || { smmlv: 1300000, auxTransporte: 162000, pctSalud: 4, pctPension: 4, limiteAuxilio: 2 };
    const basico = (nominaSalario / 30) * nominaDias;
    const tieneAuxilio = nominaSalario <= (config.smmlv * config.limiteAuxilio);
    const auxTrans = tieneAuxilio ? (config.auxTransporte / 30) * nominaDias : 0;
    const salud = basico * (config.pctSalud / 100);
    const pension = basico * (config.pctPension / 100);
    const devengado = basico + auxTrans + Number(nominaOtrosIngresos);
    const neto = devengado - salud - pension - Number(nominaOtrosDescuentos);
    return { basico, auxTrans, salud, pension, devengado, neto };
  }, [nominaSalario, nominaDias, nominaOtrosIngresos, nominaOtrosDescuentos, globalConfig]);

  const filtered = useMemo(() => {
    return nomina.filter(n => n.terceroNombre?.toLowerCase().includes(search.toLowerCase()) || n.periodo?.includes(search));
  }, [nomina, search]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    try {
      const selectedTercero = terceros.find(t => t.id === nominaTerceroId);
      const selectedFinca = fincas.find(f => f.id === nominaFincaId);
      await addDoc(collection(db, `empresas/${empresaId}/nomina`), {
        terceroId: nominaTerceroId,
        terceroNombre: selectedTercero?.nombreCompleto || "N/A",
        fincaId: nominaFincaId,
        fincaNombre: selectedFinca?.nombre || "N/A",
        periodo: `${formData.get("año")}-${formData.get("mes")}-${formData.get("tipoPeriodo")}`,
        salarioBasico: Number(nominaSalario),
        diasTrabajados: Number(nominaDias),
        auxilioTransporte: calculated.auxTrans,
        deduccionSalud: calculated.salud,
        deduccionPension: calculated.pension,
        otrosIngresos: Number(nominaOtrosIngresos),
        otrosDescuentos: Number(nominaOtrosDescuentos),
        devengado: calculated.devengado,
        netoPagar: calculated.neto,
        fechaProceso: serverTimestamp(),
        estado: 'PAGADO',
      });
      toast({ title: "Nómina Registrada" });
      setIsNominaOpen(false);
    } finally { setSaving(false); }
  };

  return (
    <Card className="border-none shadow-sm overflow-hidden">
      <DataTableFilterBar searchValue={search} onSearchChange={setSearch} onClear={() => setSearch("")}>
        <Button size="sm" onClick={() => setIsNominaOpen(true)} disabled={isReadOnly} className="gap-2 shrink-0"><Calendar className="w-4 h-4" /> Generar Nómina</Button>
      </DataTableFilterBar>
      <div className="bg-white">
        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow>
              <TableHead className="font-bold">Periodo</TableHead><TableHead className="font-bold">Empleado</TableHead><TableHead className="font-bold">Finca</TableHead><TableHead className="text-right font-bold">Neto</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginated.map(n => (
              <TableRow key={n.id}>
                <TableCell className="font-data text-xs">{n.periodo}</TableCell>
                <TableCell className="text-xs font-medium">{n.terceroNombre}</TableCell>
                <TableCell className="text-xs">{n.fincaNombre}</TableCell>
                <TableCell className="text-right font-data text-sm font-bold text-secondary">${(n.netoPagar || 0).toLocaleString()}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <DataTablePagination totalItems={filtered.length} pageSize={pageSize} onPageSizeChange={setPageSize} currentPage={currentPage} onPageChange={setCurrentPage} label="registros" />

      <Dialog open={isNominaOpen} onOpenChange={setIsNominaOpen}>
        <DialogContent className="sm:max-w-[700px]">
          <form onSubmit={handleCreate}>
            <DialogHeader><DialogTitle className="flex items-center gap-2"><DollarSign className="w-5 h-5 text-accent" /> Procesar Nómina</DialogTitle><DialogDescription>Cálculos automáticos basados en parámetros globales.</DialogDescription></DialogHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4 border-y my-4">
              <div className="space-y-4">
                <Label>Empleado</Label>
                <Select value={nominaTerceroId} onValueChange={setNominaTerceroId} required><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{terceros.map(t => <SelectItem key={t.id} value={t.id!}>{t.nombreCompleto}</SelectItem>)}</SelectContent></Select>
                <Label>Finca</Label>
                <Select value={nominaFincaId} onValueChange={setNominaFincaId} required><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{fincas.map(f => <SelectItem key={f.id} value={f.id!}>{f.nombre}</SelectItem>)}</SelectContent></Select>
                <div className="grid grid-cols-2 gap-2"><div><Label>Año</Label><Input name="año" type="number" defaultValue={new Date().getFullYear()} /></div><div><Label>Mes</Label><Input name="mes" type="number" defaultValue={new Date().getMonth() + 1} /></div></div>
                <Label>Periodo</Label>
                <Select name="tipoPeriodo" defaultValue="Q1"><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Q1">Q1</SelectItem><SelectItem value="Q2">Q2</SelectItem><SelectItem value="MES">Mes</SelectItem></SelectContent></Select>
              </div>
              <div className="space-y-4 bg-muted/20 p-4 rounded-xl">
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Salario</Label><Input type="number" value={nominaSalario} onChange={e => setNominaSalario(Number(e.target.value))} /></div>
                  <div><Label>Días</Label><Input type="number" value={nominaDias} onChange={e => setNominaDias(Number(e.target.value))} /></div>
                </div>
                <div className="pt-4 mt-2 border-t text-xs space-y-2">
                  <div className="flex justify-between"><span>Básico:</span><span className="font-data">${calculated.basico.toLocaleString()}</span></div>
                  <div className="flex justify-between"><span>Aux. Trans:</span><span className="font-data">${calculated.auxTrans.toLocaleString()}</span></div>
                  <div className="flex justify-between text-destructive"><span>Salud:</span><span className="font-data">-${calculated.salud.toLocaleString()}</span></div>
                  <div className="flex justify-between font-bold text-primary pt-2 border-t"><span>NETO:</span><span className="font-data">${calculated.neto.toLocaleString()}</span></div>
                </div>
              </div>
            </div>
            <DialogFooter><Button type="submit" disabled={saving || !nominaTerceroId}>Registrar</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
