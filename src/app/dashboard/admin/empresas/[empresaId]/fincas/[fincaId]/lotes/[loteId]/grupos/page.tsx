
"use client";

import { useState, useMemo, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useDoc, useCollection, useFirestore, useUser } from "@/firebase";
import { Grupo, Lote, Potrero, Empresa, AsignacionPotrero, GrupoCategoria } from "@/lib/types";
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
  Filter, 
  LayoutDashboard,
  ShieldAlert,
  Layers,
  AlertCircle,
  Activity,
  Tags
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

const CATEGORIAS: GrupoCategoria[] = ['PRODUCCIÓN', 'REEMPLAZO', 'CEBA', 'CRÍA', 'SELECCIÓN', 'VENTA', 'SANIDAD'];
const SUBCATEGORIAS = ['LECHE', 'CARNE', 'DOBLE PROPÓSITO', 'PREPARTO', 'POSTPARTO', 'SECAS', 'PREÑADAS', 'VACÍAS', 'REEMPLAZO NOVILLAS', 'REEMPLAZO MACHOS'];

export default function GruposPage() {
  const { empresaId, fincaId, loteId } = useParams();
  const router = useRouter();
  const db = useFirestore();
  const { toast } = useToast();
  const { user } = useUser();

  const { data: userProfile } = useDoc(user ? `users/${user.uid}` : null);
  const isGlobalAdmin = userProfile?.role === 'Administrator';

  const { data: empresaRaw, loading: loadingEmpresa } = useDoc(`empresas/${empresaId}`);
  const { data: fincaRaw, loading: loadingFinca } = useDoc(`empresas/${empresaId}/fincas/${fincaId}`);
  const { data: loteRaw, loading: loadingLote } = useDoc(`empresas/${empresaId}/fincas/${fincaId}/lotes/${loteId}`);
  const { data: gruposRaw, loading: loadingGrupos } = useCollection(`empresas/${empresaId}/fincas/${fincaId}/lotes/${loteId}/grupos`);
  const { data: potrerosRaw } = useCollection(`empresas/${empresaId}/fincas/${fincaId}/potreros`);

  const empresa = empresaRaw as Empresa;
  const finca = fincaRaw;
  const lote = loteRaw as Lote;
  const grupos = (gruposRaw as Grupo[]) || [];
  const potreros = (potrerosRaw as Potrero[]) || [];

  const isReadOnly = useMemo(() => {
    if (!empresa || !finca) return true;
    return empresa.estado !== 'ACTIVO' || !finca.activo;
  }, [empresa, finca]);

  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingGrupo, setEditingGrupo] = useState<Grupo | null>(null);
  const [saving, setSaving] = useState(false);

  const [isActive, setIsActive] = useState(true);
  const [selectedPotreros, setSelectedPotreros] = useState<string[]>([]);
  const [animalesActuales, setAnimalesActuales] = useState<number>(0);

  useEffect(() => {
    if (isEditOpen && editingGrupo) {
      setIsActive(editingGrupo.activo ?? true);
      setSelectedPotreros(editingGrupo.potrerosAsignados?.map(p => p.potreroId) || []);
      setAnimalesActuales(editingGrupo.animalesActuales || 0);
    } else if (isCreateOpen) {
      setIsActive(true);
      setSelectedPotreros([]);
      setAnimalesActuales(0);
    }
  }, [isEditOpen, isCreateOpen, editingGrupo]);

  const stats = useMemo(() => {
    const total = grupos.length;
    const totalAnimales = grupos.reduce((acc, g) => acc + (g.animalesActuales || 0), 0);
    return { total, totalAnimales };
  }, [grupos]);

  const filteredGrupos = useMemo(() => {
    return grupos.filter(g => {
      const matchesSearch = g.nombre?.toLowerCase().includes(search.toLowerCase()) || g.codigo?.toString().includes(search);
      const matchesCat = catFilter === "ALL" || g.categoria === catFilter;
      return matchesSearch && matchesCat;
    }).sort((a, b) => a.codigo - b.codigo);
  }, [grupos, search, catFilter]);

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
      categoria: formData.get("categoria"),
      subcategoria: formData.get("subcategoria"),
      capacidadMaxima: Number(formData.get("capacidadMaxima") || 0),
      animalesActuales: Number(formData.get("animalesActuales") || 0),
      fechaCreacion: Timestamp.fromDate(new Date(formData.get("fechaCreacion") as string)),
      potrerosAsignados,
      empresaId,
      fincaId,
      loteId,
      activo: isActive,
      ultimaActualizacion: serverTimestamp(),
    };

    try {
      if (isEdit && editingGrupo?.id) {
        await updateDoc(doc(db, `empresas/${empresaId}/fincas/${fincaId}/lotes/${loteId}/grupos`, editingGrupo.id), payload);
        toast({ title: "Grupo Actualizado" });
        setIsEditOpen(false);
      } else {
        await addDoc(collection(db, `empresas/${empresaId}/fincas/${fincaId}/lotes/${loteId}/grupos`), {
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
    if ((g.animalesActuales || 0) > 0) {
      toast({ variant: "destructive", title: "Eliminación Denegada", description: "No puedes eliminar un grupo que tiene animales asignados." });
      return;
    }
    if (!confirm(`¿Seguro que deseas eliminar "${g.nombre}"?`)) return;
    try {
      await deleteDoc(doc(db, `empresas/${empresaId}/fincas/${fincaId}/lotes/${loteId}/grupos`, g.id!));
      toast({ title: "Grupo eliminado" });
    } catch (e) {
      toast({ variant: "destructive", title: "Error al eliminar" });
    }
  };

  const togglePotrero = (id: string) => {
    setSelectedPotreros(prev => 
      prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]
    );
  };

  if (loadingFinca || loadingLote || loadingGrupos || loadingEmpresa) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
        <p className="text-primary font-bold animate-pulse">Sincronizando grupos especializados...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="p-2.5 rounded-full bg-white shadow-sm hover:bg-muted border">
            <ArrowLeft className="w-5 h-5 text-primary" />
          </button>
          <div>
            <h1 className="text-3xl font-headline font-bold text-primary">Grupos: {lote?.nombre}</h1>
            <p className="text-sm text-muted-foreground font-medium">Subdivisión operativa de animales.</p>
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
        <KPICard title="Población Total" value={stats.totalAnimales.toString()} icon={<Activity className="text-secondary" />} color="bg-secondary/10" />
      </div>

      <Card className="border-none shadow-sm overflow-hidden bg-white">
        <DataTableFilterBar searchValue={search} onSearchChange={setSearch} onClear={() => { setSearch(""); setCatFilter("ALL"); }}>
          <Select value={catFilter} onValueChange={setCatFilter}>
            <SelectTrigger className="w-[180px] h-9 text-[10px] font-black uppercase bg-white"><SelectValue placeholder="Categoría" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todas las Categorías</SelectItem>
              {CATEGORIAS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </DataTableFilterBar>

        <div className="hidden md:block">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead className="w-16 text-center text-[10px] font-black uppercase">Cód</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Nombre / Categoría</TableHead>
                <TableHead className="text-[10px] font-black uppercase text-center">Ocupación / Capacidad</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Ubicación</TableHead>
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
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-[9px] uppercase font-black tracking-tighter text-primary border-primary/20">{g.categoria}</Badge>
                        <span className="text-[10px] text-muted-foreground italic">{g.subcategoria}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="inline-flex flex-col items-center">
                      <div className="flex items-center gap-1.5 font-data font-bold text-sm text-primary">
                        <Users className="w-3.5 h-3.5 opacity-50" />
                        {g.animalesActuales} / {g.capacidadMaxima || '∞'}
                      </div>
                      <div className="w-24 h-1 bg-muted rounded-full mt-1.5 overflow-hidden">
                        <div 
                          className={cn("h-full", (g.animalesActuales / (g.capacidadMaxima || 1)) > 0.9 ? "bg-destructive" : "bg-secondary")} 
                          style={{ width: `${Math.min(100, (g.animalesActuales / (g.capacidadMaxima || 1)) * 100)}%` }} 
                        />
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1 max-w-[200px]">
                      {g.potrerosAsignados?.slice(0, 2).map(p => (
                        <Badge key={p.potreroId} variant="outline" className="text-[9px] font-bold h-5 border-primary/20 text-primary bg-primary/5">{p.nombre}</Badge>
                      ))}
                      {g.potrerosAsignados && g.potrerosAsignados.length > 2 && (
                        <span className="text-[9px] font-bold text-primary">+{g.potrerosAsignados.length - 2}</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditingGrupo(g); setIsEditOpen(true); }} disabled={isReadOnly}><Edit className="w-3.5 h-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/5" onClick={() => handleDelete(g)} disabled={isReadOnly || (g.animalesActuales || 0) > 0}><Trash2 className="w-3.5 h-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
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
                      <p className="text-[9px] uppercase font-black text-muted-foreground">{g.categoria}</p>
                    </div>
                  </div>
                  <Badge variant="secondary" className="font-data font-bold">{g.animalesActuales} Anim</Badge>
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <Button variant="outline" size="sm" className="h-9 px-4 font-bold" onClick={() => { setEditingGrupo(g); setIsEditOpen(true); }} disabled={isReadOnly}>Editar</Button>
                  <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive bg-destructive/5" onClick={() => handleDelete(g)} disabled={isReadOnly || (g.animalesActuales || 0) > 0}><Trash2 className="w-4 h-4" /></Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <DataTablePagination totalItems={filteredGrupos.length} pageSize={pageSize} onPageSizeChange={setPageSize} currentPage={currentPage} onPageChange={setCurrentPage} label="grupos" />
      </Card>

      <Dialog open={isCreateOpen || isEditOpen} onOpenChange={(v) => { if(!v) { setIsCreateOpen(false); setIsEditOpen(false); } }}>
        <DialogContent className="sm:max-w-[700px] max-h-[95vh] overflow-y-auto">
          <form onSubmit={(e) => handleSave(e, isEditOpen)}>
            <DialogHeader>
              <div className="flex justify-between items-start w-full pr-8">
                <DialogTitle className="flex items-center gap-2 text-2xl font-headline">
                  <Users className="w-6 h-6 text-primary" />
                  {isEditOpen ? `Editar Grupo: ${editingGrupo?.nombre}` : 'Nuevo Grupo Especializado'}
                </DialogTitle>
                {isEditOpen && (
                  <div className="flex items-center gap-2 bg-muted/50 px-3 py-1.5 rounded-xl border">
                    <Label htmlFor="active_g" className="text-[10px] font-black uppercase text-primary">Activo</Label>
                    <Switch id="active_g" checked={isActive} onCheckedChange={setIsActive} disabled={(editingGrupo?.animalesActuales || 0) > 0} />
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

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Categoría</Label>
                    <Select name="categoria" defaultValue={editingGrupo?.categoria || 'PRODUCCIÓN'} required>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{CATEGORIAS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Subcategoría</Label>
                    <Select name="subcategoria" defaultValue={editingGrupo?.subcategoria || 'LECHE'}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{SUBCATEGORIAS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-primary">Conteo Animales</Label>
                    <Input 
                      name="animalesActuales" 
                      type="number" 
                      defaultValue={animalesActuales} 
                      readOnly={!isGlobalAdmin}
                      className={cn(!isGlobalAdmin && "bg-muted cursor-not-allowed")}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Capacidad Máx</Label>
                    <Input name="capacidadMaxima" type="number" defaultValue={editingGrupo?.capacidadMaxima} />
                  </div>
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
              </div>

              <div className="space-y-4">
                <Label className="text-[10px] uppercase font-black text-primary flex items-center gap-2"><Layers className="w-3 h-3" /> Potreros Asignados</Label>
                <div className="border rounded-2xl p-4 h-[280px] overflow-y-auto bg-muted/20 space-y-3">
                  {potreros.filter(p => p.activo).map(p => (
                    <div key={p.id} className="flex items-center space-x-3 p-2 rounded-lg hover:bg-white transition-colors cursor-pointer group">
                      <Checkbox id={`pot_${p.id}`} checked={selectedPotreros.includes(p.id!)} onCheckedChange={() => togglePotrero(p.id!)} />
                      <label htmlFor={`pot_${p.id}`} className="text-sm font-medium leading-none cursor-pointer flex-1">{p.nombre}</label>
                    </div>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Descripción / Observaciones</Label>
                  <Textarea name="descripcion" defaultValue={editingGrupo?.descripcion} placeholder="Detalles del grupo..." className="h-20 resize-none" />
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
