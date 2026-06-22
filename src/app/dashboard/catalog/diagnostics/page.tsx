
"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useFirestore, useCollection, useUser, useDoc } from "@/firebase";
import { Diagnostico, CategoriaDiagnostico, TipoDiagnostico, GravedadDiagnostico } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Plus, 
  Edit, 
  Trash2, 
  ArrowLeft, 
  Stethoscope, 
  Loader2, 
  CheckCircle2,
  XCircle,
  ShieldAlert,
  ShieldCheck,
  AlertCircle,
  Activity,
  Syringe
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

const CATEGORIAS: CategoriaDiagnostico[] = ['GESTACIÓN', 'REPRODUCTIVO', 'SANITARIO', 'PATOLOGÍA', 'QUIRÚRGICO', 'OTRO'];
const TIPOS: TipoDiagnostico[] = ['NORMAL', 'ANORMAL', 'PATOLOGÍA', 'LESIÓN', 'INFECCIÓN'];
const GRAVEDADES: GravedadDiagnostico[] = ['BAJA', 'MEDIA', 'ALTA', 'CRÍTICA'];

export default function DiagnosticosGlobalPage() {
  const router = useRouter();
  const db = useFirestore();
  const { toast } = useToast();
  const { user } = useUser();

  const { data: profile } = useDoc(user ? `users/${user.uid}` : null);
  const isGlobalAdmin = profile?.role === 'Administrator';

  const { data: diagnosticosRaw, loading: loadingDiagnosticos } = useCollection("diagnosticos");
  const diagnosticos = (diagnosticosRaw as Diagnostico[]) || [];

  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("ALL");
  const [gravFilter, setGravFilter] = useState("ALL");
  
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingDiag, setEditingDiag] = useState<Diagnostico | null>(null);
  const [saving, setSaving] = useState(false);

  const filteredDiagnosticos = useMemo(() => {
    return diagnosticos.filter(d => {
      const matchesSearch = d.descripcion?.toLowerCase().includes(search.toLowerCase()) || 
                           d.codigo?.toLowerCase().includes(search.toLowerCase());
      const matchesCat = catFilter === "ALL" || d.categoria === catFilter;
      const matchesGrav = gravFilter === "ALL" || d.gravedad === gravFilter;
      return matchesSearch && matchesCat && matchesGrav;
    }).sort((a, b) => (a.codigoInterno || 0) - (b.codigoInterno || 0));
  }, [diagnosticos, search, catFilter, gravFilter]);

  const paginatedDiags = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredDiagnosticos.slice(start, start + pageSize);
  }, [filteredDiagnosticos, currentPage, pageSize]);

  const handleSave = async (event: React.FormEvent<HTMLFormElement>, isEdit: boolean) => {
    event.preventDefault();
    if (!isGlobalAdmin || !user) return;
    
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const codigo = (formData.get("codigo") as string).toUpperCase();
    
    const payload = {
      codigo,
      descripcion: formData.get("descripcion") || "",
      categoria: formData.get("categoria") as CategoriaDiagnostico,
      tipo: formData.get("tipo") as TipoDiagnostico,
      gravedad: formData.get("gravedad") as GravedadDiagnostico,
      requiereTratamiento: formData.get("requiereTratamiento") === "on",
      activo: formData.get("activo") === "on",
      ultimaActualizacion: serverTimestamp(),
    };

    try {
      if (isEdit && editingDiag?.id) {
        await updateDoc(doc(db, "diagnosticos", editingDiag.id), payload);
        toast({ title: "Diagnóstico Actualizado" });
        setIsEditOpen(false);
      } else {
        const nextInterno = diagnosticos.length > 0 ? Math.max(0, ...diagnosticos.map(d => d.codigoInterno || 0)) + 1 : 1;
        await addDoc(collection(db, "diagnosticos"), {
          ...payload,
          codigoInterno: nextInterno,
          esSistema: true,
          creadoPor: user.uid,
          creadoPorEmail: user.email,
          fechaCreacion: serverTimestamp(),
        });
        toast({ title: "Nuevo Diagnóstico Publicado" });
        setIsCreateOpen(false);
      }
    } catch (e) {
      toast({ variant: "destructive", title: "Error de permisos", description: "Solo administradores pueden gestionar el catálogo." });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!isGlobalAdmin || !confirm("¿Seguro que deseas eliminar este diagnóstico?")) return;
    try {
      await deleteDoc(doc(db, "diagnosticos", id));
      toast({ title: "Registro eliminado" });
    } catch (e) {
      toast({ variant: "destructive", title: "Error al eliminar" });
    }
  };

  const getGravedadBadge = (gravedad?: GravedadDiagnostico) => {
    switch (gravedad) {
      case 'CRÍTICA': return 'bg-destructive text-white border-none';
      case 'ALTA': return 'bg-orange-500 text-white border-none';
      case 'MEDIA': return 'bg-yellow-500 text-white border-none';
      case 'BAJA': return 'bg-emerald-500 text-white border-none';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  if (!loadingDiagnosticos && !isGlobalAdmin) {
    return (
      <AccessDeniedState 
        title="Acceso Restringido"
        description="Esta sección del catálogo maestro solo puede ser administrada por el Administrador Global."
        userEmail={user?.email}
        icon={ShieldAlert}
      />
    );
  }

  if (loadingDiagnosticos) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
        <p className="text-primary font-bold animate-pulse">Sincronizando protocolos clínicos...</p>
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
            <h1 className="text-3xl font-headline font-bold text-primary">Catálogo de Diagnósticos</h1>
            <p className="text-sm text-muted-foreground font-medium">Listado maestro de hallazgos sanitarios y reproductivos.</p>
          </div>
        </div>
        <Button onClick={() => { setEditingDiag(null); setIsCreateOpen(true); }} className="gap-2 bg-primary font-bold h-12 shadow-lg px-8">
          <Plus className="w-5 h-5" /> Nuevo Diagnóstico
        </Button>
      </div>

      <Card className="border-none shadow-sm overflow-hidden bg-white">
        <DataTableFilterBar 
          searchValue={search} 
          onSearchChange={setSearch} 
          onClear={() => { setSearch(""); setCatFilter("ALL"); setGravFilter("ALL"); }}
          placeholder="Buscar por código o descripción..."
        >
          <div className="flex gap-2">
            <Select value={catFilter} onValueChange={setCatFilter}>
              <SelectTrigger className="w-[160px] h-9 text-[10px] font-black uppercase bg-white"><SelectValue placeholder="Categoría" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todas Categorías</SelectItem>
                {CATEGORIAS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={gravFilter} onValueChange={setGravFilter}>
              <SelectTrigger className="w-[140px] h-9 text-[10px] font-black uppercase bg-white"><SelectValue placeholder="Gravedad" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Toda Gravedad</SelectItem>
                {GRAVEDADES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </DataTableFilterBar>

        <div className="hidden md:block">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead className="w-20 text-center text-[10px] font-black uppercase">Cód</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Descripción / Tipo</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Categoría</TableHead>
                <TableHead className="text-center text-[10px] font-black uppercase">Gravedad</TableHead>
                <TableHead className="text-center text-[10px] font-black uppercase">Tratamiento</TableHead>
                <TableHead className="text-center text-[10px] font-black uppercase">Estado</TableHead>
                <TableHead className="w-24 text-right pr-6 text-[10px] font-black uppercase">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedDiags.map(d => (
                <TableRow key={d.id} className="hover:bg-muted/5 transition-colors group">
                  <TableCell className="text-center">
                    <Badge variant="outline" className="font-data font-bold text-accent border-accent/20 bg-accent/5">
                      {d.codigo}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-bold text-sm text-foreground leading-tight">{d.descripcion}</span>
                      <span className="text-[10px] text-muted-foreground uppercase font-black tracking-tighter mt-1">{d.tipo || 'OTRO'}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="text-[9px] font-black uppercase tracking-tighter">
                      {d.categoria || 'OTRO'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge className={cn("text-[8px] font-black h-5", getGravedadBadge(d.gravedad))}>
                      {d.gravedad || 'BAJA'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    {d.requiereTratamiento ? (
                      <div className="flex items-center justify-center gap-1.5 text-destructive font-black text-[9px] uppercase">
                        <Syringe className="w-3.5 h-3.5" /> SÍ
                      </div>
                    ) : (
                      <span className="text-[9px] text-muted-foreground font-bold uppercase">NO</span>
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    {d.activo ? <CheckCircle2 className="w-4 h-4 text-secondary mx-auto" /> : <XCircle className="w-4 h-4 text-destructive mx-auto" />}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditingDiag(d); setIsEditOpen(true); }}><Edit className="w-3.5 h-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/5" onClick={() => d.id && handleDelete(d.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="grid grid-cols-1 gap-4 md:hidden p-4 bg-muted/5">
          {paginatedDiags.map(d => (
            <Card key={d.id} className="border shadow-none bg-white">
              <CardContent className="p-4 space-y-4">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/5 p-2 rounded-lg"><Stethoscope className="w-5 h-5 text-primary" /></div>
                    <div className="overflow-hidden">
                      <p className="font-bold text-primary truncate leading-tight">{d.descripcion}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-[8px] font-black h-4">{d.codigo}</Badge>
                        <Badge variant="secondary" className="text-[8px] font-black h-4">{d.categoria}</Badge>
                      </div>
                    </div>
                  </div>
                  <Badge className={cn("text-[8px] font-black uppercase h-5", getGravedadBadge(d.gravedad))}>
                    {d.gravedad}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-4 py-3 border-y border-dashed">
                  <div className="space-y-0.5">
                    <p className="text-[9px] font-black uppercase text-muted-foreground">Tipo</p>
                    <p className="text-[10px] font-bold text-primary">{d.tipo}</p>
                  </div>
                  <div className="text-right space-y-0.5">
                    <p className="text-[9px] font-black uppercase text-muted-foreground">Tratamiento</p>
                    <p className={cn("text-[10px] font-bold uppercase", d.requiereTratamiento ? "text-destructive" : "text-muted-foreground")}>
                      {d.requiereTratamiento ? "REQUERIDO" : "NO NECESARIO"}
                    </p>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <Button variant="outline" size="sm" className="h-9 px-4 font-bold" onClick={() => { setEditingDiag(d); setIsEditOpen(true); }}>Editar</Button>
                  <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive bg-destructive/5" onClick={() => d.id && handleDelete(d.id)}><Trash2 className="w-4 h-4" /></Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <DataTablePagination totalItems={filteredDiagnosticos.length} pageSize={pageSize} onPageSizeChange={setPageSize} currentPage={currentPage} onPageChange={setCurrentPage} label="diagnósticos" />
      </Card>

      <Dialog open={isCreateOpen || isEditOpen} onOpenChange={(v) => { if(!v) { setIsCreateOpen(false); setIsEditOpen(false); setEditingDiag(null); } }}>
        <DialogContent className="sm:max-w-[650px] max-h-[95vh] overflow-y-auto">
          <form key={isEditOpen ? `edit-${editingDiag?.id}` : 'create-new'} onSubmit={(e) => handleSave(e, isEditOpen)}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-2xl font-headline">
                <Stethoscope className="w-6 h-6 text-primary" />
                {isEditOpen ? `Ajustar Diagnóstico: ${editingDiag?.codigo}` : 'Publicar Nuevo Diagnóstico Global'}
              </DialogTitle>
              <DialogDescription>Estos parámetros estandarizan el registro clínico en todas las fincas del sistema.</DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-6">
              <div className="space-y-6">
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Código de Identificación</Label>
                  <Input name="codigo" defaultValue={editingDiag?.codigo || ''} required placeholder="Ej: NOR, CLOD, FOD..." maxLength={10} className="font-data font-bold uppercase" />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Descripción Detallada</Label>
                  <Textarea name="descripcion" defaultValue={editingDiag?.descripcion || ''} required placeholder="Ej: Hallazgo de cuerpo lúteo en ovario derecho..." className="h-28 resize-none" />
                </div>

                <div className="flex items-center justify-between p-4 bg-primary/5 rounded-xl border border-primary/10">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-bold text-primary">Requiere Tratamiento</Label>
                    <p className="text-[10px] text-muted-foreground leading-tight">Marca esto si el diagnóstico amerita intervención veterinaria.</p>
                  </div>
                  <Switch name="requiereTratamiento" defaultChecked={editingDiag?.requiereTratamiento || false} />
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Categoría Clínica</Label>
                  <Select name="categoria" defaultValue={editingDiag?.categoria || 'OTRO'}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{CATEGORIAS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Tipo de Hallazgo</Label>
                  <Select name="tipo" defaultValue={editingDiag?.tipo || 'NORMAL'}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{TIPOS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Nivel de Gravedad</Label>
                  <Select name="gravedad" defaultValue={editingDiag?.gravedad || 'BAJA'}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{GRAVEDADES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
                  </Select>
                </div>

                <div className="flex items-center gap-4 bg-muted/50 p-4 rounded-xl border border-dashed">
                  <div className="flex items-center gap-2">
                    <Label htmlFor="active_diag" className="text-[10px] font-black uppercase text-primary">Diagnóstico Activo</Label>
                    <Switch id="active_diag" name="activo" defaultChecked={editingDiag?.activo ?? true} />
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 border-t pt-4">
              <Button type="button" variant="ghost" onClick={() => { setIsCreateOpen(false); setIsEditOpen(false); setEditingDiag(null); }}>Cerrar</Button>
              <Button type="submit" className="bg-primary font-bold px-10" disabled={saving}>
                {saving ? "Procesando..." : isEditOpen ? "Actualizar Diagnóstico" : "Publicar Diagnóstico"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
