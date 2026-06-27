
"use client";

import { useState, useMemo } from "react";
import { useFirestore } from "@/firebase";
import { Finca, FincaConfiguracion } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Settings, MapPin, Layers, Group as GroupIcon, Users, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { collection, addDoc, doc, Timestamp, setDoc, updateDoc, getDoc } from "firebase/firestore";
import { DataTableFilterBar } from "@/components/DataTableFilterBar";
import { DataTablePagination } from "@/components/DataTablePagination";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface FincasTabProps {
  empresaId: string;
  fincas: Finca[];
  isReadOnly: boolean;
  maxFincas: number;
}

export function FincasTab({ empresaId, fincas, isReadOnly, maxFincas }: FincasTabProps) {
  const db = useFirestore();
  const { toast } = useToast();
  
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  
  const [editingFinca, setEditingFinca] = useState<Finca | null>(null);
  const [configFinca, setConfigFinca] = useState<Finca | null>(null);
  const [configValues, setConfigValues] = useState<FincaConfiguracion | null>(null);
  const [saving, setSaving] = useState(false);
  const [loadingConfig, setLoadingConfig] = useState(false);

  const filteredFincas = useMemo(() => {
    return fincas.filter(f => {
      const matchesSearch = f.nombre?.toLowerCase().includes(search.toLowerCase()) || f.codigo?.toString().includes(search);
      const matchesStatus = statusFilter === "ALL" || (statusFilter === "ACTIVA" ? f.activo : !f.activo);
      return matchesSearch && matchesStatus;
    });
  }, [fincas, search, statusFilter]);

  const paginatedFincas = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredFincas.slice(start, start + pageSize);
  }, [filteredFincas, currentPage, pageSize]);

  const nextCodigo = fincas.length > 0 ? Math.max(...fincas.map(f => f.codigo || 0)) + 1 : 1;
  const farmLimitReached = fincas.length >= maxFincas;

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    try {
      const fincaData = {
        codigo: nextCodigo,
        nombre: formData.get("nombre"),
        propietario: formData.get("propietario"),
        direccion: formData.get("direccion") || "",
        nit: formData.get("nit"),
        telefono: formData.get("telefono") || "",
        localizacion: formData.get("localizacion") || "",
        fechaInicio: Timestamp.fromDate(new Date(formData.get("fechaInicio") as string)),
        activo: true,
        empresaId,
      };
      const fincaRef = await addDoc(collection(db, `empresas/${empresaId}/fincas`), fincaData);
      
      await setDoc(doc(db, `empresas/${empresaId}/fincas/${fincaRef.id}/configuracion`, "default"), {
        precioLitroLeche: 1000,
        precioKgCarne: 0,
        diasGestacion: 280,
        iniciarOrdeño: 8,
        primerOrdeño: 9,
        divisorIndiceVaca: 0
      });

      toast({ title: "Finca Registrada" });
      setIsCreateOpen(false);
    } finally { setSaving(false); }
  };

  const handleUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingFinca?.id) return;
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    try {
      await updateDoc(doc(db, `empresas/${empresaId}/fincas`, editingFinca.id), {
        nombre: formData.get("nombre"),
        propietario: formData.get("propietario"),
        activo: formData.get("activo") === "on",
      });
      toast({ title: "Finca Actualizada" });
      setIsEditOpen(false);
    } finally { setSaving(false); }
  };

  const handleOpenConfig = async (finca: Finca) => {
    setConfigFinca(finca); 
    setIsConfigOpen(true); 
    setLoadingConfig(true);
    setConfigValues(null);
    try {
      const snap = await getDoc(doc(db, `empresas/${empresaId}/fincas/${finca.id}/configuracion`, "default"));
      if (snap.exists()) {
        setConfigValues(snap.data() as FincaConfiguracion);
      } else {
        setConfigValues({
          precioLitroLeche: 1000,
          precioKgCarne: 0,
          diasGestacion: 280,
          iniciarOrdeño: 8,
          primerOrdeño: 9,
          divisorIndiceVaca: 0
        });
      }
    } finally { setLoadingConfig(false); }
  };

  const handleUpdateConfig = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!configFinca?.id) return;
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    try {
      await setDoc(doc(db, `empresas/${empresaId}/fincas/${configFinca.id}/configuracion`, "default"), {
        precioLitroLeche: Number(formData.get("precioLitroLeche")),
        precioKgCarne: Number(formData.get("precioKgCarne")),
        diasGestacion: Number(formData.get("diasGestacion")),
        iniciarOrdeño: Number(formData.get("iniciarOrdeño") || 8),
        primerOrdeño: Number(formData.get("primerOrdeño") || 9),
        divisorIndiceVaca: Number(formData.get("divisorIndiceVaca") || 0),
      }, { merge: true });
      toast({ title: "Configuración Guardada" });
      setIsConfigOpen(false);
    } finally { setSaving(false); }
  };

  return (
    <Card className="border-none shadow-sm overflow-hidden">
      <DataTableFilterBar searchValue={search} onSearchChange={setSearch} onClear={() => setSearch("")}>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[140px] bg-white text-xs font-bold"><SelectValue placeholder="Estado" /></SelectTrigger>
          <SelectContent><SelectItem value="ALL">Todos</SelectItem><SelectItem value="ACTIVA">Activa</SelectItem><SelectItem value="INACTIVA">Inactiva</SelectItem></SelectContent>
        </Select>
        <Button size="sm" onClick={() => setIsCreateOpen(true)} disabled={isReadOnly || farmLimitReached} className="gap-2 shrink-0"><Plus className="w-4 h-4" /> Nueva Finca</Button>
      </DataTableFilterBar>
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {paginatedFincas.map(finca => (
            <Card key={finca.id} className="border-none shadow-sm bg-muted/5">
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <div><CardTitle className="text-lg font-headline font-bold text-primary">{finca.nombre}</CardTitle><CardDescription className="text-xs uppercase font-bold">Cod: {finca.codigo}</CardDescription></div>
                <Badge variant="outline" className={cn("text-[10px] uppercase font-black", finca.activo ? "text-secondary border-secondary/20" : "text-destructive border-destructive/20")}>{finca.activo ? "ACTIVA" : "INACTIVA"}</Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-sm text-muted-foreground space-y-1">
                  <p className="flex items-center gap-2"><MapPin className="w-3 h-3" /> {finca.localizacion || 'N/A'}</p>
                  <p className="font-medium text-primary">Dueño: {finca.propietario}</p>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  <Button variant="outline" size="sm" className="px-1" asChild>
                    <Link href={`/dashboard/admin/empresas/${empresaId}/fincas/${finca.id}/potreros`}>
                      <Layers className="w-3 h-3 mr-1.5" /> Potreros
                    </Link>
                  </Button>
                  <Button variant="outline" size="sm" className="px-1" asChild>
                    <Link href={`/dashboard/admin/empresas/${empresaId}/fincas/${finca.id}/lotes`}>
                      <GroupIcon className="w-3 h-3 mr-1.5" /> Lotes
                    </Link>
                  </Button>
                  <Button variant="outline" size="sm" className="px-1" asChild>
                    <Link href={`/dashboard/admin/empresas/${empresaId}/fincas/${finca.id}/grupos`}>
                      <Users className="w-3 h-3 mr-1.5" /> Grupos
                    </Link>
                  </Button>
                  <Button variant="outline" size="sm" className="px-1" onClick={() => handleOpenConfig(finca)} title="Parámetros Finca"><Settings className="w-3 h-3 mr-1.5" /> Config</Button>
                  <Button variant="outline" size="sm" className="px-1" onClick={() => { setEditingFinca(finca); setIsEditOpen(true); }} disabled={isReadOnly}><Edit className="w-3.5 h-3.5" /> Editar</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
      <DataTablePagination totalItems={filteredFincas.length} pageSize={pageSize} onPageSizeChange={setPageSize} currentPage={currentPage} onPageChange={setCurrentPage} label="fincas" />

      {/* DIALOGS */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva Hacienda</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate}>
            <div className="grid gap-4 py-4">
              <Label>Código (Auto)</Label>
              <Input disabled value={nextCodigo} />
              <Label>Nombre</Label>
              <Input name="nombre" required />
              <Label>Propietario</Label>
              <Input name="propietario" required />
              <Label>NIT</Label>
              <Input name="nit" required />
              <Label>Fecha Inicio</Label>
              <Input name="fechaInicio" type="date" required />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={saving}>
                {saving ? "Creando..." : "Crear"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Hacienda</DialogTitle>
          </DialogHeader>
          {editingFinca ? (
            <form onSubmit={handleUpdate}>
              <div className="grid gap-4 py-4">
                <Label>Nombre</Label>
                <Input name="nombre" defaultValue={editingFinca.nombre} />
                <Label>Propietario</Label>
                <Input name="propietario" defaultValue={editingFinca.propietario} />
                <div className="flex items-center space-x-2">
                  <Checkbox id="activo_finca" name="activo" defaultChecked={editingFinca.activo} />
                  <Label htmlFor="activo_finca">Activo</Label>
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={saving}>
                  {saving ? "Actualizando..." : "Actualizar"}
                </Button>
              </DialogFooter>
            </form>
          ) : (
            <div className="flex justify-center p-8"><Loader2 className="animate-spin text-primary" /></div>
          )}
        </DialogContent>
      </Dialog>
      
      <Dialog open={isConfigOpen} onOpenChange={setIsConfigOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Configuración Operativa: {configFinca?.nombre || "Hacienda"}</DialogTitle>
            <DialogDescription>Ajusta los parámetros financieros y reproductivos locales de esta hacienda.</DialogDescription>
          </DialogHeader>
          
          {loadingConfig ? (
            <div className="flex justify-center p-12"><Loader2 className="animate-spin w-8 h-8 text-primary" /></div>
          ) : configValues ? (
            <form onSubmit={handleUpdateConfig}>
              <div className="grid gap-6 py-6">
                <div className="space-y-4">
                  <Label className="text-xs font-bold uppercase text-accent">Parámetros de Producción</Label>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Precio Litro Leche</Label>
                      <Input name="precioLitroLeche" type="number" defaultValue={configValues.precioLitroLeche} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Precio Kg Carne</Label>
                      <Input name="precioKgCarne" type="number" defaultValue={configValues.precioKgCarne} />
                    </div>
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t">
                  <Label className="text-xs font-bold uppercase text-accent">Parámetros Reproductivos</Label>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Días Gestación</Label>
                      <Input name="diasGestacion" type="number" defaultValue={configValues.diasGestacion} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Divisor Índice Vaca</Label>
                      <Input name="divisorIndiceVaca" type="number" defaultValue={configValues.divisorIndiceVaca} />
                    </div>
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t">
                  <Label className="text-xs font-bold uppercase text-accent">Parámetros Ordeño</Label>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Inicio Ordeño (Hr)</Label>
                      <Input name="iniciarOrdeño" type="number" defaultValue={configValues.iniciarOrdeño} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Primer Ordeño (Hr)</Label>
                      <Input name="primerOrdeño" type="number" defaultValue={configValues.primerOrdeño} />
                    </div>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setIsConfigOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Guardando..." : "Guardar Configuración"}
                </Button>
              </DialogFooter>
            </form>
          ) : (
            <div className="text-center p-8 text-muted-foreground italic">No se pudo cargar la configuración.</div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
