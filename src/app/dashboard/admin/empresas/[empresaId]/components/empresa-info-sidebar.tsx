
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Mail, Phone, MapPin, AlertTriangle } from "lucide-react";
import { Empresa } from "@/lib/types";

interface EmpresaInfoSidebarProps {
  empresa: Empresa;
  fincasCount: number;
  isReadOnly: boolean;
}

export function EmpresaInfoSidebar({ empresa, fincasCount, isReadOnly }: EmpresaInfoSidebarProps) {
  return (
    <div className="space-y-6">
      <Card className="border-none shadow-sm">
        <CardHeader>
          <CardTitle className="text-sm uppercase tracking-widest text-muted-foreground font-bold">Contacto</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="flex items-center gap-3"><Mail className="w-4 h-4 text-accent" /> <span>{empresa.email}</span></div>
          <div className="flex items-center gap-3"><Phone className="w-4 h-4 text-accent" /> <span>{empresa.telefono}</span></div>
          <div className="flex items-center gap-3"><MapPin className="w-4 h-4 text-accent" /> <span>{empresa.direccion}</span></div>
        </CardContent>
      </Card>
      
      <Card className="border-none shadow-sm bg-primary text-white">
        <CardHeader>
          <CardTitle className="text-sm uppercase tracking-widest text-white/70 font-bold">Licencia</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-2xl font-headline font-bold">{empresa.tipoLicencia}</p>
          <div className="flex items-center justify-between mt-2 text-xs font-bold uppercase">
            <span>Capacidad</span>
            <span>{fincasCount} / {empresa.maxFincas} Fincas</span>
          </div>
          <Progress value={Math.min(100, (fincasCount / (empresa.maxFincas || 1)) * 100)} className="h-1.5 bg-white/20" />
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
  );
}
