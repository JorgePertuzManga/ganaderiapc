
"use client";

import { useState, useMemo } from "react";
import { useFirestore } from "@/firebase";
import { Tercero } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Smartphone, Mail, Circle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { collection, addDoc, doc, updateDoc } from "firebase/firestore";
import { DataTableFilterBar } from "@/components/DataTableFilterBar";
import { DataTablePagination } from "@/components/DataTablePagination";
import { cn } from "@/lib/utils";

interface TercerosTabProps {
  empresaId: string;
  terceros: Tercero[];
  isReadOnly: boolean;
}

export function TercerosTab({ empresaId, terceros, isReadOnly }: TercerosTabProps) {
  const db = useFirestore();
  const { toast } = useToast();
  
  const [search, setSearch] = useState("");
  const [relFilter, setRelFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingTercero, setEditingTercero] = useState<Tercero | null>(null);
  const [saving, setSaving] = useState(false);

  const filteredTerceros = useMemo(() => {
    return terceros.filter(t => {
      const matchesSearch = t.nombreCompleto?.toLowerCase().includes(search.toLowerCase()) || t.identificacion?.includes(search) || t.email?.toLowerCase().includes(search.toLowerCase());
      const matchesRel = relFilter === "ALL" || t.relacion === relFilter;
      return matchesSearch && matchesRel;
    });
  }, [terceros, search, relFilter]);

  const paginatedTerceros = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTerceros.slice(start, start + pageSize);
  }, [filteredTerceros, currentPage, pageSize]);

  const nextInterno = terceros.length > 0 ? Math.max(0, ...terceros.map(t => Number(t.interno) || 0)) + 1 : 1;

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    try {
      const nombres = formData.get("nombres") as string;
      const apellidos = formData.get("apellidos") as string;
      await addDoc(collection(db, `empresas/${empresaId}/terceros`), {
        interno: nextInterno,
        identificacion: formData.get("identificacion"),
        nombres,
        apellidos,
        nombreCompleto: `${nombres} ${apellidos}`.trim(),
        email: formData.get("email") || "",
        telefono: formData.get("telefono") || "",
        relacion: formData.get("relacion"),
        tipo: formData.get("tipo"),
        activo: true,
        empresaId,
      });
      toast({ title: "Tercero Registrado" });
      setIsCreateOpen(false);
    } finally { setSaving(false); }
  };

  const handleUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingTercero?.id) return;
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    try {
      const nombres = formData.get("nombres") as string;
      const apellidos = formData.get("apellidos") as string;
      await updateDoc(doc(db, `empresas/${empresaId}/terceros`, editingTercero.id), {
        identificacion: formData.get("identificacion"),
        nombres,
        apellidos,
        nombreCompleto: `${nombres} ${apellidos}`.trim(),
        email: formData.get("email") || "",
        relacion: formData.get("relacion"),
        activo: formData.get("activo") === "on",
      });
      toast({ title: "Tercero Actualizado" });
      setIsEditOpen(false);
    } finally { setSaving(false); }
  };

  return (
    <Card className="border-none shadow-sm overflow-hidden bg-white">
      <DataTableFilterBar searchValue={search} onSearchChange={setSearch} onClear={() => setSearch("")}>
        <Select value={relFilter} onValueChange={setRelFilter}>
          <SelectTrigger className="w-[160px] bg-white text-[10px] font-black uppercase"><SelectValue placeholder="Relación" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todas las Relaciones</SelectItem>
            <SelectItem value="PROPIETARIO">Propietario</SelectItem>
            <SelectItem value="MAYORDOMO">Mayordomo</SelectItem>
            <SelectItem value="VETERINARIO">Veterinario</SelectItem>
            <SelectItem value="EMPLEADO">Empleado</SelectItem>
            <SelectItem value="SOCIO">Socio</SelectItem>
            <SelectItem value="PROVEEDOR">Proveedor</SelectItem>
          </SelectContent>
        </Select>
        <Button size="sm" onClick={() => setIsCreateOpen(true)} disabled={isReadOnly} className="gap-2 shrink-0 bg-primary font-bold h-9"><Plus className="w-4 h-4" /> Nuevo Tercero</Button>
      </DataTableFilterBar>
      
      {/* VISTA DESKTOP */}
      <div className="hidden md:block bg-white">
        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow>
              <TableHead className="w-12 text-center text-[10px] font-black uppercase">Estado</TableHead>
              <TableHead className="font-black text-[10px] uppercase">Nit/Cc</TableHead>
              <TableHead className="font-black text-[10px] uppercase">Nombre / Email</TableHead>
              <TableHead className="font-black text-[10px] uppercase">Relación</TableHead>
              <TableHead className="text-right text-[10px] font-black uppercase">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedTerceros.map(ter => (
              <TableRow key={ter.id} className="hover:bg-muted/5 transition-colors group">
                <TableCell className="text-center">
                  <div className="flex justify-center">
                    <div className={cn("w-2.5 h-2.5 rounded-full shadow-sm", ter.activo ? "bg-secondary" : "bg-destructive")} title={ter.activo ? "Activo" : "Inactivo"} />
                  </div>
                </TableCell>
                <TableCell className="font-data font-bold text-primary">{ter.identificacion}</TableCell>
                <TableCell>
                  <div className="flex flex-col">
                    <span className="font-bold text-sm text-foreground leading-none">{ter.nombreCompleto}</span>
                    <span className="text-[10px] text-muted-foreground mt-1">{ter.email || 'Sin correo registrado'}</span>
                  </div>
                </TableCell>
                <TableCell><Badge variant="outline" className="text-[9px] uppercase font-black tracking-widest">{ter.relacion}</Badge></TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-white hover:shadow-sm" onClick={() => { setEditingTercero(ter); setIsEditOpen(true); }} disabled={isReadOnly}>
                    <Edit className="w-3.5 h-3.5" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {paginatedTerceros.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-muted-foreground italic">No se encontraron terceros registrados.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* VISTA MOBILE */}
      <div className="grid grid-cols-1 gap-4 md:hidden p-4 bg-muted/5">
        {paginatedTerceros.map(ter => (
          <Card key={ter.id} className="border shadow-none bg-white">
            <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
              <div className="flex items-center gap-2 overflow-hidden">
                <div className={cn("w-2 h-2 rounded-full shrink-0", ter.activo ? "bg-secondary" : "bg-destructive")} />
                <span className="font-bold text-primary truncate leading-tight">{ter.nombreCompleto}</span>
              </div>
              <Badge variant="outline" className="text-[9px] uppercase font-black shrink-0">{ter.relacion}</Badge>
            </CardHeader>
            <CardContent className="p-4 pt-0 space-y-3">
              <p className="text-[10px] text-muted-foreground truncate">{ter.email || 'Sin correo registrado'}</p>
              <div className="flex items-center gap-2 text-[10px] text-muted-foreground border-t pt-2">
                <Smartphone className="w-3 h-3 text-accent" /> {ter.telefono || 'Sin teléfono'}
              </div>
              <div className="flex justify-between items-center pt-2">
                <div className="flex flex-col">
                  <span className="text-[9px] uppercase font-bold text-muted-foreground">Nit/Cc</span>
                  <span className="text-xs font-data font-bold">{ter.identificacion}</span>
                </div>
                <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] font-bold" onClick={() => { setEditingTercero(ter); setIsEditOpen(true); }} disabled={isReadOnly}>
                  <Edit className="w-3 h-3 mr-1.5" /> Editar
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <DataTablePagination totalItems={filteredTerceros.length} pageSize={pageSize} onPageSizeChange={setPageSize} currentPage={currentPage} onPageChange={setCurrentPage} label="terceros" />

      {/* DIALOGS */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <form onSubmit={handleCreate}>
            <DialogHeader><DialogTitle>Nuevo Tercero</DialogTitle></DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-muted-foreground">Interno</Label><Input disabled value={nextInterno} className="bg-muted/30" /></div>
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-primary">Nit/Cc</Label><Input name="identificacion" required /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-muted-foreground">Nombres</Label><Input name="nombres" required /></div>
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-muted-foreground">Apellidos</Label><Input name="apellidos" required /></div>
              </div>
              <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-muted-foreground">Email</Label><Input name="email" type="email" /></div>
              <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-muted-foreground">Relación</Label>
                <Select name="relacion" required>
                  <SelectTrigger><SelectValue placeholder="Seleccione..." /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PROPIETARIO">Propietario</SelectItem>
                    <SelectItem value="MAYORDOMO">Mayordomo</SelectItem>
                    <SelectItem value="VETERINARIO">Veterinario</SelectItem>
                    <SelectItem value="EMPLEADO">Empleado</SelectItem>
                    <SelectItem value="SOCIO">Socio</SelectItem>
                    <SelectItem value="PROVEEDOR">Proveedor</SelectItem>
                    <SelectItem value="OTRO">Otro</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-muted-foreground">Tipo</Label>
                <Select name="tipo" defaultValue="PERSONA">
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="PERSONA">Persona</SelectItem><SelectItem value="SOCIEDAD">Sociedad</SelectItem></SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter><Button type="submit" className="bg-primary hover:bg-secondary font-bold px-8">Registrar</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[500px]">
          {editingTercero && (
            <form onSubmit={handleUpdate}>
              <DialogHeader><DialogTitle>Editar {editingTercero.nombreCompleto}</DialogTitle></DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-primary">Nit/Cc</Label><Input name="identificacion" defaultValue={editingTercero.identificacion} /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-muted-foreground">Nombres</Label><Input name="nombres" defaultValue={editingTercero.nombres} /></div>
                  <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-muted-foreground">Apellidos</Label><Input name="apellidos" defaultValue={editingTercero.apellidos} /></div>
                </div>
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-muted-foreground">Email</Label><Input name="email" type="email" defaultValue={editingTercero.email} /></div>
                <div className="space-y-1.5"><Label className="text-[10px] font-black uppercase text-muted-foreground">Relación</Label>
                  <Select name="relacion" defaultValue={editingTercero.relacion}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PROPIETARIO">Propietario</SelectItem>
                      <SelectItem value="MAYORDOMO">Mayordomo</SelectItem>
                      <SelectItem value="VETERINARIO">Veterinario</SelectItem>
                      <SelectItem value="EMPLEADO">Empleado</SelectItem>
                      <SelectItem value="SOCIO">Socio</SelectItem>
                      <SelectItem value="PROVEEDOR">Proveedor</SelectItem>
                      <SelectItem value="OTRO">Otro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center space-x-2 pt-2">
                  <Checkbox id="activo_ter" name="activo" defaultChecked={editingTercero.activo} />
                  <Label htmlFor="activo_ter" className="font-bold text-primary">Tercero Activo</Label>
                </div>
              </div>
              <DialogFooter><Button type="submit" className="bg-primary hover:bg-secondary font-bold px-8">Guardar Cambios</Button></DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
