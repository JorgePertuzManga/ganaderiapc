
"use client";

import { useUser, useDoc, useFirestore } from "@/firebase";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  MapPin, 
  Loader2, 
  ChevronRight, 
  Info, 
  LayoutDashboard,
  Users2,
  Dog as Cow
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export default function MisFincasPage() {
  const { user } = useUser();
  const { data: profile, loading: loadingProfile } = useDoc(user ? `users/${user.uid}` : null);

  if (loadingProfile) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-muted-foreground font-medium">Cargando tus accesos...</p>
      </div>
    );
  }

  // En un entorno de producción, buscaríamos el documento de usuario en la colección de empresas
  // para obtener las fincas asignadas. Para el prototipo, mostramos un mensaje informativo 
  // si el rol es Rancher o Employee.

  const isRestrictedRole = profile?.role === 'Rancher' || profile?.role === 'Employee';

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="bg-primary/10 p-4 rounded-2xl">
            <MapPin className="w-8 h-8 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-headline font-bold text-primary">Mis Haciendas</h1>
            <p className="text-muted-foreground">Listado de fincas donde tienes permisos de gestión.</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Simulación de Fincas Asignadas (Basado en la lógica de multitenancy) */}
        {isRestrictedRole ? (
          <>
            <FincaAccessCard 
              name="El Abejoral" 
              location="Valledupar, Cesar" 
              owner="Jorge Pertuz" 
              role="Mayordomo"
              status="ACTIVA"
            />
            <FincaAccessCard 
              name="El Matorral" 
              location="San Diego, Cesar" 
              owner="Jorge Pertuz" 
              role="Mayordomo"
              status="ACTIVA"
            />
          </>
        ) : (
          <div className="col-span-full py-20 text-center bg-white rounded-3xl border-2 border-dashed flex flex-col items-center gap-4">
            <Info className="w-12 h-12 text-muted-foreground opacity-20" />
            <div className="space-y-2">
              <p className="text-lg font-bold text-primary">No se encontraron fincas vinculadas</p>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                Si eres administrador, gestiona tus fincas desde el panel de empresas. Si eres personal de campo, contacta a tu administrador para recibir acceso.
              </p>
            </div>
            {profile?.role === 'Administrator' && (
              <Button asChild variant="outline" className="mt-4">
                <Link href="/dashboard/admin/empresas">Ir a Administración</Link>
              </Button>
            )}
          </div>
        )}
      </div>

      {isRestrictedRole && (
        <div className="bg-accent/10 p-6 rounded-2xl border border-accent/20 flex items-start gap-4">
          <Info className="w-6 h-6 text-accent shrink-0 mt-1" />
          <div className="space-y-2">
            <h4 className="font-bold text-primary">Información de Acceso</h4>
            <p className="text-sm text-primary/80 leading-relaxed">
              Como <strong>{profile?.role === 'Rancher' ? 'Mayordomo' : 'Operario'}</strong>, tus permisos están restringidos a las fincas seleccionadas por tu gerente. Si necesitas acceso a una nueva hacienda, solicita al administrador de la empresa que te asigne en el panel de usuarios.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function FincaAccessCard({ name, location, owner, role, status }: { name: string, location: string, owner: string, role: string, status: string }) {
  return (
    <Card className="border-none shadow-sm hover:shadow-md transition-all group overflow-hidden bg-white">
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <Badge className="text-[9px] font-black tracking-widest bg-secondary/10 text-secondary border-secondary/20 uppercase" variant="outline">
            {status}
          </Badge>
          <Badge className="text-[9px] font-black tracking-widest bg-primary text-white uppercase">
            {role}
          </Badge>
        </div>
        <CardTitle className="text-xl font-headline font-bold text-primary mt-4 group-hover:text-accent transition-colors leading-tight">
          {name}
        </CardTitle>
        <CardDescription className="flex items-center gap-1 text-xs">
          <MapPin className="w-3 h-3" /> {location}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-4 space-y-4">
        <div className="p-3 bg-muted/30 rounded-xl text-xs space-y-1">
          <p className="text-muted-foreground font-bold uppercase text-[9px]">Propietario</p>
          <p className="text-primary font-medium">{owner}</p>
        </div>
        <div className="flex gap-2">
          <Button className="flex-1 bg-primary font-bold h-9 text-xs gap-2" asChild>
            <Link href="/dashboard/animals">
              <Cow className="w-3.5 h-3.5" /> Ir al Hato
            </Link>
          </Button>
          <Button variant="outline" className="w-10 h-9 p-0" asChild title="Dashboard Finca">
            <Link href="/dashboard">
              <LayoutDashboard className="w-4 h-4" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
