
"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useFirestore, useCollection, useUser, useDoc } from "@/firebase";
import { Raza, EspecieRaza, PropositoRaza, FertilidadRaza, TemperamentoRaza, DificultadParto } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Plus, 
  Edit, 
  Trash2, 
  ArrowLeft, 
  Dna, 
  Loader2, 
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Globe,
  Dna as Genetics,
  Scale,
  Milk,
  Activity,
  Zap,
  Info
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
import { Badge } from "@/components/ui/badge";
import { AccessDeniedState } from "@/components/AccessDeniedState";

const ESPECIES: EspecieRaza[] = ['BOVINO', 'OVINO', 'PORCINO', 'CAPRINO', 'EQUINO', 'AVÍCOLA', 'OTRO'];
const PROPOSITOS: PropositoRaza[] = ['LECHE', 'CARNE', 'DOBLE PROPÓSITO', 'TRABAJO', 'COMPAÑÍA', 'OTRO'];
const FERTILIDADES: FertilidadRaza[] = ['ALTA', 'MEDIA', 'BAJA'];
const TEMPERAMENTOS: TemperamentoRaza[] = ['DOCIL', 'NORMAL', 'AGRESIVO'];
const DIFICULTADES: DificultadParto[] = ['BAJA', 'MEDIA', 'ALTA'];

