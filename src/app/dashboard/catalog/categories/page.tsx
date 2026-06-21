
"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useFirestore, useCollection, useUser, useDoc } from "@/firebase";
import { CategoriaAnimal, SexoAnimal, PropositoCategoria } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Plus, 
  Edit, 
  Trash2, 
  ArrowLeft, 
  Tags, 
  Loader2, 
  CheckCircle2,
  XCircle,
  Filter,
  ShieldAlert,
  ArrowUpDown,
  Search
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

const SEXOS: SexoAnimal[] = ['MACHO', 'HEMBRA', 'AMBOS'];
const PROPOSITOS: PropositoCategoria[] = ['LECHE', 'CARNE', 'DOBLE PROPÓSITO'];

export default function CategoriasGlobalPage() {
  const router = useRouter();
  const db = useFirestore();
  const { toast } = useToast();
  const { user } = useUser();

  const { data: profile } = useDoc(user ? `users/${user.uid}` : null);
  const isGlobalAdmin = profile?.role === 'Administrator';

  const { data: categoriasRaw, loading: loadingCategorias } = useCollection("categorias");
  const categorias = (categoriasRaw as CategoriaAnimal[]) || [];

  const [search, setSearch] = useState("");
  const [sexFilter, setSexFilter] = useState("ALL");
  const [propositoFilter, setPropositoFilter] = useState("ALL");
  
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoriaAnimal | null>(null);
  const [saving, setSaving] = useState(false);

  const filteredCategorias = useMemo(() => {
    return categorias.filter(c => {
      const matchesSearch = c.nombre?.toLowerCase().includes(search.toLowerCase()) || 
                           c.abreviatura?.toLowerCase().includes(search.toLowerCase());
      const matchesSex = sexFilter === "ALL" || c.sexo === sexFilter;
      const matchesProposito = propositoFilter === "ALL" || c.proposito === propositoFilter;
      return matchesSearch && matchesSex && matchesProposito;
    }).sort((a, b) => (a.orden || 0) - (b.orden || 0));
  }, [categorias, search, sexFilter, propositoFilter]);

  const paginatedCats = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCategorias.slice(start, start + pageSize);
  }, [filteredCategorias, currentPage, pageSize]);

  const handleSave = async (event: React.FormEvent<HTMLFormElement>, isEdit: boolean) => {
    event.preventDefault();
    if (!isGlobalAdmin) return;
    
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    
    const payload = {
      abreviatura: formData.get("abreviatura"),
      nombre: formData.get("nombre"),
      sexo: formData.get("sexo"),
      proposito: formData.get("proposito") || null,
      descripcion: formData.get("descripcion") || "",
      edadMinimaMeses: Number(formData.get("edadMinimaMeses") || 0),
      edadMaximaMeses: Number(formData.get("edadMaximaMeses") || 0),
      pesoMinimoKg: Number(formData.get("pesoMinimoKg") || 0),
      pesoMaximoKg: Number(formData.get("pesoMaximoKg") || 0),
      estadoPredeterminado: formData.get("estadoPredeterminado") || "SANO",
      orden: Number(formData.get("orden") || 0),
      activo: formData.get("activo") === "on",
      ultimaActualizacion: serverTimestamp(),
    };

    try {
      if (isEdit && editingCat?.id) {
        await updateDoc(doc(db, "categorias", editingCat.id), payload);
        toast({ title: "Categoría Actualizada" });
        setIsEditOpen(false);
        setEditingCat(null);
      } else {
        await addDoc(collection(db, "categorias"), {
          ...payload,
          fechaCreacion: serverTimestamp(),
          creadoPor: user?.email || "N/A"
        });
        toast({ title: "Categoría Global Registrada" });
        setIsCreateOpen(false);
      }
    } catch (e) {
      toast({ variant: "destructive", title: "Error de seguridad", description: "No tienes permisos para escribir en el catálogo global." });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!isGlobalAdmin || !confirm("¿Seguro que deseas eliminar esta categoría?")) return;
    try {
      await deleteDoc(doc(db, "categorias", id));
      toast({ title: "Categoría eliminada" });
    } catch (e) {
      toast({ variant: "destructive", title: "Error al eliminar" });
    }
  };

  if (!loadingCategorias && !isGlobalAdmin) {
    return (
      <AccessDeniedState 
        title="Acceso Denegado"
        description="Solo el Administrador Global puede gestionar el catálogo de categorías del hato."
        userEmail={user?.email}
        icon={ShieldAlert}
      />
    );
  }

  if (loadingCategorias) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
        <p className="text-primary font-bold animate-pulse">Sincronizando categorías globales...</p>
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
            <h1 className="text-3xl font-headline font-bold text-primary">Categorías Animales</h1>
            <p className="text-sm text-muted-foreground font-medium">Parámetros maestros para la clasificación del inventario.</p>
          </div>
        </div>
        <Button onClick={() => { setEditingCat(null); setIsCreateOpen(true); }} className="gap-2 bg-primary font-bold h-12 shadow-lg px-8">
          <Plus className="w-5 h-5" /> Nueva Categoría
        </Button>
      </div>

      <Card className="border-none shadow-sm overflow-hidden bg-white">
        <DataTableFilterBar 
          searchValue={search} 
          onSearchChange={setSearch} 
          onClear={() => { setSearch(""); setSexFilter("ALL"); setPropositoFilter("ALL"); }}
          placeholder="Buscar por nombre o abreviatura..."
        >
          <div className="flex gap-2">
            <Select value={sexFilter} onValueChange={setSexFilter}>
              <SelectTrigger className="w-[140px] h-9 text-[10px] font-black uppercase bg-white"><SelectValue placeholder="Sexo" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Cualquier Sexo</SelectItem>
                {SEXOS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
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
                <TableHead className="w-16 text-center text-[10px] font-black uppercase">Orden</TableHead>
                <TableHead className="w-20 text-[10px] font-black uppercase">Abrev</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Categoría / Sexo</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Parámetros Técnicos</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Propósito</TableHead>
                <TableHead className="text-center text-[10px] font-black uppercase">Estado</TableHead>
                <TableHead className="w-24 text-right pr-6 text-[10px] font-black uppercase">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedCats.map(c => (
                <TableRow key={c.id} className="hover:bg-muted/5 transition-colors group">
                  <TableCell className="text-center font-data font-bold text-muted-foreground">{c.orden || 0}</TableCell>
                  <TableCell className="font-data font-bold text-accent">{c.abreviatura}</TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-bold text-sm text-foreground">{c.nombre}</span>
                      <Badge variant="outline" className={cn(
                        "w-fit text-[9px] font-black uppercase mt-1",
                        c.sexo === 'HEMBRA' ? 'text-pink-600 border-pink-200 bg-pink-50' : 
                        c.sexo === 'MACHO' ? 'text-blue-600 border-blue-200 bg-blue-50' : 
                        'text-primary border-primary/20 bg-primary/5'
                      )}>
                        {c.sexo}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="grid grid-cols-2 gap-4 text-[10px]">
                      <div className="space-y-0.5">
                        <span className="text-muted-foreground font-bold uppercase block">Edad (Meses)</span>
                        <span className="font-data font-bold text-primary">{c.edadMinimaMeses}-{c.edadMaximaMeses}</span>
                      </div>
                      <div className="space-y-0.5">
                        <span className="text-muted-foreground font-bold uppercase block">Peso (Kg)</span>
                        <span className="font-data font-bold text-primary">{c.pesoMinimoKg}-{c.pesoMaximoKg}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="text-[9px] font-black tracking-tighter uppercase">{c.proposito || 'N/A'}</Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    {c.activo ? <CheckCircle2 className="w-4 h-4 text-secondary mx-auto" /> : <XCircle className="w-4 h-4 text-destructive mx-auto" />}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditingCat(c); setIsEditOpen(true); }}><Edit className="w-3.5 h-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/5" onClick={() => c.id && handleDelete(c.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="grid grid-cols-1 gap-4 md:hidden p-4 bg-muted/5">
          {paginatedCats.map(c => (
            <Card key={c.id} className="border shadow-none bg-white">
              <CardContent className="p-4 space-y-4">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center font-data font-bold bg-accent/10 text-accent text-xs">{c.abreviatura}</div>
                    <div>
                      <p className="font-bold text-primary">{c.nombre}</p>
                      <p className="text-[9px] uppercase font-black text-muted-foreground">{c.sexo} • {c.proposito}</p>
                    </div>
                  </div>
                  <Badge variant={c.activo ? "outline" : "destructive"} className="text-[8px]">{c.activo ? "ACTIVA" : "INACTIVA"}</Badge>
                </div>
                <div className="flex justify-end gap-2 pt-1 border-t border-dashed">
                  <Button variant="outline" size="sm" className="h-9 px-4 font-bold" onClick={() => { setEditingCat(c); setIsEditOpen(true); }}>Editar</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <DataTablePagination totalItems={filteredCategorias.length} pageSize={pageSize} onPageSizeChange={setPageSize} currentPage={currentPage} onPageChange={setCurrentPage} label="categorías" />
      </Card>

      <Dialog open={isCreateOpen || isEditOpen} onOpenChange={(v) => { if(!v) { setIsCreateOpen(false); setIsEditOpen(false); setEditingCat(null); } }}>
        <DialogContent className="sm:max-w-[700px] max-h-[95vh] overflow-y-auto">
          <form 
            key={isEditOpen ? `edit-${editingCat?.id}` : 'create-new'} 
            onSubmit={(e) => handleSave(e, isEditOpen)}
          >
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-2xl font-headline">
                <Tags className="w-6 h-6 text-primary" />
                {isEditOpen ? `Ajustar Categoría: ${editingCat?.nombre}` : 'Definir Nueva Categoría Global'}
              </DialogTitle>
              <DialogDescription>Estos parámetros afectarán la clasificación de animales en todas las empresas del sistema.</DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-6">
              <div className="space-y-6">
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground">Abreviatura</Label><Input name="abreviatura" defaultValue={editingCat?.abreviatura || ''} required maxLength={10} /></div>
                  <div className="col-span-2 space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground">Nombre Completo</Label><Input name="nombre" defaultValue={editingCat?.nombre || ''} required /></div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Sexo Aplicable</Label>
                    <Select name="sexo" defaultValue={editingCat?.sexo || 'HEMBRA'} required>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{SEXOS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Propósito</Label>
                    <Select name="proposito" defaultValue={editingCat?.proposito || 'LECHE'}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{PROPOSITOS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Descripción Técnica</Label>
                  <Textarea name="descripcion" defaultValue={editingCat?.descripcion || ''} placeholder="Ej: Vacas en periodo de producción activa con ternero al pie..." className="h-24 resize-none" />
                </div>
              </div>

              <div className="space-y-6">
                <div className="p-4 bg-primary/5 rounded-2xl border border-primary/10 space-y-4">
                  <p className="text-[10px] font-black uppercase text-primary">Límites Biométricos (Referenciales)</p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5"><Label className="text-[9px] uppercase font-bold">Edad Mín (Meses)</Label><Input type="number" name="edadMinimaMeses" defaultValue={editingCat?.edadMinimaMeses || 0} /></div>
                    <div className="space-y-1.5"><Label className="text-[9px] uppercase font-bold">Edad Máx (Meses)</Label><Input type="number" name="edadMaximaMeses" defaultValue={editingCat?.edadMaximaMeses || 0} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5"><Label className="text-[9px] uppercase font-bold">Peso Mín (Kg)</Label><Input type="number" name="pesoMinimoKg" defaultValue={editingCat?.pesoMinimoKg || 0} /></div>
                    <div className="space-y-1.5"><Label className="text-[9px] uppercase font-bold">Peso Máx (Kg)</Label><Input type="number" name="pesoMaximoKg" defaultValue={editingCat?.pesoMaximoKg || 0} /></div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground">Orden Visual</Label><Input type="number" name="orden" defaultValue={editingCat?.orden || 0} /></div>
                  <div className="space-y-1.5"><Label className="text-[10px] uppercase font-black text-muted-foreground">Estado Inicial</Label><Input name="estadoPredeterminado" defaultValue={editingCat?.estadoPredeterminado || "SANO"} placeholder="SANO, TRATAMIENTO..." /></div>
                </div>

                <div className="flex items-center gap-4 bg-muted/50 p-3 rounded-xl border">
                  <div className="flex items-center gap-2">
                    <Label htmlFor="active_cat" className="text-[10px] font-black uppercase text-primary">Categoría Activa</Label>
                    <Switch id="active_cat" name="activo" defaultChecked={editingCat?.activo ?? true} />
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 border-t pt-4">
              <Button type="button" variant="ghost" onClick={() => { setIsCreateOpen(false); setIsEditOpen(false); setEditingCat(null); }}>Cerrar</Button>
              <Button type="submit" className="bg-primary font-bold px-10" disabled={saving}>
                {saving ? "Procesando..." : isEditOpen ? "Actualizar Categoría" : "Publicar Categoría"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
