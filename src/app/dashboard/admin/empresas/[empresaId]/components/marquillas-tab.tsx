"use client";

import { useState, useMemo } from "react";
import { useFirestore, useCollection } from "@/firebase";
import { Marquilla, Tercero } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Edit, 
  Trash2, 
  Loader2, 
  Image as ImageIcon, 
  Camera,
  CheckCircle2,
  XCircle,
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
import { uploadBrandImage } from "@/app/actions/brand-actions";
import { cn } from "@/lib/utils";
import Image from "next/image";

interface MarquillasTabProps {
  empresaId: string;
  isReadOnly: boolean;
  terceros: Tercero[];
}

export function MarquillasTab({ empresaId, isReadOnly, terceros }: MarquillasTabProps) {
  const db = useFirestore();
  const { toast } = useToast();
  
  const { data: marquillasRaw, loading } = useCollection(`empresas/${empresaId}/marquillas`);
  const marquillas = (marquillasRaw as Marquilla[]) || [];

  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingMarquilla, setEditingMarquilla] = useState<Marquilla | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Filtrar terceros aptos para tener marquilla (Propietarios, Socios, Veterinarios)
  // Y que no tengan ya una marquilla registrada
  const eligibleTerceros = useMemo(() => {
    const rolesPermitidos = ['PROPIETARIO', 'SOCIO', 'VETERINARIO'];
    const idsConMarquilla = new Set(marquillas.map(m => m.terceroId));
    
    return terceros.filter(t => 
      rolesPermitidos.includes(t.relacion) && 
      t.activo && 
      !idsConMarquilla.has(t.id!)
    );
  }, [terceros, marquillas]);

  const filteredMarquillas = useMemo(() => {
    return marquillas.filter(m => 
      m.terceroNombre?.toLowerCase().includes(search.toLowerCase()) || 
      m.iniciales?.toLowerCase().includes(search.toLowerCase())
    );
  }, [marquillas, search]);

  const paginatedMarquillas = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredMarquillas.slice(start, start + pageSize);
  }, [filteredMarquillas, currentPage, pageSize]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>, isEdit: boolean) => {
    event.preventDefault();
    if (isReadOnly) return;
    
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const initials = formData.get("iniciales") as string;
    
    try {
      let finalFotoUrl = isEdit ? editingMarquilla?.fotoUrl : "";

      // Subir imagen si hay una nueva seleccionada
      if (imagePreview && !imagePreview.startsWith('http')) {
        setUploadingImage(true);
        const uploadResult = await uploadBrandImage(imagePreview, empresaId, initials);
        if (uploadResult.success && uploadResult.url) {
          finalFotoUrl = uploadResult.url;
        } else {
          throw new Error(uploadResult.error);
        }
      }

      const payload = {
        iniciales: initials.toUpperCase(),
        descripcion: formData.get("descripcion") || "",
        fotoUrl: finalFotoUrl || "",
        activo: formData.get("activo") === "on",
        ultimaActualizacion: serverTimestamp(),
      };

      if (isEdit && editingMarquilla?.id) {
        await updateDoc(doc(db, `empresas/${empresaId}/marquillas`, editingMarquilla.id), payload);
        toast({ title: "Marquilla Actualizada" });
        setIsEditOpen(false);
      } else {
        const terceroId = formData.get("terceroId") as string;
        const selectedTercero = terceros.find(t => t.id === terceroId);
        
        await addDoc(collection(db, `empresas/${empresaId}/marquillas`), {
          ...payload,
          terceroId,
          terceroNombre: selectedTercero?.nombreCompleto || "Desconocido",
          empresaId,
          fechaCreacion: serverTimestamp(),
        });
        toast({ title: "Marquilla Registrada" });
        setIsCreateOpen(false);
      }
      setImagePreview(null);
    } catch (e: any) {
      toast({ variant: "destructive", title: "Error al guardar", description: e.message });
    } finally {
      setSaving(false);
      setUploadingImage(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (isReadOnly || !confirm("¿Seguro que deseas eliminar esta marquilla?")) return;
    try {
      await deleteDoc(doc(db, `empresas/${empresaId}/marquillas`, id));
      toast({ title: "Marquilla eliminada" });
    } catch (e) {
      toast({ variant: "destructive", title: "Error al eliminar" });
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse text-sm">Cargando catálogo de hierros...</p>
      </div>
    );
  }

  return (
    <Card className="border-none shadow-sm overflow-hidden bg-white">
      <CardHeader className="pb-0">
        <CardTitle className="text-lg font-headline font-bold text-primary">Gestión de Marquillas (Hierros)</CardTitle>
        <CardDescription className="text-xs">
          Registro digital de marcas de fuego y señales para identificación de propiedad.
        </CardDescription>
      </CardHeader>

      <DataTableFilterBar searchValue={search} onSearchChange={setSearch} onClear={() => setSearch("")} placeholder="Filtrar por iniciales o dueño...">
        <Button size="sm" onClick={() => { setImagePreview(null); setIsCreateOpen(true); }} disabled={isReadOnly} className="gap-2 shrink-0 bg-primary font-bold h-9">
          <Plus className="w-4 h-4" /> Nueva Marquilla
        </Button>
      </DataTableFilterBar>

      <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {paginatedMarquillas.map(m => (
          <Card key={m.id} className="border shadow-none overflow-hidden group hover:border-accent/40 transition-all bg-muted/5">
            <CardContent className="p-0 flex flex-col">
              <div className="relative aspect-square bg-white flex items-center justify-center overflow-hidden border-b">
                {m.fotoUrl ? (
                  <Image src={m.fotoUrl} alt={m.iniciales} fill className="object-contain p-4 group-hover:scale-105 transition-transform" />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-muted-foreground/30">
                    <ImageIcon className="w-12 h-12" />
                    <span className="text-[10px] font-bold uppercase">Sin Imagen</span>
                  </div>
                )}
                <div className="absolute top-3 right-3">
                  <Badge className={cn("text-[8px] font-black tracking-widest px-2 h-5 shadow-sm", m.activo ? "bg-secondary text-white border-none" : "bg-destructive text-white border-none")}>
                    {m.activo ? "HABILITADO" : "BLOQUEADO"}
                  </Badge>
                </div>
              </div>
              <div className="p-4 space-y-3">
                <div className="flex justify-between items-start">
                  <div className="overflow-hidden">
                    <p className="text-[10px] font-black uppercase text-muted-foreground mb-0.5 tracking-widest">Dueño de Marca</p>
                    <p className="font-bold text-primary truncate leading-tight flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-accent" /> {m.terceroNombre}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black uppercase text-muted-foreground mb-0.5">Iniciales</p>
                    <span className="font-data font-bold text-lg text-accent">{m.iniciales}</span>
                  </div>
                </div>
                
                {m.descripcion && (
                  <p className="text-[10px] text-muted-foreground italic line-clamp-2 bg-white/50 p-2 rounded-lg border border-dashed">
                    {m.descripcion}
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-white hover:shadow-sm" onClick={() => { setEditingMarquilla(m); setImagePreview(m.fotoUrl || null); setIsEditOpen(true); }} disabled={isReadOnly}>
                    <Edit className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/5" onClick={() => m.id && handleDelete(m.id)} disabled={isReadOnly}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <DataTablePagination totalItems={filteredMarquillas.length} pageSize={pageSize} onPageSizeChange={setPageSize} currentPage={currentPage} onPageChange={setCurrentPage} label="marquillas" />

      {/* DIALOG CREAR */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <form onSubmit={(e) => handleSave(e, false)}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-2xl font-headline">
                <Camera className="w-6 h-6 text-primary" />
                Registrar Hierro
              </DialogTitle>
              <DialogDescription>Asocia una marca gráfica a un propietario o veterinario.</DialogDescription>
            </DialogHeader>

            <div className="grid gap-6 py-6">
              <div className="space-y-4">
                <div className="flex flex-col items-center gap-4">
                  <div className="relative w-32 h-32 rounded-2xl border-2 border-dashed flex items-center justify-center overflow-hidden bg-muted/20 group">
                    {imagePreview ? (
                      <Image src={imagePreview} alt="Preview" fill className="object-contain p-2" />
                    ) : (
                      <ImageIcon className="w-10 h-10 text-muted-foreground/30" />
                    )}
                    <label htmlFor="marquilla-upload" className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer">
                      <Camera className="w-8 h-8 text-white" />
                    </label>
                    <input id="marquilla-upload" type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
                  </div>
                  <p className="text-[9px] font-black uppercase text-muted-foreground">Foto del Hierro / Marca</p>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] font-black uppercase">Vincular a Tercero</Label>
                  <Select name="terceroId" required>
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder="Seleccione una persona..." />
                    </SelectTrigger>
                    <SelectContent className="max-h-64">
                      {eligibleTerceros.map(t => (
                        <SelectItem key={t.id} value={t.id!}>{t.nombreCompleto} ({t.relacion})</SelectItem>
                      ))}
                      {eligibleTerceros.length === 0 && (
                        <p className="p-2 text-xs text-muted-foreground italic text-center">No hay terceros aptos sin marquilla.</p>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] font-black uppercase">Iniciales del Hierro</Label>
                  <Input name="iniciales" required placeholder="Ej: RP, ABC, etc." className="font-data font-bold text-lg uppercase" maxLength={10} />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] font-black uppercase">Descripción Visual</Label>
                  <Textarea name="descripcion" placeholder="Ej: Hierro en forma de corazón con corona..." className="h-20 resize-none" />
                </div>

                <div className="flex items-center justify-between p-4 bg-primary/5 rounded-xl border">
                  <div className="flex items-center gap-2">
                    <Label htmlFor="active_mar" className="text-[10px] font-black uppercase text-primary">Hierro Habilitado</Label>
                    <Switch id="active_mar" name="activo" defaultChecked={true} />
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 pt-4 border-t">
              <Button type="button" variant="ghost" onClick={() => setIsCreateOpen(false)}>Cancelar</Button>
              <Button type="submit" className="bg-primary font-bold px-10" disabled={saving}>
                {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                Registrar Marca
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG EDITAR */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[500px]">
          {editingMarquilla && (
            <form onSubmit={(e) => handleSave(e, true)}>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-2xl font-headline">
                  <Edit className="w-6 h-6 text-accent" />
                  Editar Hierro: {editingMarquilla.iniciales}
                </DialogTitle>
                <DialogDescription>Actualiza la información visual o el estado de la marca.</DialogDescription>
              </DialogHeader>

              <div className="grid gap-6 py-6">
                <div className="space-y-4">
                  <div className="flex flex-col items-center gap-4">
                    <div className="relative w-32 h-32 rounded-2xl border-2 border-dashed flex items-center justify-center overflow-hidden bg-muted/20 group">
                      {imagePreview ? (
                        <Image src={imagePreview} alt="Preview" fill className="object-contain p-2" />
                      ) : (
                        <ImageIcon className="w-10 h-10 text-muted-foreground/30" />
                      )}
                      <label htmlFor="marquilla-edit-upload" className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer">
                        <Camera className="w-8 h-8 text-white" />
                      </label>
                      <input id="marquilla-edit-upload" type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
                    </div>
                    <div className="text-center">
                      <p className="text-[9px] font-black uppercase text-muted-foreground">Dueño Actual</p>
                      <p className="text-sm font-bold text-primary">{editingMarquilla.terceroNombre}</p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase">Iniciales</Label>
                    <Input name="iniciales" defaultValue={editingMarquilla.iniciales} required className="font-data font-bold uppercase" />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase">Descripción Visual</Label>
                    <Textarea name="descripcion" defaultValue={editingMarquilla.descripcion} className="h-20 resize-none" />
                  </div>

                  <div className="flex items-center justify-between p-4 bg-primary/5 rounded-xl border">
                    <div className="flex items-center gap-2">
                      <Label htmlFor="active_mar_edit" className="text-[10px] font-black uppercase text-primary">Hierro Habilitado</Label>
                      <Switch id="active_mar_edit" name="activo" defaultChecked={editingMarquilla.activo} />
                    </div>
                  </div>
                </div>
              </div>

              <DialogFooter className="gap-2 pt-4 border-t">
                <Button type="button" variant="ghost" onClick={() => setIsEditOpen(false)}>Cancelar</Button>
                <Button type="submit" className="bg-primary font-bold px-10" disabled={saving}>
                  {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                  Guardar Cambios
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <div className="bg-muted/30 p-4 border-t flex items-start gap-3">
        <Info className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
        <p className="text-[10px] text-muted-foreground leading-relaxed">
          Las <strong>Marquillas</strong> registradas aquí estarán disponibles en el módulo de Inventario Animal para asociar cada ejemplar a su dueño legal mediante la marca de hierro digitalizada. Solo se permite una marquilla por tercero (Propietario, Socio o Veterinario).
        </p>
      </div>
    </Card>
  );
}
