
"use client";

import { useState, useEffect } from "react";
import { useFirestore, useUser } from "@/firebase";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  FileText, 
  Download, 
  ShieldAlert, 
  Loader2, 
  BarChart3,
  TrendingUp,
  Files
} from "lucide-react";
import { query, collection, where, getDocs } from "firebase/firestore";
import { UsuarioEmpresa } from "@/lib/types";
import Link from "next/link";

export default function PayrollReportsPage() {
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
        <p className="text-muted-foreground font-bold uppercase text-xs">Generando centro de reportes...</p>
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
            <h2 className="text-2xl font-headline font-bold text-primary">Acceso Denegado</h2>
            <p className="text-muted-foreground">Se requiere una empresa vinculada para acceder a los reportes financieros.</p>
          </div>
          <Button asChild variant="outline">
            <Link href="/dashboard/admin/empresas">Mis Empresas</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in-up">
      <div className="flex items-center gap-4">
        <div className="bg-primary/10 p-4 rounded-2xl">
          <FileText className="w-8 h-8 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Centro de Reportes Laborales</h1>
          <p className="text-muted-foreground">Exportación de datos para contabilidad y cumplimiento de ley.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <ReportCard 
          title="Certificados de Pago" 
          description="Genera colillas individuales firmadas para los colaboradores."
          icon={<Files className="w-6 h-6 text-accent" />}
        />
        <ReportCard 
          title="Consolidado de Costos" 
          description="Resumen de gastos por finca, incluyendo carga prestacional."
          icon={<BarChart3 className="w-6 h-6 text-secondary" />}
        />
        <ReportCard 
          title="Proyección de Primas" 
          description="Estimado de pagos legales para final de semestre."
          icon={<TrendingUp className="w-6 h-6 text-primary" />}
        />
      </div>

      <div className="bg-primary/5 p-8 rounded-3xl border border-primary/10 text-center space-y-4">
        <p className="text-sm font-bold text-primary uppercase tracking-widest">¿Necesitas un reporte personalizado?</p>
        <p className="text-xs text-muted-foreground max-w-sm mx-auto">Nuestro equipo de ingeniería puede habilitar vistas específicas según tus requerimientos contables.</p>
        <Button variant="link" className="text-accent font-bold">Contactar Soporte</Button>
      </div>
    </div>
  );
}

function ReportCard({ title, description, icon }: { title: string, description: string, icon: React.ReactNode }) {
  return (
    <Card className="border-none shadow-sm hover:shadow-md transition-all group overflow-hidden bg-white">
      <CardHeader className="pb-4">
        <div className="bg-muted/50 w-12 h-12 rounded-xl flex items-center justify-center mb-4 group-hover:bg-primary/5 transition-colors">
          {icon}
        </div>
        <CardTitle className="text-xl font-headline font-bold text-primary">{title}</CardTitle>
        <CardDescription className="text-xs font-medium leading-relaxed">{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button className="w-full bg-primary hover:bg-secondary font-bold text-xs gap-2 h-10 shadow-sm">
          <Download className="w-3.5 h-3.5" /> Descargar Excel
        </Button>
      </CardContent>
    </Card>
  );
}
