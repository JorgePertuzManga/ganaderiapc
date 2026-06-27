"use client";

import { useDoc, useCollection, useFirestore, useUser } from "@/firebase";
import { useParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { 
  Loader2, 
  Map, 
  Users2, 
  Shield, 
  ArrowLeft,
  Activity,
  Tags as TagIcon,
  Stamp
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Empresa } from "@/lib/types";

// Componentes Fragmentados
import { EmpresaInfoSidebar } from "./components/empresa-info-sidebar";
import { FincasTab } from "./components/fincas-tab";
import { TercerosTab } from "./components/terceros-tab";
import { UsuariosTab } from "./components/usuarios-tab";
import { ReglasBiometricasTab } from "./components/reglas-biometricas-tab";
import { MarquillasTab } from "./components/marquillas-tab";

export default function EmpresaDetailPage() {
  const { empresaId } = useParams();
  const { user: currentUser } = useUser();
  const { data: userProfile } = useDoc(currentUser ? `users/${user.uid}` : null);
  
  const isGlobalAdmin = userProfile?.role === 'Administrator';

  const { data: empresa, loading: loadingEmpresa } = useDoc(`empresas/${empresaId}`);
  const { data: fincasRaw, loading: loadingFincas } = useCollection(`empresas/${empresaId}/fincas`);
  const { data: tercerosRaw, loading: loadingTerceros } = useCollection(`empresas/${empresaId}/terceros`);
  const { data: usuariosRaw, loading: loadingUsuarios } = useCollection(`empresas/${empresaId}/usuarios`);
  const { data: animalesRaw } = useCollection(`empresas/${empresaId}/animales`);

  if (loadingEmpresa) return <div className="flex flex-col items-center justify-center h-64 gap-4"><Loader2 className="w-8 h-8 animate-spin" /><p>Cargando empresa...</p></div>;
  if (!empresa) return <div className="p-12 text-center">Empresa no encontrada.</div>;

  const e = empresa as Empresa;
  const isReadOnly = e.estado !== 'ACTIVO';

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild className="rounded-full bg-white shadow-sm">
          <Link href="/dashboard/admin/empresas"><ArrowLeft className="w-5 h-5" /></Link>
        </Button>
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">{e.razonSocial}</h1>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="font-bold text-[10px] uppercase">NIT: {e.nit}</Badge>
            <Badge className={cn("font-black uppercase text-[10px]", e.estado === 'ACTIVO' ? 'bg-secondary/10 text-secondary border-secondary/20' : 'bg-destructive/10 text-destructive border-destructive/20')} variant="outline">{e.estado}</Badge>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-1">
          <EmpresaInfoSidebar 
            empresa={e} 
            fincasCount={fincasRaw.length} 
            usuariosCount={usuariosRaw.filter((u: any) => !u.eliminado).length}
            animalesCount={animalesRaw.length}
            isReadOnly={isReadOnly} 
          />
        </div>

        <div className="lg:col-span-3">
          <Tabs defaultValue="fincas" className="w-full">
            <TabsList className="flex flex-wrap w-full justify-start bg-transparent md:border-b rounded-none h-auto p-0 gap-2 md:gap-6 mb-6">
              <TabsTrigger value="fincas" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-accent rounded-none shadow-none font-bold text-muted-foreground data-[state=active]:text-primary px-4 py-3 transition-all">
                <Map className="w-4 h-4 mr-2" /> Fincas ({fincasRaw.length})
              </TabsTrigger>
              <TabsTrigger value="biometrics" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-accent rounded-none shadow-none font-bold text-muted-foreground data-[state=active]:text-primary px-4 py-3 transition-all">
                <Activity className="w-4 h-4 mr-2" /> Reglas Biométricas
              </TabsTrigger>
              <TabsTrigger value="marquillas" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-accent rounded-none shadow-none font-bold text-muted-foreground data-[state=active]:text-primary px-4 py-3 transition-all">
                <Stamp className="w-4 h-4 mr-2" /> Marquillas
              </TabsTrigger>
              <TabsTrigger value="terceros" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-accent rounded-none shadow-none font-bold text-muted-foreground data-[state=active]:text-primary px-4 py-3 transition-all">
                <Users2 className="w-4 h-4 mr-2" /> Terceros ({tercerosRaw.length})
              </TabsTrigger>
              <TabsTrigger value="usuarios" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-accent rounded-none shadow-none font-bold text-muted-foreground data-[state=active]:text-primary px-4 py-3 transition-all">
                <Shield className="w-4 h-4 mr-2" /> Usuarios Empresa ({usuariosRaw.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="fincas" className="pt-0">
              <FincasTab empresaId={empresaId as string} fincas={fincasRaw as any} isReadOnly={isReadOnly} maxFincas={e.maxFincas} />
            </TabsContent>

            <TabsContent value="biometrics" className="pt-0">
              <ReglasBiometricasTab empresaId={empresaId as string} isReadOnly={isReadOnly} />
            </TabsContent>

            <TabsContent value="marquillas" className="pt-0">
              <MarquillasTab empresaId={empresaId as string} isReadOnly={isReadOnly} terceros={tercerosRaw as any} />
            </TabsContent>

            <TabsContent value="terceros" className="pt-0">
              <TercerosTab empresaId={empresaId as string} terceros={tercerosRaw as any} isReadOnly={isReadOnly} />
            </TabsContent>

            <TabsContent value="usuarios" className="pt-0">
              <UsuariosTab 
                empresaId={empresaId as string} 
                usuarios={usuariosRaw as any} 
                fincas={fincasRaw as any} 
                terceros={tercerosRaw as any} 
                isReadOnly={isReadOnly} 
                isGlobalAdmin={isGlobalAdmin}
                maxUsuarios={e.maxUsuarios} 
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}