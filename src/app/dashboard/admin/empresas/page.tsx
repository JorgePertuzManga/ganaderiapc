
"use client";

import { useCollection } from "@/firebase";
import { Empresa } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Building2, Plus, Search, ChevronRight, Loader2, Globe, Calendar } from "lucide-react";
import { Input } from "@/components/ui/input";
import Link from "next/link";

export default function EmpresasAdminPage() {
  const { data: empresas, loading } = useCollection("empresas");

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
        <p className="text-muted-foreground animate-pulse">Cargando empresas...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Gestión de Empresas</h1>
          <p className="text-muted-foreground">Administra los clientes y licencias del sistema.</p>
        </div>
        <Button className="bg-primary text-white gap-2 font-bold h-11">
          <Plus className="w-4 h-4" /> Nueva Empresa
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-none shadow-sm">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Building2 className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-xs font-bold text-muted-foreground uppercase">Total Empresas</p>
                <p className="text-2xl font-data font-bold">{empresas.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-secondary/10 rounded-lg">
                <Globe className="w-6 h-6 text-secondary" />
              </div>
              <div>
                <p className="text-xs font-bold text-muted-foreground uppercase">Activas</p>
                <p className="text-2xl font-data font-bold">
                  {empresas.filter(e => (e as Empresa).estado === 'ACTIVO').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-accent/10 rounded-lg">
                <Calendar className="w-6 h-6 text-accent" />
              </div>
              <div>
                <p className="text-xs font-bold text-muted-foreground uppercase">Próximos Vencimientos</p>
                <p className="text-2xl font-data font-bold">3</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-sm overflow-hidden">
        <div className="p-4 border-b bg-muted/20">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Buscar por razón social o NIT..." className="pl-10 h-11 bg-white" />
          </div>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="font-bold">Razón Social</TableHead>
              <TableHead className="font-bold">NIT</TableHead>
              <TableHead className="font-bold">Licencia</TableHead>
              <TableHead className="font-bold">Estado</TableHead>
              <TableHead className="font-bold">Fincas Max</TableHead>
              <TableHead className="font-bold text-right">Vencimiento</TableHead>
              <TableHead className="w-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {empresas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center text-muted-foreground italic">
                  No hay empresas registradas aún.
                </TableCell>
              </TableRow>
            ) : (
              empresas.map((emp) => {
                const e = emp as Empresa;
                return (
                  <TableRow key={e.id} className="cursor-pointer hover:bg-muted/30 transition-colors group">
                    <TableCell>
                      <Link href={`/dashboard/admin/empresas/${e.id}`} className="font-bold text-primary hover:text-accent transition-colors">
                        {e.razonSocial}
                      </Link>
                    </TableCell>
                    <TableCell className="font-data">{e.nit}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-bold text-[10px] uppercase">
                        {e.tipoLicencia}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={
                        e.estado === 'ACTIVO' ? 'bg-secondary' : 
                        e.estado === 'SUSPENDIDO' ? 'bg-destructive' : 'bg-muted text-muted-foreground'
                      }>
                        {e.estado}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center font-bold">{e.maxFincas}</TableCell>
                    <TableCell className="text-right font-data">
                      {typeof e.fechaVencimiento === 'string' ? e.fechaVencimiento : e.fechaVencimiento.toDate().toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Link href={`/dashboard/admin/empresas/${e.id}`}>
                        <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
