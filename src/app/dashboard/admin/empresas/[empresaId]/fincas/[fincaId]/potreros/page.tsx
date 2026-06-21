
"use client";

import { useState, useMemo, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useDoc, useCollection, useFirestore } from "@/firebase";
import { Potrero, TipoPotrero, Tipografia, EstadoCercas, Empresa } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Edit, 
  Trash2, 
  ArrowLeft, 
  Layers, 
  Loader2, 
  Map as MapIcon, 
  TrendingUp, 
  Activity,
  AlertCircle,
  Fence,
  Clock,
  Thermometer,
  ShieldAlert
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { collection, addDoc, doc, updateDoc, deleteDoc, serverTimestamp } from "firebase/firestore";
import { DataTableFilterBar } from "@/components/DataTableFilterBar";
import { DataTablePagination } from "@/components/DataTablePagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";

const TIPOS_POTRERO: TipoPotrero[] = ['LECHE', 'ENGORDE', 'PASTO DE CORTE', 'GESTACIÓN', 'VACAS SECAS', 'CRÍAS', 'PARIDAS', 'MACHOS', 'OTRO'];
const TIPOGRAFIAS: Tipografia[] = ['LLANO', 'COLINADO', 'ONDULADO', 'FUERTEMENTE ONDULADO', 'SUAVEMENTE ONDULADO', 'MONTAÑOSO', 'SOBACADO', 'FUERTEMENTE SOBACADO'];
const ESTADOS_CERCAS: EstadoCercas[] = ['BUENAS', 'MALAS', 'REGULARES', 'VIEJAS', 'NUEVAS', 'NO HAY', 'EN REPARACIÓN', 'FRAUDADAS'];

