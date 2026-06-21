'use client';

import { LucideIcon, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface AccessDeniedStateProps {
  title: string;
  description: string;
  userEmail?: string | null;
  icon?: LucideIcon;
  actionHref?: string;
  actionLabel?: string;
  footerTitle?: string;
  footerDescription?: string;
}

/**
 * Componente unificado para estados de acceso denegado o falta de vinculación.
 * Basado en el diseño más funcional y estético de GanaderíaPC.
 */
export function AccessDeniedState({
  title,
  description,
  userEmail,
  icon: Icon = Info,
  actionHref,
  actionLabel,
  footerTitle = "¿QUÉ HACER AHORA?",
  footerDescription
}: AccessDeniedStateProps) {
  const defaultFooterDescription = userEmail 
    ? `Contacta al administrador principal de GanaderíaPC y bríndale tu correo electrónico: ${userEmail}. Una vez que te vinculen correctamente, podrás ver aquí tu información.`
    : "Contacta al administrador principal para que asigne tu perfil a una empresa o hacienda.";

  return (
    <div className="py-20 text-center bg-white rounded-3xl border-2 border-dashed flex flex-col items-center gap-6 animate-fade-in-up">
      <div className="bg-muted/50 p-6 rounded-full">
        <Icon className="w-12 h-12 text-muted-foreground opacity-30" />
      </div>
      <div className="space-y-4 max-w-lg mx-auto">
        <h2 className="text-2xl font-headline font-bold text-primary">{title}</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {description}
        </p>
        
        <div className="mt-8 p-6 bg-accent/5 rounded-2xl text-xs text-left border border-accent/20">
          <p className="font-black uppercase text-accent mb-2 tracking-widest">{footerTitle}</p>
          <p className="text-primary/70 leading-relaxed">
            {footerDescription || defaultFooterDescription}
          </p>
        </div>

        {actionHref && actionLabel && (
          <div className="pt-4">
            <Button asChild variant="outline" className="rounded-xl font-bold border-primary/20 text-primary hover:bg-primary hover:text-white transition-all">
              <Link href={actionHref}>{actionLabel}</Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
