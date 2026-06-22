
"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useFirestore, useCollection, useUser, useDoc } from "@/firebase";
import { Color, CategoriaColor } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Plus, 
  Edit, 
  Trash2, 
  ArrowLeft, 
  Palette, 
  Loader2, 
  CheckCircle2,
  XCircle,
  ShieldAlert,
  ShieldCheck,
  User,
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

const CATEGORIAS: CategoriaColor[] = ['CLARO', 'OSCURO', 'ROJIZO', 'AMARILLO', 'VERDE', 'AZUL', 'MARRON', 'GRIS', 'OTRO'];

export default function ColoresGlobalPage() {
  const router = useRouter();
  const db = useFirestore();
  const { toast } = useToast();
  const { user } = useUser();

  const { data: profile } = useDoc(user ? `users/${user.uid}` : null);
  const isGlobalAdmin = profile?.role === 'Administrator';
  const isBusinessman = profile?.role === 'Businessman';

  const { data: coloresRaw, loading: loadingColores } = useCollection("colores");
  const colores = (coloresRaw as Color[]) || [];

  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("ALL");
  
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingColor, setEditingColor] = useState<Color | null>(null);
  const [saving, setSaving] = useState(false);

  // Form State
  const [hexPreview, setHexPreview] = useState("#FFFFFF");

  const filteredColores = useMemo(() => {
    return colores.filter(c => {
      const matchesSearch = c.nombre?.toLowerCase().includes(search.toLowerCase());
      const matchesCat = catFilter === "ALL" || c.categoria === catFilter;
      return matchesSearch && matchesCat;
    }).sort((a, b) => a.nombre.localeCompare(b.nombre));
  }, [colores, search, catFilter]);

  const paginatedColores = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredColores.slice(start, start + pageSize);
  }, [filteredColores, currentPage, pageSize]);

  const handleSave = async (event: React.FormEvent<HTMLFormElement>, isEdit: boolean) => {
    event.preventDefault();
    if (!user) return;
    
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const nombre = (formData.get("nombre") as string).toUpperCase();
    
    const payload = {
      nombre,
      nombreNormalizado: nombre.toLowerCase().trim(),
      categoria: formData.get("categoria") as CategoriaColor,
      descripcion: formData.get("descripcion") || "",
      codigoHex: formData.get("codigoHex") || "#FFFFFF",
      activo: formData.get("activo") === "on",
      ultimaActualizacion: serverTimestamp(),
    };

    try {
      if (isEdit && editingColor?.id) {
        await updateDoc(doc(db, "colores", editingColor.id), payload);
        toast({ title: "Color Actualizado" });
        setIsEditOpen(false);
      } else {
        await addDoc(collection(db, "colores"), {
          ...payload,
          esSistema: isGlobalAdmin,
          creadoPor: user.uid,
          creadoPorEmail: user.email,
          fechaCreacion: serverTimestamp(),
        });
        toast({ title: "Color Registrado en el Catálogo" });
        setIsCreateOpen(false);
      }
    } catch (e) {
      toast({ variant: "destructive", title: "Error de permisos", description: "No tienes autorización para modificar este registro." });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("¿Seguro que deseas eliminar este color?")) return;
    try {
      await deleteDoc(doc(db, "colores", id));
      toast({ title: "Registro eliminado" });
    } catch (e) {
      toast({ variant: "destructive", title: "Error al eliminar" });
    }
  };

  const canEdit = (color: Color) => {
    if (isGlobalAdmin) return true;
    if (isBusinessman && color.creadoPor === user?.uid) return true;
    return false;
  };

  if (loadingColores) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
        <p className="text-primary font-bold animate-pulse">Sincronizando paleta de colores...</p>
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
            <h1 className="text-3xl font-headline font-bold text-primary">Colores y Pelajes</h1>
            <p className="text-sm text-muted-foreground font-medium">Listado maestro de identificaciones visuales.</p>
          </div>
        </div>
        {(isGlobalAdmin || isBusinessman) && (
          <Button onClick={() => { setEditingColor(null); setHexPreview("#FFFFFF"); setIsCreateOpen(true); }} className="gap-2 bg-primary font-bold h-12 shadow-lg px-8">
            <Plus className="w-5 h-5" /> Nuevo Color
          </Button>
        )}
      </div>

      <Card className="border-none shadow-sm overflow-hidden bg-white">
        <DataTableFilterBar 
          searchValue={search} 
          onSearchChange={setSearch} 
          onClear={() => { setSearch(""); setCatFilter("ALL"); }}
          placeholder="Buscar color por nombre..."
        >
          <Select value={catFilter} onValueChange={setCatFilter}>
            <SelectTrigger className="w-[180px] h-9 text-[10px] font-black uppercase bg-white">
              <SelectValue placeholder="Categoría" />
            </SelectTrigger>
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
                <TableHead className="w-16 text-center text-[10px] font-black uppercase">Muestra</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Nombre / Descripción</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Categoría</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Origen</TableHead>
                <TableHead className="text-center text-[10px] font-black uppercase">Estado</TableHead>
                <TableHead className="w-24 text-right pr-6 text-[10px] font-black uppercase">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedColores.map(c => (
                <TableRow key={c.id} className="hover:bg-muted/5 transition-colors group">
                  <TableCell className="text-center">
                    <div 
                      className="w-8 h-8 rounded-full border border-muted mx-auto shadow-inner" 
                      style={{ backgroundColor: c.codigoHex || '#FFFFFF' }}
                      title={c.codigoHex}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-bold text-sm text-foreground">{c.nombre}</span>
                      <span className="text-[10px] text-muted-foreground truncate max-w-[200px]">{c.descripcion || 'Sin descripción'}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[9px] font-black uppercase tracking-tighter text-primary border-primary/20">
                      {c.categoria || 'OTRO'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {c.esSistema ? (
                      <Badge variant="secondary" className="text-[8px] font-black gap-1.5 bg-primary/5 text-primary">
                        <ShieldCheck className="w-3 h-3" /> SISTEMA
                      </Badge>
                    ) : (
                      <div className="flex flex-col">
                         <Badge variant="outline" className="w-fit text-[8px] font-black gap-1.5 border-accent/20 text-accent">
                          <User className="w-3 h-3" /> PRIVADO
                        </Badge>
                        <span className="text-[8px] text-muted-foreground mt-0.5">{c.creadoPorEmail}</span>
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    {c.activo ? <CheckCircle2 className="w-4 h-4 text-secondary mx-auto" /> : <XCircle className="w-4 h-4 text-destructive mx-auto" />}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {canEdit(c) && (
                        <>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditingColor(c); setHexPreview(c.codigoHex || "#FFFFFF"); setIsEditOpen(true); }}><Edit className="w-3.5 h-3.5" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/5" onClick={() => c.id && handleDelete(c.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="grid grid-cols-1 gap-4 md:hidden p-4 bg-muted/5">
          {paginatedColores.map(c => (
            <Card key={c.id} className="border shadow-none bg-white overflow-hidden">
              <CardContent className="p-4 space-y-4">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-10 h-10 rounded-lg border shadow-inner shrink-0" 
                      style={{ backgroundColor: c.codigoHex || '#FFFFFF' }}
                    />
                    <div className="overflow-hidden">
                      <p className="font-bold text-primary truncate">{c.nombre}</p>
                      <p className="text-[9px] uppercase font-black text-muted-foreground">{c.categoria || 'OTRO'}</p>
                    </div>
                  </div>
                  <Badge variant={c.activo ? "outline" : "destructive"} className="text-[8px] font-black uppercase">
                    {c.activo ? "ACTIVO" : "INACTIVO"}
                  </Badge>
                </div>

                {c.descripcion && (
                  <p className="text-[11px] text-muted-foreground bg-muted/30 p-2 rounded-lg italic">
                    {c.descripcion}
                  </p>
                )}

                <div className="flex items-center justify-between py-2 border-y border-dashed border-muted-foreground/20">
                  <div className="space-y-0.5">
                    <p className="text-[9px] font-black uppercase text-muted-foreground">Origen</p>
                    {c.esSistema ? (
                      <Badge variant="secondary" className="text-[8px] font-black gap-1.5 bg-primary/5 text-primary h-5">
                        <ShieldCheck className="w-3 h-3" /> SISTEMA
                      </Badge>
                    ) : (
                      <div className="flex flex-col">
                         <Badge variant="outline" className="w-fit text-[8px] font-black gap-1.5 border-accent/20 text-accent h-5">
                          <User className="w-3 h-3" /> PRIVADO
                        </Badge>
                        <span className="text-[8px] text-muted-foreground mt-0.5 truncate max-w-[150px]">{c.creadoPorEmail}</span>
                      </div>
                    )}
                  </div>
                  <div className="text-right space-y-0.5">
                    <p className="text-[9px] font-black uppercase text-muted-foreground">HEX</p>
                    <p className="text-[10px] font-data font-bold text-primary uppercase">{c.codigoHex}</p>
                  </div>
                </div>

                {canEdit(c) && (
                  <div className="flex justify-end gap-2 pt-1">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="h-9 px-4 font-bold" 
                      onClick={() => { setEditingColor(c); setHexPreview(c.codigoHex || "#FFFFFF"); setIsEditOpen(true); }}
                    >
                      <Edit className="w-3 h-3 mr-1.5" /> Editar
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-9 w-9 text-destructive bg-destructive/5" 
                      onClick={() => c.id && handleDelete(c.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        <DataTablePagination totalItems={filteredColores.length} pageSize={pageSize} onPageSizeChange={setPageSize} currentPage={currentPage} onPageChange={setCurrentPage} label="colores" />
      </Card>

      <Dialog open={isCreateOpen || isEditOpen} onOpenChange={(v) => { if(!v) { setIsCreateOpen(false); setIsEditOpen(false); setEditingColor(null); } }}>
        <DialogContent className="sm:max-w-[500px]">
          <form key={isEditOpen ? `edit-${editingColor?.id}` : 'create-new'} onSubmit={(e) => handleSave(e, isEditOpen)}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-2xl font-headline">
                <Palette className="w-6 h-6 text-primary" />
                {isEditOpen ? `Editar Color: ${editingColor?.nombre}` : 'Registrar Nuevo Color'}
              </DialogTitle>
              <DialogDescription>Define las características visuales para la identificación de animales.</DialogDescription>
            </DialogHeader>

            <div className="grid gap-6 py-6">
              <div className="grid grid-cols-3 gap-4 items-end">
                <div className="col-span-2 space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Nombre del Color</Label>
                  <Input name="nombre" defaultValue={editingColor?.nombre || ''} required placeholder="Ej: BARCINO" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Paleta / HEX</Label>
                  <div className="flex gap-2">
                    <div className="relative w-10 h-10 overflow-hidden rounded-lg border shadow-inner shrink-0 group hover:ring-2 hover:ring-accent transition-all">
                      <input 
                        type="color" 
                        className="absolute inset-[-5px] w-[150%] h-[150%] cursor-pointer"
                        value={hexPreview}
                        onChange={(e) => setHexPreview(e.target.value.toUpperCase())}
                        title="Abrir paleta de colores"
                      />
                    </div>
                    <Input 
                      name="codigoHex" 
                      value={hexPreview} 
                      onChange={(e) => setHexPreview(e.target.value.toUpperCase())} 
                      required 
                      className="font-data font-bold text-xs uppercase" 
                      placeholder="#FFFFFF"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Categoría Cromática</Label>
                <Select name="categoria" defaultValue={editingColor?.categoria || 'OTRO'}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{CATEGORIAS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Descripción (Opcional)</Label>
                <Textarea name="descripcion" defaultValue={editingColor?.descripcion || ''} placeholder="Ej: Base blanca con manchas irregulares negras..." className="h-20 resize-none" />
              </div>

              <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border border-dashed">
                <div className="flex items-center gap-2">
                  <Label htmlFor="active_col" className="text-[10px] font-black uppercase text-primary">Color Activo</Label>
                  <Switch id="active_col" name="activo" defaultChecked={editingColor?.activo ?? true} />
                </div>
                {isGlobalAdmin && !isEditOpen && (
                  <Badge variant="outline" className="text-[8px] font-bold text-primary">MARCAR COMO SISTEMA</Badge>
                )}
              </div>
            </div>

            <DialogFooter className="gap-2 border-t pt-4">
              <Button type="button" variant="ghost" onClick={() => { setIsCreateOpen(false); setIsEditOpen(false); setEditingColor(null); }}>Cerrar</Button>
              <Button type="submit" className="bg-primary font-bold px-10" disabled={saving}>
                {saving ? "Procesando..." : isEditOpen ? "Actualizar Registro" : "Publicar en Catálogo"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <div className="bg-accent/5 p-6 rounded-3xl border border-accent/20 flex items-start gap-4 shadow-sm">
        <Info className="w-6 h-6 text-accent shrink-0 mt-1" />
        <div className="space-y-2">
          <h4 className="font-black text-xs uppercase tracking-widest text-primary">Reglas de Propiedad</h4>
          <p className="text-[11px] text-primary/70 leading-relaxed font-medium">
            Los colores marcados como **SISTEMA** son inamovibles para garantizar la consistencia global. Si eres **Gerente de Empresa**, puedes crear tus propios colores; estos serán editables únicamente por ti, aunque estarán disponibles para todos los ganaderos de la plataforma.
          </p>
        </div>
      </div>
    </div>
  );
}