export default function PotrerosPage() {
  const { empresaId, fincaId } = useParams();
  const router = useRouter();
  const db = useFirestore();
  const { toast } = useToast();

  const { data: empresaRaw, loading: loadingEmpresa } = useDoc(`empresas/${empresaId}`);
  const { data: fincaRaw, loading: loadingFinca } = useDoc(`empresas/${empresaId}/fincas/${fincaId}`);
  const { data: potrerosRaw, loading: loadingPotreros } = useCollection(`empresas/${empresaId}/fincas/${fincaId}/potreros`);

  const empresa = empresaRaw as Empresa;
  const finca = fincaRaw;
  const potreros = (potrerosRaw as Potrero[]) || [];

  // Lógica de restricción de edición (Empresa Activa y Finca Activa)
  const isReadOnly = useMemo(() => {
    if (!empresa || !finca) return true;
    return empresa.estado !== 'ACTIVO' || !finca.activo;
  }, [empresa, finca]);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingPotrero, setEditingPotrero] = useState<Potrero | null>(null);
  const [saving, setSaving] = useState(false);

  const [forraje, setForraje] = useState<number>(100);
  const [maleza, setMaleza] = useState<number>(0);
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (isEditOpen && editingPotrero) {
      setForraje(editingPotrero.porcentajeForraje ?? 100);
      setMaleza(editingPotrero.porcentajeMaleza ?? 0);
      setIsActive(editingPotrero.activo ?? true);
    } else if (isCreateOpen) {
      setForraje(100);
      setMaleza(0);
      setIsActive(true);
    }
  }, [isEditOpen, isCreateOpen, editingPotrero]);

  const handleForrajeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = Number(e.target.value);
    if (isNaN(val)) val = 0;
    if (val > 100) val = 100;
    if (val < 0) val = 0;
    setForraje(val);
    setMaleza(100 - val);
  };

  const handleMalezaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = Number(e.target.value);
    if (isNaN(val)) val = 0;
    if (val > 100) val = 100;
    if (val < 0) val = 0;
    setMaleza(val);
    setForraje(100 - val);
  };

  const stats = useMemo(() => {
    const totalHas = potreros.reduce((acc, p) => acc + (p.hectareas || 0), 0);
    const totalCarga = potreros.reduce((acc, p) => acc + (p.cargaActual || 0), 0);
    return { totalHas, totalPotreros: potreros.length, totalCarga };
  }, [potreros]);

  const filteredPotreros = useMemo(() => {
    return potreros.filter(p => {
      const matchesSearch = p.nombre?.toLowerCase().includes(search.toLowerCase()) || p.codigo?.toString().includes(search);
      const matchesType = typeFilter === "ALL" || p.tipo === typeFilter;
      return matchesSearch && matchesType;
    }).sort((a, b) => a.codigo - b.codigo);
  }, [potreros, search, typeFilter]);

  const paginatedPotreros = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredPotreros.slice(start, start + pageSize);
  }, [filteredPotreros, currentPage, pageSize]);

  const nextCodigo = potreros.length > 0 ? Math.max(...potreros.map(p => p.codigo || 0)) + 1 : 1;

  const handleSave = async (event: React.FormEvent<HTMLFormElement>, isEdit: boolean) => {
    event.preventDefault();
    if (isReadOnly) return;
    
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    
    if (forraje + maleza !== 100) {
      toast({ 
        variant: "destructive", 
        title: "Error de Cobertura", 
        description: "La suma de Forraje y Maleza debe ser exactamente 100%." 
      });
      setSaving(false);
      return;
    }

    const payload = {
      codigo: Number(formData.get("codigo")),
      nombre: formData.get("nombre"),
      tipo: formData.get("tipo"),
      hectareas: Number(formData.get("hectareas")),
      tipografia: formData.get("tipografia"),
      observacion: formData.get("observacion") || "",
      porcentajeForraje: forraje,
      porcentajeMaleza: maleza,
      capacidadCarga: Number(formData.get("capacidadCarga") || 0),
      cargaActual: Number(formData.get("cargaActual") || 0),
      arbolesLeguminosas: formData.get("arbolesLeguminosas") || "",
      arbolesOtros: formData.get("arbolesOtros") || "",
      diasEntradaAnimal: Number(formData.get("diasEntradaAnimal") || 0),
      diasDescanso: Number(formData.get("diasDescanso") || 0),
      estadoCercas: formData.get("estadoCercas"),
      empresaId,
      fincaId,
      activo: isActive,
      ultimaActualizacion: serverTimestamp(),
    };

    try {
      if (isEdit && editingPotrero?.id) {
        await updateDoc(doc(db, `empresas/${empresaId}/fincas/${fincaId}/potreros`, editingPotrero.id), payload);
        toast({ title: "Potrero Actualizado" });
        setIsEditOpen(false);
      } else {
        await addDoc(collection(db, `empresas/${empresaId}/fincas/${fincaId}/potreros`), {
          ...payload,
          fechaRegistro: serverTimestamp(),
          fechaCreacion: serverTimestamp(),
        });
        toast({ title: "Potrero Registrado" });
        setIsCreateOpen(false);
      }
    } catch (e) {
      toast({ variant: "destructive", title: "Error al guardar" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: Potrero) => {
    if (isReadOnly) return;
    
    // Validación: No eliminar si tiene carga animal
    if ((p.cargaActual || 0) > 0) {
      toast({
        variant: "destructive",
        title: "Eliminación Denegada",
        description: "No puedes eliminar un potrero que tiene animales asignados actualmente."
      });
      return;
    }

    if (!confirm(`¿Seguro que deseas eliminar "${p.nombre}"? Esta acción no se puede deshacer.`)) return;

    try {
      await deleteDoc(doc(db, `empresas/${empresaId}/fincas/${fincaId}/potreros`, p.id!));
      toast({ title: "Potrero eliminado exitosamente" });
    } catch (e) {
      toast({ variant: "destructive", title: "Error al eliminar" });
    }
  };

  if (loadingFinca || loadingPotreros || loadingEmpresa) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
        <p className="text-primary font-bold animate-pulse">Sincronizando divisiones de campo...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-full bg-white shadow-sm">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-headline font-bold text-primary">Potreros: {finca?.nombre}</h1>
            <div className="flex items-center gap-2">
              <p className="text-sm text-muted-foreground font-medium">Gestión de divisiones y capacidad de carga.</p>
              {!finca?.activo && <Badge variant="destructive" className="text-[10px] uppercase font-black">Finca Inactiva</Badge>}
            </div>
          </div>
        </div>
        {!isReadOnly && (
          <Button size="lg" onClick={() => setIsCreateOpen(true)} className="gap-2 bg-primary font-bold h-12 shadow-lg px-8">
            <Plus className="w-5 h-5" /> Nuevo Potrero
          </Button>
        )}
      </div>

      {isReadOnly && (
        <Alert className="bg-destructive/5 border-destructive/20 text-destructive border-l-4">
          <ShieldAlert className="h-4 w-4" />
          <AlertTitle className="font-black text-xs uppercase tracking-widest">Modo Solo Lectura</AlertTitle>
          <AlertDescription className="text-xs font-medium">
            {empresa?.estado !== 'ACTIVO' 
              ? `La empresa se encuentra en estado ${empresa?.estado}. Las funciones de edición están deshabilitadas.` 
              : "Esta finca está inactiva. No se permite realizar cambios en sus potreros."}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <KPICard title="Total Hectáreas" value={`${stats.totalHas.toFixed(1)} Has`} icon={<MapIcon className="text-secondary" />} color="bg-secondary/10" />
        <KPICard title="Divisiones" value={stats.totalPotreros.toString()} icon={<Layers className="text-primary" />} color="bg-primary/10" />
        <KPICard title="Carga Total" value={`${stats.totalCarga.toFixed(1)} U.G.G`} icon={<TrendingUp className="text-accent" />} color="bg-accent/10" />
      </div>

      <Card className="border-none shadow-sm overflow-hidden bg-white">
        <DataTableFilterBar 
          searchValue={search} 
          onSearchChange={setSearch} 
          onClear={() => { setSearch(""); setTypeFilter("ALL"); }}
          placeholder="Buscar potrero por nombre o código..."
        >
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[180px] h-9 text-[10px] font-black uppercase bg-white"><SelectValue placeholder="Tipo Pastoreo" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos los Tipos</SelectItem>
              {TIPOS_POTRERO.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
        </DataTableFilterBar>

        {/* VISTA DESKTOP */}
        <div className="hidden md:block">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead className="w-16 text-center text-[10px] font-black uppercase">Estado</TableHead>
                <TableHead className="w-16 text-center text-[10px] font-black uppercase">Cód</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Nombre / Tipo</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Área / Topog.</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Métricas Cobertura</TableHead>
                <TableHead className="text-right text-[10px] font-black uppercase">Carga U.G.G</TableHead>
                <TableHead className="w-24 text-right pr-6 text-[10px] font-black uppercase">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedPotreros.map(p => {
                const isOverloaded = (p.cargaActual || 0) > (p.capacidadCarga || 0);
                const hasAnimals = (p.cargaActual || 0) > 0;
                return (
                  <TableRow key={p.id} className={cn("hover:bg-muted/5 transition-colors group", !p.activo && "opacity-60")}>
                    <TableCell className="text-center">
                      <div className={cn("w-2.5 h-2.5 rounded-full mx-auto shadow-sm", p.activo ? "bg-secondary" : "bg-destructive")} title={p.activo ? "Potrero Habilitado" : "Potrero Deshabilitado"} />
                    </TableCell>
                    <TableCell className="text-center font-data font-bold text-primary">{p.codigo}</TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-bold text-sm text-foreground">{p.nombre}</span>
                        <span className="text-[10px] text-muted-foreground font-black tracking-widest">{p.tipo}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-data font-bold">{p.hectareas} Has</span>
                        <span className="text-[9px] uppercase font-bold text-muted-foreground">{p.tipografia}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1.5 w-32">
                        <div className="flex justify-between text-[9px] font-bold">
                          <span className="text-secondary">F: {p.porcentajeForraje}%</span>
                          <span className="text-destructive">M: {p.porcentajeMaleza}%</span>
                        </div>
                        <div className="h-1.5 w-full bg-destructive/20 rounded-full overflow-hidden flex">
                          <div className="h-full bg-secondary" style={{ width: `${p.porcentajeForraje}%` }} />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-data font-bold">
                      <div className="flex flex-col items-end">
                        <span className={cn(isOverloaded ? "text-destructive" : "text-secondary")}>
                          {p.cargaActual || 0} / {p.capacidadCarga || 0}
                        </span>
                        <div className="w-16 h-1 bg-muted rounded-full mt-1 overflow-hidden">
                          <div 
                            className={cn("h-full", isOverloaded ? "bg-destructive" : "bg-secondary")} 
                            style={{ width: `${Math.min(100, ((p.cargaActual || 0) / (p.capacidadCarga || 1)) * 100)}%` }} 
                          />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditingPotrero(p); setIsEditOpen(true); }} disabled={isReadOnly}>
                          <Edit className="w-3.5 h-3.5" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-destructive hover:bg-destructive/5" 
                          onClick={() => handleDelete(p)} 
                          disabled={isReadOnly || hasAnimals}
                          title={hasAnimals ? "No se puede eliminar con carga animal" : "Eliminar Potrero"}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {/* VISTA MOBILE */}
        <div className="grid grid-cols-1 gap-4 md:hidden p-4 bg-muted/5">
          {paginatedPotreros.map(p => {
            const isOverloaded = (p.cargaActual || 0) > (p.capacidadCarga || 0);
            const hasAnimals = (p.cargaActual || 0) > 0;
            return (
              <Card key={p.id} className={cn("border shadow-none bg-white", !p.activo && "border-l-4 border-l-destructive")}>
                <CardContent className="p-4 space-y-4">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center font-data font-bold", p.activo ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive")}>
                        {p.codigo}
                      </div>
                      <div>
                        <p className="font-bold text-primary flex items-center gap-2">
                          {p.nombre}
                          {!p.activo && <span className="text-[8px] bg-destructive text-white px-1.5 rounded-full">OFF</span>}
                        </p>
                        <p className="text-[10px] uppercase font-black text-muted-foreground tracking-tighter">{p.tipo}</p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="font-data font-bold">{p.hectareas} Has</Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-4 py-3 border-y border-dashed">
                    <div className="space-y-1">
                      <p className="text-[9px] uppercase font-bold text-muted-foreground flex items-center gap-1"><Fence className="w-2.5 h-2.5" /> Cercas</p>
                      <p className="text-[10px] font-bold uppercase">{p.estadoCercas}</p>
                    </div>
                    <div className="text-right space-y-1">
                      <p className="text-[9px] uppercase font-bold text-muted-foreground">Carga U.G.G</p>
                      <p className={cn("text-xs font-data font-bold", isOverloaded ? "text-destructive" : "text-secondary")}>
                        {p.cargaActual || 0} / {p.capacidadCarga || 0}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[9px] uppercase font-bold text-muted-foreground flex items-center gap-1"><Thermometer className="w-2.5 h-2.5" /> Forraje</p>
                      <p className="text-[10px] font-bold text-secondary">{p.porcentajeForraje}%</p>
                    </div>
                    <div className="text-right space-y-1">
                      <p className="text-[9px] uppercase font-bold text-muted-foreground">Maleza</p>
                      <p className="text-[10px] font-bold text-destructive">{p.porcentajeMaleza}%</p>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <Button variant="outline" size="sm" className="h-9 px-4 font-bold" onClick={() => { setEditingPotrero(p); setIsEditOpen(true); }} disabled={isReadOnly}>Editar</Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-9 w-9 text-destructive bg-destructive/5" 
                      onClick={() => handleDelete(p)} 
                      disabled={isReadOnly || hasAnimals}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {paginatedPotreros.length === 0 && !loadingPotreros && (
          <div className="h-48 flex flex-col items-center justify-center text-center p-8 text-muted-foreground italic">
            <Activity className="w-12 h-12 mb-4 opacity-10" />
            No hay potreros registrados en esta hacienda.
          </div>
        )}

        <DataTablePagination totalItems={filteredPotreros.length} pageSize={pageSize} onPageSizeChange={setPageSize} currentPage={currentPage} onPageChange={setCurrentPage} label="potreros" />
      </Card>

      {/* DIALOG DE CREACIÓN / EDICIÓN */}
      <Dialog open={isCreateOpen || isEditOpen} onOpenChange={(v) => { if(!v) { setIsCreateOpen(false); setIsEditOpen(false); } }}>
        <DialogContent className="sm:max-w-[750px] max-h-[95vh] overflow-y-auto">
          <form onSubmit={(e) => handleSave(e, isEditOpen)}>
            <DialogHeader>
              <div className="flex justify-between items-start w-full pr-8">
                <DialogTitle className="flex items-center gap-2 text-2xl font-headline">
                  <Layers className="w-6 h-6 text-primary" />
                  {isEditOpen ? `Ajustar Potrero: ${editingPotrero?.nombre}` : 'Configurar Nueva División'}
                </DialogTitle>
                {isEditOpen && (
                  <div className="flex items-center gap-2 bg-muted/50 px-3 py-1.5 rounded-xl border">
                    <Label htmlFor="active_p" className="text-[10px] font-black uppercase text-primary">Habilitado</Label>
                    <Switch 
                      id="active_p" 
                      checked={isActive} 
                      onCheckedChange={setIsActive} 
                      disabled={(editingPotrero?.cargaActual || 0) > 0} 
                    />
                  </div>
                )}
              </div>
              <DialogDescription>Define las características agronómicas y límites de ocupación animal.</DialogDescription>
              {isEditOpen && (editingPotrero?.cargaActual || 0) > 0 && (
                <p className="text-[9px] text-destructive font-bold uppercase mt-1 italic flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> No puedes deshabilitar un potrero con animales.
                </p>
              )}
            </DialogHeader>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6">
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Código</Label>
                    <Input name="codigo" type="number" defaultValue={isEditOpen ? editingPotrero?.codigo : nextCodigo} required />
                  </div>
                  <div className="col-span-2 space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Nombre del Potrero</Label>
                    <Input name="nombre" defaultValue={editingPotrero?.nombre} required />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Uso / Tipo de Pastoreo</Label>
                  <Select name="tipo" defaultValue={editingPotrero?.tipo || 'LECHE'} required>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{TIPOS_POTRERO.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-primary">Área (Has)</Label>
                    <Input name="hectareas" type="number" step="0.01" defaultValue={editingPotrero?.hectareas} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Relieve / Topografía</Label>
                    <Select name="tipografia" defaultValue={editingPotrero?.tipografia || 'LLANO'} required>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{TIPOGRAFIAS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Estado de Cercas</Label>
                  <Select name="estadoCercas" defaultValue={editingPotrero?.estadoCercas || 'BUENAS'}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{ESTADOS_CERCAS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>

                <div className="p-4 bg-muted/20 rounded-xl border border-dashed border-primary/20 space-y-4">
                  <p className="text-[10px] font-black uppercase text-primary flex items-center justify-between">
                    Cobertura Vegetal 
                    <span className="text-[9px] lowercase font-medium text-muted-foreground italic">(Suma automática 100%)</span>
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <Label className="text-[10px] font-bold">Forraje (%)</Label>
                      <Input type="number" value={forraje} onChange={handleForrajeChange} min={0} max={100} required />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] font-bold">Maleza (%)</Label>
                      <Input type="number" value={maleza} onChange={handleMalezaChange} min={0} max={100} required />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="p-4 bg-muted/20 rounded-xl border border-dashed space-y-4">
                  <p className="text-[10px] font-black uppercase text-secondary">Métricas de Manejo (U.G.G)</p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <Label className="text-[10px]">Capacidad Límite</Label>
                      <Input name="capacidadCarga" type="number" step="0.1" defaultValue={editingPotrero?.capacidadCarga} placeholder="Ej: 2.5" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px]">Ocupación Actual</Label>
                      <Input name="cargaActual" type="number" step="0.1" defaultValue={editingPotrero?.cargaActual} readOnly className="bg-muted cursor-not-allowed" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1"><Label className="text-[10px]">Días Permanencia</Label><Input name="diasEntradaAnimal" type="number" defaultValue={editingPotrero?.diasEntradaAnimal} /></div>
                    <div className="space-y-1"><Label className="text-[10px]">Días Recuperación</Label><Input name="diasDescanso" type="number" defaultValue={editingPotrero?.diasDescanso} /></div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Observaciones Agronómicas</Label>
                  <Textarea name="observacion" defaultValue={editingPotrero?.observacion} placeholder="Especies predominantes, limitantes de agua, etc..." className="h-24 resize-none" />
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 border-t pt-4">
              <Button type="button" variant="ghost" onClick={() => { setIsCreateOpen(false); setIsEditOpen(false); }}>Cerrar</Button>
              <Button type="submit" className="bg-primary font-bold px-10" disabled={saving || isReadOnly}>
                {saving ? "Procesando..." : isEditOpen ? "Guardar Cambios" : "Registrar Potrero"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function KPICard({ title, value, icon, color }: { title: string, value: string, icon: React.ReactNode, color: string }) {
  return (
    <Card className="border-none shadow-sm bg-white">
      <CardContent className="pt-6 flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest leading-none mb-1">{title}</p>
          <p className="text-2xl font-data font-bold text-primary">{value}</p>
        </div>
        <div className={cn("p-3 rounded-2xl", color)}>{icon}</div>
      </CardContent>
    </Card>
  );
}
