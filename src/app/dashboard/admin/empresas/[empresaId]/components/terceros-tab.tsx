
"use client";

import { useState, useMemo } from "react";
import { useFirestore } from "@/firebase";
import { Tercero } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Smartphone, Mail } from "lucide-react";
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
    <Card className="border-none shadow-sm overflow-hidden">
      <DataTableFilterBar searchValue={search} onSearchChange={setSearch} onClear={() => setSearch("")}>
        <Select value={relFilter} onValueChange={setRelFilter}>
          <SelectTrigger className="w-[160px] bg-white text-xs font-bold"><SelectValue placeholder="Relación" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todas</SelectItem>
            <SelectItem value="PROPIETARIO">Propietario</SelectItem>
            <SelectItem value="MAYORDOMO">Mayordomo</SelectItem>
            <SelectItem value="VETERINARIO">Veterinario</SelectItem>
            <SelectItem value="EMPLEADO">Empleado</SelectItem>
          </SelectContent>
        </Select>
        <Button size="sm" onClick={() => setIsCreateOpen(true)} disabled={isReadOnly} className="gap-2 shrink-0"><Plus className="w-4 h-4" /> Nuevo Tercero</Button>
      </DataTableFilterBar>
      
      {/* VISTA DESKTOP */}
      <div className="hidden md:block bg-white">
        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow>
              <TableHead className="font-bold">Identificación</TableHead>
              <TableHead className="font-bold">Nombre</TableHead>
              <TableHead className="font-bold">Relación</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedTerceros.map(ter => (
              <TableRow key={ter.id}>
                <TableCell className="font-data font-bold">{ter.identificacion}</TableCell>
                <TableCell className="font-medium">{ter.nombreCompleto}</TableCell>
                <TableCell><Badge variant="outline" className="text-[10px] uppercase font-bold">{ter.relacion}</Badge></TableCell>
                <TableCell className="text-right"><Button variant="ghost" size="icon" onClick={() => { setEditingTercero(ter); setIsEditOpen(true); }} disabled={isReadOnly}><Edit className="w-4 h-4" /></Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* VISTA MOBILE */}
      <div className="grid grid-cols-1 gap-4 md:hidden p-4 bg-muted/5">
        {paginatedTerceros.map(ter => (
          <Card key={ter.id} className="border shadow-none">
            <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
              <span className="font-bold text-primary truncate">{ter.nombreCompleto}</span>
              <Badge variant="outline" className="text-[9px] uppercase font-black">{ter.relacion}</Badge>
            </CardHeader>
            <CardContent className="p-4 pt-0 space-y-3">
              <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                <Smartphone className="w-3 h-3" /> {ter.telefono || 'N/A'} | <Mail className="w-3 h-3" /> {ter.email || 'N/A'}
              </div>
              <div className="flex justify-between items-center pt-2">
                <span className="text-xs font-data">{ter.identificacion}</span>
                <Button variant="ghost" size="sm" onClick={() => { setEditingTercero(ter); setIsEditOpen(true); }} disabled={isReadOnly}><Edit className="w-4 h-4 mr-2" /> Editar</Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <DataTablePagination totalItems={filteredTerceros.length} pageSize={pageSize} onPageSizeChange={setPageSize} currentPage={currentPage} onPageChange={setCurrentPage} label="terceros" />

      {/* DIALOGS */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}><DialogContent className="sm:max-w-[500px]"><form onSubmit={handleCreate}><DialogHeader><DialogTitle>Nuevo Tercero</DialogTitle></DialogHeader><div className="grid gap-4 py-4"><div className="grid grid-cols-2 gap-4"><div><Label>Interno</Label><Input disabled value={nextInterno} /></div><div><Label>ID</Label><Input name="identificacion" required /></div></div><div className="grid grid-cols-2 gap-4"><div><Label>Nombres</Label><Input name="nombres" required /></div><div><Label>Apellidos</Label><Input name="apellidos" required /></div></div><Label>Email</Label><Input name="email" type="email" /><Label>Relación</Label><Select name="relacion" required><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="PROPIETARIO">Propietario</SelectItem><SelectItem value="MAYORDOMO">Mayordomo</SelectItem><SelectItem value="VETERINARIO">Veterinario</SelectItem><SelectItem value="EMPLEADO">Empleado</SelectItem></SelectContent></Select><Label>Tipo</Label><Select name="tipo" defaultValue="PERSONA"><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="PERSONA">Persona</SelectItem><SelectItem value="SOCIEDAD">Sociedad</SelectItem></SelectContent></Select></div><DialogFooter><Button type="submit">Registrar</Button></DialogFooter></form></DialogContent></Dialog>
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}><DialogContent>{editingTercero && <form onSubmit={handleUpdate}><DialogHeader><DialogTitle>Editar {editingTercero.nombreCompleto}</DialogTitle></DialogHeader><div className="grid gap-4 py-4"><Label>Identificación</Label><Input name="identificacion" defaultValue={editingTercero.identificacion} /><Label>Nombres</Label><Input name="nombres" defaultValue={editingTercero.nombres} /><Label>Apellidos</Label><Input name="apellidos" defaultValue={editingTercero.apellidos} /><div className="flex items-center space-x-2"><Checkbox id="activo_ter" name="activo" defaultChecked={editingTercero.activo} /><Label htmlFor="activo_ter">Activo</Label></div></div><DialogFooter><Button type="submit">Guardar</Button></DialogFooter></form>}</DialogContent></Dialog>
    </Card>
  );
}
