
"use client";

import { useState, useMemo } from "react";
import { useFirestore, useCollection } from "@/firebase";
import { CategoriaAnimal, ConfiguracionCategoriaEmpresa } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Settings2, 
  Edit, 
  CheckCircle2, 
  Loader2,
  Globe,
  Building2,
  Zap,
  UserCog,
  Weight,
  CalendarClock
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { DataTableFilterBar } from "@/components/DataTableFilterBar";
import { DataTablePagination } from "@/components/DataTablePagination";
import { cn } from "@/lib/utils";

interface ReglasBiometricasTabProps {
  empresaId: string;
  isReadOnly: boolean;
}

export function ReglasBiometricasTab({ empresaId, isReadOnly }: ReglasBiometricasTabProps) {
  const db = useFirestore();
  const { toast } = useToast();
  
  const { data: globalCatsRaw, loading: loadingGlobal } = useCollection("categorias");
  const { data: configsRaw, loading: loadingConfigs } = useCollection(`empresas/${empresaId}/configuraciones_categorias`);

  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingConfig, setEditingConfig] = useState<{global: CategoriaAnimal, custom?: ConfiguracionCategoriaEmpresa} | null>(null);
  const [saving, setSaving] = useState(false);

  const mergedCategories = useMemo(() => {
    const globalCats = (globalCatsRaw as CategoriaAnimal[]) || [];
    const customConfigs = (configsRaw as ConfiguracionCategoriaEmpresa[]) || [];

    return globalCats
      .filter(gc => gc.activo)
      .map(gc => {
        const custom = customConfigs.find(c => c.categoriaGlobalId === gc.id);
        return {
          id: gc.id!,
          abreviatura: gc.abreviatura,
          nombre: gc.nombre,
          sexo: gc.sexo,
          proposito: gc.proposito,
          edadMinima: custom ? custom.edadMinimaMeses : gc.edadMinimaMeses,
          edadMaxima: custom ? custom.edadMaximaMeses : gc.edadMaximaMeses,
          pesoMinimo: custom ? custom.pesoMinimoKg : gc.pesoMinimoKg,
          pesoMaximo: custom ? custom.pesoMaximoKg : gc.pesoMaximoKg,
          activoEmpresa: custom ? custom.activoEnEmpresa : true,
          cambioAutoEdad: custom ? (custom.cambioAutomaticoEdad ?? true) : true,
          cambioAutoPeso: custom ? (custom.cambioAutomaticoPeso ?? true) : true,
          isCustomized: !!custom,
          originalGlobal: gc,
          customData: custom
        };
      })
      .filter(item => {
        return item.nombre.toLowerCase().includes(search.toLowerCase()) || 
               item.abreviatura.toLowerCase().includes(search.toLowerCase());
      });
  }, [globalCatsRaw, configsRaw, search]);

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return mergedCategories.slice(start, start + pageSize);
  }, [mergedCategories, currentPage, pageSize]);

  const handleUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingConfig || isReadOnly) return;
    
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    
    const payload: ConfiguracionCategoriaEmpresa = {
      categoriaGlobalId: editingConfig.global.id!,
      abreviatura: editingConfig.global.abreviatura,
      nombre: editingConfig.global.nombre,
      edadMinimaMeses: Number(formData.get("edadMinimaMeses")),
      edadMaximaMeses: Number(formData.get("edadMaximaMeses")),
      pesoMinimoKg: Number(formData.get("pesoMinimoKg")),
      pesoMaximoKg: Number(formData.get("pesoMaximoKg")),
      activoEnEmpresa: formData.get("activo") === "on",
      cambioAutomaticoEdad: formData.get("cambioAutomaticoEdad") === "on",
      cambioAutomaticoPeso: formData.get("cambioAutomaticoPeso") === "on",
      ultimaActualizacion: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, `empresas/${empresaId}/configuraciones_categorias`, editingConfig.global.id!), payload);
      toast({ title: "Configuración personalizada guardada" });
      setIsEditOpen(false);
    } catch (e) {
      toast({ variant: "destructive", title: "Error al guardar personalización" });
    } finally {
      setSaving(false);
    }
  };

  if (loadingGlobal || loadingConfigs) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse text-sm">Sincronizando reglas de negocio...</p>
      </div>
    );
  }

  return (
    <Card className="border-none shadow-sm overflow-hidden bg-white">
      <CardHeader className="pb-0">
        <div className="flex items-center gap-3 mb-2">
          <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 gap-1.5 h-6">
            <Globe className="w-3 h-3" /> Catálogo Global Protegido
          </Badge>
          <Badge variant="outline" className="bg-accent/5 text-accent-foreground border-accent/20 gap-1.5 h-6">
            <Building2 className="w-3 h-3" /> Personalización Tenant
          </Badge>
        </div>
        <CardTitle className="text-lg font-headline font-bold text-primary">Límites Biométricos de la Empresa</CardTitle>
        <CardDescription className="text-xs">
          Ajusta los rangos técnicos. Activa la automatización por edad o peso para permitir recategorizaciones automáticas.
        </CardDescription>
      </CardHeader>

      <DataTableFilterBar searchValue={search} onSearchChange={setSearch} onClear={() => setSearch("")} placeholder="Filtrar categorías globales..." />

      <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        {paginatedItems.map(item => (
          <Card key={item.id} className={cn("border shadow-none transition-all", item.isCustomized ? "border-accent/30 bg-accent/5" : "bg-muted/5")}>
            <CardContent className="p-5 space-y-4">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "w-10 h-10 rounded-lg flex items-center justify-center font-data font-bold text-xs",
                    item.isCustomized ? "bg-accent text-white" : "bg-primary/10 text-primary"
                  )}>
                    {item.abreviatura}
                  </div>
                  <div>
                    <p className="font-bold text-sm text-primary leading-none mb-1">{item.nombre}</p>
                    <div className="flex items-center gap-2">
                       <Badge variant="outline" className="text-[8px] font-black uppercase h-4 px-1.5">{item.sexo}</Badge>
                       <div className="flex gap-1">
                         <Badge variant="secondary" className={cn(
                           "text-[8px] font-black uppercase h-4 px-1.5 gap-1", 
                           item.cambioAutoEdad ? "bg-secondary/10 text-secondary border-secondary/20" : "bg-muted text-muted-foreground border-muted-foreground/20"
                         )}>
                           {item.cambioAutoEdad ? <CalendarClock className="w-2 h-2" /> : <UserCog className="w-2 h-2" />}
                           Edad: {item.cambioAutoEdad ? "Auto" : "Man"}
                         </Badge>
                         <Badge variant="secondary" className={cn(
                           "text-[8px] font-black uppercase h-4 px-1.5 gap-1", 
                           item.cambioAutoPeso ? "bg-secondary/10 text-secondary border-secondary/20" : "bg-muted text-muted-foreground border-muted-foreground/20"
                         )}>
                           {item.cambioAutoPeso ? <Weight className="w-2 h-2" /> : <UserCog className="w-2 h-2" />}
                           Peso: {item.cambioAutoPeso ? "Auto" : "Man"}
                         </Badge>
                       </div>
                    </div>
                  </div>
                </div>
                {!item.activoEmpresa && <Badge variant="destructive" className="text-[8px] uppercase font-black">Deshabilitada</Badge>}
              </div>

              <div className="grid grid-cols-2 gap-4 py-3 border-y border-dashed border-muted-foreground/20">
                <div className="space-y-1">
                  <p className="text-[9px] font-black uppercase text-muted-foreground">Edad (Meses)</p>
                  <p className="text-xs font-data font-bold">{item.edadMinima} - {item.edadMaxima}</p>
                </div>
                <div className="space-y-1 text-right">
                  <p className="text-[9px] font-black uppercase text-muted-foreground">Peso (Kg)</p>
                  <p className="text-xs font-data font-bold">{item.pesoMinimo} - {item.pesoMaximo}</p>
                </div>
              </div>

              <div className="flex justify-between items-center pt-1">
                <div className="text-[9px] text-muted-foreground italic flex items-center gap-1">
                  {item.isCustomized ? <Building2 className="w-3 h-3 text-accent" /> : <Globe className="w-3 h-3" />}
                  {item.isCustomized ? "Corporativa" : "Global"}
                </div>
                <Button 
                  variant={item.isCustomized ? "default" : "outline"} 
                  size="sm" 
                  className={cn("h-8 text-[10px] font-bold gap-1.5", item.isCustomized ? "bg-accent hover:bg-accent/90" : "")}
                  onClick={() => {
                    setEditingConfig({ global: item.originalGlobal, custom: item.customData });
                    setIsEditOpen(true);
                  }}
                  disabled={isReadOnly}
                >
                  <Edit className="w-3 h-3" /> Personalizar
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <DataTablePagination totalItems={mergedCategories.length} pageSize={pageSize} onPageSizeChange={setPageSize} currentPage={currentPage} onPageChange={setCurrentPage} label="categorías" />

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[500px]">
          {editingConfig && (
            <form onSubmit={handleUpdate}>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-2xl font-headline">
                  <Settings2 className="w-6 h-6 text-accent" />
                  Personalizar: {editingConfig.global.nombre}
                </DialogTitle>
                <DialogDescription>Ajusta los límites técnicos y define qué reglas de automatización aplicar.</DialogDescription>
              </DialogHeader>

              <div className="grid gap-6 py-6">
                <div className="p-5 bg-muted/30 rounded-xl space-y-4 border border-dashed border-primary/20">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-black uppercase text-primary flex items-center gap-2">
                      <CalendarClock className="w-3.5 h-3.5" /> Regla de Edad (Meses)
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase">Automatizar</span>
                      <Switch name="cambioAutomaticoEdad" defaultChecked={editingConfig.custom ? (editingConfig.custom.cambioAutomaticoEdad ?? true) : true} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5"><Label className="text-[9px] uppercase font-bold">Mínimo</Label><Input name="edadMinimaMeses" type="number" defaultValue={editingConfig.custom ? editingConfig.custom.edadMinimaMeses : editingConfig.global.edadMinimaMeses} required /></div>
                    <div className="space-y-1.5"><Label className="text-[9px] uppercase font-bold">Máximo</Label><Input name="edadMaximaMeses" type="number" defaultValue={editingConfig.custom ? editingConfig.custom.edadMaximaMeses : editingConfig.global.edadMaximaMeses} required /></div>
                  </div>
                </div>

                <div className="p-5 bg-muted/30 rounded-xl space-y-4 border border-dashed border-primary/20">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-black uppercase text-primary flex items-center gap-2">
                      <Weight className="w-3.5 h-3.5" /> Regla de Peso (Kg)
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase">Automatizar</span>
                      <Switch name="cambioAutomaticoPeso" defaultChecked={editingConfig.custom ? (editingConfig.custom.cambioAutomaticoPeso ?? true) : true} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5"><Label className="text-[9px] uppercase font-bold">Mínimo</Label><Input name="pesoMinimoKg" type="number" defaultValue={editingConfig.custom ? editingConfig.custom.pesoMinimoKg : editingConfig.global.pesoMinimoKg} required /></div>
                    <div className="space-y-1.5"><Label className="text-[9px] uppercase font-bold">Máximo</Label><Input name="pesoMaximoKg" type="number" defaultValue={editingConfig.custom ? editingConfig.custom.pesoMaximoKg : editingConfig.global.pesoMaximoKg} required /></div>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 bg-primary/5 rounded-xl border border-primary/20">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-bold text-primary">Categoría Habilitada</Label>
                    <p className="text-[10px] text-muted-foreground leading-tight">Si se desactiva, no aparecerá en los formularios de tus fincas.</p>
                  </div>
                  <Switch name="activo" defaultChecked={editingConfig.custom ? editingConfig.custom.activoEnEmpresa : true} />
                </div>
              </div>

              <DialogFooter className="gap-2 pt-4 border-t">
                <Button type="button" variant="ghost" onClick={() => setIsEditOpen(false)}>Cancelar</Button>
                <Button type="submit" className="bg-primary hover:bg-secondary font-bold px-8" disabled={saving}>
                  {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                  Guardar en Empresa
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
