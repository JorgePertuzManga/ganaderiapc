
"use client";

import { useState, useMemo, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useDoc, useCollection, useFirestore } from "@/firebase";
import { Potrero, TipoPotrero, Tipografia, EstadoCercas } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Edit, 
  Trash2, 
  ArrowLeft, 
  Layers, 
  Loader2, 
  Map as MapIcon, 
  TrendingUp, 
  Activity,
  AlertCircle,
  Fence,
  Clock,
  Thermometer
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { collection, addDoc, doc, updateDoc, deleteDoc, serverTimestamp } from "firebase/firestore";
import { DataTableFilterBar } from "@/components/DataTableFilterBar";
import { DataTablePagination } from "@/components/DataTablePagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

const TIPOS_POTRERO: TipoPotrero[] = ['LECHE', 'ENGORDE', 'PASTO DE CORTE', 'GESTACIÓN', 'VACAS SECAS', 'CRÍAS', 'PARIDAS', 'MACHOS', 'OTRO'];
const TIPOGRAFIAS: Tipografia[] = ['LLANO', 'COLINADO', 'ONDULADO', 'FUERTEMENTE ONDULADO', 'SUAVEMENTE ONDULADO', 'MONTAÑOSO', 'SOBACADO', 'FUERTEMENTE SOBACADO'];
const ESTADOS_CERCAS: EstadoCercas[] = ['BUENAS', 'MALAS', 'REGULARES', 'VIEJAS', 'NUEVAS', 'NO HAY', 'EN REPARACIÓN', 'FRAUDADAS'];

