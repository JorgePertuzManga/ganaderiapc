"use client";

import { useState, useMemo, useEffect } from "react";
import { useDoc, useCollection, useFirestore } from "@/firebase";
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
  ShieldCheck,
  Search,
  UserPlus,
  ChevronLeft,
  ChevronsLeft,
  ChevronRight,
  ChevronsRight,
  FilterX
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

export default function EmpresaDetailPage() {
  const { empresaId } = useParams();
  const db = useFirestore();
  const { toast } = useToast();
  
  const { data: empresa, loading: loadingEmpresa } = useDoc(`empresas/${empresaId}`);
  const { data: fincasRaw, loading: loadingFincas } = useCollection(`empresas/${empresaId}/fincas`);
  const { data: tercerosRaw, loading: loadingTerceros } = useCollection(`empresas/${empresaId}/terceros`);
  const { data: usuariosRaw, loading: loadingUsuarios } = useCollection(`empresas/${empresaId}/usuarios`);

  // --- ESTADOS DE FILTRADO Y PAGINACIÓN ---
  const [searchFincas, setSearchFincas] = useState("");
  const [currentPageFincas, setCurrentPageFincas] = useState(1);
  const pageSizeFincas = 5;

  const [searchTerceros, setSearchTerceros] = useState("");
  const [currentPageTerceros, setCurrentPageTerceros] = useState(1);
  const [pageSizeTerceros, setPageSizeTerceros] = useState(5);

  const [searchUsuarios, setSearchUsuarios] = useState("");
  const [currentPageUsuarios, setCurrentPageUsuarios] = useState(1);
  const pageSizeUsuarios = 6;

  // Estados para diálogos
  const [isFincaOpen, setIsFincaOpen] = useState(false);
  const [isTerceroOpen, setIsTerceroOpen] = useState(false);
  const [isUsuarioOpen, setIsUsuarioOpen] = useState(false);
  
  // Estado para creación de usuario vinculado a tercero
  const [selectedTerceroForUser, setSelectedTerceroForUser] = useState<string>("NONE");
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");

  // Edición
  const [editingFinca, setEditingFinca] = useState<Finca | null>(null);
  const [isEditFincaOpen, setIsEditFincaOpen] = useState(false);
  
  const [editingTercero, setEditingTercero] = useState<Tercero | null>(null);
  const [isEditTerceroOpen, setIsEditTerceroOpen] = useState(false);

  const [editingUsuario, setEditingUsuario] = useState<UsuarioEmpresa | null>(null);
  const [isEditUsuarioOpen, setIsEditUsuarioOpen] = useState(false);

  // Configuración de Finca
  const [configFinca, setConfigFinca] = useState<Finca | null>(null);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [loadingConfig, setLoadingConfig] = useState(false);
  const [configValues, setConfigValues] = useState<FincaConfiguracion | null>(null);

  const [saving, setSaving] = useState(false);

  // --- EFECTO PARA VINCULAR TERCERO A USUARIO ---
  useEffect(() => {
    if (selectedTerceroForUser !== "NONE") {
      const ter = (tercerosRaw as Tercero[]).find(t => t.id === selectedTerceroForUser);
      if (ter) {
        setUserName(ter.nombreCompleto || "");
        setUserEmail(ter.email || "");
      }
    } else {
      setUserName("");
      setUserEmail("");
    }
  }, [selectedTerceroForUser, tercerosRaw]);

  // --- LÓGICA DE FILTRADO ---
  const filteredFincas = useMemo(() => {
    return (fincasRaw as Finca[] || []).filter(f => 
      f.nombre?.toLowerCase().includes(searchFincas.toLowerCase()) ||
      f.codigo?.toString().includes(searchFincas)
    );
  }, [fincasRaw, searchFincas]);

  const paginatedFincas = useMemo(() => {
    const start = (currentPageFincas - 1) * pageSizeFincas;
    return filteredFincas.slice(start, start + pageSizeFincas);
  }, [filteredFincas, currentPageFincas]);

  const filteredTerceros = useMemo(() => {
    return (tercerosRaw as Tercero[] || []).filter(t => 
      t.nombreCompleto?.toLowerCase().includes(searchTerceros.toLowerCase()) ||
      t.identificacion?.includes(searchTerceros) ||
      t.email?.toLowerCase().includes(searchTerceros.toLowerCase())
    );
  }, [tercerosRaw, searchTerceros]);

  const totalTerceros = filteredTerceros.length;
  const totalTercerosPages = Math.ceil(totalTerceros / pageSizeTerceros);
  const paginatedTerceros = useMemo(() => {
    const start = (currentPageTerceros - 1) * pageSizeTerceros;
    return filteredTerceros.slice(start, start + pageSizeTerceros);
  }, [filteredTerceros, currentPageTerceros, pageSizeTerceros]);

  const filteredUsuarios = useMemo(() => {
    return (usuariosRaw as UsuarioEmpresa[] || []).filter(u => 
      u.nombre?.toLowerCase().includes(searchUsuarios.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchUsuarios.toLowerCase())
    );
  }, [usuariosRaw, searchUsuarios]);

  const paginatedUsuarios = useMemo(() => {
    const start = (currentPageUsuarios - 1) * pageSizeUsuarios;
    return filteredUsuarios.slice(start, start + pageSizeUsuarios);
  }, [filteredUsuarios, currentPageUsuarios]);

  if (loadingEmpresa) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
        <p className="text-muted-foreground animate-pulse font-medium">Cargando empresa...</p>
      </div>
    );
  }

  if (!empresa) return <div className="p-12 text-center text-muted-foreground font-bold">Empresa no encontrada.</div>;

  const e = empresa as Empresa;
  const isReadOnly = e.estado !== 'ACTIVO';
  const farmLimitReached = (fincasRaw || []).length >= e.maxFincas;

  // Autocalculated codes
  const nextCodigoFinca = fincasRaw && fincasRaw.length > 0 ? Math.max(...fincasRaw.map(f => (f as any).codigo || 0)) + 1 : 1;
  const nextInternoTercero = tercerosRaw && tercerosRaw.length > 0 ? Math.max(0, ...tercerosRaw.map(t => Number((t as any).interno) || 0)) + 1 : 1;

  // Handlers Fincas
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
        interno: formData.get("interno") === "true",
      };
      const fincaRef = await addDoc(collection(db, `empresas/${empresaId}/fincas`), fincaData);
      
      await setDoc(doc(db, `empresas/${empresaId}/fincas/${fincaRef.id}/configuracion`, "default"), {
        novillaEdadMeses: 14, novillaPesoKg: 200, machoEdadMeses: 14, machoPesoKg: 210,
        categorizarNovillaPor: "EDAD", categorizarMachoPor: "EDAD", precioLitroLeche: 1000,
        precioKgCarne: 0, diasGestacion: 280, iniciarOrdeño: 8, primerOrdeño: 9, divisorIndiceVaca: 0
      });

      toast({ title: "Finca Registrada", description: `Código #${nextCodigoFinca} creado.` });
      setIsFincaOpen(false);
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "No se pudo crear la finca." });
    } finally {
      setSaving(false);
    }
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
    } finally {
      setSaving(false);
    }
  };

  const handleOpenConfig = async (finca: Finca) => {
    setConfigFinca(finca);
    setIsConfigOpen(true);
    setLoadingConfig(true);
    try {
      const snap = await getDoc(doc(db, `empresas/${empresaId}/fincas/${finca.id}/configuracion`, "default"));
      if (snap.exists()) setConfigValues(snap.data() as FincaConfiguracion);
    } finally {
      setLoadingConfig(false);
    }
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
    } finally {
      setSaving(false);
    }
  };

  // Handlers Terceros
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
      toast({ title: "Tercero Registrado", description: `ID Interno #${nextInternoTercero}.` });
      setIsTerceroOpen(false);
    } finally {
      setSaving(false);
    }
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
    } finally {
      setSaving(false);
    }
  };

  // Handlers Usuarios
  const handleCreateUsuario = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isReadOnly) return;
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    
    const assignedFincas: string[] = [];
    (fincasRaw || []).forEach(f => {
      if (formData.get(`finca_${f.id}`) === "on") assignedFincas.push(f.id!);
    });

    try {
      await addDoc(collection(db, `empresas/${empresaId}/usuarios`), {
        email: userEmail,
        nombre: userName,
        rol: formData.get("rol"),
        terceroId: selectedTerceroForUser !== "NONE" ? selectedTerceroForUser : null,
        fincasAsignadas: assignedFincas,
        permisos: {
          lectura: formData.get("perm_read") === "on",
          escritura: formData.get("perm_write") === "on",
          eliminar: formData.get("perm_delete") === "on",
        },
        activo: true,
        fechaCreacion: serverTimestamp(),
        ultimoAcceso: null,
      });
      toast({ title: "Permisos Creados", description: "Acceso habilitado. El usuario debe registrarse para entrar." });
      setIsUsuarioOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild className="rounded-full">
          <Link href="/dashboard/admin/empresas"><ArrowLeft className="w-5 h-5" /></Link>
        </Button>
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
              <div className="flex items-center justify-between mt-2 text-xs font-bold uppercase">
                <span>Capacidad</span>
                <span>{(fincasRaw || []).length} / {e.maxFincas} Fincas</span>
              </div>
              <Progress value={Math.min(100, ((fincasRaw || []).length / e.maxFincas) * 100)} className="h-1.5 bg-white/20" />
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-3">
          <Tabs defaultValue="fincas" className="w-full">
            <TabsList className="w-full justify-start bg-transparent border-b rounded-none h-12 p-0 gap-8">
              <TabsTrigger value="fincas" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-accent rounded-none shadow-none font-bold text-muted-foreground data-[state=active]:text-primary px-0">
                <Map className="w-4 h-4 mr-2" /> Fincas ({(fincasRaw || []).length})
              </TabsTrigger>
              <TabsTrigger value="terceros" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-accent rounded-none shadow-none font-bold text-muted-foreground data-[state=active]:text-primary px-0">
                <Users2 className="w-4 h-4 mr-2" /> Terceros ({(tercerosRaw || []).length})
              </TabsTrigger>
              <TabsTrigger value="usuarios" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-accent rounded-none shadow-none font-bold text-muted-foreground data-[state=active]:text-primary px-0">
                <Shield className="w-4 h-4 mr-2" /> Usuarios Empresa ({(usuariosRaw || []).length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="fincas" className="pt-6 space-y-6">
              <div className="flex justify-between gap-4">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input placeholder="Buscar finca..." className="pl-10 h-10 bg-white" value={searchFincas} onChange={v => setSearchFincas(v.target.value)} />
                </div>
                <Button size="sm" onClick={() => setIsFincaOpen(true)} disabled={isReadOnly || farmLimitReached}>
                  <Plus className="w-4 h-4 mr-2" /> Nueva Finca
                </Button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {paginatedFincas.map(finca => (
                  <Card key={finca.id} className="border-none shadow-sm">
                    <CardHeader className="pb-2 flex flex-row items-center justify-between">
                      <div>
                        <CardTitle className="text-lg font-headline font-bold text-primary">{finca.nombre}</CardTitle>
                        <CardDescription className="text-xs uppercase font-bold">Cod: {finca.codigo}</CardDescription>
                      </div>
                      <Badge variant="outline" className={cn("text-[10px] uppercase font-black", finca.activo ? "text-secondary border-secondary/20" : "text-destructive border-destructive/20")}>{finca.activo ? "ACTIVA" : "INACTIVA"}</Badge>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="text-sm text-muted-foreground space-y-1">
                        <p className="flex items-center gap-2"><MapPin className="w-3 h-3" /> {finca.localizacion || 'N/A'}</p>
                        <p className="font-medium text-primary">Dueño: {finca.propietario}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" className="flex-1" onClick={() => handleOpenConfig(finca)}><Settings className="w-3 h-3 mr-2" /> Config</Button>
                        <Button variant="outline" size="sm" className="flex-1" onClick={() => { setEditingFinca(finca); setIsEditFincaOpen(true); }} disabled={isReadOnly}><Edit className="w-3 h-3 mr-2" /> Editar</Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="terceros" className="pt-6 space-y-6">
              <div className="flex justify-between gap-4">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input placeholder="Buscar tercero..." className="pl-10 h-10 bg-white" value={searchTerceros} onChange={v => setSearchTerceros(v.target.value)} />
                </div>
                <Button size="sm" onClick={() => setIsTerceroOpen(true)} disabled={isReadOnly}><Plus className="w-4 h-4 mr-2" /> Nuevo Tercero</Button>
              </div>
              <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/30">
                    <TableRow>
                      <TableHead className="font-bold">ID</TableHead>
                      <TableHead className="font-bold">Identificación</TableHead>
                      <TableHead className="font-bold">Nombre</TableHead>
                      <TableHead className="font-bold">Email</TableHead>
                      <TableHead className="font-bold">Relación</TableHead>
                      <TableHead className="text-center">Estado</TableHead>
                      <TableHead className="w-20 font-bold text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedTerceros.length === 0 ? (
                      <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No hay terceros registrados.</TableCell></TableRow>
                    ) : (
                      paginatedTerceros.map(ter => (
                        <TableRow key={ter.id}>
                          <TableCell className="font-data text-xs">#{ter.interno}</TableCell>
                          <TableCell className="font-data font-bold">{ter.identificacion}</TableCell>
                          <TableCell className="font-medium">{ter.nombreCompleto}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">{ter.email || 'N/A'}</TableCell>
                          <TableCell><Badge variant="outline" className="text-[10px] uppercase font-bold">{ter.relacion}</Badge></TableCell>
                          <TableCell className="text-center"><div className={cn("h-2 w-2 rounded-full mx-auto", ter.activo ? "bg-secondary" : "bg-destructive")}></div></TableCell>
                          <TableCell className="text-right">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8" 
                              onClick={() => { setEditingTercero(ter); setIsEditTerceroOpen(true); }}
                              disabled={isReadOnly}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Paginador de Terceros */}
              <div className="p-4 border-t bg-muted/10 flex flex-col md:flex-row items-center justify-between gap-4 rounded-xl">
                <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground">
                  <span>Mostrando {totalTerceros > 0 ? (currentPageTerceros - 1) * pageSizeTerceros + 1 : 0} al {Math.min(currentPageTerceros * pageSizeTerceros, totalTerceros)} de {totalTerceros}</span>
                  <div className="flex items-center gap-2">
                    <span>Filas:</span>
                    <Select value={pageSizeTerceros.toString()} onValueChange={(v) => { setPageSizeTerceros(Number(v)); setCurrentPageTerceros(1); }}>
                      <SelectTrigger className="h-8 w-16 bg-white"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="5">5</SelectItem><SelectItem value="10">10</SelectItem><SelectItem value="20">20</SelectItem></SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPageTerceros(1)} disabled={currentPageTerceros === 1}><ChevronsLeft className="w-4 h-4" /></Button>
                  <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPageTerceros(prev => Math.max(1, prev - 1))} disabled={currentPageTerceros === 1}><ChevronLeft className="w-4 h-4" /></Button>
                  <div className="px-4 text-xs font-bold text-primary">Pág {currentPageTerceros} de {totalTercerosPages || 1}</div>
                  <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPageTerceros(prev => Math.min(totalTercerosPages, prev + 1))} disabled={currentPageTerceros === totalTercerosPages || totalTercerosPages === 0}><ChevronRight className="w-4 h-4" /></Button>
                  <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPageTerceros(totalTercerosPages)} disabled={currentPageTerceros === totalTercerosPages || totalTercerosPages === 0}><ChevronsRight className="w-4 h-4" /></Button>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="usuarios" className="pt-6 space-y-6">
              <div className="flex justify-between gap-4">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input placeholder="Buscar usuario..." className="pl-10 h-10 bg-white" value={searchUsuarios} onChange={v => setSearchUsuarios(v.target.value)} />
                </div>
                <Button size="sm" onClick={() => setIsUsuarioOpen(true)} disabled={isReadOnly}>
                  <UserPlus className="w-4 h-4 mr-2" /> Nuevo Usuario
                </Button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {paginatedUsuarios.length === 0 ? (
                  <div className="col-span-full py-12 text-center text-muted-foreground italic border-2 border-dashed rounded-xl">
                    No hay usuarios configurados para esta empresa.
                  </div>
                ) : (
                  paginatedUsuarios.map(u => (
                    <Card key={u.id} className="border-none shadow-sm relative overflow-hidden group">
                      <CardHeader className="pb-2">
                        <div className="flex justify-between items-start">
                          <CardTitle className="text-sm font-bold text-primary truncate max-w-[150px]">{u.nombre}</CardTitle>
                          <Badge className="text-[9px] uppercase font-black" variant="secondary">{u.rol}</Badge>
                        </div>
                        <CardDescription className="text-xs truncate">{u.email}</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-2">
                          <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Permisos</p>
                          <div className="flex gap-2">
                            {u.permisos.lectura && <Badge variant="outline" className="text-[8px] bg-secondary/5 text-secondary border-secondary/20">Leer</Badge>}
                            {u.permisos.escritura && <Badge variant="outline" className="text-[8px] bg-primary/5 text-primary border-primary/20">Escribir</Badge>}
                            {u.permisos.eliminar && <Badge variant="outline" className="text-[8px] bg-destructive/5 text-destructive border-destructive/20">Eliminar</Badge>}
                          </div>
                        </div>
                        <div className="pt-2 border-t flex justify-between items-center">
                          <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-medium">
                            <Map className="w-3 h-3" /> {u.fincasAsignadas?.length || 0} Fincas
                          </div>
                          <Button variant="ghost" size="icon" className="h-7 w-7" disabled={isReadOnly}>
                            <Edit className="w-3 h-3" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* DIALOG NUEVO USUARIO - ACTUALIZADO PARA VINCULAR TERCERO */}
      <Dialog open={isUsuarioOpen} onOpenChange={setIsUsuarioOpen}>
        <DialogContent className="sm:max-w-[650px] max-h-[90vh] overflow-y-auto">
          <form onSubmit={handleCreateUsuario}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2"><UserPlus className="w-5 h-5" /> Configurar Acceso de Usuario</DialogTitle>
              <DialogDescription>Vincula un tercero existente o ingresa los datos de un nuevo usuario.</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Vincular Tercero (Opcional)</Label>
                  <Select value={selectedTerceroForUser} onValueChange={setSelectedTerceroForUser}>
                    <SelectTrigger><SelectValue placeholder="Seleccionar tercero..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NONE">Ingreso Manual</SelectItem>
                      {(tercerosRaw as Tercero[] || []).map(t => (
                        <SelectItem key={t.id} value={t.id!}>{t.nombreCompleto} ({t.relacion})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Nombre Completo</Label>
                  <Input value={userName} onChange={e => setUserName(e.target.value)} required placeholder="Ej: Juan Pérez" readOnly={selectedTerceroForUser !== "NONE"} className={selectedTerceroForUser !== "NONE" ? "bg-muted" : ""} />
                </div>
                <div className="space-y-2">
                  <Label>Email (ID en Auth)</Label>
                  <Input value={userEmail} onChange={e => setUserEmail(e.target.value)} type="email" required placeholder="usuario@correo.com" readOnly={selectedTerceroForUser !== "NONE"} className={selectedTerceroForUser !== "NONE" ? "bg-muted" : ""} />
                </div>
                <div className="space-y-2">
                  <Label>Rol en la Empresa</Label>
                  <Select name="rol" defaultValue="FINCA_MANAGER">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ADMIN">Administrador de Empresa</SelectItem>
                      <SelectItem value="FINCA_MANAGER">Gestor de Hacienda</SelectItem>
                      <SelectItem value="TERCERO_READ">Solo Lectura (Tercero)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="pt-4 space-y-3">
                  <Label className="text-xs uppercase font-bold text-muted-foreground">Permisos Granulares</Label>
                  <div className="flex flex-col gap-2 p-3 bg-muted/30 rounded-lg border">
                    <div className="flex items-center space-x-2">
                      <Checkbox id="perm_read" name="perm_read" defaultChecked />
                      <label htmlFor="perm_read" className="text-sm font-medium">Lectura de Datos</label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox id="perm_write" name="perm_write" />
                      <label htmlFor="perm_write" className="text-sm font-medium">Escritura / Modificación</label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox id="perm_delete" name="perm_delete" />
                      <label htmlFor="perm_delete" className="text-sm font-medium">Eliminación de Registros</label>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <Label className="text-xs uppercase font-bold text-muted-foreground flex items-center gap-2">
                  <Map className="w-4 h-4" /> Fincas Asignadas
                </Label>
                <div className="border rounded-xl p-4 bg-muted/10 h-[300px] overflow-y-auto space-y-2">
                  {(fincasRaw || []).length === 0 ? (
                    <p className="text-xs text-muted-foreground italic">No hay fincas para asignar.</p>
                  ) : (
                    (fincasRaw || []).map(f => (
                      <div key={f.id} className="flex items-center space-x-3 p-2 hover:bg-white rounded-lg transition-colors border border-transparent hover:border-border">
                        <Checkbox id={`finca_${f.id}`} name={`finca_${f.id}`} />
                        <label htmlFor={`finca_${f.id}`} className="text-sm font-medium leading-none cursor-pointer">
                          {f.nombre}
                          <span className="block text-[10px] text-muted-foreground font-bold">Cod: {f.codigo}</span>
                        </label>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setIsUsuarioOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <ShieldCheck className="w-4 h-4 mr-2" />}
                Habilitar Acceso
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG REGISTRAR TERCERO - ACTUALIZADO CON EMAIL */}
      <Dialog open={isTerceroOpen} onOpenChange={setIsTerceroOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <form onSubmit={handleCreateTercero}>
            <DialogHeader>
              <DialogTitle>Registrar Tercero</DialogTitle>
              <DialogDescription>Añade un nuevo socio o proveedor para la empresa.</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-1 gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1"><Label>ID (Auto)</Label><Input disabled value={nextInternoTercero} className="bg-muted font-bold" /></div>
                <div className="space-y-1"><Label>Identificación</Label><Input name="identificacion" required /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1"><Label>Nombres</Label><Input name="nombres" required /></div>
                <div className="space-y-1"><Label>Apellidos</Label><Input name="apellidos" required /></div>
              </div>
              <div className="space-y-1">
                <Label>Email (Para acceso al sistema)</Label>
                <Input name="email" type="email" placeholder="usuario@correo.com" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1"><Label>Relación</Label>
                  <Select name="relacion" required>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PROPIETARIO">Propietario</SelectItem>
                      <SelectItem value="SOCIO">Socio</SelectItem>
                      <SelectItem value="VETERINARIO">Veterinario</SelectItem>
                      <SelectItem value="ADMINISTRADOR">Administrador</SelectItem>
                      <SelectItem value="MAYORDOMO">Mayordomo</SelectItem>
                      <SelectItem value="PROVEEDOR">Proveedor</SelectItem>
                      <SelectItem value="CLIENTE">Cliente</SelectItem>
                      <SelectItem value="OTRO">Otro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1"><Label>Tipo</Label>
                  <Select name="tipo" defaultValue="PERSONA">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="PERSONA">Persona</SelectItem><SelectItem value="SOCIEDAD">Sociedad</SelectItem></SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1"><Label>Teléfono</Label><Input name="telefono" /></div>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setIsTerceroOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={saving}>Registrar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG EDICIÓN TERCERO */}
      <Dialog open={isEditTerceroOpen} onOpenChange={setIsEditTerceroOpen}>
        <DialogContent className="sm:max-w-[500px]">
          {editingTercero && (
            <form onSubmit={handleUpdateTercero}>
              <DialogHeader>
                <DialogTitle>Editar Tercero: {editingTercero.nombreCompleto}</DialogTitle>
                <DialogDescription>Actualiza los datos personales o el estado del tercero.</DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-1 gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1"><Label>ID Interno</Label><Input disabled value={editingTercero.interno} className="bg-muted" /></div>
                  <div className="space-y-1"><Label>Identificación</Label><Input name="identificacion" defaultValue={editingTercero.identificacion} required /></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1"><Label>Nombres</Label><Input name="nombres" defaultValue={editingTercero.nombres} required /></div>
                  <div className="space-y-1"><Label>Apellidos</Label><Input name="apellidos" defaultValue={editingTercero.apellidos} required /></div>
                </div>
                <div className="space-y-1">
                  <Label>Email</Label>
                  <Input name="email" type="email" defaultValue={editingTercero.email} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1"><Label>Relación</Label>
                    <Select name="relacion" defaultValue={editingTercero.relacion}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PROPIETARIO">Propietario</SelectItem>
                        <SelectItem value="SOCIO">Socio</SelectItem>
                        <SelectItem value="VETERINARIO">Veterinario</SelectItem>
                        <SelectItem value="ADMINISTRADOR">Administrador</SelectItem>
                        <SelectItem value="MAYORDOMO">Mayordomo</SelectItem>
                        <SelectItem value="PROVEEDOR">Proveedor</SelectItem>
                        <SelectItem value="CLIENTE">Cliente</SelectItem>
                        <SelectItem value="OTRO">Otro</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1"><Label>Tipo</Label>
                    <Select name="tipo" defaultValue={editingTercero.tipo}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="PERSONA">Persona</SelectItem><SelectItem value="SOCIEDAD">Sociedad</SelectItem></SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1"><Label>Teléfono</Label><Input name="telefono" defaultValue={editingTercero.telefono} /></div>
                <div className="flex items-center space-x-2 pt-2">
                  <Checkbox id="activo_ter" name="activo" defaultChecked={editingTercero.activo} />
                  <Label htmlFor="activo_ter" className="cursor-pointer">Tercero Activo / Habilitado</Label>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setIsEditTerceroOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={saving}>Actualizar Tercero</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* DIALOG NUEVA FINCA */}
      <Dialog open={isFincaOpen} onOpenChange={setIsFincaOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <form onSubmit={handleCreateFinca}>
            <DialogHeader>
              <DialogTitle>Nueva Hacienda</DialogTitle>
              <DialogDescription>Ingresa los datos de la nueva finca para {e.razonSocial}.</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-1 gap-4 py-4 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Código (Auto)</Label>
                  <Input disabled value={nextCodigoFinca} className="bg-muted font-bold" />
                </div>
                <div className="space-y-1">
                  <Label>Nombre Hacienda</Label>
                  <Input name="nombre" required />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Propietario / Dueño</Label>
                <Input name="propietario" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>NIT Finca</Label>
                  <Input name="nit" required />
                </div>
                <div className="space-y-1">
                  <Label>Teléfono</Label>
                  <Input name="telefono" required />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Fecha Inicio</Label>
                <Input name="fechaInicio" type="date" required />
              </div>
              <div className="space-y-1">
                <Label>Localización</Label>
                <Input name="localizacion" placeholder="Vereda, Municipio..." />
              </div>
              <div className="space-y-1">
                <Label>Dirección</Label>
                <Input name="direccion" required />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setIsFincaOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={saving}>Crear Hacienda</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG CONFIGURACIÓN TÉCNICA */}
      <Dialog open={isConfigOpen} onOpenChange={setIsConfigOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          {configValues && (
            <form onSubmit={handleUpdateConfig}>
              <DialogHeader>
                <DialogTitle>Configuración Técnica: {configFinca?.nombre}</DialogTitle>
                <DialogDescription>Ajusta los parámetros operativos y de categorización.</DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6 text-sm">
                <div className="space-y-4">
                  <p className="font-bold text-primary uppercase text-xs">Categorización Hembras</p>
                  <div className="space-y-2">
                    <Label>Categorizar Por</Label>
                    <Select name="categorizarNovillaPor" defaultValue={configValues.categorizarNovillaPor}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="EDAD">Solo Edad</SelectItem>
                        <SelectItem value="PESO">Solo Peso</SelectItem>
                        <SelectItem value="AMBOS">Ambos (Primero que ocurra)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1"><Label>Edad (Meses)</Label><Input name="novillaEdadMeses" type="number" defaultValue={configValues.novillaEdadMeses} /></div>
                    <div className="space-y-1"><Label>Peso (Kg)</Label><Input name="novillaPesoKg" type="number" defaultValue={configValues.novillaPesoKg} /></div>
                  </div>
                </div>

                <div className="space-y-4">
                  <p className="font-bold text-primary uppercase text-xs">Categorización Machos</p>
                  <div className="space-y-2">
                    <Label>Categorizar Por</Label>
                    <Select name="categorizarMachoPor" defaultValue={configValues.categorizarMachoPor}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="EDAD">Solo Edad</SelectItem>
                        <SelectItem value="PESO">Solo Peso</SelectItem>
                        <SelectItem value="AMBOS">Ambos (Primero que ocurra)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1"><Label>Edad (Meses)</Label><Input name="machoEdadMeses" type="number" defaultValue={configValues.machoEdadMeses} /></div>
                    <div className="space-y-1"><Label>Peso (Kg)</Label><Input name="machoPesoKg" type="number" defaultValue={configValues.machoPesoKg} /></div>
                  </div>
                </div>

                <div className="space-y-4 md:col-span-2 border-t pt-4">
                  <p className="font-bold text-primary uppercase text-xs">Parámetros Operativos</p>
                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="space-y-1"><Label>Días Gestación</Label><Input name="diasGestacion" type="number" defaultValue={configValues.diasGestacion} /></div>
                    <div className="space-y-1"><Label>Iniciar Ordeño (H)</Label><Input name="iniciarOrdeño" type="number" step="0.5" defaultValue={configValues.iniciarOrdeño} /></div>
                    <div className="space-y-1"><Label>Primer Ordeño (H)</Label><Input name="primerOrdeño" type="number" step="0.5" defaultValue={configValues.primerOrdeño} /></div>
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="space-y-1"><Label>Precio Litro Leche</Label><Input name="precioLitroLeche" type="number" defaultValue={configValues.precioLitroLeche} /></div>
                    <div className="space-y-1"><Label>Precio Kg Carne</Label><Input name="precioKgCarne" type="number" defaultValue={configValues.precioKgCarne} /></div>
                    <div className="space-y-1"><Label>Divisor Índice Vaca</Label><Input name="divisorIndiceVaca" type="number" defaultValue={configValues.divisorIndiceVaca} /></div>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setIsConfigOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={saving}>Guardar Configuración</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* DIALOG EDICIÓN FINCA */}
      <Dialog open={isEditFincaOpen} onOpenChange={setIsEditFincaOpen}>
        <DialogContent className="sm:max-w-[500px]">
          {editingFinca && (
            <form onSubmit={handleUpdateFinca}>
              <DialogHeader>
                <DialogTitle>Editar Hacienda: {editingFinca.nombre}</DialogTitle>
              </DialogHeader>
              <div className="grid grid-cols-1 gap-4 py-4 text-sm">
                <div className="space-y-1"><Label>Nombre Hacienda</Label><Input name="nombre" defaultValue={editingFinca.nombre} required /></div>
                <div className="space-y-1"><Label>Propietario / Dueño</Label><Input name="propietario" defaultValue={editingFinca.propietario} required /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1"><Label>NIT Finca</Label><Input name="nit" defaultValue={editingFinca.nit} required /></div>
                  <div className="space-y-1"><Label>Teléfono</Label><Input name="telefono" defaultValue={editingFinca.telefono} required /></div>
                </div>
                <div className="space-y-1"><Label>Localización</Label><Input name="localizacion" defaultValue={editingFinca.localizacion} /></div>
                <div className="space-y-1"><Label>Dirección</Label><Input name="direccion" defaultValue={editingFinca.direccion} required /></div>
                <div className="flex items-center space-x-2 pt-2">
                  <Checkbox id="activo_finca" name="activo" defaultChecked={editingFinca.activo} />
                  <Label htmlFor="activo_finca" className="cursor-pointer">Hacienda Activa</Label>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setIsEditFincaOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={saving}>Actualizar</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
