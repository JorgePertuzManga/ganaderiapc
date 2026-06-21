"use client";

import { useState, useMemo, useEffect } from "react";
import { useDoc, useCollection, useFirestore, useUser } from "@/firebase";
import { Empresa, Finca, Tercero, FincaConfiguracion, UsuarioEmpresa } from "@/lib/types";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  Loader2, 
  Map, 
  Users2, 
  Shield, 
  ArrowLeft, 
  Mail, 
  Phone, 
  MapPin, 
  Plus, 
  Edit,
  Settings,
  Search,
  UserPlus,
  AlertTriangle,
  FilterX,
  Trash2
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { collection, addDoc, doc, Timestamp, setDoc, updateDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { DataTablePagination } from "@/components/DataTablePagination";
import { DataTableFilterBar } from "@/components/DataTableFilterBar";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";

export default function EmpresaDetailPage() {
  const { empresaId } = useParams();
  const db = useFirestore();
  const { toast } = useToast();
  const { user: currentUser } = useUser();
  const { data: userProfile } = useDoc(currentUser ? `users/${currentUser.uid}` : null);
  
  // Unificación del rol global a 'Administrator'
  const isGlobalAdmin = userProfile?.role === 'Administrator';

  const { data: empresa, loading: loadingEmpresa } = useDoc(`empresas/${empresaId}`);
  const { data: fincasRaw, loading: loadingFincas } = useCollection(`empresas/${empresaId}/fincas`);
  const { data: tercerosRaw, loading: loadingTerceros } = useCollection(`empresas/${empresaId}/terceros`);
  const { data: usuariosRaw, loading: loadingUsuarios } = useCollection(`empresas/${empresaId}/usuarios`);

  // Filtros Fincas
  const [searchFincas, setSearchFincas] = useState("");
  const [fincaStatusFilter, setFincaStatusFilter] = useState("ALL");
  const [currentPageFincas, setCurrentPageFincas] = useState(1);
  const [pageSizeFincas, setPageSizeFincas] = useState(5);

  // Filtros Terceros
  const [searchTerceros, setSearchTerceros] = useState("");
  const [terceroRelFilter, setTerceroRelFilter] = useState("ALL");
  const [currentPageTerceros, setCurrentPageTerceros] = useState(1);
  const [pageSizeTerceros, setPageSizeTerceros] = useState(5);

  // Filtros Usuarios
  const [searchUsuarios, setSearchUsuarios] = useState("");
  const [currentPageUsuarios, setCurrentPageUsuarios] = useState(1);
  const [pageSizeUsuarios, setPageSizeUsuarios] = useState(5);

  const [isFincaOpen, setIsFincaOpen] = useState(false);
  const [isTerceroOpen, setIsTerceroOpen] = useState(false);
  const [isUsuarioOpen, setIsUsuarioOpen] = useState(false);
  const [isEditUsuarioOpen, setIsEditUsuarioOpen] = useState(false);
  const [editingUsuario, setEditingUsuario] = useState<UsuarioEmpresa | null>(null);

  const [selectedTerceroForUser, setSelectedTerceroForUser] = useState<string>("NONE");
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [editingFinca, setEditingFinca] = useState<Finca | null>(null);
  const [isEditFincaOpen, setIsEditFincaOpen] = useState(false);
  const [editingTercero, setEditingTercero] = useState<Tercero | null>(null);
  const [isEditTerceroOpen, setIsEditTerceroOpen] = useState(false);
  const [configFinca, setConfigFinca] = useState<Finca | null>(null);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [loadingConfig, setLoadingConfig] = useState(false);
  const [configValues, setConfigValues] = useState<FincaConfiguracion | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (selectedTerceroForUser !== "NONE") {
      const ter = (tercerosRaw as Tercero[]).find(t => t.id === selectedTerceroForUser);
      if (ter) { setUserName(ter.nombreCompleto || ""); setUserEmail(ter.email || ""); }
    } else { setUserName(""); setUserEmail(""); }
  }, [selectedTerceroForUser, tercerosRaw]);

  const filteredFincas = useMemo(() => {
    return (fincasRaw as Finca[] || []).filter(f => {
      const matchesSearch = f.nombre?.toLowerCase().includes(searchFincas.toLowerCase()) || f.codigo?.toString().includes(searchFincas);
      const matchesStatus = fincaStatusFilter === "ALL" || (fincaStatusFilter === "ACTIVA" ? f.activo : !f.activo);
      return matchesSearch && matchesStatus;
    });
  }, [fincasRaw, searchFincas, fincaStatusFilter]);

  const paginatedFincas = useMemo(() => {
    const start = (currentPageFincas - 1) * pageSizeFincas;
    return filteredFincas.slice(start, start + pageSizeFincas);
  }, [filteredFincas, currentPageFincas, pageSizeFincas]);

  const filteredTerceros = useMemo(() => {
    return (tercerosRaw as Tercero[] || []).filter(t => {
      const matchesSearch = t.nombreCompleto?.toLowerCase().includes(searchTerceros.toLowerCase()) || t.identificacion?.includes(searchTerceros) || t.email?.toLowerCase().includes(searchTerceros.toLowerCase());
      const matchesRel = terceroRelFilter === "ALL" || t.relacion === terceroRelFilter;
      return matchesSearch && matchesRel;
    });
  }, [tercerosRaw, searchTerceros, terceroRelFilter]);

  const paginatedTerceros = useMemo(() => {
    const start = (currentPageTerceros - 1) * pageSizeTerceros;
    return filteredTerceros.slice(start, start + pageSizeTerceros);
  }, [filteredTerceros, currentPageTerceros, pageSizeTerceros]);

  const filteredUsuarios = useMemo(() => {
    return (usuariosRaw as UsuarioEmpresa[] || []).filter(u => {
      // Si el usuario está eliminado, solo el admin global puede verlo
      if (u.eliminado && !isGlobalAdmin) return false;
      
      const matchesSearch = u.nombre?.toLowerCase().includes(searchUsuarios.toLowerCase()) || u.email?.toLowerCase().includes(searchUsuarios.toLowerCase());
      return matchesSearch;
    });
  }, [usuariosRaw, searchUsuarios, isGlobalAdmin]);

  const paginatedUsuarios = useMemo(() => {
    const start = (currentPageUsuarios - 1) * pageSizeUsuarios;
    return filteredUsuarios.slice(start, start + pageSizeUsuarios);
  }, [filteredUsuarios, currentPageUsuarios, pageSizeUsuarios]);

  if (loadingEmpresa) return <div className="flex flex-col items-center justify-center h-64 gap-4"><Loader2 className="w-8 h-8 animate-spin" /><p>Cargando empresa...</p></div>;
  if (!empresa) return <div className="p-12 text-center">Empresa no encontrada.</div>;

  const e = empresa as Empresa;
  const isReadOnly = e.estado !== 'ACTIVO';
  const farmLimitReached = (fincasRaw || []).length >= e.maxFincas;
  const nextCodigoFinca = fincasRaw && fincasRaw.length > 0 ? Math.max(...fincasRaw.map(f => (f as any).codigo || 0)) + 1 : 1;
  const nextInternoTercero = tercerosRaw && tercerosRaw.length > 0 ? Math.max(0, ...tercerosRaw.map(t => Number((t as any).interno) || 0)) + 1 : 1;

  const handleCreateFinca = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isReadOnly || farmLimitReached) return;
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    try {
      const fincaData = {
        codigo: nextCodigoFinca,
        nombre: formData.get("nombre"),
        propietario: formData.get("propietario"),
        direccion: formData.get("direccion"),
        nit: formData.get("nit"),
        telefono: formData.get("telefono"),
        localizacion: formData.get("localizacion"),
        fechaInicio: Timestamp.fromDate(new Date(formData.get("fechaInicio") as string)),
        activo: true,
        empresaId: empresaId as string,
      };
      const fincaRef = await addDoc(collection(db, `empresas/${empresaId}/fincas`), fincaData);
      await setDoc(doc(db, `empresas/${empresaId}/fincas/${fincaRef.id}/configuracion`, "default"), {
        novillaEdadMeses: 14, novillaPesoKg: 200, machoEdadMeses: 14, machoPesoKg: 210,
        categorizarNovillaPor: "EDAD", categorizarMachoPor: "EDAD", precioLitroLeche: 1000,
        precioKgCarne: 0, diasGestacion: 280, iniciarOrdeño: 8, primerOrdeño: 9, divisorIndiceVaca: 0
      });
      toast({ title: "Finca Registrada" });
      setIsFincaOpen(false);
    } finally { setSaving(false); }
  };

  const handleUpdateFinca = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isReadOnly || !editingFinca?.id) return;
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    try {
      await updateDoc(doc(db, `empresas/${empresaId}/fincas`, editingFinca.id), {
        nombre: formData.get("nombre"),
        propietario: formData.get("propietario"),
        direccion: formData.get("direccion"),
        nit: formData.get("nit"),
        telefono: formData.get("telefono"),
        localizacion: formData.get("localizacion"),
        activo: formData.get("activo") === "on",
      });
      toast({ title: "Finca Actualizada" });
      setIsEditFincaOpen(false);
    } finally { setSaving(false); }
  };

  const handleOpenConfig = async (finca: Finca) => {
    setConfigFinca(finca); setIsConfigOpen(true); setLoadingConfig(true);
    try {
      const snap = await getDoc(doc(db, `empresas/${empresaId}/fincas/${finca.id}/configuracion`, "default"));
      if (snap.exists()) setConfigValues(snap.data() as FincaConfiguracion);
    } finally { setLoadingConfig(false); }
  };

  const handleUpdateConfig = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isReadOnly || !configFinca?.id) return;
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    try {
      await setDoc(doc(db, `empresas/${empresaId}/fincas/${configFinca.id}/configuracion`, "default"), {
        novillaEdadMeses: Number(formData.get("novillaEdadMeses")),
        novillaPesoKg: Number(formData.get("novillaPesoKg")),
        machoEdadMeses: Number(formData.get("machoEdadMeses")),
        machoPesoKg: Number(formData.get("machoPesoKg")),
        categorizarNovillaPor: formData.get("categorizarNovillaPor"),
        categorizarMachoPor: formData.get("categorizarMachoPor"),
        precioLitroLeche: Number(formData.get("precioLitroLeche")),
        precioKgCarne: Number(formData.get("precioKgCarne")),
        diasGestacion: Number(formData.get("diasGestacion")),
        iniciarOrdeño: Number(formData.get("iniciarOrdeño")),
        primerOrdeño: Number(formData.get("primerOrdeño")),
        divisorIndiceVaca: Number(formData.get("divisorIndiceVaca")),
      }, { merge: true });
      toast({ title: "Configuración Guardada" });
      setIsConfigOpen(false);
    } finally { setSaving(false); }
  };

  const handleCreateTercero = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isReadOnly) return;
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    try {
      const nombres = formData.get("nombres") as string;
      const apellidos = formData.get("apellidos") as string;
      await addDoc(collection(db, `empresas/${empresaId}/terceros`), {
        interno: nextInternoTercero,
        identificacion: formData.get("identificacion"),
        nombres,
        apellidos,
        nombreCompleto: `${nombres} ${apellidos}`.trim(),
        email: formData.get("email") || "",
        telefono: formData.get("telefono"),
        relacion: formData.get("relacion"),
        tipo: formData.get("tipo"),
        activo: true,
        empresaId: empresaId as string,
      });
      toast({ title: "Tercero Registrado" });
      setIsTerceroOpen(false);
    } finally { setSaving(false); }
  };

  const handleUpdateTercero = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isReadOnly || !editingTercero?.id) return;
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
        telefono: formData.get("telefono"),
        relacion: formData.get("relacion"),
        tipo: formData.get("tipo"),
        activo: formData.get("activo") === "on",
      });
      toast({ title: "Tercero Actualizado" });
      setIsEditTerceroOpen(false);
    } finally { setSaving(false); }
  };

  const handleCreateUsuario = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isReadOnly) return;
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const assignedFincas: string[] = [];
    (fincasRaw || []).forEach(f => { if (formData.get(`finca_${f.id}`) === "on") assignedFincas.push(f.id!); });
    try {
      await addDoc(collection(db, `empresas/${empresaId}/usuarios`), {
        email: userEmail,
        nombre: userName,
        rol: formData.get("rol"),
        terceroId: selectedTerceroForUser !== "NONE" ? selectedTerceroForUser : null,
        fincasAsignadas: assignedFincas,
        permisos: { lectura: formData.get("perm_read") === "on", escritura: formData.get("perm_write") === "on", eliminar: formData.get("perm_delete") === "on" },
        activo: true,
        eliminado: false,
        fechaCreacion: serverTimestamp(),
      });
      toast({ title: "Permisos Creados" });
      setIsUsuarioOpen(false);
    } finally { setSaving(false); }
  };

  const handleUpdateUsuario = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingUsuario?.id) return;
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const assignedFincas: string[] = [];
    (fincasRaw || []).forEach(f => { if (formData.get(`edit_finca_${f.id}`) === "on") assignedFincas.push(f.id!); });
    
    try {
      await updateDoc(doc(db, `empresas/${empresaId}/usuarios`, editingUsuario.id), {
        rol: formData.get("rol"),
        fincasAsignadas: assignedFincas,
        permisos: { 
          lectura: formData.get("perm_read") === "on", 
          escritura: formData.get("perm_write") === "on", 
          eliminar: formData.get("perm_delete") === "on" 
        },
        activo: formData.get("activo") === "on",
      });
      toast({ title: "Permisos Actualizados" });
      setIsEditUsuarioOpen(false);
    } finally { setSaving(false); }
  };

  const handleDeleteUsuario = async () => {
    if (!isGlobalAdmin || !editingUsuario?.id) return;
    if (!confirm("¿Está seguro de eliminar este acceso? El usuario no podrá ver la información de esta empresa.")) return;
    
    setSaving(true);
    try {
      await updateDoc(doc(db, `empresas/${empresaId}/usuarios`, editingUsuario.id), {
        eliminado: true,
        activo: false
      });
      toast({ title: "Usuario Eliminado" });
      setIsEditUsuarioOpen(false);
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild className="rounded-full"><Link href="/dashboard/admin/empresas"><ArrowLeft className="w-5 h-5" /></Link></Button>
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">{e.razonSocial}</h1>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="font-bold text-[10px] uppercase">NIT: {e.nit}</Badge>
            <Badge className={cn("font-black uppercase text-[10px]", e.estado === 'ACTIVO' ? 'bg-secondary/10 text-secondary border-secondary/20' : 'bg-destructive/10 text-destructive border-destructive/20')} variant="outline">{e.estado}</Badge>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-1 space-y-6">
          <Card className="border-none shadow-sm">
            <CardHeader><CardTitle className="text-sm uppercase tracking-widest text-muted-foreground font-bold">Contacto</CardTitle></CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex items-center gap-3"><Mail className="w-4 h-4 text-accent" /> <span>{e.email}</span></div>
              <div className="flex items-center gap-3"><Phone className="w-4 h-4 text-accent" /> <span>{e.telefono}</span></div>
              <div className="flex items-center gap-3"><MapPin className="w-4 h-4 text-accent" /> <span>{e.direccion}</span></div>
            </CardContent>
          </Card>
          <Card className="border-none shadow-sm bg-primary text-white">
            <CardHeader><CardTitle className="text-sm uppercase tracking-widest text-white/70 font-bold">Licencia</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <p className="text-2xl font-headline font-bold">{e.tipoLicencia}</p>
              <div className="flex items-center justify-between mt-2 text-xs font-bold uppercase"><span>Capacidad</span><span>{(fincasRaw || []).length} / {e.maxFincas} Fincas</span></div>
              <Progress value={Math.min(100, ((fincasRaw || []).length / (e.maxFincas || 1)) * 100)} className="h-1.5 bg-white/20" />
            </CardContent>
          </Card>
          {isReadOnly && (
            <Alert className="bg-destructive/10 border-destructive text-destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle className="font-bold">Modo Lectura</AlertTitle>
              <AlertDescription>La empresa está suspendida o cancelada.</AlertDescription>
            </Alert>
          )}
        </div>

        <div className="lg:col-span-3">
          <Tabs defaultValue="fincas" className="w-full">
            <TabsList className="flex flex-col md:flex-row w-full justify-start bg-transparent md:border-b rounded-none h-auto md:h-12 p-0 gap-2 md:gap-8 mb-4 md:mb-0">
              <TabsTrigger 
                value="fincas" 
                className="justify-start md:justify-center w-full md:w-auto data-[state=active]:bg-muted/50 md:data-[state=active]:bg-transparent data-[state=active]:border-l-4 md:data-[state=active]:border-l-0 md:data-[state=active]:border-b-2 data-[state=active]:border-accent rounded-none shadow-none font-bold text-muted-foreground data-[state=active]:text-primary px-4 md:px-0 py-3 md:py-0 transition-all"
              >
                <Map className="w-4 h-4 mr-2" /> Fincas ({(fincasRaw || []).length})
              </TabsTrigger>
              <TabsTrigger 
                value="terceros" 
                className="justify-start md:justify-center w-full md:w-auto data-[state=active]:bg-muted/50 md:data-[state=active]:bg-transparent data-[state=active]:border-l-4 md:data-[state=active]:border-l-0 md:data-[state=active]:border-b-2 data-[state=active]:border-accent rounded-none shadow-none font-bold text-muted-foreground data-[state=active]:text-primary px-4 md:px-0 py-3 md:py-0 transition-all"
              >
                <Users2 className="w-4 h-4 mr-2" /> Terceros ({(tercerosRaw || []).length})
              </TabsTrigger>
              <TabsTrigger 
                value="usuarios" 
                className="justify-start md:justify-center w-full md:w-auto data-[state=active]:bg-muted/50 md:data-[state=active]:bg-transparent data-[state=active]:border-l-4 md:data-[state=active]:border-l-0 md:data-[state=active]:border-b-2 data-[state=active]:border-accent rounded-none shadow-none font-bold text-muted-foreground data-[state=active]:text-primary px-4 md:px-0 py-3 md:py-0 transition-all"
              >
                <Shield className="w-4 h-4 mr-2" /> Usuarios Empresa ({filteredUsuarios.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="fincas" className="pt-6 space-y-6">
              <Card className="border-none shadow-sm overflow-hidden">
                <DataTableFilterBar 
                  searchValue={searchFincas}
                  onSearchChange={(v) => { setSearchFincas(v); setCurrentPageFincas(1); }}
                  placeholder="Buscar por nombre o código..."
                  onClear={() => { setSearchFincas(""); setFincaStatusFilter("ALL"); setCurrentPageFincas(1); }}
                >
                  <Select value={fincaStatusFilter} onValueChange={(val) => { setFincaStatusFilter(val); setCurrentPageFincas(1); }}>
                    <SelectTrigger className="w-[140px] bg-white text-xs font-bold"><SelectValue placeholder="Estado" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">Todos</SelectItem>
                      <SelectItem value="ACTIVA">Activa</SelectItem>
                      <SelectItem value="INACTIVA">Inactiva</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button size="sm" onClick={() => setIsFincaOpen(true)} disabled={isReadOnly || farmLimitReached} className="gap-2 shrink-0">
                    <Plus className="w-4 h-4" /> Nueva Finca
                  </Button>
                </DataTableFilterBar>
                
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {paginatedFincas.map(finca => (
                      <Card key={finca.id} className="border-none shadow-sm bg-muted/5">
                        <CardHeader className="pb-2 flex flex-row items-center justify-between"><div><CardTitle className="text-lg font-headline font-bold text-primary">{finca.nombre}</CardTitle><CardDescription className="text-xs uppercase font-bold">Cod: {finca.codigo}</CardDescription></div><Badge variant="outline" className={cn("text-[10px] uppercase font-black", finca.activo ? "text-secondary border-secondary/20" : "text-destructive border-destructive/20")}>{finca.activo ? "ACTIVA" : "INACTIVA"}</Badge></CardHeader>
                        <CardContent className="space-y-4"><div className="text-sm text-muted-foreground space-y-1"><p className="flex items-center gap-2"><MapPin className="w-3 h-3" /> {finca.localizacion || 'N/A'}</p><p className="font-medium text-primary">Dueño: {finca.propietario}</p></div><div className="flex gap-2"><Button variant="outline" size="sm" className="flex-1" onClick={() => handleOpenConfig(finca)}><Settings className="w-3 h-3 mr-2" /> Config</Button><Button variant="outline" size="sm" className="flex-1" onClick={() => { setEditingFinca(finca); setIsEditFincaOpen(true); }} disabled={isReadOnly}><Edit className="w-3 h-3 mr-2" /> Editar</Button></div></CardContent>
                      </Card>
                    ))}
                    {paginatedFincas.length === 0 && <div className="col-span-full py-12 text-center text-muted-foreground italic">No se encontraron haciendas.</div>}
                  </div>
                </div>
                <DataTablePagination totalItems={filteredFincas.length} pageSize={pageSizeFincas} onPageSizeChange={setPageSizeFincas} currentPage={currentPageFincas} onPageChange={setCurrentPageFincas} label="fincas" />
              </Card>
            </TabsContent>

            <TabsContent value="terceros" className="pt-6 space-y-6">
              <Card className="border-none shadow-sm overflow-hidden">
                <DataTableFilterBar 
                  searchValue={searchTerceros}
                  onSearchChange={(v) => { setSearchTerceros(v); setCurrentPageTerceros(1); }}
                  placeholder="Buscar por identificación o nombre..."
                  onClear={() => { setSearchTerceros(""); setTerceroRelFilter("ALL"); setCurrentPageTerceros(1); }}
                >
                  <Select value={terceroRelFilter} onValueChange={(val) => { setTerceroRelFilter(val); setCurrentPageTerceros(1); }}>
                    <SelectTrigger className="w-[160px] bg-white text-xs font-bold"><SelectValue placeholder="Relación" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">Todas</SelectItem>
                      <SelectItem value="PROPIETARIO">Propietario</SelectItem>
                      <SelectItem value="SOCIO">Socio</SelectItem>
                      <SelectItem value="VETERINARIO">Veterinario</SelectItem>
                      <SelectItem value="MAYORDOMO">Mayordomo</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button size="sm" onClick={() => setIsTerceroOpen(true)} disabled={isReadOnly} className="gap-2 shrink-0">
                    <Plus className="w-4 h-4" /> Nuevo Tercero
                  </Button>
                </DataTableFilterBar>

                <div className="bg-white overflow-hidden">
                  {/* Desktop Table */}
                  <div className="hidden md:block">
                    <Table>
                      <TableHeader className="bg-muted/30"><TableRow><TableHead className="font-bold">ID</TableHead><TableHead className="font-bold">Identificación</TableHead><TableHead className="font-bold">Nombre</TableHead><TableHead className="font-bold">Email</TableHead><TableHead className="font-bold">Relación</TableHead><TableHead className="text-center">Estado</TableHead><TableHead className="w-20 font-bold text-right">Acciones</TableHead></TableRow></TableHeader>
                      <TableBody>
                        {paginatedTerceros.length === 0 ? <TableRow><TableCell colSpan={7} className="text-center py-8">No hay terceros.</TableCell></TableRow> : paginatedTerceros.map(ter => (
                          <TableRow key={ter.id}>
                            <TableCell className="font-data text-xs">#{ter.interno}</TableCell>
                            <TableCell className="font-data font-bold">{ter.identificacion}</TableCell>
                            <TableCell className="font-medium">{ter.nombreCompleto}</TableCell>
                            <TableCell className="text-xs">{ter.email || 'N/A'}</TableCell>
                            <TableCell><Badge variant="outline" className="text-[10px] uppercase font-bold">{ter.relacion}</Badge></TableCell>
                            <TableCell className="text-center"><div className={cn("h-2 w-2 rounded-full mx-auto", ter.activo ? "bg-secondary" : "bg-destructive")}></div></TableCell>
                            <TableCell className="text-right"><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditingTercero(ter); setIsEditTerceroOpen(true); }} disabled={isReadOnly}><Edit className="w-4 h-4" /></Button></TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  {/* Mobile Grid */}
                  <div className="md:hidden grid grid-cols-1 gap-4 p-4 bg-muted/5">
                    {paginatedTerceros.map(ter => (
                      <TerceroMobileCard key={ter.id} ter={ter} onEdit={() => { setEditingTercero(ter); setIsEditTerceroOpen(true); }} isReadOnly={isReadOnly} />
                    ))}
                    {paginatedTerceros.length === 0 && <div className="text-center py-8 text-muted-foreground italic">No hay terceros registrados.</div>}
                  </div>
                </div>
                <DataTablePagination totalItems={filteredTerceros.length} pageSize={pageSizeTerceros} onPageSizeChange={setPageSizeTerceros} currentPage={currentPageTerceros} onPageChange={setCurrentPageTerceros} label="terceros" />
              </Card>
            </TabsContent>

            <TabsContent value="usuarios" className="pt-6 space-y-6">
              <Card className="border-none shadow-sm overflow-hidden">
                <DataTableFilterBar 
                  searchValue={searchUsuarios}
                  onSearchChange={(v) => { setSearchUsuarios(v); setCurrentPageUsuarios(1); }}
                  placeholder="Buscar por nombre o email..."
                  onClear={() => { setSearchUsuarios(""); setCurrentPageUsuarios(1); }}
                >
                  <Button size="sm" onClick={() => setIsUsuarioOpen(true)} disabled={isReadOnly} className="gap-2 shrink-0">
                    <UserPlus className="w-4 h-4" /> Nuevo Acceso
                  </Button>
                </DataTableFilterBar>

                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {paginatedUsuarios.map(u => (
                      <Card key={u.id} className={cn("border-none shadow-sm bg-muted/5", u.eliminado && "opacity-60 border-destructive border-2")}>
                        <CardHeader className="pb-2">
                          <div className="flex justify-between">
                            <CardTitle className="text-sm font-bold truncate max-w-[120px]">{u.nombre}</CardTitle>
                            <div className="flex flex-col items-end gap-1">
                              <Badge className="text-[9px] uppercase font-black" variant="secondary">{u.rol.replace(/_/g, ' ')}</Badge>
                              {!u.activo && <Badge variant="destructive" className="text-[8px]">Inactivo</Badge>}
                              {u.eliminado && <Badge variant="outline" className="text-[8px] text-destructive border-destructive">Eliminado</Badge>}
                            </div>
                          </div>
                          <CardDescription className="text-xs truncate">{u.email}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="flex gap-2">
                            {u.permisos.lectura && <Badge variant="outline" className="text-[8px]">Leer</Badge>}
                            {u.permisos.escritura && <Badge variant="outline" className="text-[8px]">Escribir</Badge>}
                            {u.permisos.eliminar && <Badge variant="outline" className="text-[8px] border-destructive text-destructive">Eliminar</Badge>}
                          </div>
                          <div className="pt-2 border-t flex justify-between items-center text-[10px] text-muted-foreground">
                            <p><Map className="w-3 h-3 inline mr-1" />{u.fincasAsignadas?.length || 0} Fincas</p>
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setEditingUsuario(u); setIsEditUsuarioOpen(true); }} disabled={isReadOnly && !isGlobalAdmin}>
                              <Edit className="w-3 h-3" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    {paginatedUsuarios.length === 0 && <div className="col-span-full py-12 text-center text-muted-foreground italic">No hay permisos de usuario registrados.</div>}
                  </div>
                </div>
                <DataTablePagination totalItems={filteredUsuarios.length} pageSize={pageSizeUsuarios} onPageSizeChange={setPageSizeUsuarios} currentPage={currentPageUsuarios} onPageChange={setCurrentPageUsuarios} label="usuarios" />
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* DIALOG: CREAR USUARIO */}
      <Dialog open={isUsuarioOpen} onOpenChange={setIsUsuarioOpen}>
        <DialogContent className="sm:max-w-[650px]">
          <form onSubmit={handleCreateUsuario}>
            <DialogHeader><DialogTitle>Configurar Acceso</DialogTitle></DialogHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6">
              <div className="space-y-4">
                <Label>Vincular Tercero</Label>
                <Select value={selectedTerceroForUser} onValueChange={setSelectedTerceroForUser}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">Manual</SelectItem>
                    {(tercerosRaw as Tercero[] || []).map(t => <SelectItem key={t.id} value={t.id!}>{t.nombreCompleto}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Label>Nombre</Label>
                <Input value={userName} onChange={e => setUserName(e.target.value)} required readOnly={selectedTerceroForUser !== "NONE"} />
                <Label>Email</Label>
                <Input value={userEmail} onChange={e => setUserEmail(e.target.value)} required readOnly={selectedTerceroForUser !== "NONE"} />
                <Label>Rol</Label>
                <Select name="rol" defaultValue="Finca_Manager">
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Company_Admin">Company Admin</SelectItem>
                    <SelectItem value="Finca_Manager">Finca Manager</SelectItem>
                    <SelectItem value="Third_Party_Read">Third Party Read</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-4">
                <Label>Fincas Asignadas</Label>
                <div className="border rounded-xl p-4 h-64 overflow-y-auto">
                  {(fincasRaw || []).map(f => (
                    <div key={f.id} className="flex items-center space-x-2 mb-2">
                      <Checkbox id={`finca_${f.id}`} name={`finca_${f.id}`} />
                      <label htmlFor={`finca_${f.id}`} className="text-sm">{f.nombre}</label>
                    </div>
                  ))}
                </div>
                <Label>Permisos Especiales</Label>
                <div className="grid grid-cols-3 gap-2">
                  <div className="flex items-center gap-1"><Checkbox id="perm_read" name="perm_read" defaultChecked /><label className="text-[10px]">Leer</label></div>
                  <div className="flex items-center gap-1"><Checkbox id="perm_write" name="perm_write" /><label className="text-[10px]">Escribir</label></div>
                  <div className="flex items-center gap-1"><Checkbox id="perm_delete" name="perm_delete" /><label className="text-[10px]">Eliminar</label></div>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setIsUsuarioOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={saving}>Habilitar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG: EDITAR USUARIO */}
      <Dialog open={isEditUsuarioOpen} onOpenChange={setIsEditUsuarioOpen}>
        <DialogContent className="sm:max-w-[650px]">
          {editingUsuario && (
            <form onSubmit={handleUpdateUsuario}>
              <DialogHeader>
                <DialogTitle>Editar Acceso: {editingUsuario.nombre}</DialogTitle>
                <DialogDescription>{editingUsuario.email}</DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6">
                <div className="space-y-4">
                  <Label>Rol</Label>
                  <Select name="rol" defaultValue={editingUsuario.rol}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Company_Admin">Company Admin</SelectItem>
                      <SelectItem value="Finca_Manager">Finca Manager</SelectItem>
                      <SelectItem value="Third_Party_Read">Third Party Read</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="flex items-center space-x-2 py-4">
                    <Checkbox id="activo_user" name="activo" defaultChecked={editingUsuario.activo} />
                    <Label htmlFor="activo_user">Usuario Habilitado</Label>
                  </div>
                  <div className="pt-6">
                    <Label className="text-xs uppercase font-bold text-muted-foreground">Permisos</Label>
                    <div className="space-y-2 mt-2">
                      <div className="flex items-center gap-2"><Checkbox id="edit_perm_read" name="perm_read" defaultChecked={editingUsuario.permisos.lectura} /><Label htmlFor="edit_perm_read">Lectura</Label></div>
                      <div className="flex items-center gap-2"><Checkbox id="edit_perm_write" name="perm_write" defaultChecked={editingUsuario.permisos.escritura} /><Label htmlFor="edit_perm_write">Escritura</Label></div>
                      <div className="flex items-center gap-2"><Checkbox id="edit_perm_delete" name="perm_delete" defaultChecked={editingUsuario.permisos.eliminar} /><Label htmlFor="edit_perm_delete">Eliminar</Label></div>
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <Label>Fincas Asignadas</Label>
                  <div className="border rounded-xl p-4 h-64 overflow-y-auto">
                    {(fincasRaw || []).map(f => (
                      <div key={f.id} className="flex items-center space-x-2 mb-2">
                        <Checkbox id={`edit_finca_${f.id}`} name={`edit_finca_${f.id}`} defaultChecked={editingUsuario.fincasAsignadas?.includes(f.id!)} />
                        <label htmlFor={`edit_finca_${f.id}`} className="text-sm">{f.nombre}</label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <DialogFooter className="flex justify-between items-center sm:justify-between">
                <div>
                  {isGlobalAdmin && (
                    <Button type="button" variant="destructive" onClick={handleDeleteUsuario} disabled={saving}>
                      <Trash2 className="w-4 h-4 mr-2" /> Eliminar Acceso
                    </Button>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button type="button" variant="ghost" onClick={() => setIsEditUsuarioOpen(false)}>Cancelar</Button>
                  <Button type="submit" disabled={saving}>Actualizar</Button>
                </div>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={isTerceroOpen} onOpenChange={setIsTerceroOpen}><DialogContent className="sm:max-w-[500px]"><form onSubmit={handleCreateTercero}><DialogHeader><DialogTitle>Nuevo Tercero</DialogTitle></DialogHeader><div className="grid gap-4 py-4"><div className="grid grid-cols-2 gap-4"><div><Label>ID Interno</Label><Input disabled value={nextInternoTercero} /></div><div><Label>Identificación</Label><Input name="identificacion" required /></div></div><div className="grid grid-cols-2 gap-4"><div><Label>Nombres</Label><Input name="nombres" required /></div><div><Label>Apellidos</Label><Input name="apellidos" required /></div></div><Label>Email</Label><Input name="email" type="email" /><Label>Relación</Label><Select name="relacion" required><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="PROPIETARIO">Propietario</SelectItem><SelectItem value="SOCIO">Socio</SelectItem><SelectItem value="VETERINARIO">Veterinario</SelectItem><SelectItem value="ADMINISTRADOR">Administrador</SelectItem><SelectItem value="MAYORDOMO">Mayordomo</SelectItem><SelectItem value="PROVEEDOR">Proveedor</SelectItem><SelectItem value="CLIENTE">Cliente</SelectItem><SelectItem value="OTRO">Otro</SelectItem></SelectContent></Select><Label>Tipo</Label><Select name="tipo" defaultValue="PERSONA"><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="PERSONA">Persona</SelectItem><SelectItem value="SOCIEDAD">Sociedad</SelectItem></SelectContent></Select></div><DialogFooter><Button type="submit">Registrar</Button></DialogFooter></form></DialogContent></Dialog>
      <Dialog open={isEditTerceroOpen} onOpenChange={setIsEditTerceroOpen}><DialogContent>{editingTercero && <form onSubmit={handleUpdateTercero}><DialogHeader><DialogTitle>Editar {editingTercero.nombreCompleto}</DialogTitle></DialogHeader><div className="grid gap-4 py-4"><Label>Identificación</Label><Input name="identificacion" defaultValue={editingTercero.identificacion} /><Label>Nombres</Label><Input name="nombres" defaultValue={editingTercero.nombres} /><Label>Apellidos</Label><Input name="apellidos" defaultValue={editingTercero.apellidos} /><Label>Email</Label><Input name="email" defaultValue={editingTercero.email} type="email" /><Label>Relación</Label><Select name="relacion" defaultValue={editingTercero.relacion}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="PROPIETARIO">Propietario</SelectItem><SelectItem value="SOCIO">Socio</SelectItem><SelectItem value="VETERINARIO">Veterinario</SelectItem><SelectItem value="ADMINISTRADOR">Administrador</SelectItem><SelectItem value="MAYORDOMO">Mayordomo</SelectItem><SelectItem value="PROVEEDOR">Proveedor</SelectItem><SelectItem value="CLIENTE">Cliente</SelectItem><SelectItem value="OTRO">Otro</SelectItem></SelectContent></Select><div className="flex items-center space-x-2"><Checkbox id="activo_ter" name="activo" defaultChecked={editingTercero.activo} /><Label htmlFor="activo_ter">Activo</Label></div></div><DialogFooter><Button type="submit">Guardar</Button></DialogFooter></form>}</DialogContent></Dialog>
      <Dialog open={isFincaOpen} onOpenChange={setIsFincaOpen}><DialogContent><form onSubmit={handleCreateFinca}><DialogHeader><DialogTitle>Nueva Hacienda</DialogTitle></DialogHeader><div className="grid gap-4 py-4"><Label>Código (Auto)</Label><Input disabled value={nextCodigoFinca} /><Label>Nombre</Label><Input name="nombre" required /><Label>Propietario</Label><Input name="propietario" required /><Label>NIT</Label><Input name="nit" required /><Label>Fecha Inicio</Label><Input name="fechaInicio" type="date" required /></div><DialogFooter><Button type="submit">Crear</Button></DialogFooter></form></DialogContent></Dialog>
      <Dialog open={isConfigOpen} onOpenChange={setIsConfigOpen}><DialogContent className="sm:max-w-[600px]">{configValues && <form onSubmit={handleUpdateConfig}><DialogHeader><DialogTitle>Configuración {configFinca?.nombre}</DialogTitle></DialogHeader><div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4">
        <div className="space-y-4">
          <Label className="text-xs font-bold uppercase text-accent">Categorización de Hembras</Label>
          <div className="space-y-2">
            <Label>Categorizar por</Label>
            <Select name="categorizarNovillaPor" defaultValue={configValues.categorizarNovillaPor}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="EDAD">Solo Edad</SelectItem><SelectItem value="PESO">Solo Peso</SelectItem><SelectItem value="AMBOS">Ambos (Primero que cumpla)</SelectItem></SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-2"><div><Label>Edad (Meses)</Label><Input name="novillaEdadMeses" type="number" defaultValue={configValues.novillaEdadMeses} /></div><div><Label>Peso (Kg)</Label><Input name="novillaPesoKg" type="number" defaultValue={configValues.novillaPesoKg} /></div></div>
        </div>
        <div className="space-y-4">
          <Label className="text-xs font-bold uppercase text-accent">Categorización de Machos</Label>
          <div className="space-y-2">
            <Label>Categorizar por</Label>
            <Select name="categorizarMachoPor" defaultValue={configValues.categorizarMachoPor}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="EDAD">Solo Edad</SelectItem><SelectItem value="PESO">Solo Peso</SelectItem><SelectItem value="AMBOS">Ambos (Primero que cumpla)</SelectItem></SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-2"><div><Label>Edad (Meses)</Label><Input name="machoEdadMeses" type="number" defaultValue={configValues.machoEdadMeses} /></div><div><Label>Peso (Kg)</Label><Input name="machoPesoKg" type="number" defaultValue={configValues.machoPesoKg} /></div></div>
        </div>
        <div className="space-y-4 md:col-span-2 pt-4 border-t">
          <Label className="text-xs font-bold uppercase text-accent">Parámetros Operativos</Label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div><Label>Iniciar Ordeño {">"}</Label><Input name="iniciarOrdeño" type="number" defaultValue={configValues.iniciarOrdeño} /></div>
            <div><Label>Primer Ordeño {"<="}</Label><Input name="primerOrdeño" type="number" defaultValue={configValues.primerOrdeño} /></div>
            <div><Label>Días Gestación</Label><Input name="diasGestacion" type="number" defaultValue={configValues.diasGestacion} /></div>
            <div><Label>Precio Leche</Label><Input name="precioLitroLeche" type="number" defaultValue={configValues.precioLitroLeche} /></div>
            <div><Label>Precio Carne</Label><Input name="precioKgCarne" type="number" defaultValue={configValues.precioKgCarne} /></div>
            <div><Label>Divisor Índice Vaca</Label><Input name="divisorIndiceVaca" type="number" defaultValue={configValues.divisorIndiceVaca} /></div>
          </div>
        </div>
      </div><DialogFooter><Button type="submit">Guardar Configuración</Button></DialogFooter></form>}</DialogContent></Dialog>
      <Dialog open={isEditFincaOpen} onOpenChange={setIsEditFincaOpen}><DialogContent>{editingFinca && <form onSubmit={handleUpdateFinca}><DialogHeader><DialogTitle>Editar {editingFinca.nombre}</DialogTitle></DialogHeader><div className="grid gap-4 py-4"><Label>Nombre</Label><Input name="nombre" defaultValue={editingFinca.nombre} /><Label>Propietario</Label><Input name="propietario" defaultValue={editingFinca.propietario} /><div className="flex items-center space-x-2"><Checkbox id="activo_finca" name="activo" defaultChecked={editingFinca.activo} /><Label htmlFor="activo_finca">Activo</Label></div></div><DialogFooter><Button type="submit">Actualizar</Button></DialogFooter></form>}</DialogContent></Dialog>
    </div>
  );
}

function TerceroMobileCard({ ter, onEdit, isReadOnly }: { ter: Tercero, onEdit: () => void, isReadOnly: boolean }) {
  return (
    <Card className="border shadow-none overflow-hidden">
      <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
        <div className="flex flex-col">
          <span className="font-bold text-primary truncate max-w-[200px]">{ter.nombreCompleto}</span>
          <span className="text-[10px] text-muted-foreground font-data">ID: #{ter.interno}</span>
        </div>
        <div className={cn("h-2.5 w-2.5 rounded-full", ter.activo ? "bg-secondary" : "bg-destructive")}></div>
      </CardHeader>
      <CardContent className="p-4 pt-0 space-y-3">
        <div className="grid grid-cols-2 gap-2 py-2 border-t border-b bg-muted/5">
          <div>
            <p className="text-[9px] uppercase font-bold text-muted-foreground">Identificación</p>
            <p className="text-xs font-data font-bold">{ter.identificacion}</p>
          </div>
          <div className="text-right">
            <p className="text-[9px] uppercase font-bold text-muted-foreground">Relación</p>
            <Badge variant="outline" className="text-[9px] h-5 px-2 font-black uppercase">{ter.relacion}</Badge>
          </div>
        </div>
        <div className="flex justify-between items-center gap-2 pt-1">
          <div className="flex flex-col">
            <p className="text-[9px] uppercase font-bold text-muted-foreground">Email</p>
            <p className="text-[10px] truncate max-w-[180px]">{ter.email || 'N/A'}</p>
          </div>
          <Button variant="outline" size="sm" className="h-9 w-9 p-0" onClick={onEdit} disabled={isReadOnly}>
            <Edit className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
