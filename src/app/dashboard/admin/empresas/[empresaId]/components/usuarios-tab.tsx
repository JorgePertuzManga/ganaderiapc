
"use client";

import { useState, useMemo, useEffect } from "react";
import { useFirestore } from "@/firebase";
import { UsuarioEmpresa, Finca, Tercero } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { UserPlus, Edit, Loader2, MapPin, AlertCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { collection, addDoc, doc, updateDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { DataTableFilterBar } from "@/components/DataTableFilterBar";
import { cn } from "@/lib/utils";

interface UsuariosTabProps {
  empresaId: string;
  usuarios: UsuarioEmpresa[];
  fincas: Finca[];
  terceros: Tercero[];
  isReadOnly: boolean;
  isGlobalAdmin: boolean;
  maxUsuarios: number;
}

export function UsuariosTab({ empresaId, usuarios, fincas, terceros, isReadOnly, isGlobalAdmin, maxUsuarios }: UsuariosTabProps) {
  const db = useFirestore();
  const { toast } = useToast();
  
  const [search, setSearch] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingUsuario, setEditingUsuario] = useState<UsuarioEmpresa | null>(null);
  const [saving, setSaving] = useState(false);

  const [selectedTercero, setSelectedTercero] = useState<string>("NONE");
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");

  useEffect(() => {
    if (selectedTercero !== "NONE") {
      const ter = terceros.find(t => t.id === selectedTercero);
      if (ter) { 
        setUserName(ter.nombreCompleto); 
        setUserEmail((ter.email || "").toLowerCase().trim()); 
      }
    } else { 
      setUserName(""); 
      setUserEmail(""); 
    }
  }, [selectedTercero, terceros]);

  const filteredUsuarios = useMemo(() => {
    return usuarios.filter(u => {
      if (u.eliminado && !isGlobalAdmin) return false;
      const matchesSearch = u.nombre?.toLowerCase().includes(search.toLowerCase()) || u.email?.toLowerCase().includes(search.toLowerCase());
      return matchesSearch;
    });
  }, [usuarios, search, isGlobalAdmin]);

  const activeUsersCount = usuarios.filter(u => !u.eliminado).length;
  const limitReached = activeUsersCount >= maxUsuarios;

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const assignedFincas: string[] = [];
    fincas.forEach(f => { if (formData.get(`finca_${f.id}`) === "on") assignedFincas.push(f.id!); });
    
    const normalizedEmail = userEmail.toLowerCase().trim();
    
    const payload = {
      email: normalizedEmail,
      nombre: userName,
      rol: formData.get("rol"),
      terceroId: selectedTercero !== "NONE" ? selectedTercero : null,
      fincasAsignadas: assignedFincas,
      permisos: { lectura: true, escritura: formData.get("rol") !== "Third_Party_Read", eliminar: false },
      activo: true,
      eliminado: false,
      fechaCreacion: serverTimestamp(),
      empresaId: empresaId,
    };

    try {
      await addDoc(collection(db, `empresas/${empresaId}/usuarios`), payload);
      const vinculacionId = `${normalizedEmail}_${empresaId}`;
      await setDoc(doc(db, "vinculaciones", vinculacionId), payload);
      toast({ title: "Acceso Creado Correctamente" });
      setIsCreateOpen(false);
    } catch (error) {
      console.error(error);
      toast({ variant: "destructive", title: "Error al crear acceso" });
    } finally { setSaving(false); }
  };

  const handleUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingUsuario?.id) return;
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const assignedFincas: string[] = [];
    fincas.forEach(f => { if (formData.get(`edit_finca_${f.id}`) === "on") assignedFincas.push(f.id!); });
    
    const updates = {
      rol: formData.get("rol"),
      fincasAsignadas: assignedFincas,
      activo: formData.get("activo") === "on",
      nombre: editingUsuario.nombre,
      email: editingUsuario.email,
      empresaId: empresaId
    };

    try {
      await updateDoc(doc(db, `empresas/${empresaId}/usuarios`, editingUsuario.id), updates);
      const vinculacionId = `${editingUsuario.email.toLowerCase().trim()}_${empresaId}`;
      await setDoc(doc(db, "vinculaciones", vinculacionId), updates, { merge: true });
      toast({ title: "Acceso Actualizado y Sincronizado" });
      setIsEditOpen(false);
    } catch (error) {
      console.error(error);
      toast({ variant: "destructive", title: "Error al actualizar" });
    } finally { setSaving(false); }
  };

  return (
    <Card className="border-none shadow-sm overflow-hidden bg-white">
      <DataTableFilterBar searchValue={search} onSearchChange={setSearch} onClear={() => setSearch("")}>
        <div className="flex items-center gap-3">
          {limitReached && !isReadOnly && (
            <div className="hidden lg:flex items-center gap-2 text-destructive font-bold text-[10px] uppercase bg-destructive/5 px-3 py-2 rounded-lg border border-destructive/10">
              <AlertCircle className="w-3 h-3" /> Límite Alcanzado
            </div>
          )}
          <Button 
            size="sm" 
            onClick={() => setIsCreateOpen(true)} 
            disabled={isReadOnly || limitReached} 
            className="gap-2 shrink-0 bg-primary font-bold h-9"
          >
            <UserPlus className="w-4 h-4" /> Nuevo Acceso
          </Button>
        </div>
      </DataTableFilterBar>
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredUsuarios.map(u => (
            <Card key={u.id} className={cn("border shadow-none bg-white flex flex-col justify-between transition-all", u.eliminado && "opacity-60")}>
              <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                <div className="overflow-hidden">
                  <CardTitle className="text-sm font-bold truncate text-primary">{u.nombre}</CardTitle>
                  <CardDescription className="text-[10px] truncate font-medium">{u.email}</CardDescription>
                </div>
                <Badge className="text-[9px] uppercase font-black shrink-0 ml-2" variant="secondary">{u.rol.replace('_', ' ')}</Badge>
              </CardHeader>
              <CardContent className="pt-2 space-y-4">
                <div className="space-y-2">
                  <p className="text-[9px] font-black uppercase text-muted-foreground tracking-widest">Fincas Permisadas</p>
                  <div className="flex flex-wrap gap-1.5">
                    {u.fincasAsignadas && u.fincasAsignadas.length > 0 ? (
                      u.fincasAsignadas.map(fId => {
                        const finca = fincas.find(f => f.id === fId);
                        return finca ? (
                          <Badge key={fId} variant="outline" className="text-[9px] font-bold border-muted-foreground/10 text-primary/70 bg-muted/30 h-5">
                            <MapPin className="w-2.5 h-2.5 mr-1 opacity-50" /> {finca.nombre}
                          </Badge>
                        ) : null;
                      })
                    ) : (
                      <span className="text-[9px] text-muted-foreground italic">Sin fincas asignadas</span>
                    )}
                  </div>
                </div>
                <div className="flex justify-end pt-2 border-t border-dashed">
                  <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted/50" onClick={() => { setEditingUsuario(u); setIsEditOpen(true); }} disabled={isReadOnly}>
                    <Edit className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[650px] max-h-[95vh] overflow-y-auto">
          <form onSubmit={handleCreate}>
            <DialogHeader><DialogTitle>Configurar Acceso</DialogTitle></DialogHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6">
              <div className="space-y-4">
                <Label>Vincular Tercero</Label>
                <Select value={selectedTercero} onValueChange={setSelectedTercero}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent className="max-h-64">
                    <SelectItem value="NONE">Manual (Sin tercero)</SelectItem>
                    {terceros.map(t => <SelectItem key={t.id} value={t.id!}>{t.nombreCompleto}</SelectItem>)}
                  </SelectContent>
                </Select>
                <div className="space-y-1.5">
                  <Label>Nombre</Label>
                  <Input value={userName} onChange={e => setUserName(e.target.value)} required readOnly={selectedTercero !== "NONE"} />
                </div>
                <div className="space-y-1.5">
                  <Label>Email</Label>
                  <Input value={userEmail} onChange={e => setUserEmail(e.target.value.toLowerCase().trim())} type="email" required readOnly={selectedTercero !== "NONE"} />
                </div>
                <div className="space-y-1.5">
                  <Label>Rol</Label>
                  <Select name="rol" defaultValue="Finca_Manager">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Company_Admin">Company Admin</SelectItem>
                      <SelectItem value="Finca_Manager">Finca Manager</SelectItem>
                      <SelectItem value="Third_Party_Read">Invitado (Lectura)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-4">
                <Label>Haciendas Disponibles</Label>
                <div className="border rounded-xl p-4 h-64 overflow-y-auto bg-muted/10">
                  {fincas.map(f => (
                    <div key={f.id} className="flex items-center space-x-2 mb-3">
                      <Checkbox id={`finca_${f.id}`} name={`finca_${f.id}`} /><label htmlFor={`finca_${f.id}`} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">{f.nombre}</label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter><Button type="submit" disabled={saving} className="bg-primary font-bold px-10">{saving ? "Habilitando..." : "Habilitar Acceso"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[650px] max-h-[95vh] overflow-y-auto">
          {editingUsuario && (
            <form onSubmit={handleUpdate}>
              <DialogHeader><DialogTitle>Ajustar Acceso: {editingUsuario.nombre}</DialogTitle></DialogHeader>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6">
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>Rol en la Compañía</Label>
                    <Select name="rol" defaultValue={editingUsuario.rol}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Company_Admin">Company Admin</SelectItem>
                        <SelectItem value="Finca_Manager">Finca Manager</SelectItem>
                        <SelectItem value="Third_Party_Read">Invitado (Lectura)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center space-x-2 pt-4"><Checkbox id="activo_user" name="activo" defaultChecked={editingUsuario.activo} /><Label htmlFor="activo_user" className="font-bold text-primary">Usuario Activo</Label></div>
                  <div className="mt-4 p-4 bg-accent/5 rounded-xl border border-accent/20">
                    <p className="text-[10px] text-accent-foreground font-bold uppercase leading-tight tracking-widest mb-1">Nota Técnica</p>
                    <p className="text-[10px] text-primary/60 leading-tight">Al guardar, se sincronizarán los permisos con el módulo de vinculaciones globales.</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <Label>Fincas Asignadas</Label>
                  <div className="border rounded-xl p-4 h-64 overflow-y-auto bg-muted/5">
                    {fincas.map(f => (
                      <div key={f.id} className="flex items-center space-x-2 mb-3">
                        <Checkbox id={`edit_finca_${f.id}`} name={`edit_finca_${f.id}`} defaultChecked={editingUsuario.fincasAsignadas?.includes(f.id!)} /><label htmlFor={`edit_finca_${f.id}`} className="text-sm font-medium">{f.nombre}</label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <DialogFooter><Button type="submit" disabled={saving} className="bg-primary font-bold px-10">Guardar y Sincronizar</Button></DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
