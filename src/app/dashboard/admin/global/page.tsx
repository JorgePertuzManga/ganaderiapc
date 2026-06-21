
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
  AlertCircle,
  Briefcase,
  Activity,
  UserCheck
} from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const DEFAULT_CONFIG: GlobalConfig = {
  smmlv: 1300000,
  auxTransporte: 162000,
  pctSaludEmpleado: 4,
  pctPensionEmpleado: 4,
  pctSaludPatron: 8.5,
  pctPensionPatron: 12,
  pctARL: 0.522,
  pctSena: 2,
  pctICBF: 3,
  pctCajaCompensacion: 4,
  pctPrima: 8.33,
  pctCesantias: 8.33,
  pctInteresesCesantias: 1,
  pctVacaciones: 4.17,
  limiteAuxilio: 2,
  ultimaActualizacion: ""
};

export default function GlobalAdminPage() {
  const db = useFirestore();
  const { toast } = useToast();
  const { user } = useUser();
  const { data: profile } = useDoc(user ? `users/${user.uid}` : null);
  const { data: config, loading } = useDoc("configuracion/global");
  
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<GlobalConfig>(DEFAULT_CONFIG);

  useEffect(() => {
    if (config) {
      setFormData(prev => ({
        ...prev,
        ...(config as GlobalConfig)
      }));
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

  const updateField = (field: keyof GlobalConfig, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p>Cargando parámetros legales...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in-up">
      <div className="flex items-center gap-4">
        <div className="bg-primary/10 p-4 rounded-2xl">
          <Settings2 className="w-8 h-8 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Parámetros de Nómina</h1>
          <p className="text-muted-foreground">Configuración legal de salarios, prestaciones y seguridad social para Colombia.</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        <Tabs defaultValue="base" className="w-full">
          <TabsList className="bg-muted/50 p-1 mb-6">
            <TabsTrigger value="base" className="font-bold">Base y Auxilios</TabsTrigger>
            <TabsTrigger value="seguridad" className="font-bold">Seguridad Social</TabsTrigger>
            <TabsTrigger value="prestaciones" className="font-bold">Prestaciones y Parafiscales</TabsTrigger>
          </TabsList>

          <TabsContent value="base">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2"><DollarSign className="w-5 h-5 text-accent" /> Salario Base</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Salario Mínimo Mensual (SMMLV)</Label>
                    <div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                    <Input 
                      type="number" 
                      className="pl-7" 
                      value={formData.smmlv ?? 0} 
                      onChange={e => updateField('smmlv', Number(e.target.value))} 
                      required 
                    /></div>
                  </div>
                  <div className="space-y-2">
                    <Label>Auxilio de Transporte Mensual</Label>
                    <div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                    <Input 
                      type="number" 
                      className="pl-7" 
                      value={formData.auxTransporte ?? 0} 
                      onChange={e => updateField('auxTransporte', Number(e.target.value))} 
                      required 
                    /></div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2"><UserCheck className="w-5 h-5 text-accent" /> Reglas de Aplicación</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Límite Auxilio Transporte (SMMLV)</Label>
                    <Input 
                      type="number" 
                      step="0.1" 
                      value={formData.limiteAuxilio ?? 0} 
                      onChange={e => updateField('limiteAuxilio', Number(e.target.value))} 
                      required 
                    />
                    <p className="text-[10px] text-muted-foreground italic">Empleados con sueldo ≤ {formData.limiteAuxilio} SMMLV (${((formData.limiteAuxilio ?? 0) * (formData.smmlv ?? 0)).toLocaleString()}) reciben auxilio.</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="seguridad">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="border-none shadow-sm">
                <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Percent className="w-5 h-5 text-accent" /> Aportes Empleado</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Salud (%)</Label>
                    <Input 
                      type="number" 
                      step="0.01" 
                      value={formData.pctSaludEmpleado ?? 0} 
                      onChange={e => updateField('pctSaludEmpleado', Number(e.target.value))} 
                      required 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Pensión (%)</Label>
                    <Input 
                      type="number" 
                      step="0.01" 
                      value={formData.pctPensionEmpleado ?? 0} 
                      onChange={e => updateField('pctPensionEmpleado', Number(e.target.value))} 
                      required 
                    />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-none shadow-sm">
                <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Activity className="w-5 h-5 text-accent" /> Carga Patrón</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Pensión Patrón (%)</Label>
                      <Input 
                        type="number" 
                        step="0.01" 
                        value={formData.pctPensionPatron ?? 0} 
                        onChange={e => updateField('pctPensionPatron', Number(e.target.value))} 
                        required 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Salud Patrón (%)</Label>
                      <Input 
                        type="number" 
                        step="0.01" 
                        value={formData.pctSaludPatron ?? 0} 
                        onChange={e => updateField('pctSaludPatron', Number(e.target.value))} 
                        required 
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>ARL (%) - Nivel I Mínimo</Label>
                    <Input 
                      type="number" 
                      step="0.001" 
                      value={formData.pctARL ?? 0} 
                      onChange={e => updateField('pctARL', Number(e.target.value))} 
                      required 
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="prestaciones">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="border-none shadow-sm">
                <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Briefcase className="w-5 h-5 text-accent" /> Prestaciones Sociales</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-2 gap-4">
                  <div className="space-y-2"><Label>Primas (%)</Label><Input type="number" step="0.01" value={formData.pctPrima ?? 0} onChange={e => updateField('pctPrima', Number(e.target.value))} required /></div>
                  <div className="space-y-2"><Label>Cesantías (%)</Label><Input type="number" step="0.01" value={formData.pctCesantias ?? 0} onChange={e => updateField('pctCesantias', Number(e.target.value))} required /></div>
                  <div className="space-y-2"><Label>Intereses Ces. (%)</Label><Input type="number" step="0.01" value={formData.pctInteresesCesantias ?? 0} onChange={e => updateField('pctInteresesCesantias', Number(e.target.value))} required /></div>
                  <div className="space-y-2"><Label>Vacaciones (%)</Label><Input type="number" step="0.01" value={formData.pctVacaciones ?? 0} onChange={e => updateField('pctVacaciones', Number(e.target.value))} required /></div>
                </CardContent>
              </Card>

              <Card className="border-none shadow-sm">
                <CardHeader><CardTitle className="text-lg flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-accent" /> Parafiscales</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-2"><Label className="text-[10px]">CCF (%)</Label><Input type="number" step="0.01" value={formData.pctCajaCompensacion ?? 0} onChange={e => updateField('pctCajaCompensacion', Number(e.target.value))} required /></div>
                    <div className="space-y-2"><Label className="text-[10px]">SENA (%)</Label><Input type="number" step="0.01" value={formData.pctSena ?? 0} onChange={e => updateField('pctSena', Number(e.target.value))} required /></div>
                    <div className="space-y-2"><Label className="text-[10px]">ICBF (%)</Label><Input type="number" step="0.01" value={formData.pctICBF ?? 0} onChange={e => updateField('pctICBF', Number(e.target.value))} required /></div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        <div className="flex justify-end pt-4 border-t">
          <Button type="submit" disabled={saving} className="bg-primary hover:bg-secondary font-bold h-12 px-12">
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Guardar Configuración Global
          </Button>
        </div>
      </form>
    </div>
  );
}
