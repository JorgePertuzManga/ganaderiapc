
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Mail, Phone, MapPin, AlertTriangle, ShieldCheck, Users, Dog as Cow } from "lucide-react";
import { Empresa } from "@/lib/types";
import { cn } from "@/lib/utils";

interface EmpresaInfoSidebarProps {
  empresa: Empresa;
  fincasCount: number;
  usuariosCount: number;
  animalesCount: number;
  isReadOnly: boolean;
}

export function EmpresaInfoSidebar({ empresa, fincasCount, usuariosCount, animalesCount, isReadOnly }: EmpresaInfoSidebarProps) {
  return (
    <div className="space-y-6">
      <Card className="border-none shadow-sm overflow-hidden relative bg-primary text-white">
        {/* Líneas decorativas */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 blur-2xl" />
        <div className="absolute bottom-0 left-0 w-24 h-1 bg-accent/20 rotate-45 -ml-10 mb-10" />
        <div className="absolute top-1/2 right-4 w-12 h-[1px] bg-white/10" />
        
        <CardHeader className="relative z-10">
          <CardTitle className="text-[10px] uppercase font-black tracking-[0.2em] text-white/60">Suscripción Activa</CardTitle>
          <p className="text-3xl font-headline font-bold text-accent">{empresa.tipoLicencia}</p>
        </CardHeader>
        
        <CardContent className="space-y-5 relative z-10 pt-2">
          <CapacityItem 
            label="Fincas" 
            current={fincasCount} 
            max={empresa.maxFincas} 
            icon={<MapPin className="w-3 h-3" />}
          />
          <CapacityItem 
            label="Usuarios" 
            current={usuariosCount} 
            max={empresa.maxUsuarios} 
            icon={<Users className="w-3 h-3" />}
          />
          <CapacityItem 
            label="Animales" 
            current={animalesCount} 
            max={empresa.maxAnimales} 
            icon={<Cow className="w-3 h-3" />}
          />
        </CardContent>
      </Card>

      {isReadOnly && (
        <Alert className="bg-destructive/10 border-destructive text-destructive animate-pulse">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle className="font-bold uppercase text-[10px] tracking-widest">Cuenta Restringida</AlertTitle>
          <AlertDescription className="text-xs font-medium leading-tight mt-1">
            Esta empresa se encuentra {empresa.estado}. Las funciones de edición y creación de registros han sido deshabilitadas temporalmente.
          </AlertDescription>
        </Alert>
      )}

      <Card className="border-none shadow-sm">
        <CardHeader>
          <CardTitle className="text-[10px] uppercase tracking-widest text-muted-foreground font-black">Información de Contacto</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="flex items-center gap-3 group">
            <div className="p-2 rounded-lg bg-muted/50 text-accent"><Mail className="w-4 h-4" /></div>
            <span className="font-medium text-primary/80 truncate">{empresa.email}</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-muted/50 text-accent"><Phone className="w-4 h-4" /></div>
            <span className="font-medium text-primary/80">{empresa.telefono}</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-muted/50 text-accent"><MapPin className="w-4 h-4" /></div>
            <span className="font-medium text-primary/80 leading-tight">{empresa.direccion}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function CapacityItem({ label, current, max, icon }: { label: string, current: number, max: number, icon: React.ReactNode }) {
  const percentage = Math.min(100, (current / (max || 1)) * 100);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-tighter">
        <span className="flex items-center gap-1.5 opacity-70">{icon} {label}</span>
        <span>{current} / {max}</span>
      </div>
      <Progress value={percentage} className="h-1 bg-white/10" />
    </div>
  );
}