export default function PotrerosPage() {
  const { empresaId, fincaId } = useParams();
  const router = useRouter();
  const db = useFirestore();
  const { toast } = useToast();

  const { data: finca, loading: loadingFinca } = useDoc(`empresas/${empresaId}/fincas/${fincaId}`);
  const { data: potrerosRaw, loading: loadingPotreros } = useCollection(`empresas/${empresaId}/fincas/${fincaId}/potreros`);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingPotrero, setEditingPotrero] = useState<Potrero | null>(null);
  const [saving, setSaving] = useState(false);

  // Estados para Forraje y Maleza automáticos
  const [forraje, setForraje] = useState<number>(100);
  const [maleza, setMaleza] = useState<number>(0);

  useEffect(() => {
    if (isEditOpen && editingPotrero) {
      setForraje(editingPotrero.porcentajeForraje ?? 100);
      setMaleza(editingPotrero.porcentajeMaleza ?? 0);
    } else if (isCreateOpen) {
      setForraje(100);
      setMaleza(0);
    }
  }, [isEditOpen, isCreateOpen, editingPotrero]);

  const handleForrajeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = Number(e.target.value);
    if (isNaN(val)) val = 0;
    if (val > 100) val = 100;
    if (val < 0) val = 0;
    setForraje(val);
    setMaleza(100 - val);
  };

  const handleMalezaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = Number(e.target.value);
    if (isNaN(val)) val = 0;
    if (val > 100) val = 100;
    if (val < 0) val = 0;
    setMaleza(val);
    setForraje(100 - val);
  };

  const potreros = (potrerosRaw as Potrero[]) || [];

  const stats = useMemo(() => {
    const totalHas = potreros.reduce((acc, p) => acc + (p.hectareas || 0), 0);
    const totalCarga = potreros.reduce((acc, p) => acc + (p.cargaActual || 0), 0);
    return { totalHas, totalPotreros: potreros.length, totalCarga };
  }, [potreros]);

  const filteredPotreros = useMemo(() => {
    return potreros.filter(p => {
      const matchesSearch = p.nombre?.toLowerCase().includes(search.toLowerCase()) || p.codigo?.toString().includes(search);
      const matchesType = typeFilter === "ALL" || p.tipo === typeFilter;
      return matchesSearch && matchesType;
    }).sort((a, b) => a.codigo - b.codigo);
  }, [potreros, search, typeFilter]);

  const paginatedPotreros = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredPotreros.slice(start, start + pageSize);
  }, [filteredPotreros, currentPage, pageSize]);

  const nextCodigo = potreros.length > 0 ? Math.max(...potreros.map(p => p.codigo || 0)) + 1 : 1;

  const handleSave = async (event: React.FormEvent<HTMLFormElement>, isEdit: boolean) => {
    event.preventDefault();
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    
    // Validación de seguridad (aunque ya esté automatizado)
    if (forraje + maleza !== 100) {
      toast({ 
        variant: "destructive", 
        title: "Error de Cobertura", 
        description: "La suma de Forraje (%) y Maleza (%) debe ser exactamente 100%." 
      });
      setSaving(false);
      return;
    }

    const payload = {
      codigo: Number(formData.get("codigo")),
      nombre: formData.get("nombre"),
      tipo: formData.get("tipo"),
      hectareas: Number(formData.get("hectareas")),
      tipografia: formData.get("tipografia"),
      observacion: formData.get("observacion") || "",
      porcentajeForraje: forraje,
      porcentajeMaleza: maleza,
      capacidadCarga: Number(formData.get("capacidadCarga") || 0),
      cargaActual: Number(formData.get("cargaActual") || 0),
      arbolesLeguminosas: formData.get("arbolesLeguminosas") || "",
      arbolesOtros: formData.get("arbolesOtros") || "",
      diasEntradaAnimal: Number(formData.get("diasEntradaAnimal") || 0),
      diasDescanso: Number(formData.get("diasDescanso") || 0),
      estadoCercas: formData.get("estadoCercas"),
      empresaId,
      fincaId,
      activo: true,
      ultimaActualizacion: serverTimestamp(),
    };

    try {
      if (isEdit && editingPotrero?.id) {
        await updateDoc(doc(db, `empresas/${empresaId}/fincas/${fincaId}/potreros`, editingPotrero.id), payload);
        toast({ title: "Potrero Actualizado" });
        setIsEditOpen(false);
      } else {
        await addDoc(collection(db, `empresas/${empresaId}/fincas/${fincaId}/potreros`), {
          ...payload,
          fechaRegistro: serverTimestamp(),
          fechaCreacion: serverTimestamp(),
        });
        toast({ title: "Potrero Registrado" });
        setIsCreateOpen(false);
      }
    } catch (e) {
      toast({ variant: "destructive", title: "Error al guardar" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("¿Seguro que deseas eliminar este potrero?")) return;
    try {
      await deleteDoc(doc(db, `empresas/${empresaId}/fincas/${fincaId}/potreros`, id));
      toast({ title: "Potrero eliminado" });
    } catch (e) {
      toast({ variant: "destructive", title: "Error al eliminar" });
    }
  };

  if (loadingFinca || loadingPotreros) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
        <p className="text-primary font-bold animate-pulse">Sincronizando divisiones de campo...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-full bg-white shadow-sm">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Potreros: {finca?.nombre}</h1>
          <p className="text-sm text-muted-foreground font-medium">Gestión de divisiones y capacidad de carga.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <KPICard title="Total Hectáreas" value={`${stats.totalHas.toFixed(1)} Has`} icon={<MapIcon className="text-secondary" />} color="bg-secondary/10" />
        <KPICard title="Divisiones" value={stats.totalPotreros.toString()} icon={<Layers className="text-primary" />} color="bg-primary/10" />
        <KPICard title="Carga Total" value={`${stats.totalCarga.toFixed(1)} U.G.G`} icon={<TrendingUp className="text-accent" />} color="bg-accent/10" />
      </div>

      <Card className="border-none shadow-sm overflow-hidden bg-white">
        <DataTableFilterBar searchValue={search} onSearchChange={setSearch} onClear={() => { setSearch(""); setTypeFilter("ALL"); }}>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[160px] h-9 text-[10px] font-black uppercase bg-white"><SelectValue placeholder="Tipo Pastoreo" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos los Tipos</SelectItem>
              {TIPOS_POTRERO.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button size="sm" onClick={() => setIsCreateOpen(true)} className="gap-2 bg-primary font-bold h-9">
            <Plus className="w-4 h-4" /> Nuevo Potrero
          </Button>
        </DataTableFilterBar>

        {/* VISTA DESKTOP */}
        <div className="hidden md:block">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead className="w-16 text-center text-[10px] font-black uppercase">Cód</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Nombre / Tipo</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Área / Topog.</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Cercas / Días</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Cobertura</TableHead>
                <TableHead className="text-right text-[10px] font-black uppercase">Carga U.G.G</TableHead>
                <TableHead className="w-24"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedPotreros.map(p => {
                const isOverloaded = (p.cargaActual || 0) > (p.capacidadCarga || 0);
                return (
                  <TableRow key={p.id} className="hover:bg-muted/5 transition-colors group">
                    <TableCell className="text-center font-data font-bold text-primary">{p.codigo}</TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-bold text-sm text-foreground">{p.nombre}</span>
                        <span className="text-[10px] text-muted-foreground font-black tracking-widest">{p.tipo}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-data font-bold">{p.hectareas} Has</span>
                        <span className="text-[9px] uppercase font-bold text-muted-foreground">{p.tipografia}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <Badge variant="outline" className="text-[8px] h-4 w-fit px-1.5 font-bold uppercase">{p.estadoCercas}</Badge>
                        <span className="text-[9px] text-muted-foreground font-medium">E: {p.diasEntradaAnimal}d / D: {p.diasDescanso}d</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1 w-24">
                        <div className="flex justify-between text-[8px] font-black">
                          <span className="text-secondary">F: {p.porcentajeForraje}%</span>
                          <span className="text-destructive">M: {p.porcentajeMaleza}%</span>
                        </div>
                        <div className="h-1.5 w-full bg-destructive/20 rounded-full overflow-hidden flex">
                          <div className="h-full bg-secondary" style={{ width: `${p.porcentajeForraje}%` }} />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-data font-bold">
                      <div className="flex flex-col items-end">
                        <span className={cn(isOverloaded ? "text-destructive" : "text-secondary")}>
                          {p.cargaActual || 0} / {p.capacidadCarga || 0}
                        </span>
                        <div className="w-16 h-1 bg-muted rounded-full mt-1 overflow-hidden">
                          <div 
                            className={cn("h-full", isOverloaded ? "bg-destructive" : "bg-secondary")} 
                            style={{ width: `${Math.min(100, ((p.cargaActual || 0) / (p.capacidadCarga || 1)) * 100)}%` }} 
                          />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditingPotrero(p); setIsEditOpen(true); }}>
                          <Edit className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/5" onClick={() => p.id && handleDelete(p.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {/* VISTA MOBILE */}
        <div className="grid grid-cols-1 gap-4 md:hidden p-4 bg-muted/5">
          {paginatedPotreros.map(p => {
            const isOverloaded = (p.cargaActual || 0) > (p.capacidadCarga || 0);
            return (
              <Card key={p.id} className="border shadow-none bg-white">
                <CardContent className="p-4 space-y-4">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <div className="bg-primary/10 w-10 h-10 rounded-lg flex items-center justify-center font-data font-bold text-primary">
                        {p.codigo}
                      </div>
                      <div>
                        <p className="font-bold text-primary">{p.nombre}</p>
                        <p className="text-[10px] uppercase font-black text-muted-foreground tracking-tighter">{p.tipo}</p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="font-data font-bold">{p.hectareas} Has</Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-4 py-3 border-y border-dashed">
                    <div className="space-y-1">
                      <p className="text-[9px] uppercase font-bold text-muted-foreground flex items-center gap-1"><Fence className="w-2.5 h-2.5" /> Cercas</p>
                      <p className="text-[10px] font-bold uppercase">{p.estadoCercas}</p>
                    </div>
                    <div className="text-right space-y-1">
                      <p className="text-[9px] uppercase font-bold text-muted-foreground flex items-center gap-1 justify-end"><Clock className="w-2.5 h-2.5" /> Periodos</p>
                      <p className="text-[10px] font-bold">E: {p.diasEntradaAnimal}d / D: {p.diasDescanso}d</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[9px] uppercase font-bold text-muted-foreground flex items-center gap-1"><Thermometer className="w-2.5 h-2.5" /> Cobertura</p>
                      <p className="text-[10px] font-bold">F: {p.porcentajeForraje}% / M: {p.porcentajeMaleza}%</p>
                    </div>
                    <div className="text-right space-y-1">
                      <p className="text-[9px] uppercase font-bold text-muted-foreground">Carga U.G.G</p>
                      <p className={cn("text-xs font-data font-bold", isOverloaded ? "text-destructive" : "text-secondary")}>
                        {p.cargaActual || 0} / {p.capacidadCarga || 0}
                      </p>
                    </div>
                  </div>

                  {p.observacion && (
                    <p className="text-[10px] text-muted-foreground italic border-b pb-2">"{p.observacion}"</p>
                  )}

                  <div className="flex justify-end gap-2 pt-1">
                    <Button variant="outline" size="sm" className="h-9 px-4 font-bold" onClick={() => { setEditingPotrero(p); setIsEditOpen(true); }}>Editar</Button>
                    <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive bg-destructive/5" onClick={() => p.id && handleDelete(p.id)}><Trash2 className="w-4 h-4" /></Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {paginatedPotreros.length === 0 && (
          <div className="h-48 flex flex-col items-center justify-center text-center p-8 text-muted-foreground italic">
            <Activity className="w-12 h-12 mb-4 opacity-10" />
            No hay potreros registrados en esta hacienda.
          </div>
        )}

        <DataTablePagination totalItems={filteredPotreros.length} pageSize={pageSize} onPageSizeChange={setPageSize} currentPage={currentPage} onPageChange={setCurrentPage} label="potreros" />
      </Card>

      {/* DIALOG DE CREACIÓN / EDICIÓN */}
      <Dialog open={isCreateOpen || isEditOpen} onOpenChange={(v) => { if(!v) { setIsCreateOpen(false); setIsEditOpen(false); } }}>
        <DialogContent className="sm:max-w-[750px] max-h-[95vh] overflow-y-auto">
          <form onSubmit={(e) => handleSave(e, isEditOpen)}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-2xl font-headline">
                <Layers className="w-6 h-6 text-primary" />
                {isEditOpen ? `Ajustar Potrero: ${editingPotrero?.nombre}` : 'Configurar Nueva División'}
              </DialogTitle>
              <DialogDescription>Define las características agronómicas y límites de pastoreo.</DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6">
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Código</Label>
                    <Input name="codigo" type="number" defaultValue={isEditOpen ? editingPotrero?.codigo : nextCodigo} required />
                  </div>
                  <div className="col-span-2 space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Nombre del Potrero</Label>
                    <Input name="nombre" defaultValue={editingPotrero?.nombre} required />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Uso / Tipo</Label>
                  <Select name="tipo" defaultValue={editingPotrero?.tipo || 'LECHE'} required>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{TIPOS_POTRERO.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-primary">Hectáreas (Has)</Label>
                    <Input name="hectareas" type="number" step="0.01" defaultValue={editingPotrero?.hectareas} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Topografía</Label>
                    <Select name="tipografia" defaultValue={editingPotrero?.tipografia || 'LLANO'} required>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{TIPOGRAFIAS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Estado de Cercas</Label>
                  <Select name="estadoCercas" defaultValue={editingPotrero?.estadoCercas || 'BUENAS'}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{ESTADOS_CERCAS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>

                <div className="p-4 bg-muted/20 rounded-xl border border-dashed border-primary/20 space-y-4">
                  <p className="text-[10px] font-black uppercase text-primary">Cobertura Vegetal (Suma 100%)</p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <Label className="text-[10px] font-bold">Forraje (%)</Label>
                      <Input 
                        name="porcentajeForraje" 
                        type="number" 
                        value={forraje} 
                        onChange={handleForrajeChange}
                        min={0} 
                        max={100} 
                        required 
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] font-bold">Maleza (%)</Label>
                      <Input 
                        name="porcentajeMaleza" 
                        type="number" 
                        value={maleza} 
                        onChange={handleMalezaChange}
                        min={0} 
                        max={100} 
                        required 
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="p-4 bg-muted/20 rounded-xl border border-dashed space-y-4">
                  <p className="text-[10px] font-black uppercase text-secondary">Métricas de Manejo</p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1"><Label className="text-[10px]">Cap. Carga (UGG)</Label><Input name="capacidadCarga" type="number" step="0.1" defaultValue={editingPotrero?.capacidadCarga} /></div>
                    <div className="space-y-1"><Label className="text-[10px]">Carga Actual (UGG)</Label><Input name="cargaActual" type="number" step="0.1" defaultValue={editingPotrero?.cargaActual} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1"><Label className="text-[10px]">Días Entrada</Label><Input name="diasEntradaAnimal" type="number" defaultValue={editingPotrero?.diasEntradaAnimal} /></div>
                    <div className="space-y-1"><Label className="text-[10px]">Días Descanso</Label><Input name="diasDescanso" type="number" defaultValue={editingPotrero?.diasDescanso} /></div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Observaciones Agronómicas</Label>
                  <Textarea name="observacion" defaultValue={editingPotrero?.observacion} placeholder="Especies de pasto, limitantes, etc..." className="h-20" />
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 border-t pt-4">
              <Button type="button" variant="ghost" onClick={() => { setIsCreateOpen(false); setIsEditOpen(false); }}>Cancelar</Button>
              <Button type="submit" className="bg-primary font-bold px-10" disabled={saving}>
                {saving ? "Procesando..." : isEditOpen ? "Actualizar Potrero" : "Registrar Potrero"}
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
    <Card className="border-none shadow-sm bg-white">
      <CardContent className="pt-6 flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">{title}</p>
          <p className="text-2xl font-data font-bold text-primary">{value}</p>
        </div>
        <div className={cn("p-3 rounded-2xl", color)}>{icon}</div>
      </CardContent>
    </Card>
  );
}
