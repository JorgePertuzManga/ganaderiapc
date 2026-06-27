
"use client";

import { useState, useMemo } from "react";
import { useFirestore } from "@/firebase";
import { Finca, FincaConfiguracion } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Settings, MapPin, Layers, Group as GroupIcon, Users, Loader2, Save, Building2, Calculator, Info } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { collection, addDoc, doc, Timestamp, setDoc, updateDoc, getDoc } from "firebase/firestore";
import { DataTableFilterBar } from "@/components/DataTableFilterBar";
import { DataTablePagination } from "@/components/DataTablePagination";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  
  const [editingFinca, setEditingFinca] = useState<Finca | null>(null);
  const [editingConfig, setEditingConfig] = useState<FincaConfiguracion | null>(null);
  const [saving, setSaving] = useState(false);
  const [loadingData, setLoadingData] = useState(false);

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

  const handleOpenEdit = async (finca: Finca) => {
    setEditingFinca(finca);
    setIsEditOpen(true);
    setLoadingData(true);
    setEditingConfig(null);
    try {
      const snap = await getDoc(doc(db, `empresas/${empresaId}/fincas/${finca.id}/configuracion`, "default"));
      if (snap.exists()) {
        setEditingConfig(snap.data() as FincaConfiguracion);
      } else {
        setEditingConfig({
          precioLitroLeche: 1000,
          precioKgCarne: 0,
          diasGestacion: 280,
          iniciarOrdeño: 8,
          primerOrdeño: 9,
          divisorIndiceVaca: 0
        });
      }
    } finally {
      setLoadingData(false);
    }
  };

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

  const handleUpdateAll = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingFinca?.id) return;
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    try {
      // 1. Actualizar Datos Generales
      await updateDoc(doc(db, `empresas/${empresaId}/fincas`, editingFinca.id), {
        nombre: formData.get("nombre"),
        propietario: formData.get("propietario"),
        nit: formData.get("nit"),
        activo: formData.get("activo") === "on",
      });

      // 2. Actualizar Parámetros Operativos
      await setDoc(doc(db, `empresas/${empresaId}/fincas/${editingFinca.id}/configuracion`, "default"), {
        precioLitroLeche: Number(formData.get("precioLitroLeche")),
        precioKgCarne: Number(formData.get("precioKgCarne")),
        diasGestacion: Number(formData.get("diasGestacion")),
        iniciarOrdeño: Number(formData.get("iniciarOrdeño")),
        primerOrdeño: Number(formData.get("primerOrdeño")),
        divisorIndiceVaca: Number(formData.get("divisorIndiceVaca") || 0),
      }, { merge: true });

      toast({ title: "Gestión Guardada", description: "Todos los cambios han sido aplicados correctamente." });
      setIsEditOpen(false);
    } finally { setSaving(false); }
  };

  return (
    <Card className="border-none shadow-sm overflow-hidden bg-white">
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
            <Card key={finca.id} className="border-none shadow-sm bg-muted/5 group">
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-headline font-bold text-primary group-hover:text-accent transition-colors">{finca.nombre}</CardTitle>
                  <CardDescription className="text-xs uppercase font-bold">Cod: {finca.codigo}</CardDescription>
                </div>
                <Badge variant="outline" className={cn("text-[10px] uppercase font-black", finca.activo ? "text-secondary border-secondary/20" : "text-destructive border-destructive/20")}>{finca.activo ? "ACTIVA" : "INACTIVA"}</Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-sm text-muted-foreground space-y-1">
                  <p className="flex items-center gap-2"><MapPin className="w-3 h-3" /> {finca.localizacion || 'Sin ubicación definida'}</p>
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
                  <Button variant="outline" size="sm" className="px-1 bg-white font-bold" onClick={() => handleOpenEdit(finca)} disabled={isReadOnly}>
                    <Settings className="w-3.5 h-3.5 mr-1.5 text-accent" /> Gestionar
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
      <DataTablePagination totalItems={filteredFincas.length} pageSize={pageSize} onPageSizeChange={setPageSize} currentPage={currentPage} onPageChange={setCurrentPage} label="fincas" />

      {/* MODAL CREAR NUEVA HACIENDA */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva Hacienda</DialogTitle>
            <DialogDescription>Registra una nueva ubicación operativa para la empresa.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5"><Label>Código (Auto)</Label><Input disabled value={nextCodigo} className="bg-muted" /></div>
                <div className="space-y-1.5"><Label>Nombre</Label><Input name="nombre" required /></div>
              </div>
              <div className="space-y-1.5"><Label>Propietario / Responsable</Label><Input name="propietario" required /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5"><Label>NIT</Label><Input name="nit" required /></div>
                <div className="space-y-1.5"><Label>Fecha Inicio</Label><Input name="fechaInicio" type="date" required /></div>
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={saving}>{saving ? "Creando..." : "Crear Hacienda"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* CENTRO DE GESTIÓN INTEGRAL (EDITAR + CONFIGURAR) */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[95vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-2xl font-headline">
              <Building2 className="w-6 h-6 text-accent" />
              Gestión Integral: {editingFinca?.nombre}
            </DialogTitle>
            <DialogDescription>Centraliza la información legal y los parámetros de producción de la hacienda.</DialogDescription>
          </DialogHeader>
          
          {loadingData ? (
            <div className="flex flex-col items-center justify-center p-20 gap-4">
              <Loader2 className="animate-spin w-10 h-10 text-primary" />
              <p className="text-muted-foreground font-bold animate-pulse text-xs uppercase">Cargando configuración operativa...</p>
            </div>
          ) : (
            <form onSubmit={handleUpdateAll}>
              <Tabs defaultValue="general" className="w-full mt-4">
                <TabsList className="grid w-full grid-cols-2 bg-muted/50 p-1">
                  <TabsTrigger value="general" className="font-bold gap-2">
                    <Info className="w-4 h-4" /> General
                  </TabsTrigger>
                  <TabsTrigger value="tecnico" className="font-bold gap-2">
                    <Calculator className="w-4 h-4" /> Operativo
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="general" className="space-y-6 pt-6 animate-in fade-in-50 duration-500">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5"><Label>Nombre Hacienda</Label><Input name="nombre" defaultValue={editingFinca?.nombre} required /></div>
                    <div className="space-y-1.5"><Label>NIT</Label><Input name="nit" defaultValue={editingFinca?.nit} /></div>
                  </div>
                  <div className="space-y-1.5"><Label>Propietario / Dueño</Label><Input name="propietario" defaultValue={editingFinca?.propietario} required /></div>
                  
                  <div className="flex items-center justify-between p-4 bg-primary/5 rounded-xl border border-primary/20">
                    <div className="space-y-0.5">
                      <Label className="text-sm font-bold text-primary">Estado de la Hacienda</Label>
                      <p className="text-[10px] text-muted-foreground leading-tight">Si se desactiva, no se podrán registrar nuevos eventos.</p>
                    </div>
                    <div className="flex items-center gap-2">
                       <span className="text-[10px] font-black uppercase text-muted-foreground">{editingFinca?.activo ? 'Activa' : 'Inactiva'}</span>
                       <Switch id="activo_finca" name="activo" defaultChecked={editingFinca?.activo} />
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="tecnico" className="space-y-6 pt-6 animate-in fade-in-50 duration-500">
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <Label className="text-[10px] font-black uppercase text-accent border-b pb-1 flex items-center gap-2">
                         <Calculator className="w-3 h-3" /> Producción
                      </Label>
                      <div className="space-y-3">
                        <div className="space-y-1.5"><Label className="text-xs">Precio Litro Leche</Label><Input name="precioLitroLeche" type="number" defaultValue={editingConfig?.precioLitroLeche} /></div>
                        <div className="space-y-1.5"><Label className="text-xs">Precio Kg Carne</Label><Input name="precioKgCarne" type="number" defaultValue={editingConfig?.precioKgCarne} /></div>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <Label className="text-[10px] font-black uppercase text-secondary border-b pb-1 flex items-center gap-2">
                         <Layers className="w-3 h-3" /> Reproductivo
                      </Label>
                      <div className="space-y-3">
                        <div className="space-y-1.5"><Label className="text-xs">Días Gestación</Label><Input name="diasGestacion" type="number" defaultValue={editingConfig?.diasGestacion} /></div>
                        <div className="space-y-1.5"><Label className="text-xs">Divisor Índice Vaca</Label><Input name="divisorIndiceVaca" type="number" defaultValue={editingConfig?.divisorIndiceVaca} /></div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-muted/30 rounded-xl border border-dashed border-primary/20 space-y-4">
                    <Label className="text-[10px] font-black uppercase text-primary flex items-center gap-2">
                       Horarios de Ordeño
                    </Label>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5"><Label className="text-xs">Inicio Ordeño (Hr)</Label><Input name="iniciarOrdeño" type="number" defaultValue={editingConfig?.iniciarOrdeño} /></div>
                      <div className="space-y-1.5"><Label className="text-xs">Primer Ordeño (Hr)</Label><Input name="primerOrdeño" type="number" defaultValue={editingConfig?.primerOrdeño} /></div>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>

              <DialogFooter className="gap-2 mt-8 pt-4 border-t">
                <Button type="button" variant="ghost" onClick={() => setIsEditOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={saving} className="bg-primary hover:bg-secondary font-bold px-8">
                  {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                  Guardar Todos los Cambios
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
