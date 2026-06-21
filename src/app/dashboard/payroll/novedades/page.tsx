
"use client";

import { useState, useEffect, useMemo } from "react";
import { useFirestore, useUser, useCollection, useDoc } from "@/firebase";
import { 
  History, 
  Plus, 
  ShieldAlert, 
  Loader2, 
  CalendarDays,
  Clock,
  AlertCircle,
  User,
  TrendingUp,
  TrendingDown,
  Trash2,
  CheckCircle2,
  MapPin
} from "lucide-react";
import { query, collection, where, getDocs, addDoc, serverTimestamp, doc, deleteDoc, limit } from "firebase/firestore";
import { UsuarioEmpresa, NominaNovedad, Tercero, Finca, NovedadTipo, GlobalConfig } from "@/lib/types";
import { AccessDeniedState } from "@/components/AccessDeniedState";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { DataTableFilterBar } from "@/components/DataTableFilterBar";
import { DataTablePagination } from "@/components/DataTablePagination";
import { cn } from "@/lib/utils";

export default function NovedadesPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  
  const { data: profile } = useDoc(user ? `users/${user.uid}` : null);
  const [empresaId, setEmpresaId] = useState<string | null>(null);
  const [assignedFincaIds, setAssignedFincaIds] = useState<string[]>([]);
  const [loadingContext, setLoadingContext] = useState(true);

  // Filtros
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState(new Date().getFullYear().toString());
  const [monthFilter, setMonthFilter] = useState("ALL");
  const [fincaFilter, setFincaFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function checkAccess() {
      if (!user?.email || !db || !profile) {
        if (!user || (user && profile === null)) setLoadingContext(false);
        return;
      }
      
      try {
        const email = user.email.toLowerCase().trim();
        const q = query(collection(db, "vinculaciones"), where("email", "==", email), where("activo", "==", true));
        const snap = await getDocs(q);
        
        if (!snap.empty) {
          const vData = snap.docs[0].data() as UsuarioEmpresa;
          setEmpresaId(vData.empresaId);
          setAssignedFincaIds(vData.fincasAsignadas || []);
        } else if (profile?.role === 'Administrator') {
          const companiesSnap = await getDocs(query(collection(db, "empresas"), limit(1)));
          if (!companiesSnap.empty) {
            setEmpresaId(companiesSnap.docs[0].id);
            setAssignedFincaIds([]); 
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingContext(false);
      }
    }
    checkAccess();
  }, [user, db, profile]);

  const { data: novedadesRaw, loading: loadingNovedades } = useCollection(empresaId ? `empresas/${empresaId}/novedades` : null);
  const { data: tercerosRaw } = useCollection(empresaId ? `empresas/${empresaId}/terceros` : null);
  const { data: fincasRaw } = useCollection(empresaId ? `empresas/${empresaId}/fincas` : null);
  const { data: globalConfigRaw } = useDoc('configuracion/global');

  const isGlobalAdmin = profile?.role === 'Administrator';

  const fincas = useMemo(() => {
    return ((fincasRaw as Finca[]) || []).filter(f => {
      if (!f.activo) return false;
      if (isGlobalAdmin && assignedFincaIds.length === 0) return true;
      return assignedFincaIds.includes(f.id!);
    });
  }, [fincasRaw, isGlobalAdmin, assignedFincaIds]);

  const terceros = useMemo(() => {
    return ((tercerosRaw as Tercero[]) || []).filter(t => t.activo);
  }, [tercerosRaw]);

  const globalConfig = globalConfigRaw as GlobalConfig;

  // Formulario State
  const [formData, setFormData] = useState({
    terceroId: "",
    fincaId: "",
    tipo: "HORAS_EXTRAS" as NovedadTipo,
    subtipo: "EXTRA_DIURNA_25",
    fechaInicio: new Date().toISOString().split('T')[0],
    cantidad: 1,
    año: new Date().getFullYear(),
    mes: new Date().getMonth() + 1,
    periodoDestino: "Q1" as 'Q1' | 'Q2' | 'MES'
  });

  const filteredNovedades = useMemo(() => {
    return ((novedadesRaw as NominaNovedad[]) || []).filter(n => {
      const matchesSearch = n.terceroNombre?.toLowerCase().includes(search.toLowerCase());
      const matchesYear = yearFilter === "ALL" || n.año?.toString() === yearFilter;
      const matchesMonth = monthFilter === "ALL" || n.mes?.toString() === monthFilter;
      
      const isFincaAllowed = isGlobalAdmin && assignedFincaIds.length === 0 ? true : assignedFincaIds.includes(n.fincaId);
      if (!isFincaAllowed) return false;

      const matchesFinca = fincaFilter === "ALL" || n.fincaId === fincaFilter;
      const matchesType = typeFilter === "ALL" || n.tipo === typeFilter;
      const matchesStatus = statusFilter === "ALL" || n.estado === statusFilter;
      
      return matchesSearch && matchesYear && matchesMonth && matchesFinca && matchesType && matchesStatus;
    }).sort((a, b) => {
      const dateA = (a.fechaCreacion as any)?.seconds || 0;
      const dateB = (b.fechaCreacion as any)?.seconds || 0;
      return dateB - dateA;
    });
  }, [novedadesRaw, search, yearFilter, monthFilter, fincaFilter, typeFilter, statusFilter, assignedFincaIds, isGlobalAdmin]);

  const paginatedNovedades = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredNovedades.slice(start, start + pageSize);
  }, [filteredNovedades, currentPage, pageSize]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empresaId) return;
    setSaving(true);
    
    try {
      const selectedTercero = terceros.find(t => t.id === formData.terceroId);
      const selectedFinca = fincas.find(f => f.id === formData.fincaId);
      
      const valorBaseSimulado = 50000; 
      let impacto: 'SUMA' | 'RESTA' = 'SUMA';
      let montoCalculado = 0;

      if (formData.tipo === 'HORAS_EXTRAS') {
        const factor = formData.subtipo.includes('25') ? 1.25 : formData.subtipo.includes('75') ? 1.75 : 1.35;
        montoCalculado = (valorBaseSimulado / 8) * formData.cantidad * factor;
      } else if (formData.tipo === 'ANTICIPO' || formData.tipo === 'LICENCIA') {
        impacto = 'RESTA';
        montoCalculado = formData.cantidad * (valorBaseSimulado / 8); 
      } else {
        montoCalculado = formData.cantidad * valorBaseSimulado;
      }

      const payload: Omit<NominaNovedad, 'id'> = {
        terceroId: formData.terceroId,
        terceroNombre: selectedTercero?.nombreCompleto || "N/A",
        fincaId: formData.fincaId,
        fincaNombre: selectedFinca?.nombre || "N/A",
        tipo: formData.tipo,
        subtipo: formData.subtipo,
        fechaInicio: formData.fechaInicio,
        cantidad: Number(formData.cantidad),
        montoCalculado: Number(montoCalculado),
        impacto,
        estado: 'PENDIENTE',
        año: formData.año,
        mes: formData.mes,
        periodoDestino: formData.periodoDestino,
        fechaCreacion: serverTimestamp()
      };

      await addDoc(collection(db, `empresas/${empresaId}/novedades`), payload);
      toast({ title: "Novedad Registrada", description: "Se aplicará automáticamente en la siguiente liquidación." });
      setIsCreateOpen(false);
    } catch (err) {
      console.error(err);
      toast({ variant: "destructive", title: "Error al registrar" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!empresaId) return;
    try {
      await deleteDoc(doc(db, `empresas/${empresaId}/novedades`, id));
      toast({ title: "Novedad eliminada" });
    } catch (e) {
      toast({ variant: "destructive", title: "Error al eliminar" });
    }
  };

  if (loadingContext) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
        <p className="text-muted-foreground font-bold uppercase text-xs">Sincronizando incidencias de campo...</p>
      </div>
    );
  }

  if (!empresaId) {
    return (
      <AccessDeniedState 
        title="Acceso Restringido"
        description="Debes estar vinculado a una empresa para gestionar novedades laborales y horas extras."
        userEmail={user?.email}
        icon={ShieldAlert}
        actionHref="/dashboard/admin/empresas"
        actionLabel="Ver Mis Empresas"
      />
    );
  }

  const meses = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="bg-primary/10 p-4 rounded-2xl">
            <History className="w-8 h-8 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-headline font-bold text-primary">Gestión de Novedades</h1>
            <p className="text-muted-foreground">Control preventivo de horas extras e incapacidades antes de liquidar.</p>
          </div>
        </div>
        <Button onClick={() => setIsCreateOpen(true)} className="bg-primary hover:bg-secondary text-white font-bold gap-2 h-11 rounded-xl shadow-lg w-full md:w-auto">
          <Plus className="w-4 h-4" /> Registrar Novedad
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard title="Incapacidades" value={filteredNovedades.filter(n => n.tipo === 'INCAPACIDAD').length.toString()} icon={<AlertCircle className="text-destructive" />} />
        <StatCard title="Horas Extras" value={filteredNovedades.filter(n => n.tipo === 'HORAS_EXTRAS').length.toString()} icon={<Clock className="text-secondary" />} />
        <StatCard title="Pendientes" value={filteredNovedades.filter(n => n.estado === 'PENDIENTE').length.toString()} icon={<CalendarDays className="text-accent" />} />
      </div>

      <Card className="border-none shadow-sm overflow-hidden bg-white">
        <DataTableFilterBar 
          searchValue={search} 
          onSearchChange={setSearch} 
          placeholder="Buscar colaborador..."
          onClear={() => {
            setSearch("");
            setYearFilter(new Date().getFullYear().toString());
            setMonthFilter("ALL");
            setFincaFilter("ALL");
            setTypeFilter("ALL");
            setStatusFilter("ALL");
          }}
        >
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 w-full lg:w-auto">
            <Select value={monthFilter} onValueChange={setMonthFilter}>
              <SelectTrigger className="bg-white h-9 text-[10px] font-black uppercase"><SelectValue placeholder="Mes" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Meses</SelectItem>
                {meses.map((m, i) => <SelectItem key={i} value={(i+1).toString()}>{m}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={fincaFilter} onValueChange={setFincaFilter}>
              <SelectTrigger className="bg-white h-9 text-[10px] font-black uppercase"><SelectValue placeholder="Hacienda" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Haciendas</SelectItem>
                {fincas.map(f => <SelectItem key={f.id} value={f.id!}>{f.nombre}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="bg-white h-9 text-[10px] font-black uppercase"><SelectValue placeholder="Categoría" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todas Categorías</SelectItem>
                <SelectItem value="HORAS_EXTRAS">Horas Extras</SelectItem>
                <SelectItem value="INCAPACIDAD">Incapacidades</SelectItem>
                <SelectItem value="ANTICIPO">Anticipos</SelectItem>
                <SelectItem value="BONIFICACION">Bonificaciones</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="bg-white h-9 text-[10px] font-black uppercase"><SelectValue placeholder="Estado" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos Estados</SelectItem>
                <SelectItem value="PENDIENTE">Pendiente</SelectItem>
                <SelectItem value="APLICADA">Aplicada</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </DataTableFilterBar>

        {/* VISTA DESKTOP: TABLA */}
        <div className="hidden md:block">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead className="text-[10px] font-black uppercase py-4">Colaborador / Finca</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Novedad</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Cantidad</TableHead>
                <TableHead className="text-right text-[10px] font-black uppercase">Impacto</TableHead>
                <TableHead className="text-center text-[10px] font-black uppercase">Estado</TableHead>
                <TableHead className="w-16"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedNovedades.map(n => (
                <TableRow key={n.id} className="group hover:bg-muted/5 transition-colors">
                  <TableCell className="py-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-muted p-2 rounded-lg"><User className="w-4 h-4 text-muted-foreground" /></div>
                      <div className="flex flex-col">
                        <span className="font-bold text-sm">{n.terceroNombre}</span>
                        <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight">{n.fincaNombre}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-primary">{n.tipo.replace('_', ' ')}</span>
                      <span className="text-[10px] text-muted-foreground italic">{n.subtipo.replace(/_/g, ' ')}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-data font-bold text-[10px] h-5">
                      {n.cantidad} {n.tipo === 'HORAS_EXTRAS' ? 'Horas' : 'Días'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className={cn(
                      "flex items-center justify-end gap-1.5 font-data font-bold text-sm",
                      n.impacto === 'SUMA' ? 'text-secondary' : 'text-destructive'
                    )}>
                      {n.impacto === 'SUMA' ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      ${n.montoCalculado.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge className={cn(
                      "text-[9px] font-black tracking-widest uppercase h-5",
                      n.estado === 'PENDIENTE' ? 'bg-accent/10 text-accent border-accent/20' : 'bg-secondary/10 text-secondary border-secondary/20'
                    )} variant="outline">
                      {n.estado}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {n.estado === 'PENDIENTE' && (
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => n.id && handleDelete(n.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* VISTA MOBILE: CARDS */}
        <div className="grid grid-cols-1 gap-4 md:hidden p-4 bg-muted/5">
          {paginatedNovedades.map(n => (
            <Card key={n.id} className="border shadow-none overflow-hidden bg-white">
              <CardContent className="p-4 space-y-4">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="bg-muted p-2 rounded-lg"><User className="w-4 h-4 text-muted-foreground" /></div>
                    <div className="flex flex-col">
                      <span className="font-bold text-sm text-primary">{n.terceroNombre}</span>
                      <span className="text-[10px] text-muted-foreground uppercase font-black tracking-widest">{n.fincaNombre}</span>
                    </div>
                  </div>
                  <Badge className={cn(
                    "text-[9px] font-black tracking-widest uppercase h-5",
                    n.estado === 'PENDIENTE' ? 'bg-accent/10 text-accent border-accent/20' : 'bg-secondary/10 text-secondary border-secondary/20'
                  )} variant="outline">
                    {n.estado}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2 py-3 border-y border-dashed">
                  <div>
                    <p className="text-[9px] uppercase font-bold text-muted-foreground mb-1">Novedad</p>
                    <p className="text-xs font-bold text-primary">{n.tipo.replace('_', ' ')}</p>
                    <p className="text-[10px] text-muted-foreground italic truncate">{n.subtipo.replace(/_/g, ' ')}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[9px] uppercase font-bold text-muted-foreground mb-1">Cantidad</p>
                    <Badge variant="secondary" className="font-data font-bold text-[10px]">
                      {n.cantidad} {n.tipo === 'HORAS_EXTRAS' ? 'Horas' : 'Días'}
                    </Badge>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-1">
                  <div className="flex flex-col">
                    <p className="text-[9px] uppercase font-bold text-muted-foreground mb-1">Impacto Estimado</p>
                    <div className={cn(
                      "flex items-center gap-1.5 font-data font-bold text-lg leading-none",
                      n.impacto === 'SUMA' ? 'text-secondary' : 'text-destructive'
                    )}>
                      {n.impacto === 'SUMA' ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                      ${n.montoCalculado.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>
                  {n.estado === 'PENDIENTE' && (
                    <Button variant="ghost" size="icon" className="h-10 w-10 text-destructive bg-destructive/5" onClick={() => n.id && handleDelete(n.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {paginatedNovedades.length === 0 && !loadingNovedades && (
          <div className="h-48 flex flex-col items-center justify-center text-center p-8 text-muted-foreground italic">
            <History className="w-12 h-12 mb-4 opacity-10" />
            No hay novedades registradas para este periodo.
          </div>
        )}

        <DataTablePagination totalItems={filteredNovedades.length} pageSize={pageSize} onPageSizeChange={setPageSize} currentPage={currentPage} onPageChange={setCurrentPage} label="novedades" />
      </Card>

      {/* DIALOGO DE REGISTRO */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[95vh] overflow-y-auto">
          <form onSubmit={handleCreate}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-2xl font-headline">
                <Plus className="w-6 h-6 text-primary" />
                Registrar Incidencia Laboral
              </DialogTitle>
              <DialogDescription>Los cambios se aplicarán en la próxima colilla de pago generada.</DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-2 gap-4 py-6">
              <div className="col-span-2 space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Colaborador</Label>
                <Select value={formData.terceroId} onValueChange={(v) => setFormData({...formData, terceroId: v})} required>
                  <SelectTrigger className="h-11"><SelectValue placeholder="Seleccione persona..." /></SelectTrigger>
                  <SelectContent className="max-h-64">
                    {terceros.map(t => (
                      <SelectItem value={t.id!} key={t.id}>
                        {t.nombreCompleto} ({t.relacion})
                      </SelectItem>
                    ))}
                    {terceros.length === 0 && (
                      <p className="p-2 text-xs text-muted-foreground italic text-center">No hay terceros activos registrados.</p>
                    )}
                  </SelectContent>
                </Select>
                <p className="text-[9px] text-muted-foreground italic">Solo aparecen personas registradas como "Tercero" activo en la empresa.</p>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Hacienda</Label>
                <Select value={formData.fincaId} onValueChange={(v) => setFormData({...formData, fincaId: v})} required>
                  <SelectTrigger className="h-11"><SelectValue placeholder="Seleccione finca..." /></SelectTrigger>
                  <SelectContent>
                    {fincas.map(f => <SelectItem value={f.id!} key={f.id}>{f.nombre}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Tipo de Novedad</Label>
                <Select value={formData.tipo} onValueChange={(v: any) => setFormData({...formData, tipo: v, subtipo: v === 'HORAS_EXTRAS' ? 'EXTRA_DIURNA_25' : v})}>
                  <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HORAS_EXTRAS">Horas Extras</SelectItem>
                    <SelectItem value="INCAPACIDAD">Incapacidad</SelectItem>
                    <SelectItem value="ANTICIPO">Anticipo / Préstamo</SelectItem>
                    <SelectItem value="BONIFICACION">Bonificación</SelectItem>
                    <SelectItem value="VACACIONES">Vacaciones</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {formData.tipo === 'HORAS_EXTRAS' && (
                <div className="col-span-2 space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-secondary">Categoría de Horas</Label>
                  <Select value={formData.subtipo} onValueChange={(v) => setFormData({...formData, subtipo: v})}>
                    <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="EXTRA_DIURNA_25">Extra Diurna (25%)</SelectItem>
                      <SelectItem value="EXTRA_NOCTURNA_75">Extra Nocturna (75%)</SelectItem>
                      <SelectItem value="RECARGO_NOCTURNO_35">Recargo Nocturno (35%)</SelectItem>
                      <SelectItem value="FESTIVO_DOMINICAL_75">Festivo / Dominical (75%)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">Fecha Reporte</Label>
                <Input type="date" className="h-11" value={formData.fechaInicio} onChange={e => setFormData({...formData, fechaInicio: e.target.value})} required />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black text-muted-foreground">
                  {formData.tipo === 'HORAS_EXTRAS' ? 'Cantidad de Horas' : 'Días de Duración / Monto'}
                </Label>
                <Input type="number" step="0.1" className="h-11 font-data font-bold text-lg" value={formData.cantidad} onChange={e => setFormData({...formData, cantidad: Number(e.target.value)})} required />
              </div>

              <div className="col-span-2 bg-muted/20 p-4 rounded-xl border border-dashed border-primary/20 space-y-3">
                <p className="text-[10px] font-black uppercase text-primary mb-1">Destino Contable</p>
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1"><Label className="text-[9px] font-bold">Año</Label><Input type="number" className="h-8 font-data text-xs" value={formData.año} onChange={e => setFormData({...formData, año: Number(e.target.value)})} /></div>
                  <div className="space-y-1"><Label className="text-[9px] font-bold">Mes</Label><Input type="number" className="h-8 font-data text-xs" min="1" max="12" value={formData.mes} onChange={e => setFormData({...formData, mes: Number(e.target.value)})} /></div>
                  <div className="space-y-1">
                    <Label className="text-[9px] font-bold">Periodo</Label>
                    <Select value={formData.periodoDestino} onValueChange={(v: any) => setFormData({...formData, periodoDestino: v})}>
                      <SelectTrigger className="h-8 font-bold text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="Q1">Q1 (1-15)</SelectItem><SelectItem value="Q2">Q2 (16-30)</SelectItem><SelectItem value="MES">Mes</SelectItem></SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button type="button" variant="ghost" onClick={() => setIsCreateOpen(false)}>Cancelar</Button>
              <Button type="submit" className="bg-primary hover:bg-secondary text-white font-bold px-8 h-11" disabled={saving}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                Guardar Novedad
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatCard({ title, value, icon }: { title: string, value: string, icon: React.ReactNode }) {
  return (
    <Card className="border-none shadow-sm bg-white">
      <CardContent className="pt-6">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest leading-none mb-1">{title}</p>
            <p className="text-3xl font-data font-bold text-primary leading-tight">{value}</p>
          </div>
          <div className="bg-muted/50 p-2.5 rounded-xl">{icon}</div>
        </div>
      </CardContent>
    </Card>
  );
}
