
"use client";

import { useState, useEffect } from "react";
import { useDoc, useFirestore, useUser } from "@/firebase";
import { GlobalConfig } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { 
  Settings2, 
  Loader2, 
  Save, 
  ShieldCheck, 
  DollarSign, 
  Percent, 
  AlertCircle 
} from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";

export default function GlobalAdminPage() {
  const db = useFirestore();
  const { toast } = useToast();
  const { user } = useUser();
  const { data: profile } = useDoc(user ? `users/${user.uid}` : null);
  const { data: config, loading } = useDoc("configuracion/global");
  
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<GlobalConfig>({
    smmlv: 1300000,
    auxTransporte: 162000,
    pctSalud: 4,
    pctPension: 4,
    limiteAuxilio: 2,
    ultimaActualizacion: ""
  });

  useEffect(() => {
    if (config) {
      setFormData(config as GlobalConfig);
    }
  }, [config]);

  const isGlobalAdmin = profile?.role === 'Administrator';

  if (!isGlobalAdmin) {
    return (
      <div className="p-8">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Acceso Denegado</AlertTitle>
          <AlertDescription>No tienes permisos para acceder a la configuración global del sistema.</AlertDescription>
        </Alert>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await setDoc(doc(db, "configuracion", "global"), {
        ...formData,
        ultimaActualizacion: serverTimestamp()
      });
      toast({ title: "Configuración global actualizada" });
    } catch (error) {
      toast({ variant: "destructive", title: "Error al guardar", description: "No se pudo actualizar la configuración." });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p>Cargando parámetros globales...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in-up">
      <div className="flex items-center gap-4">
        <div className="bg-primary/10 p-4 rounded-2xl">
          <Settings2 className="w-8 h-8 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Gestión Global</h1>
          <p className="text-muted-foreground">Configuración de parámetros legales para todo el sistema GanaderíaPC.</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card className="border-none shadow-sm md:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-accent" /> Salarios y Subsidios
            </CardTitle>
            <CardDescription>Valores base para el cálculo de nómina.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>Salario Mínimo (SMMLV)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                <Input 
                  type="number" 
                  className="pl-7"
                  value={formData.smmlv} 
                  onChange={e => setFormData({...formData, smmlv: Number(e.target.value)})} 
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Auxilio de Transporte (Mes)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                <Input 
                  type="number" 
                  className="pl-7"
                  value={formData.auxTransporte} 
                  onChange={e => setFormData({...formData, auxTransporte: Number(e.target.value)})} 
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Tope para Auxilio (Nº de SMMLV)</Label>
              <Input 
                type="number" 
                step="0.1"
                value={formData.limiteAuxilio} 
                onChange={e => setFormData({...formData, limiteAuxilio: Number(e.target.value)})} 
                required
              />
              <p className="text-[10px] text-muted-foreground italic">Actualmente: {formData.limiteAuxilio} SMMLV (${(formData.limiteAuxilio * formData.smmlv).toLocaleString()})</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm md:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Percent className="w-5 h-5 text-accent" /> Deducciones de Ley
            </CardTitle>
            <CardDescription>Porcentajes de descuento al empleado.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>Aporte a Salud (%)</Label>
              <div className="relative">
                <Input 
                  type="number" 
                  step="0.01"
                  className="pr-7"
                  value={formData.pctSalud} 
                  onChange={e => setFormData({...formData, pctSalud: Number(e.target.value)})} 
                  required
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">%</span>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Aporte a Pensión (%)</Label>
              <div className="relative">
                <Input 
                  type="number" 
                  step="0.01"
                  className="pr-7"
                  value={formData.pctPension} 
                  onChange={e => setFormData({...formData, pctPension: Number(e.target.value)})} 
                  required
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="md:col-span-2 flex justify-end gap-4">
          <div className="flex-1">
            <Alert className="bg-secondary/5 border-secondary/20">
              <ShieldCheck className="h-4 w-4 text-secondary" />
              <AlertTitle className="text-xs font-bold text-secondary uppercase">Seguridad</AlertTitle>
              <AlertDescription className="text-[10px]">
                Cualquier cambio aquí afectará inmediatamente el cálculo de nuevas nóminas en todas las empresas del sistema.
              </AlertDescription>
            </Alert>
          </div>
          <Button type="submit" disabled={saving} className="bg-primary hover:bg-secondary font-bold h-12 px-12">
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Guardar Parámetros de Sistema
          </Button>
        </div>
      </form>
    </div>
  );
}
