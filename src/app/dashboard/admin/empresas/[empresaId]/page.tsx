
"use client";

import { useDoc, useCollection } from "@/firebase";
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
  Building2, 
  Map, 
  Users2, 
  Shield, 
  ArrowLeft, 
  Mail, 
  Phone, 
  MapPin, 
  Plus, 
  ExternalLink 
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";

export default function EmpresaDetailPage() {
  const { empresaId } = useParams();
  const { data: empresa, loading: loadingEmpresa } = useDoc(`empresas/${empresaId}`);
  const { data: fincas, loading: loadingFincas } = useCollection(`empresas/${empresaId}/fincas`);
  const { data: terceros, loading: loadingTerceros } = useCollection(`empresas/${empresaId}/terceros`);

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
                  {typeof e.fechaVencimiento === 'string' ? e.fechaVencimiento : e.fechaVencimiento.toDate().toLocaleDateString()}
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
                <Button size="sm" className="bg-primary text-white font-bold"><Plus className="w-4 h-4 mr-2" /> Nueva Finca</Button>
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
                        <CardContent className="space-y-2">
                          <p className="text-sm text-muted-foreground"><MapPin className="w-3 h-3 inline mr-1" /> {finca.localizacion || 'Sin ubicación'}</p>
                          <p className="text-sm font-medium">Propietario: {finca.propietario}</p>
                          <Button variant="outline" size="sm" className="w-full mt-4 border-primary text-primary font-bold hover:bg-primary hover:text-white transition-colors">
                            Gestionar Finca <ExternalLink className="w-3 h-3 ml-2" />
                          </Button>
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
                <Button size="sm" className="bg-primary text-white font-bold"><Plus className="w-4 h-4 mr-2" /> Vincular Tercero</Button>
              </div>
              <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/30">
                    <TableRow>
                      <TableHead className="font-bold">Identificación</TableHead>
                      <TableHead className="font-bold">Nombre Completo</TableHead>
                      <TableHead className="font-bold">Relación</TableHead>
                      <TableHead className="font-bold">Ciudad</TableHead>
                      <TableHead className="font-bold">Estado</TableHead>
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
                            <TableCell><Badge variant="outline" className="text-[10px] font-bold">{ter.relacion}</Badge></TableCell>
                            <TableCell className="text-xs">{ter.ciudad}</TableCell>
                            <TableCell>
                              <div className={`h-2 w-2 rounded-full ${ter.activo ? 'bg-secondary' : 'bg-destructive'}`}></div>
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
