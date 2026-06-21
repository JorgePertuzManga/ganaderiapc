
"use client";

import { useState, useEffect } from "react";
import { useFirestore, useUser } from "@/firebase";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  History, 
  Plus, 
  ShieldAlert, 
  Loader2, 
  Info,
  CalendarDays,
  Clock,
  AlertCircle
} from "lucide-react";
import { query, collection, where, getDocs } from "firebase/firestore";
import { UsuarioEmpresa } from "@/lib/types";
import Link from "next/link";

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
      <div className="max-w-4xl mx-auto py-20 text-center">
        <div className="bg-white p-12 rounded-3xl border shadow-sm space-y-6">
          <div className="bg-destructive/10 w-20 h-20 rounded-full flex items-center justify-center mx-auto">
            <ShieldAlert className="w-10 h-10 text-destructive" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-headline font-bold text-primary">Acceso Restringido</h2>
            <p className="text-muted-foreground">Debes estar vinculado a una empresa para gestionar novedades laborales.</p>
          </div>
          <Button asChild variant="outline">
            <Link href="/dashboard/admin/empresas">Ver Mis Empresas</Link>
          </Button>
        </div>
      </div>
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

      <Card className="border-none shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-headline">Histórico Reciente</CardTitle>
          <CardDescription>Seguimiento cronológico de incidencias laborales.</CardDescription>
        </CardHeader>
        <CardContent className="h-64 flex flex-col items-center justify-center text-muted-foreground bg-muted/5 rounded-xl border border-dashed mx-6 mb-6">
          <Info className="w-12 h-12 mb-4 opacity-20" />
          <p className="font-medium italic">No se han registrado novedades para este periodo.</p>
        </CardContent>
      </Card>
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
