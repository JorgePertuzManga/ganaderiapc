"use client";

import { useState, useMemo } from "react";
import { useDoc, useCollection, useFirestore } from "@/firebase";
import { Empresa, Finca, Tercero, FincaConfiguracion } from "@/lib/types";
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
  CheckCircle2,
  Save,
  Activity,
  DollarSign,
  Clock,
  HelpCircle,
  AlertTriangle,
  Lock,
  Search,
  ChevronRight,
  ChevronLeft,
  ChevronsLeft,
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
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { collection, addDoc, doc, Timestamp, setDoc, updateDoc, getDoc } from "firebase/firestore";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function EmpresaDetailPage() {
  const { empresaId } = useParams();
  const db = useFirestore();
  const { toast } = useToast();
  
  const { data: empresa, loading: loadingEmpresa } = useDoc(`empresas/${empresaId}`);
  const { data: fincasRaw, loading: loadingFincas } = useCollection(`empresas/${empresaId}/fincas`);
  const { data: tercerosRaw, loading: loadingTerceros } = useCollection(`empresas/${empresaId}/terceros`);

  // --- ESTADOS DE FILTRADO Y PAGINACIÓN PARA FINCAS ---
  const [searchFincas, setSearchFincas] = useState("");
  const [currentPageFincas, setCurrentPageFincas] = useState(1);
  const [pageSizeFincas, setPageSizeFincas] = useState(5);

  // --- ESTADOS DE FILTRADO Y PAGINACIÓN PARA TERCEROS ---
  const [searchTerceros, setSearchTerceros] = useState("");
  const [currentPageTerceros, setCurrentPageTerceros] = useState(1);
  const [pageSizeTerceros, setPageSizeTerceros] = useState(5);

  // Estados para diálogos
  const [isFincaOpen, setIsFincaOpen] = useState(false);
  const [isTerceroOpen, setIsTerceroOpen] = useState(false);
  
  // Edición de Finca
  const [editingFinca, setEditingFinca] = useState<Finca | null>(null);
  const [isEditFincaOpen, setIsEditFincaOpen] = useState(false);

  // Configuración de Finca
  const [configFinca, setConfigFinca] = useState<Finca | null>(null);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [loadingConfig, setLoadingConfig] = useState(false);
  const [configValues, setConfigValues] = useState<FincaConfiguracion | null>(null);

  const [saving, setSaving] = useState(false);

  // --- LÓGICA DE FILTRADO Y PAGINACIÓN DE FINCAS ---
  const filteredFincas = useMemo(() => {
    return (fincasRaw as Finca[] || []).filter(f => 
      f.nombre?.toLowerCase().includes(searchFincas.toLowerCase()) ||
      f.codigo?.toString().includes(searchFincas) ||
      f.propietario?.toLowerCase().includes(searchFincas.toLowerCase())
    );
  }, [fincasRaw, searchFincas]);

  const paginatedFincas = useMemo(() => {
    const start = (currentPageFincas - 1) * pageSizeFincas;
    return filteredFincas.slice(start, start + pageSizeFincas);
  }, [filteredFincas, currentPageFincas, pageSizeFincas]);

  const totalPagesFincas = Math.ceil(filteredFincas.length / pageSizeFincas);

  // --- LÓGICA DE FILTRADO Y PAGINACIÓN DE TERCEROS ---
  const filteredTerceros = useMemo(() => {
    return (tercerosRaw as Tercero[] || []).filter(t => 
      t.nombreCompleto?.toLowerCase().includes(searchTerceros.toLowerCase()) ||
      t.identificacion?.includes(searchTerceros) ||
      t.relacion?.toLowerCase().includes(searchTerceros.toLowerCase())
    );
  }, [tercerosRaw, searchTerceros]);

  const paginatedTerceros = useMemo(() => {
    const start = (currentPageTerceros - 1) * pageSizeTerceros;
    return filteredTerceros.slice(start, start + pageSizeTerceros);
  }, [filteredTerceros, currentPageTerceros, pageSizeTerceros]);

  const totalPagesTerceros = Math.ceil(filteredTerceros.length / pageSizeTerceros);

  if (loadingEmpresa) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
        <p className="text-muted-foreground animate-pulse">Cargando detalles de la empresa...</p>
      </div>
    );
  }

  if (!empresa) return <div className="p-12 text-center text-muted-foreground font-bold">Empresa no encontrada.</div>;

  const e = empresa as Empresa;
  const isReadOnly = e.estado !== 'ACTIVO';
  const farmLimitReached = (fincasRaw || []).length >= e.maxFincas;

  // Calcular el siguiente código disponible para Fincas
  const nextCodigoFinca = fincasRaw && fincasRaw.length > 0 
    ? Math.max(...fincasRaw.map(f => (f as any).codigo || 0)) + 1 
    : 1;

  // Calcular el siguiente ID Interno para Terceros
  const nextInternoTercero = tercerosRaw && tercerosRaw.length > 0
    ? Math.max(0, ...tercerosRaw.map(t => Number((t as any).interno) || 0)) + 1
    : 1;

  const handleCreateFinca = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isReadOnly) return;
    
    if (farmLimitReached) {
      toast({ 
        variant: "destructive", 
        title: "Límite alcanzado", 
        description: `Esta empresa solo permite un máximo de ${e.maxFincas} fincas.` 
      });
      return;
    }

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

      const configRef = doc(db, `empresas/${empresaId}/fincas/${fincaRef.id}/configuracion`, "default");
      await setDoc(configRef, {
        novillaEdadMeses: 14,
        novillaPesoKg: 200,
        machoEdadMeses: 14,
        machoPesoKg: 210,
        categorizarNovillaPor: "EDAD",
        categorizarMachoPor: "EDAD",
        precioLitroLeche: 1000,
        precioKgCarne: 0,
        diasGestacion: 280,
        iniciarOrdeño: 8,
        primerOrdeño: 9,
        divisorIndiceVaca: 0
      });

      toast({ title: "Finca Registrada", description: `Se ha creado la finca con código #${nextCodigoFinca}.` });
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
      const fincaRef = doc(db, `empresas/${empresaId}/fincas`, editingFinca.id);
      await updateDoc(fincaRef, {
        nombre: formData.get("nombre"),
        propietario: formData.get("propietario"),
        direccion: formData.get("direccion"),
        nit: formData.get("nit"),
        telefono: formData.get("telefono"),
        localizacion: formData.get("localizacion"),
        activo: formData.get("activo") === "true",
        interno: formData.get("interno") === "true",
      });

      toast({ title: "Hacienda Actualizada", description: "Los cambios se guardaron correctamente." });
      setIsEditFincaOpen(false);
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "No se pudo actualizar la hacienda." });
    } finally {
      setSaving(false);
    }
  };

  const handleOpenConfig = async (finca: Finca) => {
    setConfigFinca(finca);
    setIsConfigOpen(true);
    setLoadingConfig(true);
    try {
      const configRef = doc(db, `empresas/${empresaId}/fincas/${finca.id}/configuracion`, "default");
      const snap = await getDoc(configRef);
      if (snap.exists()) {
        setConfigValues(snap.data() as FincaConfiguracion);
      } else {
        setConfigValues({
          novillaEdadMeses: 14,
          novillaPesoKg: 200,
          machoEdadMeses: 14,
          machoPesoKg: 210,
          categorizarNovillaPor: "EDAD",
          categorizarMachoPor: "EDAD",
          precioLitroLeche: 1000,
          precioKgCarne: 0,
          diasGestacion: 280,
          iniciarOrdeño: 8,
          primerOrdeño: 9,
          divisorIndiceVaca: 0
        } as any);
      }
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "No se pudo cargar la configuración técnica." });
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
      const configRef = doc(db, `empresas/${empresaId}/fincas/${configFinca.id}/configuracion`, "default");
      await setDoc(configRef, {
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

      toast({ title: "Configuración Guardada", description: "Parámetros técnicos actualizados con éxito." });
      setIsConfigOpen(false);
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "No se pudo guardar la configuración." });
    } finally {
      setSaving(false);
    }
  };

  const handleCreateTercero = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isReadOnly) return;
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    
    try {
      const nombres = formData.get("nombres") as string;
      const apellidos = formData.get("apellidos") as string;

      const terceroData = {
        interno: nextInternoTercero,
        identificacion: formData.get("identificacion"),
        nombres,
        apellidos,
        nombreCompleto: `${nombres} ${apellidos}`.trim(),
        telefono: formData.get("telefono"),
        direccion: formData.get("direccion"),
        ciudad: formData.get("ciudad"),
        departamento: formData.get("departamento"),
        relacion: formData.get("relacion"),
        tipo: formData.get("tipo"),
        activo: true,
        empresaId: empresaId as string,
      };

      await addDoc(collection(db, `empresas/${empresaId}/terceros`), terceroData);

      toast({ title: "Tercero Registrado", description: `El tercero ha sido vinculado con ID interno #${nextInternoTercero}.` });
      setIsTerceroOpen(false);
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "No se pudo registrar el tercero." });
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
            <Badge className={cn(
              "font-black uppercase text-[10px]",
              e.estado === 'ACTIVO' ? 'bg-secondary/10 text-secondary border-secondary/20' : 'bg-destructive/10 text-destructive border-destructive/20'
            )} variant="outline">
              {e.estado}
            </Badge>
          </div>
        </div>
      </div>

      {isReadOnly && (
        <Alert variant="destructive" className="bg-destructive/5 border-destructive/20">
          <Lock className="h-4 w-4" />
          <AlertTitle className="font-bold">Empresa en Modo Lectura</AlertTitle>
          <AlertDescription>
            Debido al estado <strong>{e.estado}</strong>, no se permiten modificaciones en fincas, terceros ni configuraciones.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Info Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle className="text-sm uppercase tracking-widest text-muted-foreground font-bold">Información de Contacto</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3 text-sm">
                <Mail className="w-4 h-4 text-accent" />
                <span className="text-primary/80 font-medium">{e.email}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Phone className="w-4 h-4 text-accent" />
                <span className="text-primary/80 font-medium">{e.telefono}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <MapPin className="w-4 h-4 text-accent" />
                <span className="text-primary/80 font-medium">{e.direccion}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm bg-primary text-white">
            <CardHeader>
              <CardTitle className="text-sm uppercase tracking-widest text-white/70 font-bold">Licencia</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-2xl font-headline font-bold">{e.tipoLicencia}</p>
                <div className="flex items-center justify-between mt-2">
                  <p className="text-xs opacity-80 uppercase font-bold">Capacidad</p>
                  <p className="text-xs font-bold">{(fincasRaw || []).length} / {e.maxFincas} Fincas</p>
                </div>
                <div className="w-full bg-white/20 h-1.5 rounded-full mt-1 overflow-hidden">
                  <div 
                    className={cn(
                      "h-full transition-all duration-500",
                      farmLimitReached ? "bg-accent" : "bg-secondary"
                    )} 
                    style={{ width: `${Math.min(100, ((fincasRaw || []).length / e.maxFincas) * 100)}%` }}
                  />
                </div>
              </div>
              <div className="pt-4 mt-4 border-t border-white/10">
                <p className="text-xs font-bold uppercase text-accent">Vencimiento</p>
                <p className="text-lg font-data">
                  {e.fechaVencimiento instanceof Timestamp ? e.fechaVencimiento.toDate().toLocaleDateString() : e.fechaVencimiento}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Content Tabs */}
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
                <Shield className="w-4 h-4 mr-2" /> Usuarios Empresa
              </TabsTrigger>
            </TabsList>

            <TabsContent value="fincas" className="pt-6 space-y-6">
              <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                <div className="flex-1 w-full lg:max-w-md relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input 
                    placeholder="Buscar finca por nombre o código..." 
                    className="pl-10 h-10 bg-white"
                    value={searchFincas}
                    onChange={(e) => { setSearchFincas(e.target.value); setCurrentPageFincas(1); }}
                  />
                </div>
                <div className="flex items-center gap-4">
                  <Dialog open={isFincaOpen} onOpenChange={setIsFincaOpen}>
                    <DialogTrigger asChild>
                      <Button 
                        size="sm" 
                        className="bg-primary text-white font-bold h-10 px-4"
                        disabled={isReadOnly || farmLimitReached}
                      >
                        <Plus className="w-4 h-4 mr-2" /> Nueva Finca
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                      <form onSubmit={handleCreateFinca}>
                        <DialogHeader>
                          <DialogTitle>Nueva Hacienda</DialogTitle>
                          <DialogDescription>Registra una nueva finca bajo la empresa {e.razonSocial}. Se creará una configuración técnica por defecto.</DialogDescription>
                        </DialogHeader>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-6">
                          <div className="space-y-2">
                            <Label>Código Hacienda (Automático)</Label>
                            <Input disabled value={nextCodigoFinca} className="bg-muted font-bold text-primary" />
                          </div>
                          <div className="space-y-2">
                            <Label>Nombre Hacienda</Label>
                            <Input name="nombre" required placeholder="Nombre de la finca" />
                          </div>
                          <div className="space-y-2">
                            <Label>Propietario</Label>
                            <Input name="propietario" required placeholder="Nombre del dueño" />
                          </div>
                          <div className="space-y-2">
                            <Label>NIT Finca</Label>
                            <Input name="nit" required placeholder="NIT o Identificación" />
                          </div>
                          <div className="space-y-2">
                            <Label>Teléfono</Label>
                            <Input name="telefono" required placeholder="Contacto de la finca" />
                          </div>
                          <div className="space-y-2">
                            <Label>Fecha de Inicio</Label>
                            <Input name="fechaInicio" type="date" required />
                          </div>
                          <div className="md:col-span-2 space-y-2">
                            <Label>Localización / Ciudad</Label>
                            <Input name="localizacion" placeholder="Vereda, Municipio..." />
                          </div>
                          <div className="md:col-span-2 space-y-2">
                            <Label>Dirección Física</Label>
                            <Input name="direccion" required placeholder="Ubicación exacta" />
                          </div>
                          <div className="space-y-2">
                            <Label>Tipo Registro</Label>
                            <Select name="interno" defaultValue="false">
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="true">Interno</SelectItem>
                                <SelectItem value="false">Público</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <DialogFooter>
                          <Button type="button" variant="ghost" onClick={() => setIsFincaOpen(false)}>Cancelar</Button>
                          <Button type="submit" disabled={saving}>
                            {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                            Crear Hacienda
                          </Button>
                        </DialogFooter>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {loadingFincas ? (
                  <div className="col-span-2 py-12 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div>
                ) : paginatedFincas.length === 0 ? (
                  <div className="col-span-2 p-12 bg-muted/20 rounded-xl border border-dashed text-center text-muted-foreground italic">
                    No se encontraron fincas con los criterios de búsqueda.
                  </div>
                ) : (
                  paginatedFincas.map((f) => {
                    const finca = f as Finca;
                    return (
                      <Card key={finca.id} className="border-none shadow-sm hover:shadow-md transition-shadow">
                        <CardHeader className="pb-2">
                          <div className="flex justify-between items-start">
                            <CardTitle className="text-lg font-headline font-bold text-primary">{finca.nombre}</CardTitle>
                            <Badge 
                              variant="outline"
                              className={cn(
                                "text-[10px] font-black uppercase border",
                                finca.activo 
                                  ? "bg-secondary/10 text-secondary border-secondary/20" 
                                  : "bg-destructive/10 text-destructive border-destructive/20"
                              )}
                            >
                              {finca.activo ? "ACTIVA" : "INACTIVA"}
                            </Badge>
                          </div>
                          <CardDescription className="text-xs font-bold uppercase tracking-tighter">Código: {finca.codigo}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="space-y-1">
                            <p className="text-sm text-muted-foreground flex items-center gap-2">
                              <MapPin className="w-3 h-3" /> {finca.localizacion || 'Sin ubicación'}
                            </p>
                            <p className="text-sm font-medium">Propietario: {finca.propietario}</p>
                            <p className="text-xs text-muted-foreground">NIT: {finca.nit}</p>
                          </div>
                          
                          <div className="flex gap-2">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="flex-1 border-primary text-primary font-bold hover:bg-primary hover:text-white"
                              onClick={() => handleOpenConfig(finca)}
                            >
                              <Settings className="w-3 h-3 mr-2" /> Config
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              disabled={isReadOnly}
                              className="flex-1 border-primary text-primary font-bold hover:bg-primary hover:text-white"
                              onClick={() => { setEditingFinca(finca); setIsEditFincaOpen(true); }}
                            >
                              <Edit className="w-3 h-3 mr-2" /> Editar
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })
                )}
              </div>

              {/* PAGINADOR DE FINCAS */}
              {filteredFincas.length > 0 && (
                <div className="p-4 bg-muted/20 rounded-xl border flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground">
                    <span>Mostrando {Math.min(filteredFincas.length, (currentPageFincas - 1) * pageSizeFincas + 1)} al {Math.min(filteredFincas.length, currentPageFincas * pageSizeFincas)} de {filteredFincas.length} fincas</span>
                    <div className="flex items-center gap-2">
                      <span>Filas:</span>
                      <Select value={pageSizeFincas.toString()} onValueChange={(v) => { setPageSizeFincas(Number(v)); setCurrentPageFincas(1); }}>
                        <SelectTrigger className="h-8 w-16 bg-white"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="5">5</SelectItem>
                          <SelectItem value="10">10</SelectItem>
                          <SelectItem value="20">20</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPageFincas(1)} disabled={currentPageFincas === 1}>
                      <ChevronsLeft className="w-4 h-4" />
                    </Button>
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPageFincas(p => Math.max(1, p - 1))} disabled={currentPageFincas === 1}>
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <div className="px-4 text-xs font-bold text-primary">Pág {currentPageFincas} de {totalPagesFincas || 1}</div>
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPageFincas(p => Math.min(totalPagesFincas, p + 1))} disabled={currentPageFincas === totalPagesFincas || totalPagesFincas === 0}>
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPageFincas(totalPagesFincas)} disabled={currentPageFincas === totalPagesFincas || totalPagesFincas === 0}>
                      <ChevronsRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="terceros" className="pt-6 space-y-6">
              <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                <div className="flex-1 w-full lg:max-w-md relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input 
                    placeholder="Buscar por nombre, NIT o relación..." 
                    className="pl-10 h-10 bg-white"
                    value={searchTerceros}
                    onChange={(e) => { setSearchTerceros(e.target.value); setCurrentPageTerceros(1); }}
                  />
                </div>
                <Dialog open={isTerceroOpen} onOpenChange={setIsTerceroOpen}>
                  <DialogTrigger asChild>
                    <Button 
                      size="sm" 
                      className="bg-primary text-white font-bold h-10 px-4"
                      disabled={isReadOnly}
                    >
                      <Plus className="w-4 h-4 mr-2" /> Nuevo Tercero
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[600px]">
                    <form onSubmit={handleCreateTercero}>
                      <DialogHeader>
                        <DialogTitle>Registrar Tercero</DialogTitle>
                        <DialogDescription>Añade un nuevo socio, propietario o proveedor a la base de datos de {e.razonSocial}.</DialogDescription>
                      </DialogHeader>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-6">
                        <div className="space-y-2">
                          <Label>ID Interno (Automático)</Label>
                          <Input disabled value={nextInternoTercero} className="bg-muted font-bold text-primary" />
                        </div>
                        <div className="space-y-2">
                          <Label>Identificación (CC/NIT)</Label>
                          <Input name="identificacion" required />
                        </div>
                        <div className="space-y-2">
                          <Label>Nombres</Label>
                          <Input name="nombres" required />
                        </div>
                        <div className="space-y-2">
                          <Label>Apellidos</Label>
                          <Input name="apellidos" required />
                        </div>
                        <div className="space-y-2">
                          <Label>Tipo de Tercero</Label>
                          <Select name="tipo" defaultValue="PERSONA">
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="PERSONA">Persona Natural</SelectItem>
                              <SelectItem value="SOCIEDAD">Sociedad / Empresa</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label>Relación</Label>
                          <Select name="relacion" required>
                            <SelectTrigger><SelectValue placeholder="Seleccione relación" /></SelectTrigger>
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
                        <div className="space-y-2">
                          <Label>Teléfono</Label>
                          <Input name="telefono" />
                        </div>
                        <div className="space-y-2">
                          <Label>Ciudad</Label>
                          <Input name="ciudad" />
                        </div>
                        <div className="md:col-span-2 space-y-2">
                          <Label>Dirección</Label>
                          <Input name="direccion" />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button type="button" variant="ghost" onClick={() => setIsTerceroOpen(false)}>Cancelar</Button>
                        <Button type="submit" disabled={saving}>
                          {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Users2 className="w-4 h-4 mr-2" />}
                          Registrar Tercero
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/30">
                    <TableRow>
                      <TableHead className="font-bold">Identificación</TableHead>
                      <TableHead className="font-bold">Nombre Completo</TableHead>
                      <TableHead className="font-bold">Relación</TableHead>
                      <TableHead className="font-bold">Ciudad</TableHead>
                      <TableHead className="font-bold text-center">Estado</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loadingTerceros ? (
                      <TableRow><TableCell colSpan={5} className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" /></TableCell></TableRow>
                    ) : paginatedTerceros.length === 0 ? (
                      <TableRow><TableCell colSpan={5} className="text-center py-12 text-muted-foreground italic">No se encontraron terceros registrados.</TableCell></TableRow>
                    ) : (
                      paginatedTerceros.map((t) => {
                        const ter = t as Tercero;
                        return (
                          <TableRow key={ter.id}>
                            <TableCell className="font-data font-bold">{ter.identificacion}</TableCell>
                            <TableCell className="font-medium">{ter.nombreCompleto}</TableCell>
                            <TableCell><Badge variant="outline" className="text-[10px] font-bold uppercase">{ter.relacion}</Badge></TableCell>
                            <TableCell className="text-xs">{ter.ciudad || 'N/A'}</TableCell>
                            <TableCell className="text-center">
                              <div className={`h-2 w-2 rounded-full mx-auto ${ter.activo ? 'bg-secondary' : 'bg-destructive'}`}></div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* PAGINADOR DE TERCEROS */}
              {filteredTerceros.length > 0 && (
                <div className="p-4 bg-muted/20 rounded-xl border flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground">
                    <span>Mostrando {Math.min(filteredTerceros.length, (currentPageTerceros - 1) * pageSizeTerceros + 1)} al {Math.min(filteredTerceros.length, currentPageTerceros * pageSizeTerceros)} de {filteredTerceros.length} terceros</span>
                    <div className="flex items-center gap-2">
                      <span>Filas:</span>
                      <Select value={pageSizeTerceros.toString()} onValueChange={(v) => { setPageSizeTerceros(Number(v)); setCurrentPageTerceros(1); }}>
                        <SelectTrigger className="h-8 w-16 bg-white"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="5">5</SelectItem>
                          <SelectItem value="10">10</SelectItem>
                          <SelectItem value="20">20</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPageTerceros(1)} disabled={currentPageTerceros === 1}>
                      <ChevronsLeft className="w-4 h-4" />
                    </Button>
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPageTerceros(p => Math.max(1, p - 1))} disabled={currentPageTerceros === 1}>
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <div className="px-4 text-xs font-bold text-primary">Pág {currentPageTerceros} de {totalPagesTerceros || 1}</div>
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPageTerceros(p => Math.min(totalPagesTerceros, p + 1))} disabled={currentPageTerceros === totalPagesTerceros || totalPagesTerceros === 0}>
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPageTerceros(totalPagesTerceros)} disabled={currentPageTerceros === totalPagesTerceros || totalPagesTerceros === 0}>
                      <ChevronsRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="usuarios" className="pt-6">
              <div className="p-12 bg-muted/10 rounded-xl border border-dashed text-center space-y-4">
                <Shield className="w-12 h-12 text-muted-foreground/30 mx-auto" />
                <div>
                  <h4 className="font-bold text-primary">Acceso de Usuarios</h4>
                  <p className="text-sm text-muted-foreground">Aquí puedes gestionar quién tiene acceso administrativo a esta empresa específica.</p>
                </div>
                <Button 
                  variant="outline" 
                  disabled={isReadOnly}
                  className="border-primary text-primary font-bold"
                >
                  Configurar Accesos
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* DIÁLOGO EDICIÓN FINCA */}
      <Dialog open={isEditFincaOpen} onOpenChange={setIsEditFincaOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          {editingFinca && (
            <form onSubmit={handleUpdateFinca}>
              <DialogHeader>
                <DialogTitle>Editar Hacienda</DialogTitle>
                <DialogDescription>Modifica los datos de la finca {editingFinca.nombre}.</DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-6">
                <div className="space-y-2">
                  <Label>Nombre Hacienda</Label>
                  <Input name="nombre" defaultValue={editingFinca.nombre} required />
                </div>
                <div className="space-y-2">
                  <Label>Propietario</Label>
                  <Input name="propietario" defaultValue={editingFinca.propietario} required />
                </div>
                <div className="space-y-2">
                  <Label>NIT Finca</Label>
                  <Input name="nit" defaultValue={editingFinca.nit} required />
                </div>
                <div className="space-y-2">
                  <Label>Teléfono</Label>
                  <Input name="telefono" defaultValue={editingFinca.telefono} required />
                </div>
                <div className="md:col-span-2 space-y-2">
                  <Label>Localización / Ciudad</Label>
                  <Input name="localizacion" defaultValue={editingFinca.localizacion} />
                </div>
                <div className="md:col-span-2 space-y-2">
                  <Label>Dirección Física</Label>
                  <Input name="direccion" defaultValue={editingFinca.direccion} required />
                </div>
                <div className="space-y-2">
                  <Label>Estado Hacienda</Label>
                  <Select name="activo" defaultValue={editingFinca.activo ? "true" : "false"}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Activa</SelectItem>
                      <SelectItem value="false">Inactiva</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Tipo Registro</Label>
                  <Select name="interno" defaultValue={editingFinca.interno ? "true" : "false"}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Interno</SelectItem>
                      <SelectItem value="false">Público</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setIsEditFincaOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={saving}>
                  {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                  Guardar Cambios
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* DIÁLOGO CONFIGURACIÓN TÉCNICA */}
      <Dialog open={isConfigOpen} onOpenChange={setIsConfigOpen}>
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
          {configFinca && (
            <form onSubmit={handleUpdateConfig}>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-primary font-headline">
                  <Settings className="w-5 h-5" /> Configuración Técnica: {configFinca.nombre}
                </DialogTitle>
                <DialogDescription>
                  Parámetros para categorización de animales, precios y horarios de operación.
                </DialogDescription>
              </DialogHeader>

              {loadingConfig ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  <p className="text-xs text-muted-foreground italic">Consultando parámetros...</p>
                </div>
              ) : (
                <div className="space-y-8 py-6">
                  {/* Categorización */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-primary font-bold text-sm">
                      <Activity className="w-4 h-4" /> Parámetros de Crecimiento y Categorización
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 bg-muted/20 rounded-xl border">
                      <div className="space-y-4">
                        <Label className="text-[10px] font-black uppercase text-muted-foreground">Hembras (Novillas)</Label>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <Label className="text-xs">Edad (meses)</Label>
                            <Input name="novillaEdadMeses" type="number" defaultValue={configValues?.novillaEdadMeses} />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Peso (Kg)</Label>
                            <Input name="novillaPesoKg" type="number" step="0.01" defaultValue={configValues?.novillaPesoKg} />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Categorizar Hembra Por</Label>
                          <Select name="categorizarNovillaPor" defaultValue={configValues?.categorizarNovillaPor || "EDAD"}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="EDAD">Edad</SelectItem>
                              <SelectItem value="PESO">Peso</SelectItem>
                              <SelectItem value="AMBOS">Ambos (Edad o Peso)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="space-y-4">
                        <Label className="text-[10px] font-black uppercase text-muted-foreground">Machos</Label>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <Label className="text-xs">Edad (meses)</Label>
                            <Input name="machoEdadMeses" type="number" defaultValue={configValues?.machoEdadMeses} />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Peso (Kg)</Label>
                            <Input name="machoPesoKg" type="number" step="0.01" defaultValue={configValues?.machoPesoKg} />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Categorizar Macho Por</Label>
                          <Select name="categorizarMachoPor" defaultValue={configValues?.categorizarMachoPor || "EDAD"}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="EDAD">Edad</SelectItem>
                              <SelectItem value="PESO">Peso</SelectItem>
                              <SelectItem value="AMBOS">Ambos (Edad o Peso)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  </div>

                  <Separator />

                  {/* Precios y Biología */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-primary font-bold text-sm">
                        <DollarSign className="w-4 h-4" /> Mercado y Precios
                      </div>
                      <div className="space-y-4 p-4 bg-muted/20 rounded-xl border">
                        <div className="space-y-1">
                          <Label className="text-xs">Precio Litro Leche ($)</Label>
                          <Input name="precioLitroLeche" type="number" step="0.01" defaultValue={configValues?.precioLitroLeche} />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Precio Kg Carne ($)</Label>
                          <Input name="precioKgCarne" type="number" step="0.01" defaultValue={configValues?.precioKgCarne} />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-primary font-bold text-sm">
                        <Clock className="w-4 h-4" /> Parámetros Operativos
                      </div>
                      <div className="space-y-4 p-4 bg-muted/20 rounded-xl border">
                        <div className="space-y-1">
                          <Label className="text-xs">Días de Gestación</Label>
                          <Input name="diasGestacion" type="number" defaultValue={configValues?.diasGestacion || 280} />
                          <p className="text-[10px] text-muted-foreground">Standard: 280-285 días</p>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <Label className="text-xs flex items-center gap-1">
                              Iniciar Ordeño &gt;
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild><HelpCircle className="w-3 h-3 text-muted-foreground" /></TooltipTrigger>
                                  <TooltipContent>Umbral mínimo de días para iniciar reporte de ordeño</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            </Label>
                            <Input name="iniciarOrdeño" type="number" defaultValue={configValues?.iniciarOrdeño} />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs flex items-center gap-1">
                              Como primer ordeño &lt;=
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild><HelpCircle className="w-3 h-3 text-muted-foreground" /></TooltipTrigger>
                                  <TooltipContent>Días máximos para ser considerado primer ordeño de lactancia</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            </Label>
                            <Input name="primerOrdeño" type="number" defaultValue={configValues?.primerOrdeño} />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Divisor Índice Vaca</Label>
                          <Input name="divisorIndiceVaca" type="number" defaultValue={configValues?.divisorIndiceVaca || 0} />
                          <p className="text-[10px] text-muted-foreground">Parámetro para cálculo de eficiencia productiva</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <DialogFooter className="bg-muted/10 p-4 rounded-b-lg border-t">
                <Button type="button" variant="ghost" onClick={() => setIsConfigOpen(false)}>Cerrar</Button>
                <Button 
                  type="submit" 
                  disabled={saving || loadingConfig || isReadOnly} 
                  className="bg-primary text-white font-bold"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                  Aplicar Configuración
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
