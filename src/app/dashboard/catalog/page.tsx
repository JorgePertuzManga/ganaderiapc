
"use client";

import { useUser, useDoc } from "@/firebase";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  Library, 
  Tags, 
  Palette, 
  Stethoscope, 
  Dna,
  ChevronRight,
  ShieldAlert,
  Info
} from "lucide-react";
import Link from "next/link";
import { AccessDeniedState } from "@/components/AccessDeniedState";

export default function CatalogDashboard() {
  const { user } = useUser();
  const { data: profile, loading: loadingProfile } = useDoc(user ? `users/${user.uid}` : null);

  const isGlobalAdmin = profile?.role === 'Administrator';

  if (!loadingProfile && !isGlobalAdmin) {
    return (
      <AccessDeniedState 
        title="Acceso Restringido al Catálogo"
        description="Esta sección está reservada exclusivamente para el Administrador Global del sistema para garantizar la integridad de los parámetros maestros."
        userEmail={user?.email}
        icon={ShieldAlert}
      />
    );
  }

  const catalogItems = [
    {
      title: "Categorías Animales",
      description: "Define las etapas de vida, sexos y propósitos productivos (Terneras, Vacas, etc.)",
      icon: <Tags className="w-8 h-8 text-primary" />,
      href: "/dashboard/catalog/categories",
      color: "bg-primary/10"
    },
    {
      title: "Razas y Genética",
      description: "Administra el listado de razas puras y cruces permitidos en el sistema.",
      icon: <Dna className="w-8 h-8 text-accent" />,
      href: "/dashboard/catalog/breeds",
      color: "bg-accent/10"
    },
    {
      title: "Colores y Pelajes",
      description: "Listado maestro de descripciones físicas para la identificación visual.",
      icon: <Palette className="w-8 h-8 text-secondary" />,
      href: "/dashboard/catalog/colors",
      color: "bg-secondary/10"
    },
    {
      title: "Diagnósticos",
      description: "Catálogo de enfermedades y estados clínicos para el historial de salud.",
      icon: <Stethoscope className="w-8 h-8 text-destructive" />,
      href: "/dashboard/catalog/diagnostics",
      color: "bg-destructive/10"
    }
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in-up">
      <div className="flex items-center gap-4">
        <div className="bg-primary/10 p-4 rounded-2xl">
          <Library className="w-8 h-8 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Catálogo Maestro</h1>
          <p className="text-muted-foreground">Configuración global de parámetros para la estandarización del hato.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {catalogItems.map((item) => (
          <Link key={item.title} href={item.href}>
            <Card className="border-none shadow-sm hover:shadow-xl transition-all group overflow-hidden bg-white cursor-pointer h-full">
              <CardContent className="p-8 flex items-center gap-6">
                <div className={`${item.color} p-5 rounded-2xl group-hover:scale-110 transition-transform`}>
                  {item.icon}
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xl font-headline font-bold text-primary group-hover:text-accent transition-colors">
                      {item.title}
                    </CardTitle>
                    <ChevronRight className="w-5 h-5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-all translate-x-[-10px] group-hover:translate-x-0" />
                  </div>
                  <CardDescription className="text-sm font-medium leading-relaxed">
                    {item.description}
                  </CardDescription>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="bg-accent/5 p-6 rounded-3xl border border-accent/20 flex items-start gap-4">
        <Info className="w-6 h-6 text-accent shrink-0 mt-1" />
        <div className="space-y-2">
          <h4 className="font-black text-xs uppercase tracking-widest text-primary">Impacto Global</h4>
          <p className="text-[11px] text-primary/70 leading-relaxed font-medium">
            Los cambios realizados en estos catálogos afectarán a **todas las empresas vinculadas** al sistema GanaderíaPC. Asegúrate de que los nombres y abreviaturas sigan los estándares veterinarios y productivos de la región.
          </p>
        </div>
      </div>
    </div>
  );
}
