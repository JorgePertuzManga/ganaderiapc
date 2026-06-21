"use client";

import { useState, useEffect } from "react";
import { useFirestore, useUser } from "@/firebase";
import { 
  History, 
  Plus, 
  ShieldAlert, 
  Loader2, 
  CalendarDays,
  Clock,
  AlertCircle
} from "lucide-react";
import { query, collection, where, getDocs } from "firebase/firestore";
import { UsuarioEmpresa } from "@/lib/types";
import { AccessDeniedState } from "@/components/AccessDeniedState";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function NovedadesPage() {
  const { user } = useUser();
  const db = useFirestore();
  
  const [empresaId, setEmpresaId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkAccess() {
      if (!user?.email || !db) {
        if (!user) setLoading(false);
        return;
      }
      try {
        const email = user.email.toLowerCase().trim();
        const q = query(collection(db, "vinculaciones"), where("email", "==", email), where("activo", "==", true));
        const snap = await getDocs(q);
        if (!snap.empty) {
          setEmpresaId((snap.docs[0].data() as UsuarioEmpresa).empresaId);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    checkAccess();
  }, [user, db]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
        <p className="text-muted-foreground font-bold uppercase text-xs">Cargando histórico de novedades...</p>
      </div>
    );
  }

  if (!empresaId) {
    return (
      <AccessDeniedState 
        title="Acceso Restringido"
        description="Debes estar vinculado a una empresa para gestionar novedades laborales y horas extras."
        userEmail={user?.email}
        icon={ShieldAlert}
        actionHref="/dashboard/admin/empresas"
        actionLabel="Ver Mis Empresas"
      />
    );
  }

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="bg-primary/10 p-4 rounded-2xl">
            <History className="w-8 h-8 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-headline font-bold text-primary">Gestión de Novedades</h1>
            <p className="text-muted-foreground">Control de horas extras, incapacidades y permisos del personal.</p>
          </div>
        </div>
        <Button className="bg-primary hover:bg-secondary font-bold gap-2">
          <Plus className="w-4 h-4" /> Registrar Novedad
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <NovedadStatCard title="Incapacidades" value="2" sub="Activas este mes" icon={<AlertCircle className="text-destructive" />} />
        <NovedadStatCard title="Horas Extras" value="45.5h" sub="Pendientes por liquidar" icon={<Clock className="text-secondary" />} />
        <NovedadStatCard title="Permisos" value="0" sub="Ninguno registrado" icon={<CalendarDays className="text-accent" />} />
      </div>

      <div className="py-20 text-center bg-white rounded-3xl border-2 border-dashed flex flex-col items-center gap-4">
        <History className="w-12 h-12 text-muted-foreground opacity-20" />
        <p className="text-muted-foreground italic">No se han registrado novedades para este periodo.</p>
      </div>
    </div>
  );
}

function NovedadStatCard({ title, value, sub, icon }: { title: string, value: string, sub: string, icon: React.ReactNode }) {
  return (
    <Card className="border-none shadow-sm">
      <CardContent className="pt-6">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">{title}</p>
            <p className="text-3xl font-data font-bold text-primary">{value}</p>
            <p className="text-[10px] font-medium text-muted-foreground">{sub}</p>
          </div>
          <div className="bg-muted/50 p-2.5 rounded-xl">{icon}</div>
        </div>
      </CardContent>
    </Card>
  );
}
