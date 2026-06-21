
"use client";

import { useState, useMemo, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useDoc, useCollection, useFirestore, useUser } from "@/firebase";
import { Grupo, Lote, Potrero, Empresa, AsignacionPotrero, AsignacionLote } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Edit, 
  Trash2, 
  ArrowLeft, 
  Users, 
  Loader2, 
  ShieldAlert,
  Layers,
  AlertCircle,
  Activity,
  Tags,
  CheckCircle2,
  Box,
  Filter
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { collection, addDoc, doc, updateDoc, deleteDoc, serverTimestamp, Timestamp } from "firebase/firestore";
import { DataTableFilterBar } from "@/components/DataTableFilterBar";
import { DataTablePagination } from "@/components/DataTablePagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { format } from "date-fns";

const PROPOSITOS_DEFAULT = ['Producción Leche', 'Engorde / Ceba', 'Sanidad', 'Reemplazo Novillas', 'Reemplazo Machos', 'Preparto', 'Venta', 'Celo Activo'];

export default function GruposFincaPage() {
  const { empresaId, fincaId } = useParams();
  const router = useRouter();
  const db = useFirestore();
  const { toast } = useToast();
  const { user } = useUser();

  const { data: userProfile } = useDoc(user ? `users/${user.uid}` : null);
  const isGlobalAdmin = userProfile?.role === 'Administrator';

  const { data: empresaRaw, loading: loadingEmpresa } = useDoc(`empresas/${empresaId}`);
  const { data: fincaRaw, loading: loadingFinca } = useDoc(`empresas/${empresaId}/fincas/${fincaId}`);
  const { data: gruposRaw, loading: loadingGrupos } = useCollection(`empresas/${empresaId}/fincas/${fincaId}/grupos`);
  const { data: lotesRaw } = useCollection(`empresas/${empresaId}/fincas/${fincaId}/lotes`);
  const { data: potrerosRaw } = useCollection(`empresas/${empresaId}/fincas/${fincaId}/potreros`);

  const empresa = empresaRaw as Empresa;
  const finca = fincaRaw;
  const grupos = (gruposRaw as Grupo[]) || [];
  const lotes = (lotesRaw as Lote[]) || [];
  const potreros = (potrerosRaw as Potrero[]) || [];

  const isReadOnly = useMemo(() => {
    if (!empresa || !finca) return true;
    return empresa.estado !== 'ACTIVO' || !finca.activo;
  }, [empresa, finca]);

  const [search, setSearch] = useState("");
  const [purposeFilter, setPurposeFilter] = useState("ALL");
  const [loteFilter, setLoteFilter] = useState("ALL");
  const [potreroFilter, setPotreroFilter] = useState("ALL");
  
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingGrupo, setEditingGrupo] = useState<Grupo | null>(null);
  const [saving, setSaving] = useState(false);

  const [isActive, setIsActive] = useState(true);
  const [selectedLotes, setSelectedLotes] = useState<string[]>([]);
  const [selectedPotreros, setSelectedPotreros] = useState<string[]>([]);
  const [cargaActual, setCargaActual] = useState<number>(0);
  const [propositoCustom, setPropositoCustom] = useState("");
  const [useCustomProposito, setUseCustomProposito] = useState(false);

  useEffect(() => {
    if (isEditOpen && editingGrupo) {
      setIsActive(editingGrupo.activo ?? true);
      setSelectedLotes(editingGrupo.lotesAsignados?.map(l => l.loteId) || []);
      setSelectedPotreros(editingGrupo.potrerosAsignados?.map(p => p.potreroId) || []);
      setCargaActual(editingGrupo.cargaActual || 0);
      
      const isDefault = PROPOSITOS_DEFAULT.includes(editingGrupo.proposito);
      setUseCustomProposito(!isDefault);
      setPropositoCustom(editingGrupo.proposito);
    } else if (isCreateOpen) {
      setIsActive(true);
      setSelectedLotes([]);
      setSelectedPotreros([]);
      setCargaActual(0);
      setUseCustomProposito(false);
      setPropositoCustom("");
    }
  }, [isEditOpen, isCreateOpen, editingGrupo]);

  // Obtener propósitos únicos de los registros existentes (incluyendo personalizados)
  const availablePurposes = useMemo(() => {
    const set = new Set<string>(PROPOSITOS_DEFAULT);
    grupos.forEach(g => {
      if (g.proposito) set.add(g.proposito);
    });
    return Array.from(set).sort();
  }, [grupos]);

  const stats = useMemo(() => {
    const total = grupos.length;
    const totalCarga = grupos.reduce((acc, g) => acc + (g.cargaActual || 0), 0);
    return { total, totalCarga };
  }, [grupos]);

  const filteredGrupos = useMemo(() => {
    return grupos.filter(g => {
      const matchesSearch = g.nombre?.toLowerCase().includes(search.toLowerCase()) || 
                           g.codigo?.toString().includes(search) || 
                           g.proposito?.toLowerCase().includes(search.toLowerCase());
      
      const matchesPurpose = purposeFilter === "ALL" || g.proposito === purposeFilter;
      
      const matchesLote = loteFilter === "ALL" || 
                         g.lotesAsignados?.some(l => l.loteId === loteFilter);
      
      const matchesPotrero = potreroFilter === "ALL" || 
                            g.potrerosAsignados?.some(p => p.potreroId === potreroFilter);

      return matchesSearch && matchesPurpose && matchesLote && matchesPotrero;
    }).sort((a, b) => a.codigo - b.codigo);
  }, [grupos, search, purposeFilter, loteFilter, potreroFilter]);

  const paginatedGrupos = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredGrupos.slice(start, start + pageSize);
  }, [filteredGrupos, currentPage, pageSize]);

  const nextCodigo = grupos.length > 0 ? Math.max(...grupos.map(g => g.codigo || 0)) + 1 : 1;

  const handleSave = async (event: React.FormEvent<HTMLFormElement>, isEdit: boolean) => {
    event.preventDefault();
    if (isReadOnly) return;
    
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const now = Timestamp.now();
    
    const lotesAsignados: AsignacionLote[] = selectedLotes.map(id => {
      const l = lotes.find(lote => lote.id === id);
      return {
        loteId: id,
        nombre: l?.nombre || "N/A",
        fechaAsignacion: now,
        activo: true
      };
    });

    const potrerosAsignados: AsignacionPotrero[] = selectedPotreros.map(id => {
      const p = potreros.find(pot => pot.id === id);
      return {
        potreroId: id,
        nombre: p?.nombre || "N/A",
        fechaAsignacion: now,
        activo: true
      };
    });

    const payload = {
      codigo: Number(formData.get("codigo")),
      nombre: formData.get("nombre"),
      descripcion: formData.get("descripcion") || "",
      proposito: useCustomProposito ? propositoCustom : formData.get("proposito"),
      cargaActual: Number(formData.get("cargaActual") || 0),
      fechaCreacion: Timestamp.fromDate(new Date(formData.get("fechaCreacion") as string)),
      lotesAsignados,
      potrerosAsignados,
      empresaId,
      fincaId,
      activo: isActive,
      ultimaActualizacion: serverTimestamp(),
    };

    try {
      if (isEdit && editingGrupo?.id) {
        await updateDoc(doc(db, `empresas/${empresaId}/fincas/${fincaId}/grupos`, editingGrupo.id), payload);
        toast({ title: "Grupo Actualizado" });
        setIsEditOpen(false);
      } else {
        await addDoc(collection(db, `empresas/${empresaId}/fincas/${fincaId}/grupos`), {
          ...payload,
          fechaRegistro: serverTimestamp(),
        });
        toast({ title: "Grupo Registrado" });
        setIsCreateOpen(false);
      }
    } catch (e) {
      toast({ variant: "destructive", title: "Error al guardar" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (g: Grupo) => {
    if (isReadOnly) return;
    if ((g.cargaActual || 0) > 0) {
      toast({ variant: "destructive", title: "Eliminación Denegada", description: "No puedes eliminar un grupo que tiene carga animal asignada." });
      return;
    }
    if (!confirm(`¿Seguro que deseas eliminar "${g.nombre}"?`)) return;
    try {
      await deleteDoc(doc(db, `empresas/${empresaId}/fincas/${fincaId}/grupos`, g.id!));
      toast({ title: "Grupo eliminado" });
    } catch (e) {
      toast({ variant: "destructive", title: "Error al eliminar" });
    }
  };

  const toggleLote = (id: string) => {
    setSelectedLotes(prev => prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]);
  };

  const togglePotrero = (id: string) => {
    setSelectedPotreros(prev => prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]);
  };

  if (loadingFinca || loadingGrupos || loadingEmpresa) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
        <p className="text-primary font-bold animate-pulse">Sincronizando grupos especializados de finca...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="p-2.5 rounded-full bg-white shadow-sm hover:bg-muted border transition-colors">
            <ArrowLeft className="w-5 h-5 text-primary" />
          </button>
          <div>
            <h1 className="text-3xl font-headline font-bold text-primary">Grupos Especializados: {finca?.nombre}</h1>
            <p className="text-sm text-muted-foreground font-medium">Manejo de hato por propósitos específicos.</p>
          </div>
        </div>
        {!isReadOnly && (
          <Button size="lg" onClick={() => setIsCreateOpen(true)} className="gap-2 bg-primary font-bold h-12 shadow-lg px-8">
            <Plus className="w-5 h-5" /> Nuevo Grupo
          </Button>
        )}
      </div>

      {isReadOnly && (
        <Alert className="bg-destructive/5 border-destructive/20 text-destructive border-l-4">
          <ShieldAlert className="h-4 w-4" />
          <AlertTitle className="font-black text-xs uppercase tracking-widest">Modo Solo Lectura</AlertTitle>
          <AlertDescription className="text-xs font-medium">No se permiten modificaciones debido al estado del sistema.</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <KPICard title="Total Grupos" value={stats.total.toString()} icon={<Tags className="text-primary" />} color="bg-primary/10" />
        <KPICard title="Carga Consolidada" value={`${stats.totalCarga.toFixed(1)} U.G.G`} icon={<Activity className="text-secondary" />} color="bg-secondary/10" />
      </div>

      <Card className="border-none shadow-sm overflow-hidden bg-white">
        <DataTableFilterBar 
          searchValue={search} 
          onSearchChange={setSearch} 
          onClear={() => { 
            setSearch(""); 
            setPurposeFilter("ALL");
            setLoteFilter("ALL");
            setPotreroFilter("ALL");
          }}
          placeholder="Buscar por código, nombre o propósito..."
        >
          <div className="flex flex-wrap gap-2 w-full lg:w-auto">
            <Select value={purposeFilter} onValueChange={setPurposeFilter}>
              <SelectTrigger className="w-full sm:w-[160px] h-9 text-[10px] font-black uppercase bg-white">
                <SelectValue placeholder="Propósito" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos Propósitos</SelectItem>
                {availablePurposes.map(p => (
                  <SelectItem key={p} value={p}>{p}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={loteFilter} onValueChange={setLoteFilter}>
              <SelectTrigger className="w-full sm:w-[150px] h-9 text-[10px] font-black uppercase bg-white">
                <SelectValue placeholder="Lote" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos Lotes</SelectItem>
                {lotes.map(l => (
                  <SelectItem key={l.id} value={l.id!}>{l.nombre}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={potreroFilter} onValueChange={setPotreroFilter}>
              <SelectTrigger className="w-full sm:w-[150px] h-9 text-[10px] font-black uppercase bg-white">
                <SelectValue placeholder="Potrero" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos Potreros</SelectItem>
                {potreros.map(p => (
                  <SelectItem key={p.id} value={p.id!}>{p.nombre}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </DataTableFilterBar>

        <div className="hidden md:block">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead className="w-16 text-center text-[10px] font-black uppercase">Cód</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Nombre / Propósito</TableHead>
                <TableHead className="text-[10px] font-black uppercase text-center">Carga (U.G.G)</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Vinculaciones (Lotes / Potreros)</TableHead>
                <TableHead className="text-[10px] font-black uppercase text-right pr-6">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedGrupos.map(g => (
                <TableRow key={g.id} className={cn("hover:bg-muted/5 transition-colors group", !g.activo && "opacity-60")}>
                  <TableCell className="text-center font-data font-bold text-primary">{g.codigo}</TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-bold text-sm text-foreground flex items-center gap-2">{g.nombre}{!g.activo && <Badge variant="destructive" className="h-4 text-[8px]">OFF</Badge>}</span>
                      <Badge variant="outline" className="w-fit text-[9px] uppercase font-black tracking-tighter text-primary border-primary/20 mt-1">{g.proposito}</Badge>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="inline-flex items-center gap-1.5 bg-primary/5 px-2.5 py-1 rounded-lg border border-primary/10">
                      <Activity className="w-3 h-3 text-primary opacity-50" />
                      <span className="font-data font-bold text-primary text-xs">{g.cargaActual || 0}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap gap-1">
                        <span className="text-[9px] font-black uppercase text-muted-foreground mr-1">Lotes:</span>
                        {g.lotesAsignados?.slice(0, 2).map(l => (
                          <Badge key={l.loteId} variant="secondary" className="text-[9px] font-bold h-4 bg-accent/10 text-accent-foreground border-accent/20">{l.nombre}</Badge>
                        ))}
                        {g.lotesAsignados && g.lotesAsignados.length > 2 && <span className="text-[9px] font-bold opacity-50">+{g.lotesAsignados.length - 2}</span>}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <span className="text-[9px] font-black uppercase text-muted-foreground mr-1">Pots:</span>
                        {g.potrerosAsignados?.slice(0, 2).map(p => (
                          <Badge key={p.potreroId} variant="outline" className="text-[9px] font-bold h-4 border-primary/20 text-primary bg-primary/5">{p.nombre}</Badge>
                        ))}
                        {g.potrerosAsignados && g.potrerosAsignados.length > 2 && <span className="text-[9px] font-bold opacity-50">+{g.potrerosAsignados.length - 2}</span>}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditingGrupo(g); setIsEditOpen(true); }} disabled={isReadOnly}><Edit className="w-3.5 h-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/5" onClick={() => handleDelete(g)} disabled={isReadOnly || (g.cargaActual || 0) > 0}><Trash2 className="w-3.5 h-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {paginatedGrupos.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-muted-foreground italic">No se encontraron grupos para los filtros seleccionados.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <div className="grid grid-cols-1 gap-4 md:hidden p-4 bg-muted/5">
          {paginatedGrupos.map(g => (
            <Card key={g.id} className={cn("border shadow-none bg-white", !g.activo && "border-l-4 border-l-destructive")}>
              <CardContent className="p-4 space-y-4">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center font-data font-bold bg-primary/10 text-primary">{g.codigo}</div>
                    <div>
                      <p className="font-bold text-primary">{g.nombre}</p>
                      <p className="text-[9px] uppercase font-black text-muted-foreground">{g.proposito}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant="secondary" className="font-data font-bold block mb-1">{g.cargaActual || 0} U.G.G</Badge>
                  </div>
                </div>

                <div className="py-3 border-y border-dashed space-y-3">
                  <div className="space-y-1.5">
                    <p className="text-[9px] uppercase font-black text-muted-foreground flex items-center gap-1.5">
                      <Tags className="w-3 h-3 text-accent" /> Lotes Vinculados
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {g.lotesAsignados && g.lotesAsignados.length > 0 ? (
                        g.lotesAsignados.map(l => (
                          <Badge key={l.loteId} variant="secondary" className="text-[9px] font-bold h-4 bg-accent/10 text-accent-foreground border-accent/20">
                            {l.nombre}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-[10px] text-muted-foreground italic">Ninguno</span>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[9px] uppercase font-black text-muted-foreground flex items-center gap-1.5">
                      <Layers className="w-3 h-3 text-primary" /> Potreros de Ubicación
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {g.potrerosAsignados && g.potrerosAsignados.length > 0 ? (
                        g.potrerosAsignados.map(p => (
                          <Badge key={p.potreroId} variant="outline" className="text-[9px] font-bold h-4 border-primary/20 text-primary bg-primary/5">
                            {p.nombre}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-[10px] text-muted-foreground italic">Ninguno</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <Button variant="outline" size="sm" className="h-9 px-4 font-bold" onClick={() => { setEditingGrupo(g); setIsEditOpen(true); }} disabled={isReadOnly}>Editar</Button>
                  <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive bg-destructive/5" onClick={() => handleDelete(g)} disabled={isReadOnly || (g.cargaActual || 0) > 0}><Trash2 className="w-4 h-4" /></Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {paginatedGrupos.length === 0 && (
            <div className="py-10 text-center text-muted-foreground italic bg-white rounded-xl border border-dashed">
              No hay grupos registrados bajo estos criterios.
            </div>
          )}
        </div>

        <DataTablePagination totalItems={filteredGrupos.length} pageSize={pageSize} onPageSizeChange={setPageSize} currentPage={currentPage} onPageChange={setCurrentPage} label="grupos" />
      </Card>

      <Dialog open={isCreateOpen || isEditOpen} onOpenChange={(v) => { if(!v) { setIsCreateOpen(false); setIsEditOpen(false); } }}>
        <DialogContent className="sm:max-w-[800px] max-h-[95vh] overflow-y-auto">
          <form onSubmit={(e) => handleSave(e, isEditOpen)}>
            <DialogHeader>
              <div className="flex justify-between items-start w-full pr-8">
                <DialogTitle className="flex items-center gap-2 text-2xl font-headline">
                  <Box className="w-6 h-6 text-primary" />
                  {isEditOpen ? `Editar Grupo: ${editingGrupo?.nombre}` : 'Nuevo Grupo Especializado'}
                </DialogTitle>
                {isEditOpen && (
                  <div className="flex items-center gap-2 bg-muted/50 px-3 py-1.5 rounded-xl border">
                    <Label htmlFor="active_g" className="text-[10px] font-black uppercase text-primary">Activo</Label>
                    <Switch id="active_g" checked={isActive} onCheckedChange={setIsActive} disabled={(editingGrupo?.cargaActual || 0) > 0} />
                  </div>
                )}
              </div>
            </DialogHeader>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-6">
              <div className="space-y-6">
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground">Código</Label><Input name="codigo" type="number" defaultValue={isEditOpen ? editingGrupo?.codigo : nextCodigo} required /></div>
                  <div className="col-span-2 space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground">Nombre</Label><Input name="nombre" defaultValue={editingGrupo?.nombre} required /></div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Propósito del Grupo</Label>
                  {useCustomProposito ? (
                    <div className="flex gap-2">
                      <Input value={propositoCustom} onChange={e => setPropositoCustom(e.target.value)} placeholder="Escribe el propósito..." className="flex-1" />
                      <Button type="button" variant="outline" size="sm" onClick={() => setUseCustomProposito(false)}>Volver a Lista</Button>
                    </div>
                  ) : (
                    <Select name="proposito" defaultValue={editingGrupo?.proposito || PROPOSITOS_DEFAULT[0]} onValueChange={v => v === 'OTRO' && setUseCustomProposito(true)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {PROPOSITOS_DEFAULT.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                        <SelectItem value="OTRO" className="font-bold text-accent">-- OTRO (Personalizado) --</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </div>

                <div className="p-4 bg-primary/5 rounded-2xl border border-primary/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-[10px] uppercase font-black text-primary flex items-center gap-2">
                      <Activity className="w-3 h-3" /> Carga Animal Actual (U.G.G)
                    </Label>
                    {isGlobalAdmin && <Badge variant="outline" className="text-[8px] font-black uppercase text-accent border-accent/20">Ajuste Manual</Badge>}
                  </div>
                  <Input 
                    name="cargaActual" 
                    type="number" 
                    step="0.01" 
                    defaultValue={cargaActual} 
                    readOnly={!isGlobalAdmin}
                    className={cn(!isGlobalAdmin && "bg-muted cursor-not-allowed opacity-70", "font-data font-bold text-lg h-11")}
                  />
                  {!isGlobalAdmin && <p className="text-[9px] text-muted-foreground italic leading-tight">* Campo sincronizado automáticamente con el inventario animal.</p>}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Fecha Creación</Label>
                  <Input 
                    name="fechaCreacion" 
                    type="date" 
                    defaultValue={isEditOpen && editingGrupo?.fechaCreacion instanceof Timestamp ? format(editingGrupo.fechaCreacion.toDate(), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd')} 
                    required 
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Descripción / Observaciones</Label>
                  <Textarea name="descripcion" defaultValue={editingGrupo?.descripcion} placeholder="Detalles del grupo..." className="h-24 resize-none" />
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-4">
                  <Label className="text-[10px] uppercase font-black text-primary flex items-center gap-2"><CheckCircle2 className="w-3 h-3" /> Lotes Vinculados</Label>
                  <div className="border rounded-2xl p-4 h-[200px] overflow-y-auto bg-muted/20 space-y-2">
                    {lotes.filter(l => l.activo).map(l => (
                      <div key={l.id} className="flex items-center space-x-3 p-2 rounded-lg hover:bg-white transition-colors cursor-pointer group">
                        <Checkbox id={`lote_${l.id}`} checked={selectedLotes.includes(l.id!)} onCheckedChange={() => toggleLote(l.id!)} />
                        <label htmlFor={`lote_${l.id}`} className="text-sm font-medium leading-none cursor-pointer flex-1">{l.nombre}</label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <Label className="text-[10px] uppercase font-black text-primary flex items-center gap-2"><Layers className="w-3 h-3" /> Potreros de Ubicación</Label>
                  <div className="border rounded-2xl p-4 h-[200px] overflow-y-auto bg-muted/20 space-y-2">
                    {potreros.filter(p => p.activo).map(p => (
                      <div key={p.id} className="flex items-center space-x-3 p-2 rounded-lg hover:bg-white transition-colors cursor-pointer group">
                        <Checkbox id={`pot_${p.id}`} checked={selectedPotreros.includes(p.id!)} onCheckedChange={() => togglePotrero(p.id!)} />
                        <label htmlFor={`pot_${p.id}`} className="text-sm font-medium leading-none cursor-pointer flex-1">{p.nombre}</label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 border-t pt-4">
              <Button type="button" variant="ghost" onClick={() => { setIsCreateOpen(false); setIsEditOpen(false); }}>Cerrar</Button>
              <Button type="submit" className="bg-primary font-bold px-10" disabled={saving || isReadOnly}>
                {saving ? "Procesando..." : isEditOpen ? "Actualizar Grupo" : "Registrar Grupo"}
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
    <Card className="border-none shadow-sm bg-white overflow-hidden">
      <CardContent className="p-5 flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest leading-none">{title}</p>
          <p className="text-2xl font-data font-bold text-primary">{value}</p>
        </div>
        <div className={cn("p-3 rounded-2xl", color)}>{icon}</div>
      </CardContent>
    </Card>
  );
}
