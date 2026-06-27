"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useFirestore, useCollection, useUser, useDoc } from "@/firebase";
import { 
  Animal, 
  Finca, 
  Tercero, 
  Potrero, 
  Lote, 
  Grupo, 
  Marquilla, 
  Color, 
  CategoriaAnimal, 
  ConfiguracionCategoriaEmpresa,
  UsuarioEmpresa,
  TipoOferta,
  AnimalOfertado,
  CategoriaColor
} from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Dog as Cow, 
  Loader2, 
  Calendar, 
  MapPin, 
  User, 
  Layers, 
  History,
  Activity,
  CheckCircle2,
  TrendingUp,
  Stamp,
  Camera,
  ShoppingBag,
  Store,
  UploadCloud,
  X,
  ArrowLeft,
  Save,
  Palette,
  Plus,
  Trash2
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { collection, doc, updateDoc, serverTimestamp, Timestamp, increment, query, where, getDocs, limit, setDoc, deleteDoc, addDoc } from "firebase/firestore";
import { cn } from "@/lib/utils";
import { format, differenceInYears, differenceInMonths, differenceInDays, parseISO } from "date-fns";
import Image from "next/image";
import { compressImage } from "@/lib/image-compression";
import { uploadAnimalPhoto } from "@/app/actions/animal-actions";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";

const COLOR_CATEGORIES: CategoriaColor[] = ['CLARO', 'OSCURO', 'ROJIZO', 'AMARILLO', 'VERDE', 'AZUL', 'MARRON', 'GRIS', 'OTRO'];