export default function RazasGlobalPage() {
  const router = useRouter();
  const db = useFirestore();
  const { toast } = useToast();
  const { user } = useUser();

  const { data: profile } = useDoc(user ? `users/${user.uid}` : null);
  const isGlobalAdmin = profile?.role === 'Administrator';

  const { data: razasRaw, loading: loadingRazas } = useCollection("razas");
  const razas = (razasRaw as Raza[]) || [];

  const [search, setSearch] = useState("");
  const [especieFilter, setEspecieFilter] = useState("ALL");
  const [propositoFilter, setPropositoFilter] = useState("ALL");
  
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingRaza, setEditingRaza] = useState<Raza | null>(null);
  const [saving, setSaving] = useState(false);

  const filteredRazas = useMemo(() => {
    return razas.filter(r => {
      const matchesSearch = r.nombre?.toLowerCase().includes(search.toLowerCase());
      const matchesEspecie = especieFilter === "ALL" || r.especie === especieFilter;
      const matchesProposito = propositoFilter === "ALL" || r.proposito === propositoFilter;
      return matchesSearch && matchesEspecie && matchesProposito;
    }).sort((a, b) => a.nombre.localeCompare(b.nombre));
  }, [razas, search, especieFilter, propositoFilter]);

  const paginatedRazas = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRazas.slice(start, start + pageSize);
  }, [filteredRazas, currentPage, pageSize]);

  const handleSave = async (event: React.FormEvent<HTMLFormElement>, isEdit: boolean) => {
    event.preventDefault();
    if (!isGlobalAdmin || !user) return;
    
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const nombre = (formData.get("nombre") as string).toUpperCase();
    
    const payload = {
      nombre,
      nombreNormalizado: nombre.toLowerCase().trim(),
      especie: formData.get("especie") as EspecieRaza,
      proposito: formData.get("proposito") as PropositoRaza,
      origen: formData.get("origen") || "",
      descripcion: formData.get("descripcion") || "",
      colorPredominante: formData.get("colorPredominante") || "",
      pesoPromedio: Number(formData.get("pesoPromedio") || 0),
      alturaPromedio: Number(formData.get("alturaPromedio") || 0),
      produccionLechePromedio: Number(formData.get("produccionLechePromedio") || 0),
      gananciaDiariaPeso: Number(formData.get("gananciaDiariaPeso") || 0),
      fertilidad: formData.get("fertilidad") as FertilidadRaza,
      dificultadParto: formData.get("dificultadParto") as DificultadParto,
      temperamento: formData.get("temperamento") as TemperamentoRaza,
      activo: formData.get("activo") === "on",
      ultimaActualizacion: serverTimestamp(),
    };

    try {
      if (isEdit && editingRaza?.id) {
        await updateDoc(doc(db, "razas", editingRaza.id), payload);
        toast({ title: "Raza Actualizada" });
        setIsEditOpen(false);
      } else {
        await addDoc(collection(db, "razas"), {
          ...payload,
          esSistema: true,
          creadoPor: user.uid,
          creadoPorEmail: user.email,
          fechaCreacion: serverTimestamp(),
        });
        toast({ title: "Nueva Raza Registrada Globalmente" });
        setIsCreateOpen(false);
      }
    } catch (e) {
      toast({ variant: "destructive", title: "Error de permisos", description: "No tienes autorización para modificar el catálogo genético." });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!isGlobalAdmin || !confirm("¿Seguro que deseas eliminar esta raza? Esto afectará a todos los registros vinculados.")) return;
    try {
      await deleteDoc(doc(db, "razas", id));
      toast({ title: "Raza eliminada del catálogo" });
    } catch (e) {
      toast({ variant: "destructive", title: "Error al eliminar" });
    }
  };

  if (!loadingRazas && !isGlobalAdmin) {
    return (
      <AccessDeniedState 
        title="Acceso Restringido al Catálogo Genético"
        description="Solo el Administrador Global puede gestionar las razas y parámetros genéticos del sistema."
        userEmail={user?.email}
        icon={ShieldAlert}
      />
    );
  }

  if (loadingRazas) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
        <p className="text-primary font-bold animate-pulse">Sincronizando biblioteca genética...</p>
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
            <h1 className="text-3xl font-headline font-bold text-primary">Razas y Genética</h1>
            <p className="text-sm text-muted-foreground font-medium">Parámetros biológicos maestros por especie y propósito.</p>
          </div>
        </div>
        <Button onClick={() => { setEditingRaza(null); setIsCreateOpen(true); }} className="gap-2 bg-primary font-bold h-12 shadow-lg px-8">
          <Plus className="w-5 h-5" /> Nueva Raza
        </Button>
      </div>

      <Card className="border-none shadow-sm overflow-hidden bg-white">
        <DataTableFilterBar 
          searchValue={search} 
          onSearchChange={setSearch} 
          onClear={() => { setSearch(""); setEspecieFilter("ALL"); setPropositoFilter("ALL"); }}
          placeholder="Buscar raza por nombre..."
        >
          <div className="flex gap-2">
            <Select value={especieFilter} onValueChange={setEspecieFilter}>
              <SelectTrigger className="w-[150px] h-9 text-[10px] font-black uppercase bg-white"><SelectValue placeholder="Especie" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todas Especies</SelectItem>
                {ESPECIES.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={propositoFilter} onValueChange={setPropositoFilter}>
              <SelectTrigger className="w-[160px] h-9 text-[10px] font-black uppercase bg-white"><SelectValue placeholder="Propósito" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todo Propósito</SelectItem>
                {PROPOSITOS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </DataTableFilterBar>

        <div className="hidden md:block">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead className="text-[10px] font-black uppercase py-4">Raza / Origen</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Especie / Propósito</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Métricas Promedio</TableHead>
                <TableHead className="text-center text-[10px] font-black uppercase">Fertilidad</TableHead>
                <TableHead className="text-center text-[10px] font-black uppercase">Estado</TableHead>
                <TableHead className="w-24 text-right pr-6 text-[10px] font-black uppercase">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedRazas.map(r => (
                <TableRow key={r.id} className="hover:bg-muted/5 transition-colors group">
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-bold text-sm text-foreground">{r.nombre}</span>
                      <span className="text-[10px] text-muted-foreground uppercase flex items-center gap-1">
                        <Globe className="w-3 h-3" /> {r.origen || 'Desconocido'}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <Badge variant="secondary" className="w-fit text-[9px] font-black h-4 px-1.5 bg-primary/5 text-primary border-primary/20">
                        {r.especie}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-tighter">
                        {r.proposito}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-4">
                      <div className="flex items-center gap-1.5" title="Producción Lechera">
                        <Milk className="w-3.5 h-3.5 text-blue-500" />
                        <span className="font-data font-bold text-xs">{r.produccionLechePromedio || 0} L</span>
                      </div>
                      <div className="flex items-center gap-1.5" title="Peso Promedio">
                        <Scale className="w-3.5 h-3.5 text-accent" />
                        <span className="font-data font-bold text-xs">{r.pesoPromedio || 0} Kg</span>
                      </div>
                      <div className="flex items-center gap-1.5" title="Ganancia Diaria">
                        <Activity className="w-3.5 h-3.5 text-secondary" />
                        <span className="font-data font-bold text-xs">{r.gananciaDiariaPeso || 0} Kg/d</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge className={cn(
                      "text-[9px] font-black tracking-widest px-2 h-5",
                      r.fertilidad === 'ALTA' ? 'bg-secondary text-white' : 
                      r.fertilidad === 'MEDIA' ? 'bg-orange-500 text-white' : 'bg-destructive text-white'
                    )}>
                      {r.fertilidad || 'N/A'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    {r.activo ? <CheckCircle2 className="w-4 h-4 text-secondary mx-auto" /> : <XCircle className="w-4 h-4 text-destructive mx-auto" />}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditingRaza(r); setIsEditOpen(true); }}><Edit className="w-3.5 h-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/5" onClick={() => r.id && handleDelete(r.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="grid grid-cols-1 gap-4 md:hidden p-4 bg-muted/5">
          {paginatedRazas.map(r => (
            <Card key={r.id} className="border shadow-none bg-white">
              <CardContent className="p-4 space-y-4">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/5 p-2.5 rounded-2xl"><Genetics className="w-6 h-6 text-primary" /></div>
                    <div className="overflow-hidden">
                      <p className="font-bold text-primary truncate leading-tight">{r.nombre}</p>
                      <p className="text-[10px] text-muted-foreground uppercase font-black">{r.especie} • {r.proposito}</p>
                    </div>
                  </div>
                  <Badge className={cn(
                    "text-[8px] font-black h-5",
                    r.fertilidad === 'ALTA' ? 'bg-secondary text-white' : 'bg-muted text-muted-foreground'
                  )}>
                    {r.fertilidad}
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-2 py-3 border-y border-dashed border-muted-foreground/20">
                  <div className="text-center">
                    <p className="text-[9px] font-black uppercase text-muted-foreground">Leche</p>
                    <p className="text-xs font-data font-bold text-primary">{r.produccionLechePromedio} L</p>
                  </div>
                  <div className="text-center border-x">
                    <p className="text-[9px] font-black uppercase text-muted-foreground">Peso</p>
                    <p className="text-xs font-data font-bold text-primary">{r.pesoPromedio} Kg</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[9px] font-black uppercase text-muted-foreground">G.D.P</p>
                    <p className="text-xs font-data font-bold text-primary">{r.gananciaDiariaPeso} Kg</p>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-1">
                  <span className="text-[10px] text-muted-foreground italic flex items-center gap-1">
                    <Globe className="w-3 h-3" /> {r.origen || 'Origen variado'}
                  </span>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="h-9 px-4 font-bold" onClick={() => { setEditingRaza(r); setIsEditOpen(true); }}>Editar</Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <DataTablePagination totalItems={filteredRazas.length} pageSize={pageSize} onPageSizeChange={setPageSize} currentPage={currentPage} onPageChange={setCurrentPage} label="razas" />
      </Card>

      <Dialog open={isCreateOpen || isEditOpen} onOpenChange={(v) => { if(!v) { setIsCreateOpen(false); setIsEditOpen(false); setEditingRaza(null); } }}>
        <DialogContent className="sm:max-w-[750px] max-h-[95vh] overflow-y-auto">
          <form key={isEditOpen ? `edit-${editingRaza?.id}` : 'create-new'} onSubmit={(e) => handleSave(e, isEditOpen)}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-2xl font-headline">
                <Genetics className="w-6 h-6 text-primary" />
                {isEditOpen ? `Ajustar Raza: ${editingRaza?.nombre}` : 'Definir Nueva Raza Global'}
              </DialogTitle>
              <DialogDescription>Configura los estándares biológicos que regirán las estadísticas de hato en todo el sistema.</DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-6">
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground">Nombre de la Raza</Label><Input name="nombre" defaultValue={editingRaza?.nombre || ''} required placeholder="Ej: BRAHMAN ROJO" className="font-bold uppercase" /></div>
                  <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground">País o Región de Origen</Label><Input name="origen" defaultValue={editingRaza?.origen || ''} placeholder="Ej: India / Estados Unidos" /></div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Especie Animal</Label>
                    <Select name="especie" defaultValue={editingRaza?.especie || 'BOVINO'} required>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{ESPECIES.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Propósito Principal</Label>
                    <Select name="proposito" defaultValue={editingRaza?.proposito || 'CARNE'} required>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{PROPOSITOS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Descripción Genética</Label>
                  <Textarea name="descripcion" defaultValue={editingRaza?.descripcion || ''} placeholder="Resumen de bondades y características de la raza..." className="h-28 resize-none" />
                </div>
              </div>

              <div className="space-y-6">
                <div className="p-5 bg-primary/5 rounded-2xl border border-primary/10 space-y-4">
                  <p className="text-[10px] font-black uppercase text-primary flex items-center gap-2">
                    <Zap className="w-3.5 h-3.5" /> Métricas de Desempeño Promedio
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5"><Label className="text-[9px] uppercase font-bold">Producción (Lts/día)</Label><Input type="number" step="0.1" name="produccionLechePromedio" defaultValue={editingRaza?.produccionLechePromedio || 0} /></div>
                    <div className="space-y-1.5"><Label className="text-[9px] uppercase font-bold">Ganancia Peso (Kg/día)</Label><Input type="number" step="0.01" name="gananciaDiariaPeso" defaultValue={editingRaza?.gananciaDiariaPeso || 0} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5"><Label className="text-[9px] uppercase font-bold">Peso Adulto (Kg)</Label><Input type="number" name="pesoPromedio" defaultValue={editingRaza?.pesoPromedio || 0} /></div>
                    <div className="space-y-1.5"><Label className="text-[9px] uppercase font-bold">Altura Promedio (Cm)</Label><Input type="number" name="alturaPromedio" defaultValue={editingRaza?.alturaPromedio || 0} /></div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Nivel de Fertilidad</Label>
                    <Select name="fertilidad" defaultValue={editingRaza?.fertilidad || 'MEDIA'}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{FERTILIDADES.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Temperamento</Label>
                    <Select name="temperamento" defaultValue={editingRaza?.temperamento || 'NORMAL'}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{TEMPERAMENTOS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Dificultad de Parto</Label>
                    <Select name="dificultadParto" defaultValue={editingRaza?.dificultadParto || 'BAJA'}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{DIFICULTADES.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end pb-1.5">
                    <div className="flex items-center gap-2 bg-muted/50 p-2.5 rounded-xl border border-dashed w-full">
                      <Label htmlFor="active_raza" className="text-[10px] font-black uppercase text-primary">Raza Activa</Label>
                      <Switch id="active_raza" name="activo" defaultChecked={editingRaza?.activo ?? true} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 border-t pt-4">
              <Button type="button" variant="ghost" onClick={() => { setIsCreateOpen(false); setIsEditOpen(false); setEditingRaza(null); }}>Cerrar</Button>
              <Button type="submit" className="bg-primary font-bold px-10" disabled={saving}>
                {saving ? "Procesando..." : isEditOpen ? "Actualizar Registro" : "Publicar en Catálogo"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <div className="bg-primary/5 p-6 rounded-3xl border border-primary/20 flex items-start gap-4 shadow-sm">
        <Info className="w-6 h-6 text-primary shrink-0 mt-1" />
        <div className="space-y-2">
          <h4 className="font-black text-xs uppercase tracking-widest text-primary">Estándares Biológicos</h4>
          <p className="text-[11px] text-primary/70 leading-relaxed font-medium">
            Los parámetros definidos aquí sirven como **Snapshot de Referencia**. Al registrar un animal, el sistema comparará su desempeño real (pesajes, producción lechera) contra estos promedios genéticos para alertar sobre posibles desviaciones en salud o nutrición.
          </p>
        </div>
      </div>
    </div>
  );
}
