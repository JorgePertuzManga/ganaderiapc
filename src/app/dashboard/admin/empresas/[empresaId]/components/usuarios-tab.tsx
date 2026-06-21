
"use client";

import { useState, useMemo, useEffect } from "react";
import { useFirestore } from "@/firebase";
import { UsuarioEmpresa, Finca, Tercero } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { UserPlus, Edit, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { collection, addDoc, doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { DataTableFilterBar } from "@/components/DataTableFilterBar";
import { cn } from "@/lib/utils";

interface UsuariosTabProps {
  empresaId: string;
  usuarios: UsuarioEmpresa[];
  fincas: Finca[];
  terceros: Tercero[];
  isReadOnly: boolean;
  isGlobalAdmin: boolean;
}

export function UsuariosTab({ empresaId, usuarios, fincas, terceros, isReadOnly, isGlobalAdmin }: UsuariosTabProps) {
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
      if (ter) { setUserName(ter.nombreCompleto); setUserEmail(ter.email || ""); }
    } else { setUserName(""); setUserEmail(""); }
  }, [selectedTercero, terceros]);

  const filteredUsuarios = useMemo(() => {
    return usuarios.filter(u => {
      if (u.eliminado && !isGlobalAdmin) return false;
      const matchesSearch = u.nombre?.toLowerCase().includes(search.toLowerCase()) || u.email?.toLowerCase().includes(search.toLowerCase());
      return matchesSearch;
    });
  }, [usuarios, search, isGlobalAdmin]);

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const assignedFincas: string[] = [];
    fincas.forEach(f => { if (formData.get(`finca_${f.id}`) === "on") assignedFincas.push(f.id!); });
    try {
      await addDoc(collection(db, `empresas/${empresaId}/usuarios`), {
        email: userEmail,
        nombre: userName,
        rol: formData.get("rol"),
        terceroId: selectedTercero !== "NONE" ? selectedTercero : null,
        fincasAsignadas: assignedFincas,
        permisos: { lectura: formData.get("perm_read") === "on", escritura: formData.get("perm_write") === "on", eliminar: formData.get("perm_delete") === "on" },
        activo: true,
        eliminado: false,
        fechaCreacion: serverTimestamp(),
      });
      toast({ title: "Acceso Creado" });
      setIsCreateOpen(false);
    } finally { setSaving(false); }
  };

  const handleUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingUsuario?.id) return;
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const assignedFincas: string[] = [];
    fincas.forEach(f => { if (formData.get(`edit_finca_${f.id}`) === "on") assignedFincas.push(f.id!); });
    try {
      await updateDoc(doc(db, `empresas/${empresaId}/usuarios`, editingUsuario.id), {
        rol: formData.get("rol"),
        fincasAsignadas: assignedFincas,
        permisos: { lectura: formData.get("perm_read") === "on", escritura: formData.get("perm_write") === "on", eliminar: formData.get("perm_delete") === "on" },
        activo: formData.get("activo") === "on",
      });
      toast({ title: "Acceso Actualizado" });
      setIsEditOpen(false);
    } finally { setSaving(false); }
  };

  return (
    <Card className="border-none shadow-sm overflow-hidden">
      <DataTableFilterBar searchValue={search} onSearchChange={setSearch} onClear={() => setSearch("")}>
        <Button size="sm" onClick={() => setIsCreateOpen(true)} disabled={isReadOnly} className="gap-2 shrink-0"><UserPlus className="w-4 h-4" /> Nuevo Acceso</Button>
      </DataTableFilterBar>
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredUsuarios.map(u => (
            <Card key={u.id} className={cn("border-none shadow-sm bg-muted/5", u.eliminado && "opacity-60")}>
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <div><CardTitle className="text-sm font-bold">{u.nombre}</CardTitle><CardDescription className="text-xs">{u.email}</CardDescription></div>
                <Badge className="text-[9px] uppercase font-black" variant="secondary">{u.rol}</Badge>
              </CardHeader>
              <CardContent className="pt-2">
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setEditingUsuario(u); setIsEditOpen(true); }} disabled={isReadOnly && !isGlobalAdmin}><Edit className="w-3 h-3" /></Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[650px]">
          <form onSubmit={handleCreate}>
            <DialogHeader><DialogTitle>Configurar Acceso</DialogTitle></DialogHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6">
              <div className="space-y-4">
                <Label>Vincular Tercero</Label>
                <Select value={selectedTercero} onValueChange={setSelectedTercero}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">Manual</SelectItem>
                    {terceros.map(t => <SelectItem key={t.id} value={t.id!}>{t.nombreCompleto}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Label>Nombre</Label><Input value={userName} onChange={e => setUserName(e.target.value)} required readOnly={selectedTercero !== "NONE"} />
                <Label>Email</Label><Input value={userEmail} onChange={e => setUserEmail(e.target.value)} required readOnly={selectedTercero !== "NONE"} />
                <Label>Rol</Label>
                <Select name="rol" defaultValue="Finca_Manager"><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Company_Admin">Company Admin</SelectItem><SelectItem value="Finca_Manager">Finca Manager</SelectItem><SelectItem value="Third_Party_Read">Third Party Read</SelectItem></SelectContent></Select>
              </div>
              <div className="space-y-4">
                <Label>Fincas Asignadas</Label>
                <div className="border rounded-xl p-4 h-64 overflow-y-auto">
                  {fincas.map(f => (
                    <div key={f.id} className="flex items-center space-x-2 mb-2">
                      <Checkbox id={`finca_${f.id}`} name={`finca_${f.id}`} /><label htmlFor={`finca_${f.id}`} className="text-sm">{f.nombre}</label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter><Button type="submit" disabled={saving}>Habilitar</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[650px]">
          {editingUsuario && (
            <form onSubmit={handleUpdate}>
              <DialogHeader><DialogTitle>Editar Acceso: {editingUsuario.nombre}</DialogTitle></DialogHeader>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6">
                <div className="space-y-4">
                  <Label>Rol</Label>
                  <Select name="rol" defaultValue={editingUsuario.rol}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Company_Admin">Company Admin</SelectItem><SelectItem value="Finca_Manager">Finca Manager</SelectItem><SelectItem value="Third_Party_Read">Third Party Read</SelectItem></SelectContent></Select>
                  <div className="flex items-center space-x-2 pt-4"><Checkbox id="activo_user" name="activo" defaultChecked={editingUsuario.activo} /><Label htmlFor="activo_user">Usuario Habilitado</Label></div>
                </div>
                <div className="space-y-4">
                  <Label>Fincas Asignadas</Label>
                  <div className="border rounded-xl p-4 h-64 overflow-y-auto">
                    {fincas.map(f => (
                      <div key={f.id} className="flex items-center space-x-2 mb-2">
                        <Checkbox id={`edit_finca_${f.id}`} name={`edit_finca_${f.id}`} defaultChecked={editingUsuario.fincasAsignadas?.includes(f.id!)} /><label htmlFor={`edit_finca_${f.id}`} className="text-sm">{f.nombre}</label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <DialogFooter><Button type="submit" disabled={saving}>Actualizar</Button></DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