export default function EditAnimalPage() {
  const router = useRouter();
  const { animalId } = useParams();
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  
  const [empresaId, setEmpresaId] = useState<string | null>(null);
  const [loadingContext, setLoadingContext] = useState(true);
  const [saving, setSaving] = useState(false);

  // Estados para creación rápida de color
  const [isCreateColorOpen, setIsCreateColorOpen] = useState(false);
  const [newColorHex, setNewColorHex] = useState("#FFFFFF");
  const [savingColor, setSavingColor] = useState(false);

  const { data: profile } = useDoc(user ? `users/${user.uid}` : null);
  const isGlobalAdmin = profile?.role === 'Administrator';
  const isBusinessman = profile?.role === 'Businessman';
  const isOperator = profile?.role === 'Rancher' || profile?.role === 'Employee';

  useEffect(() => {
    async function findContext() {
      if (!user?.email || !db || !profile) {
        if (!user || (user && profile === null)) setLoadingContext(false);
        return;
      }
      try {
        const email = user.email.toLowerCase().trim();
        const q = query(collection(db, "vinculaciones"), where("email", "==", email), where("activo", "==", true));
        const snap = await getDocs(q);
        
        if (!snap.empty) {
          const vinculacion = snap.docs[0].data() as UsuarioEmpresa;
          setEmpresaId(vinculacion.empresaId);
        } else if (isGlobalAdmin) {
          const companiesSnap = await getDocs(query(collection(db, "empresas"), limit(1)));
          if (!companiesSnap.empty) {
            setEmpresaId(companiesSnap.docs[0].id);
          }
        }
      } catch (e) { 
        console.error("Error contextual:", e); 
      } finally { 
        setLoadingContext(false); 
      }
    }
    findContext();
  }, [user, db, profile, isGlobalAdmin]);

  // Carga del animal a editar
  const { data: animalData, loading: loadingAnimal } = useDoc(empresaId && animalId ? `empresas/${empresaId}/animales/${animalId}` : null);
  const animal = animalData as Animal;

  const { data: fincasRaw } = useCollection(empresaId ? `empresas/${empresaId}/fincas` : null);
  const { data: tercerosRaw } = useCollection(empresaId ? `empresas/${empresaId}/terceros` : null);
  const { data: marquillasRaw } = useCollection(empresaId ? `empresas/${empresaId}/marquillas` : null);
  const { data: coloresRaw } = useCollection("colores");
  const { data: globalCatsRaw } = useCollection("categorias");
  const { data: customCatsRaw } = useCollection(empresaId ? `empresas/${empresaId}/configuraciones_categorias` : null);

  const fincas = (fincasRaw as Finca[]) || [];
  const terceros = (tercerosRaw as Tercero[]) || [];
  const marquillas = (marquillasRaw as Marquilla[]) || [];
  const colores = (coloresRaw as Color[]) || [];

  const [formData, setFormData] = useState<any>(null);
  const [initialLocations, setInitialLocations] = useState<any>(null);
  const [existingPhotos, setExistingPhotos] = useState<string[]>([]);
  const [tempPhotos, setTempPhotos] = useState<{file: File, preview: string}[]>([]);

  useEffect(() => {
    if (animal) {
      const birthDate = animal.fechaNacimiento instanceof Timestamp 
        ? format(animal.fechaNacimiento.toDate(), "yyyy-MM-dd")
        : typeof animal.fechaNacimiento === 'string' ? animal.fechaNacimiento.split('T')[0] : "";
      
      const entryDate = animal.fechaEntrada instanceof Timestamp 
        ? format(animal.fechaEntrada.toDate(), "yyyy-MM-dd")
        : typeof animal.fechaEntrada === 'string' ? animal.fechaEntrada.split('T')[0] : "";

      const state = {
        fincaId: animal.fincaId,
        numeroIdentificacion: animal.numeroIdentificacion || "",
        nombre: animal.nombre || "",
        fechaNacimiento: birthDate,
        sexo: animal.sexo,
        esReproductor: animal.esReproductor || false,
        categoriaId: animal.categoriaId,
        colorId: animal.colorId,
        hierroId: animal.hierroId || "",
        fechaEntrada: entryDate,
        criadorId: animal.criadorId || "",
        propietarioId: animal.propietarioId,
        potreroId: animal.potreroId || "",
        loteId: animal.loteId || "",
        grupoId: animal.grupoId || "",
        padreId: animal.padreId || "",
        madreId: animal.madreId || "",
        observaciones: animal.observaciones || "",
        enOferta: animal.enOferta || false,
        tipoOferta: animal.tipoOferta || "VENTA",
      };

      setFormData(state);
      setInitialLocations({
        potreroId: animal.potreroId,
        loteId: animal.loteId,
        grupoId: animal.grupoId
      });
      setExistingPhotos(animal.fotos || []);
    }
  }, [animal]);

  const availableCategories = useMemo(() => {
    if (!formData) return [];
    const globalCats = (globalCatsRaw as CategoriaAnimal[]) || [];
    const customConfigs = (customCatsRaw as ConfiguracionCategoriaEmpresa[]) || [];

    return globalCats
      .filter(gc => {
        const sexMatch = gc.sexo === formData.sexo || gc.sexo === 'AMBOS';
        if (!sexMatch) return false;
        const config = customConfigs.find(c => c.categoriaGlobalId === gc.id);
        if (config) return config.activoEnEmpresa;
        return gc.activo;
      })
      .sort((a, b) => (a.orden || 0) - (b.orden || 0));
  }, [globalCatsRaw, customCatsRaw, formData?.sexo]);

  const ageInfo = useMemo(() => {
    if (!formData?.fechaNacimiento) return "---";
    try {
      const birth = parseISO(formData.fechaNacimiento);
      const now = new Date();
      const years = differenceInYears(now, birth);
      const months = differenceInMonths(now, birth) % 12;
      const days = differenceInDays(now, birth) % 30;
      return `${years}a, ${months}m, ${days}d`;
    } catch (e) {
      return "---";
    }
  }, [formData?.fechaNacimiento]);

  const { data: potrerosRaw } = useCollection(formData?.fincaId && empresaId ? `empresas/${empresaId}/fincas/${formData.fincaId}/potreros` : null);
  const { data: lotesRaw } = useCollection(formData?.fincaId && empresaId ? `empresas/${empresaId}/fincas/${formData.fincaId}/lotes` : null);
  const { data: gruposRaw } = useCollection(formData?.fincaId && empresaId ? `empresas/${empresaId}/fincas/${formData.fincaId}/grupos` : null);

  const potreros = (potrerosRaw as Potrero[])?.filter(p => p.activo) || [];
  const lotes = (lotesRaw as Lote[])?.filter(l => l.activo) || [];
  const grupos = (gruposRaw as Grupo[])?.filter(g => g.activo) || [];

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (existingPhotos.length + tempPhotos.length + files.length > 3) {
      toast({ variant: "destructive", title: "Límite excedido", description: "Solo puedes tener hasta 3 fotos." });
      return;
    }
    const newPhotos = files.map(file => ({ file, preview: URL.createObjectURL(file) }));
    setTempPhotos(prev => [...prev, ...newPhotos]);
  };

  const removeExistingPhoto = (index: number) => {
    setExistingPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const removeTempPhoto = (index: number) => {
    setTempPhotos(prev => {
      const updated = [...prev];
      URL.revokeObjectURL(updated[index].preview);
      updated.splice(index, 1);
      return updated;
    });
  };

  const checkUniqueness = async (empId: string, numero: string, nombre: string, currentId: string) => {
    const normalizedNumero = numero.trim() || null;
    const normalizedNombre = nombre.trim() || null;
    
    if (!normalizedNumero && !normalizedNombre) return true;

    const q = query(
      collection(db, `empresas/${empId}/animales`),
      where("numeroIdentificacion", "==", normalizedNumero),
      where("nombre", "==", normalizedNombre)
    );
    
    const snap = await getDocs(q);
    return snap.docs.every(doc => doc.id === currentId);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empresaId || !animalId || !formData.fincaId) return;

    setSaving(true);

    try {
      // 1. Validar unicidad compuesta (Número + Nombre)
      const isUnique = await checkUniqueness(empresaId, formData.numeroIdentificacion, formData.nombre, animalId as string);
      if (!isUnique) {
        toast({ 
          variant: "destructive", 
          title: "Conflicto de Identidad", 
          description: "Ya existe otro animal con este número y nombre en la empresa." 
        });
        setSaving(false);
        return;
      }

      const photoUrls = [...existingPhotos];
      if (tempPhotos.length > 0) {
        for (let i = 0; i < tempPhotos.length; i++) {
          const compressedBase64 = await compressImage(tempPhotos[i].file);
          const uploadResult = await uploadAnimalPhoto(compressedBase64, empresaId, animal.consecutivo, existingPhotos.length + i);
          if (uploadResult.success && uploadResult.url) photoUrls.push(uploadResult.url);
        }
      }

      const selectedFinca = fincas.find(f => f.id === formData.fincaId);
      const selectedCat = availableCategories.find(c => c.id === formData.categoriaId);
      const selectedColor = colores.find(c => c.id === formData.colorId);
      const selectedHierro = marquillas.find(m => m.id === formData.hierroId);
      const selectedCriador = terceros.find(t => t.id === formData.criadorId);
      const selectedPropietario = terceros.find(t => t.id === formData.propietarioId);
      const selectedPotrero = potreros.find(p => p.id === formData.potreroId);
      const selectedLote = lotes.find(l => l.id === formData.loteId);
      const selectedGrupo = grupos.find(g => g.id === formData.grupoId);

      const safeBirthDate = new Date(formData.fechaNacimiento + 'T12:00:00');
      const safeEntryDate = new Date(formData.fechaEntrada + 'T12:00:00');

      const updates: Partial<Animal> = {
        numeroIdentificacion: formData.numeroIdentificacion.trim() || null,
        nombre: formData.nombre.trim() || null,
        fechaNacimiento: Timestamp.fromDate(safeBirthDate),
        sexo: formData.sexo,
        esReproductor: formData.sexo === 'MACHO' ? formData.esReproductor : false,
        categoriaId: formData.categoriaId,
        categoriaNombre: selectedCat?.nombre || "N/A",
        categoriaAbreviatura: selectedCat?.abreviatura || "N/A",
        colorId: formData.colorId,
        colorNombre: selectedColor?.nombre || "N/A",
        hierroId: formData.hierroId || null,
        hierroIniciales: selectedHierro?.iniciales || null,
        fechaEntrada: Timestamp.fromDate(safeEntryDate),
        criadorId: formData.criadorId || null,
        criadorNombre: selectedCriador?.nombreCompleto || null,
        propietarioId: formData.propietarioId,
        propietarioNombre: selectedPropietario?.nombreCompleto || "N/A",
        fincaId: formData.fincaId,
        fincaNombre: selectedFinca?.nombre || "N/A",
        potreroId: formData.potreroId || null,
        potreroNombre: selectedPotrero?.nombre || null,
        loteId: formData.loteId || null,
        loteNombre: selectedLote?.nombre || null,
        grupoId: formData.grupoId || null,
        grupoNombre: selectedGrupo?.nombre || null,
        padreId: formData.padreId || null,
        madreId: formData.madreId || null,
        observaciones: formData.observaciones || "",
        fotos: photoUrls,
        enOferta: formData.enOferta,
        tipoOferta: formData.enOferta ? formData.tipoOferta : undefined,
        ultimaActualizacion: serverTimestamp(),
      };

      await updateDoc(doc(db, `empresas/${empresaId}/animales`, animalId as string), updates);

      // Marketplace Sync
      if (formData.enOferta) {
        const ofertaPayload: AnimalOfertado = {
          animalId: animalId as string,
          empresaId,
          fincaId: formData.fincaId,
          consecutivo: animal.consecutivo,
          numeroIdentificacion: formData.numeroIdentificacion || undefined,
          nombre: formData.nombre || undefined,
          sexo: formData.sexo,
          tipoOferta: formData.tipoOferta,
          categoriaNombre: selectedCat?.nombre || "N/A",
          fotos: photoUrls,
          fechaOferta: animal.enOferta ? (animal.fechaRegistro || serverTimestamp()) : serverTimestamp(),
          ubicacionNombre: selectedFinca?.nombre || "N/A"
        };
        await setDoc(doc(db, "animalesOfertados", animalId as string), ofertaPayload);
      } else if (animal.enOferta) {
        await deleteDoc(doc(db, "animalesOfertados", animalId as string));
      }

      // U.G.G Sync
      const UGG_VAL = 1;
      
      if (initialLocations.potreroId !== formData.potreroId) {
        if (initialLocations.potreroId) await updateDoc(doc(db, `empresas/${empresaId}/fincas/${formData.fincaId}/potreros`, initialLocations.potreroId), { cargaActual: increment(-UGG_VAL) });
        if (formData.potreroId) await updateDoc(doc(db, `empresas/${empresaId}/fincas/${formData.fincaId}/potreros`, formData.potreroId), { cargaActual: increment(UGG_VAL) });
      }

      if (initialLocations.loteId !== formData.loteId) {
        if (initialLocations.loteId) await updateDoc(doc(db, `empresas/${empresaId}/fincas/${formData.fincaId}/lotes`, initialLocations.loteId), { cargaActual: increment(-UGG_VAL) });
        if (formData.loteId) await updateDoc(doc(db, `empresas/${empresaId}/fincas/${formData.fincaId}/lotes`, formData.loteId), { cargaActual: increment(UGG_VAL) });
      }

      if (initialLocations.grupoId !== formData.grupoId) {
        if (initialLocations.grupoId) await updateDoc(doc(db, `empresas/${empresaId}/fincas/${formData.fincaId}/grupos`, initialLocations.grupoId), { cargaActual: increment(-UGG_VAL) });
        if (formData.grupoId) await updateDoc(doc(db, `empresas/${empresaId}/fincas/${formData.fincaId}/grupos`, formData.grupoId), { cargaActual: increment(UGG_VAL) });
      }

      toast({ title: "Cambios Guardados", description: `Ejemplar #${animal.consecutivo} actualizado.` });
      router.push('/dashboard/animals');
    } catch (err) {
      console.error(err);
      toast({ variant: "destructive", title: "Error", description: "No se pudieron aplicar los cambios." });
    } finally {
      setSaving(false);
    }
  };

  const handleQuickCreateColor = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    setSavingColor(true);
    const form = e.currentTarget;
    const formDataObj = new FormData(form);
    const nombre = (formDataObj.get("colorName") as string).toUpperCase();

    const payload = {
      nombre,
      nombreNormalizado: nombre.toLowerCase().trim(),
      categoria: formDataObj.get("colorCategory") as CategoriaColor,
      descripcion: "Creado desde edición de animal",
      codigoHex: newColorHex,
      activo: true,
      esSistema: isGlobalAdmin,
      creadoPor: user.uid,
      creadoPorEmail: user.email,
      fechaCreacion: serverTimestamp(),
      ultimaActualizacion: serverTimestamp(),
    };

    try {
      const docRef = await addDoc(collection(db, "colores"), payload);
      toast({ title: "Color Registrado" });
      setFormData((prev: any) => ({ ...prev, colorId: docRef.id }));
      setIsCreateColorOpen(false);
    } catch (err: any) {
      console.error("Error creating color:", err);
      toast({ variant: "destructive", title: "Error", description: "No se pudo crear el color." });
    } finally {
      setSavingColor(false);
    }
  };

  if (loadingContext || loadingAnimal || !formData) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
        <p className="text-primary font-bold animate-pulse text-xs tracking-widest uppercase">Cargando Datos del Ejemplar...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in-up pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="p-2.5 rounded-full bg-white shadow-sm hover:bg-muted transition-colors border border-border/40">
            <ArrowLeft className="w-5 h-5 text-primary" />
          </button>
          <div>
            <div className="flex items-center gap-2">
               <h1 className="text-3xl font-headline font-bold text-primary">Editar Ejemplar #{animal.consecutivo}</h1>
               <Badge variant="outline" className="h-6 font-data font-bold">ACTIVO</Badge>
            </div>
            <p className="text-sm text-muted-foreground font-medium italic">Actualiza la ficha técnica del animal.</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="ghost" onClick={() => router.back()} className="font-bold h-11 px-6 text-muted-foreground">Cancelar</Button>
          <Button onClick={handleSave} disabled={saving} className="bg-primary hover:bg-secondary text-white font-bold h-11 px-8 rounded-xl shadow-lg">
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Guardar Cambios
          </Button>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-8">
          
          <Card className="border-none shadow-sm overflow-hidden bg-white">
            <CardHeader className="bg-muted/10 border-b">
              <CardTitle className="text-lg flex items-center gap-2">
                <Camera className="w-5 h-5 text-accent" /> Galería del Animal
              </CardTitle>
              <CardDescription>Máximo 3 fotos. Las nuevas fotos reemplazarán a las anteriores si excedes el límite.</CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {existingPhotos.map((url, i) => (
                  <div key={`exist-${i}`} className="relative aspect-square rounded-2xl border overflow-hidden group shadow-sm">
                    <Image src={url} alt={`animal ${i}`} fill className="object-cover" />
                    <button 
                      type="button" 
                      onClick={() => removeExistingPhoto(i)}
                      className="absolute top-2 right-2 bg-destructive/90 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {tempPhotos.map((photo, i) => (
                  <div key={`temp-${i}`} className="relative aspect-square rounded-2xl border-2 border-accent/40 overflow-hidden group shadow-sm">
                    <Image src={photo.preview} alt={`preview ${i}`} fill className="object-cover" />
                    <Badge className="absolute top-2 left-2 bg-accent text-primary text-[8px] font-black uppercase">NUEVA</Badge>
                    <button 
                      type="button" 
                      onClick={() => removeTempPhoto(i)}
                      className="absolute top-2 right-2 bg-destructive/90 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {(existingPhotos.length + tempPhotos.length) < 3 && (
                  <label className="aspect-square rounded-2xl border-2 border-dashed border-muted-foreground/20 flex flex-col items-center justify-center gap-3 cursor-pointer hover:bg-muted/30 transition-all hover:border-primary/40 group">
                    <div className="bg-primary/5 p-4 rounded-full group-hover:scale-110 transition-transform">
                      <UploadCloud className="w-8 h-8 text-primary/40" />
                    </div>
                    <span className="text-[10px] font-black uppercase text-muted-foreground/70 tracking-widest">Añadir Foto</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handlePhotoSelect} />
                  </label>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm bg-white">
            <CardHeader className="bg-muted/10 border-b">
              <CardTitle className="text-lg flex items-center gap-2">
                <Activity className="w-5 h-5 text-secondary" /> Identidad y Biometría
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-muted-foreground">Número / Arete / Chapa</Label>
                  <Input value={formData.numeroIdentificacion} onChange={e => setFormData({...formData, numeroIdentificacion: e.target.value.toUpperCase()})} placeholder="EJ: 452-R" className="font-bold h-11" />
                  <p className="text-[9px] text-muted-foreground italic">Requerido si el nombre está vacío.</p>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-muted-foreground">Nombre</Label>
                  <Input value={formData.nombre} onChange={e => setFormData({...formData, nombre: e.target.value.toUpperCase()})} placeholder="EJ: MARIPOSA" className="font-bold h-11" />
                  <p className="text-[9px] text-muted-foreground italic">Requerido si el número está vacío.</p>
                </div>
              </div>

              <div className="p-5 bg-primary/5 rounded-2xl border border-primary/10 space-y-5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase text-primary tracking-widest flex items-center gap-2">
                    <Calendar className="w-4 h-4" /> Fecha Nacimiento
                  </h4>
                  <Badge className="bg-white text-primary border-primary/20 font-data font-bold px-3 py-1">{ageInfo}</Badge>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input type="date" value={formData.fechaNacimiento} onChange={e => setFormData({...formData, fechaNacimiento: e.target.value})} className="h-11 bg-white font-bold" />
                  <div className="flex rounded-xl border overflow-hidden h-11 bg-white p-1">
                    <button type="button" onClick={() => setFormData({...formData, sexo: 'MACHO'})} className={cn("flex-1 text-[10px] font-black uppercase rounded-lg transition-all", formData.sexo === 'MACHO' ? "bg-blue-600 text-white shadow-md" : "text-muted-foreground hover:bg-muted/50")}>Macho</button>
                    <button type="button" onClick={() => setFormData({...formData, sexo: 'HEMBRA'})} className={cn("flex-1 text-[10px] font-black uppercase rounded-lg transition-all", formData.sexo === 'HEMBRA' ? "bg-pink-600 text-white shadow-md" : "text-muted-foreground hover:bg-muted/50")}>Hembra</button>
                  </div>
                </div>
                {formData.sexo === 'MACHO' && (
                  <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-dashed border-primary/20">
                    <Switch checked={formData.esReproductor} onCheckedChange={v => setFormData({...formData, esReproductor: v})} />
                    <Label className="text-[10px] font-black uppercase text-accent">Semental / Reproductor</Label>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-muted-foreground">Categoría Técnica</Label>
                  <Select value={formData.categoriaId} onValueChange={v => setFormData({...formData, categoriaId: v})}>
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder="Seleccione..." />
                    </SelectTrigger>
                    <SelectContent>
                      {availableCategories.map(c => (
                        <SelectItem key={c.id} value={c.id!}>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-[8px] h-4 font-bold">{c.abreviatura}</Badge>
                            <span className="font-medium">{c.nombre}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-[10px] font-black uppercase text-muted-foreground">Color / Pelaje</Label>
                    {(isGlobalAdmin || isBusinessman || isOperator) && (
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="icon" 
                        className="h-5 w-5 hover:bg-primary/10 text-primary"
                        onClick={() => setIsCreateColorOpen(true)}
                        title="Crear nuevo color"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                  <Select value={formData.colorId} onValueChange={v => setFormData({...formData, colorId: v})}>
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder="Seleccione..." />
                    </SelectTrigger>
                    <SelectContent>
                      {colores.filter(c => c.activo).map(c => (
                        <SelectItem key={c.id} value={c.id!}>
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full border" style={{ backgroundColor: c.codigoHex }} />
                            <span>{c.nombre}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-5 space-y-8">
          
          <Card className="border-none shadow-sm bg-white">
            <CardHeader className="bg-muted/10 border-b">
              <CardTitle className="text-lg flex items-center gap-2">
                <MapPin className="w-5 h-5 text-primary" /> Ubicación y Distribución
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-muted-foreground">Hacienda</Label>
                <Select value={formData.fincaId} onValueChange={v => setFormData({...formData, fincaId: v, potreroId: "", loteId: "", grupoId: ""})}>
                  <SelectTrigger className="h-11 font-bold">
                    <SelectValue placeholder="Elegir Hacienda..." />
                  </SelectTrigger>
                  <SelectContent>
                    {fincas.map(f => <SelectItem key={f.id} value={f.id!}>{f.nombre}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              {formData.fincaId && (
                <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-muted-foreground">Potrero / División</Label>
                    <Select value={formData.potreroId} onValueChange={v => setFormData({...formData, potreroId: v})}>
                      <SelectTrigger className="h-11"><SelectValue placeholder="Sin asignar" /></SelectTrigger>
                      <SelectContent>{potreros.map(p => <SelectItem key={p.id} value={p.id!}>{p.nombre}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black uppercase text-muted-foreground">Lote</Label>
                      <Select value={formData.loteId} onValueChange={v => setFormData({...formData, loteId: v})}>
                        <SelectTrigger className="h-11"><SelectValue placeholder="Sin asignar" /></SelectTrigger>
                        <SelectContent>{lotes.map(l => <SelectItem key={l.id} value={l.id!}>{l.nombre}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black uppercase text-muted-foreground">Grupo</Label>
                      <Select value={formData.grupoId} onValueChange={v => setFormData({...formData, grupoId: v})}>
                        <SelectTrigger className="h-11"><SelectValue placeholder="Sin asignar" /></SelectTrigger>
                        <SelectContent>{grupos.map(g => <SelectItem key={g.id} value={g.id!}>{g.nombre}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm bg-white">
            <CardHeader className="bg-muted/10 border-b">
              <CardTitle className="text-lg flex items-center gap-2">
                <User className="w-5 h-5 text-secondary" /> Propiedad y Responsables
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-muted-foreground">Propietario Legal</Label>
                  <Select value={formData.propietarioId} onValueChange={v => setFormData({...formData, propietarioId: v})}>
                    <SelectTrigger className="h-11"><SelectValue placeholder="Elegir Dueño..." /></SelectTrigger>
                    <SelectContent>
                      {terceros.filter(t => ['PROPIETARIO', 'SOCIO', 'ADMINISTRADOR', 'VETERINARIO'].includes(t.relacion)).map(t => (
                        <SelectItem key={t.id} value={t.id!}>{t.nombreCompleto}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-muted-foreground">Criador / Mayordomo</Label>
                  <Select value={formData.criadorId} onValueChange={v => setFormData({...formData, criadorId: v})}>
                    <SelectTrigger className="h-11"><SelectValue placeholder="Opcional" /></SelectTrigger>
                    <SelectContent>
                      {terceros.filter(t => ['VETERINARIO', 'MAYORDOMO', 'EMPLEADO', 'PROPIETARIO', 'SOCIO', 'ADMINISTRADOR'].includes(t.relacion)).map(t => (
                        <SelectItem key={t.id} value={t.id!}>{t.nombreCompleto}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase text-muted-foreground">Hierro Aplicado</Label>
                  <Select value={formData.hierroId} onValueChange={v => setFormData({...formData, hierroId: v})}>
                    <SelectTrigger className="h-11"><SelectValue placeholder="Opcional" /></SelectTrigger>
                    <SelectContent>
                      {marquillas.filter(m => m.activo).map(m => (
                        <SelectItem key={m.id} value={m.id!}>
                          <div className="flex items-center gap-2">
                            {m.fotoUrl && <div className="relative w-4 h-4 overflow-hidden rounded border"><Image src={m.fotoUrl} alt="mar" fill className="object-cover" /></div>}
                            <span className="font-bold">{m.iniciales}</span>
                            <span className="text-[10px] opacity-60">({m.terceroNombre})</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm bg-white overflow-hidden">
            <CardHeader className="bg-secondary/10 border-b">
              <CardTitle className="text-lg flex items-center gap-2 text-secondary">
                <ShoppingBag className="w-5 h-5" /> Marketplace
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="flex items-center justify-between p-4 bg-muted/20 rounded-xl border border-dashed">
                <div className="space-y-0.5">
                  <Label className="text-xs font-bold text-primary">Animal en Oferta</Label>
                  <p className="text-[10px] text-muted-foreground">Visible para potenciales compradores.</p>
                </div>
                <Switch checked={formData.enOferta} onCheckedChange={v => setFormData({...formData, enOferta: v})} />
              </div>
              
              {formData.enOferta && (
                <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
                  <Label className="text-[10px] font-black uppercase text-muted-foreground">Tipo de Negocio</Label>
                  <Select value={formData.tipoOferta} onValueChange={(v: any) => setFormData({...formData, tipoOferta: v})}>
                    <SelectTrigger className="h-10 font-bold"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="VENTA">Venta Directa</SelectItem>
                      <SelectItem value="SUBASTA">Subasta</SelectItem>
                      <SelectItem value="REPRODUCCION">Reproducción</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-[10px] text-secondary font-medium italic flex items-center gap-2">
                    <Store className="w-3 h-3" /> Los cambios se sincronizarán en la tienda.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="col-span-full">
          <Card className="border-none shadow-sm bg-white">
            <CardHeader className="bg-muted/10 border-b">
              <CardTitle className="text-lg flex items-center gap-2">
                <History className="w-5 h-5 text-accent" /> Linaje y Observaciones
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-muted-foreground">Identificación del Padre</Label>
                <Input value={formData.padreId} onChange={e => setFormData({...formData, padreId: e.target.value.toUpperCase()})} placeholder="Opcional" className="h-11" />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-muted-foreground">Identificación de la Madre</Label>
                <Input value={formData.madreId} onChange={e => setFormData({...formData, madreId: e.target.value.toUpperCase()})} placeholder="Opcional" className="h-11" />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-muted-foreground">Notas Adicionales</Label>
                <Textarea value={formData.observaciones} onChange={e => setFormData({...formData, observaciones: e.target.value})} placeholder="Historial relevante..." className="h-11 resize-none" />
              </div>
            </CardContent>
          </Card>
        </div>
      </form>

      {/* DIALOGO CREACIÓN RÁPIDA DE COLOR */}
      <Dialog open={isCreateColorOpen} onOpenChange={setIsCreateColorOpen}>
        <DialogContent className="sm:max-w-[400px]" onInteractOutside={(e) => e.preventDefault()}>
          <form onSubmit={handleQuickCreateColor}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl font-headline">
                <Palette className="w-5 h-5 text-primary" />
                Registrar Nuevo Pelaje
              </DialogTitle>
            </DialogHeader>

            <div className="grid gap-6 py-6">
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black">Nombre del Color</Label>
                <Input name="colorName" required placeholder="Ej: BARCINO" className="font-bold uppercase" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black">Categoría</Label>
                  <Select name="colorCategory" defaultValue="OTRO">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {COLOR_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black">Muestra HEX</Label>
                  <div className="flex gap-2">
                    <div className="relative w-10 h-10 overflow-hidden rounded-lg border shadow-inner shrink-0">
                      <input 
                        type="color" 
                        className="absolute inset-[-5px] w-[150%] h-[150%] cursor-pointer"
                        value={newColorHex}
                        onChange={(e) => setNewColorHex(e.target.value.toUpperCase())}
                      />
                    </div>
                    <Input value={newColorHex} readOnly className="font-data font-bold text-xs uppercase" />
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setIsCreateColorOpen(false)}>Cancelar</Button>
              <Button type="submit" className="bg-primary font-bold px-8" disabled={savingColor}>
                {savingColor ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                Guardar Color
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}