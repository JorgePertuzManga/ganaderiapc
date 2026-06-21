
"use client";

import { useUser, useFirestore } from "@/firebase";
import { useState, useEffect } from "react";
import { collection, query, where, getDocs, doc, getDoc } from "firebase/firestore";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  MapPin, 
  Loader2, 
  Info, 
  LayoutDashboard,
  Dog as Cow
} from "lucide-react";
import Link from "next/link";
import { Finca, UsuarioEmpresa } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function MisFincasPage() {
  const { user } = useUser();
  const db = useFirestore();
  const [loading, setLoading] = useState(true);
  const [assignedFincas, setAssignedFincas] = useState<{finca: Finca, rol: string}[]>([]);

  useEffect(() => {
    async function fetchFincas() {
      if (!user?.email || !db) {
        if (!user) setLoading(false);
        return;
      }
      
      setLoading(true);
      try {
        const userEmail = user.email.toLowerCase().trim();
        console.log("Sincronizando haciendas para:", userEmail);
        
        const accessQuery = query(
          collection(db, 'vinculaciones'), 
          where('email', '==', userEmail)
        );
        
        const accessSnapshot = await getDocs(accessQuery);
        const fincasList: {finca: Finca, rol: string}[] = [];

        for (const accessDoc of accessSnapshot.docs) {
          const accessData = accessDoc.data() as UsuarioEmpresa;
          if (!accessData.activo) continue;

          const empresaId = accessData.empresaId;
          
          if (empresaId && accessData.fincasAsignadas) {
            for (const fincaId of accessData.fincasAsignadas) {
              const fincaRef = doc(db, `empresas/${empresaId}/fincas`, fincaId);
              const fincaSnap = await getDoc(fincaRef);
              
              if (fincaSnap.exists()) {
                fincasList.push({
                  finca: { id: fincaSnap.id, ...fincaSnap.data() } as Finca,
                  rol: accessData.rol
                });
              }
            }
          }
        }
        
        // Eliminar duplicados por ID de finca
        const uniqueFincas = fincasList.filter((v, i, a) => a.findIndex(t => t.finca.id === v.finca.id) === i);
        setAssignedFincas(uniqueFincas);
      } catch (error) {
        console.error("Error al sincronizar haciendas:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchFincas();
  }, [user, db]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
        <p className="text-muted-foreground font-bold animate-pulse uppercase tracking-widest text-xs">Abriendo portones del hato...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="bg-primary/10 p-4 rounded-2xl">
            <MapPin className="w-8 h-8 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-headline font-bold text-primary">Mis Haciendas</h1>
            <p className="text-muted-foreground">Listado de fincas vinculadas a tu perfil de acceso operativo.</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {assignedFincas.length > 0 ? (
          assignedFincas.map(({ finca, rol }) => (
            <FincaAccessCard 
              key={finca.id}
              name={finca.nombre} 
              location={finca.localizacion || finca.direccion || 'Ubicación no registrada'} 
              owner={finca.propietario} 
              role={rol.replace(/_/g, ' ')}
              status={finca.activo ? "ACTIVA" : "INACTIVA"}
            />
          ))
        ) : (
          <div className="col-span-full py-20 text-center bg-white rounded-3xl border-2 border-dashed flex flex-col items-center gap-6">
            <div className="bg-muted/50 p-6 rounded-full">
              <Info className="w-12 h-12 text-muted-foreground opacity-30" />
            </div>
            <div className="space-y-4">
              <p className="text-xl font-headline font-bold text-primary">No se encontraron fincas vinculadas</p>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
                Tu administrador aún no te ha asignado a una hacienda específica o tu acceso requiere una sincronización manual inicial.
              </p>
              <div className="mt-8 p-6 bg-accent/5 rounded-2xl text-xs text-left max-w-lg mx-auto border border-accent/20">
                <p className="font-black uppercase text-accent mb-2 tracking-widest">Nota para el equipo administrativo:</p>
                <p className="text-primary/70 leading-relaxed italic">
                  Si este usuario fue invitado antes del cambio de arquitectura, por favor ve a <strong>Usuarios Empresa</strong>, selecciona su perfil, haz clic en <strong>Editar</strong> y luego en <strong>Guardar y Sincronizar</strong>. Esto habilitará su vista inmediatamente.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {assignedFincas.length > 0 && (
        <div className="bg-primary/5 p-6 rounded-2xl border border-primary/10 flex items-start gap-4 shadow-sm">
          <Info className="w-6 h-6 text-primary shrink-0 mt-1" />
          <div className="space-y-2">
            <h4 className="font-bold text-primary text-xs uppercase tracking-widest">Información de Operación</h4>
            <p className="text-[11px] text-primary/70 leading-relaxed font-medium">
              Estás visualizando las haciendas bajo tu responsabilidad. Desde aquí puedes acceder al inventario de animales, registrar pesajes, eventos de salud o realizar controles reproductivos mediante la IA de GanaderíaPC.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function FincaAccessCard({ name, location, owner, role, status }: { name: string, location: string, owner: string, role: string, status: string }) {
  return (
    <Card className="border-none shadow-sm hover:shadow-xl transition-all group overflow-hidden bg-white border-b-4 border-b-transparent hover:border-b-accent flex flex-col h-full">
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <Badge className={cn(
            "text-[9px] font-black tracking-widest uppercase h-5", 
            status === 'ACTIVA' ? 'bg-secondary/10 text-secondary border-secondary/20' : 'bg-destructive/10 text-destructive border-destructive/20'
          )} variant="outline">
            {status}
          </Badge>
          <Badge className="text-[9px] font-black tracking-widest bg-primary text-white uppercase px-2 py-0.5 h-5">
            {role}
          </Badge>
        </div>
        <CardTitle className="text-2xl font-headline font-bold text-primary mt-4 group-hover:text-accent transition-colors leading-tight">
          {name}
        </CardTitle>
        <CardDescription className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground uppercase tracking-tight">
          <MapPin className="w-3.5 h-3.5 text-accent" /> {location}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-4 space-y-5 flex-1 flex flex-col justify-end">
        <div className="p-3 bg-muted/30 rounded-xl text-xs space-y-1 border border-muted">
          <p className="text-muted-foreground font-bold uppercase text-[9px] tracking-widest opacity-60">Responsable / Dueño</p>
          <p className="text-primary font-bold">{owner}</p>
        </div>
        <div className="flex gap-2">
          <Button className="flex-1 bg-primary hover:bg-secondary text-white font-bold h-11 text-xs gap-2 shadow-md" asChild>
            <Link href="/dashboard/animals">
              <Cow className="w-4 h-4" /> Ir al Hato
            </Link>
          </Button>
          <Button variant="outline" className="w-11 h-11 p-0 border-primary/20 text-primary hover:bg-primary hover:text-white transition-all shadow-sm" asChild title="Ver Dashboard de Finca">
            <Link href="/dashboard">
              <LayoutDashboard className="w-5 h-5" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
