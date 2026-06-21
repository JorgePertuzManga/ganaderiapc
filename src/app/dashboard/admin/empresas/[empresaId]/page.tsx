
"use client";

import { useState } from "react";
import { useDoc, useCollection, useFirestore } from "@/firebase";
import { Empresa, Finca, Tercero } from "@/lib/types";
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
  CheckCircle2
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
import { collection, addDoc, doc, Timestamp, setDoc } from "firebase/firestore";

export default function EmpresaDetailPage() {
  const { empresaId } = useParams();
  const db = useFirestore();
  const { toast } = useToast();
  
  const { data: empresa, loading: loadingEmpresa } = useDoc(`empresas/${empresaId}`);
  const { data: fincas, loading: loadingFincas } = useCollection(`empresas/${empresaId}/fincas`);
  const { data: terceros, loading: loadingTerceros } = useCollection(`empresas/${empresaId}/terceros`);

  // Estados para diálogos
  const [isFincaOpen, setIsFincaOpen] = useState(false);
  const [isTerceroOpen, setIsTerceroOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Calcular el siguiente código disponible para Fincas
  const nextCodigoFinca = fincas && fincas.length > 0 
    ? Math.max(...fincas.map(f => (f as any).codigo || 0)) + 1 
    : 1;

  // Calcular el siguiente ID Interno para Terceros
  const nextInternoTercero = terceros && terceros.length > 0
    ? Math.max(...terceros.map(t => Number((t as any).interno) || 0)) + 1
    : 1;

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

  const handleCreateFinca = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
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

  const handleCreateTercero = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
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
            <Badge className={e.estado === 'ACTIVO' ? 'bg-secondary' : 'bg-destructive'}>{e.estado}</Badge>
          </div>
        </div>
      </div>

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
            <CardContent className="space-y-2">
              <p className="text-2xl font-headline font-bold">{e.tipoLicencia}</p>
              <p className="text-xs opacity-80">Capacidad: {e.maxFincas} Fincas</p>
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
                <Map className="w-4 h-4 mr-2" /> Fincas ({fincas.length})
              </TabsTrigger>
              <TabsTrigger value="terceros" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-accent rounded-none shadow-none font-bold text-muted-foreground data-[state=active]:text-primary px-0">
                <Users2 className="w-4 h-4 mr-2" /> Terceros ({terceros.length})
              </TabsTrigger>
              <TabsTrigger value="usuarios" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-accent rounded-none shadow-none font-bold text-muted-foreground data-[state=active]:text-primary px-0">
                <Shield className="w-4 h-4 mr-2" /> Usuarios Empresa
              </TabsTrigger>
            </TabsList>

            <TabsContent value="fincas" className="pt-6 space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="font-headline font-bold text-xl text-primary">Haciendas Registradas</h3>
                <Dialog open={isFincaOpen} onOpenChange={setIsFincaOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="bg-primary text-white font-bold"><Plus className="w-4 h-4 mr-2" /> Nueva Finca</Button>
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {loadingFincas ? (
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                ) : fincas.length === 0 ? (
                  <div className="col-span-2 p-12 bg-muted/20 rounded-xl border border-dashed text-center text-muted-foreground italic">
                    No hay fincas vinculadas a esta empresa.
                  </div>
                ) : (
                  fincas.map((f) => {
                    const finca = f as Finca;
                    return (
                      <Card key={finca.id} className="border-none shadow-sm hover:shadow-md transition-shadow">
                        <CardHeader className="pb-2">
                          <div className="flex justify-between items-start">
                            <CardTitle className="text-lg font-headline font-bold text-primary">{finca.nombre}</CardTitle>
                            <Badge variant={finca.activo ? "secondary" : "outline"} className="text-[10px]">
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
                            <Button variant="outline" size="sm" className="flex-1 border-primary text-primary font-bold hover:bg-primary hover:text-white">
                              <Settings className="w-3 h-3 mr-2" /> Config
                            </Button>
                            <Button variant="outline" size="sm" className="flex-1 border-primary text-primary font-bold hover:bg-primary hover:text-white">
                              <Edit className="w-3 h-3 mr-2" /> Editar
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })
                )}
              </div>
            </TabsContent>

            <TabsContent value="terceros" className="pt-6 space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="font-headline font-bold text-xl text-primary">Terceros y Socios</h3>
                <Dialog open={isTerceroOpen} onOpenChange={setIsTerceroOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="bg-primary text-white font-bold"><Plus className="w-4 h-4 mr-2" /> Nuevo Tercero</Button>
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
                    ) : terceros.length === 0 ? (
                      <TableRow><TableCell colSpan={5} className="text-center py-12 text-muted-foreground italic">No hay terceros registrados.</TableCell></TableRow>
                    ) : (
                      terceros.map((t) => {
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
            </TabsContent>

            <TabsContent value="usuarios" className="pt-6">
              <div className="p-12 bg-muted/10 rounded-xl border border-dashed text-center space-y-4">
                <Shield className="w-12 h-12 text-muted-foreground/30 mx-auto" />
                <div>
                  <h4 className="font-bold text-primary">Acceso de Usuarios</h4>
                  <p className="text-sm text-muted-foreground">Aquí puedes gestionar quién tiene acceso administrativo a esta empresa específica.</p>
                </div>
                <Button variant="outline" className="border-primary text-primary font-bold">Configurar Accesos</Button>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
