
"use client";

import { useState, useMemo, useEffect } from "react";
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
  AnimalOfertado
} from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Search, 
  Filter, 
  Download, 
  Dog as Cow, 
  Loader2, 
  Calendar, 
  MapPin, 
  Tag, 
  User, 
  Layers, 
  History,
  Activity,
  AlertCircle,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Stamp,
  Info,
  Trash2,
  Camera,
  ShoppingBag,
  Store,
  UploadCloud,
  X
} from "lucide-react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter, 
  DialogDescription 
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { collection, addDoc, doc, updateDoc, deleteDoc, serverTimestamp, Timestamp, increment, query, where, getDocs, limit, setDoc } from "firebase/firestore";
import { DataTableFilterBar } from "@/components/DataTableFilterBar";
import { DataTablePagination } from "@/components/DataTablePagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { format, differenceInYears, differenceInMonths, differenceInDays, parseISO } from "date-fns";
import Image from "next/image";
import { compressImage } from "@/lib/image-compression";
import { uploadAnimalPhoto } from "@/app/actions/animal-actions";

// Estado inicial definido fuera del componente para garantizar limpieza absoluta
const INITIAL_FORM_STATE = {
  fincaId: "",
  numeroIdentificacion: "",
  nombre: "",
  fechaNacimiento: format(new Date(), "yyyy-MM-dd"),
  sexo: "HEMBRA" as "MACHO" | "HEMBRA",
  esReproductor: false,
  categoriaId: "",
  colorId: "",
  hierroId: "",
  fechaEntrada: format(new Date(), "yyyy-MM-dd"),
  criadorId: "",
  propietarioId: "",
  potreroId: "",
  loteId: "",
  grupoId: "",
  padreId: "",
  madreId: "",
  observaciones: "",
  enOferta: false,
  tipoOferta: "VENTA" as TipoOferta,
};

export default function AnimalsManagementPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  
  const [empresaId, setEmpresaId] = useState<string | null>(null);
  const [loadingContext, setLoadingContext] = useState(true);

  const { data: profile } = useDoc(user ? `users/${user.uid}` : null);
  const isGlobalAdmin = profile?.role === 'Administrator';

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
        console.error("Error al detectar contexto de empresa:", e); 
      }
      finally { setLoadingContext(false); }
    }
    findContext();
  }, [user, db, profile, isGlobalAdmin]);

  const { data: fincasRaw } = useCollection(empresaId ? `empresas/${empresaId}/fincas` : null);
  const { data: animalesRaw, loading: loadingAnimals } = useCollection(empresaId ? `empresas/${empresaId}/animales` : null);
  const { data: tercerosRaw } = useCollection(empresaId ? `empresas/${empresaId}/terceros` : null);
  const { data: marquillasRaw } = useCollection(empresaId ? `empresas/${empresaId}/marquillas` : null);
  const { data: coloresRaw } = useCollection("colores");
  const { data: globalCatsRaw } = useCollection("categorias");
  const { data: customCatsRaw } = useCollection(empresaId ? `empresas/${empresaId}/configuraciones_categorias` : null);

  const fincas = (fincasRaw as Finca[]) || [];
  const animales = (animalesRaw as Animal[]) || [];
  const terceros = (tercerosRaw as Tercero[]) || [];
  const marquillas = (marquillasRaw as Marquilla[]) || [];
  const colores = (coloresRaw as Color[]) || [];

  const [activeFincaId, setActiveFincaId] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formKey, setFormKey] = useState(0); 

  const [formData, setFormData] = useState(INITIAL_FORM_STATE);
  const [tempPhotos, setTempPhotos] = useState<{file: File, preview: string}[]>([]);

  const resetForm = () => {
    setFormData(INITIAL_FORM_STATE);
    setTempPhotos([]);
    setFormKey(prev => prev + 1);
  };

  const availableCategories = useMemo(() => {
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
  }, [globalCatsRaw, customCatsRaw, formData.sexo]);

  const ageInfo = useMemo(() => {
    if (!formData.fechaNacimiento) return "---";
    try {
      const birth = parseISO(formData.fechaNacimiento);
      const now = new Date();
      if (isNaN(birth.getTime())) return "Fecha inválida";
      const years = differenceInYears(now, birth);
      const months = differenceInMonths(now, birth) % 12;
      const days = differenceInDays(now, birth) % 30;
      return `${years}a, ${months}m, ${days}d`;
    } catch (e) {
      return "---";
    }
  }, [formData.fechaNacimiento]);

  const filteredAnimals = useMemo(() => {
    return animales.filter(a => {
      const matchesSearch = 
        a.nombre?.toLowerCase().includes(search.toLowerCase()) || 
        a.numeroIdentificacion?.toLowerCase().includes(search.toLowerCase()) ||
        a.consecutivo.toString().includes(search);
      const matchesFinca = activeFincaId === "ALL" || a.fincaId === activeFincaId;
      return matchesSearch && matchesFinca;
    }).sort((a, b) => b.consecutivo - a.consecutivo);
  }, [animales, search, activeFincaId]);

  const paginatedAnimals = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredAnimals.slice(start, start + pageSize);
  }, [filteredAnimals, currentPage, pageSize]);

  const { data: potrerosRaw } = useCollection(formData.fincaId && empresaId ? `empresas/${empresaId}/fincas/${formData.fincaId}/potreros` : null);
  const { data: lotesRaw } = useCollection(formData.fincaId && empresaId ? `empresas/${empresaId}/fincas/${formData.fincaId}/lotes` : null);
  const { data: gruposRaw } = useCollection(formData.fincaId && empresaId ? `empresas/${empresaId}/fincas/${formData.fincaId}/grupos` : null);

  const potreros = (potrerosRaw as Potrero[])?.filter(p => p.activo) || [];
  const lotes = (lotesRaw as Lote[])?.filter(l => l.activo) || [];
  const grupos = (gruposRaw as Grupo[])?.filter(g => g.activo) || [];

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (tempPhotos.length + files.length > 3) {
      toast({ variant: "destructive", title: "Límite excedido", description: "Solo puedes subir hasta 3 fotos por animal." });
      return;
    }

    const maxSize = (Number(process.env.NEXT_PUBLIC_IMAGE_MAX_SIZE_MB) || 25) * 1024 * 1024;
    const validFiles = files.filter(f => {
      if (f.size > maxSize) {
        toast({ variant: "destructive", title: "Archivo muy pesado", description: `${f.name} supera los 25MB.` });
        return false;
      }
      return true;
    });

    const newPhotos = validFiles.map(file => ({
      file,
      preview: URL.createObjectURL(file)
    }));

    setTempPhotos(prev => [...prev, ...newPhotos]);
  };

  const removePhoto = (index: number) => {
    setTempPhotos(prev => {
      const updated = [...prev];
      URL.revokeObjectURL(updated[index].preview);
      updated.splice(index, 1);
      return updated;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empresaId || !formData.fincaId) {
      toast({ variant: "destructive", title: "Datos incompletos", description: "Debes seleccionar una hacienda de destino." });
      return;
    }
    setSaving(true);

    try {
      const nextConsecutivo = animales.length > 0 ? Math.max(...animales.map(a => a.consecutivo)) + 1 : 1;

      // 1. Procesar y Subir Fotos
      const photoUrls: string[] = [];
      if (tempPhotos.length > 0) {
        toast({ title: "Procesando imágenes...", description: "Comprimiendo y optimizando fotos en formato WebP." });
        for (let i = 0; i < tempPhotos.length; i++) {
          const compressedBase64 = await compressImage(tempPhotos[i].file);
          const uploadResult = await uploadAnimalPhoto(compressedBase64, empresaId, nextConsecutivo, i);
          if (uploadResult.success && uploadResult.url) {
            photoUrls.push(uploadResult.url);
          }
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

      const safeBirthDate = formData.fechaNacimiento ? new Date(formData.fechaNacimiento + 'T12:00:00') : new Date();
      const safeEntryDate = formData.fechaEntrada ? new Date(formData.fechaEntrada + 'T12:00:00') : new Date();

      const payload: Omit<Animal, 'id'> = {
        consecutivo: nextConsecutivo,
        numeroIdentificacion: formData.numeroIdentificacion || null,
        nombre: formData.nombre || null,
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
        activo: true,
        fechaRegistro: serverTimestamp(),
        ultimaActualizacion: serverTimestamp(),
        empresaId
      };

      const animalRef = await addDoc(collection(db, `empresas/${empresaId}/animales`), payload);

      // 2. Si está en oferta, sincronizar con animalesOfertados
      if (formData.enOferta) {
        const ofertaPayload: AnimalOfertado = {
          animalId: animalRef.id,
          empresaId,
          fincaId: formData.fincaId,
          consecutivo: nextConsecutivo,
          numeroIdentificacion: formData.numeroIdentificacion || undefined,
          nombre: formData.nombre || undefined,
          sexo: formData.sexo,
          tipoOferta: formData.tipoOferta,
          categoriaNombre: selectedCat?.nombre || "N/A",
          fotos: photoUrls,
          fechaOferta: serverTimestamp(),
          ubicacionNombre: selectedFinca?.nombre || "N/A"
        };
        await setDoc(doc(db, "animalesOfertados", animalRef.id), ofertaPayload);
      }

      // 3. Actualizar UGG
      const UGG_VAL = 1;
      if (formData.potreroId) {
        await updateDoc(doc(db, `empresas/${empresaId}/fincas/${formData.fincaId}/potreros`, formData.potreroId), { cargaActual: increment(UGG_VAL) });
      }
      if (formData.loteId) {
        await updateDoc(doc(db, `empresas/${empresaId}/fincas/${formData.fincaId}/lotes`, formData.loteId), { cargaActual: increment(UGG_VAL) });
      }
      if (formData.grupoId) {
        await updateDoc(doc(db, `empresas/${empresaId}/fincas/${formData.fincaId}/grupos`, formData.grupoId), { cargaActual: increment(UGG_VAL) });
      }

      toast({ title: "Animal Registrado", description: `El ejemplar #${nextConsecutivo} ha sido ingresado correctamente.` });
      setIsCreateOpen(false);
      resetForm();
    } catch (err) {
      console.error("Error al guardar animal:", err);
      toast({ variant: "destructive", title: "Error al registrar", description: "Ocurrió un error al procesar las imágenes o los datos." });
    } finally {
      setSaving(false);
    }
  };

  if (loadingContext || loadingAnimals) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
        <p className="text-primary font-bold animate-pulse uppercase text-xs tracking-widest">Sincronizando inventario animal...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="bg-primary/10 p-4 rounded-2xl">
            <Cow className="w-8 h-8 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-headline font-bold text-primary">Gestión del Hato</h1>
            <p className="text-sm text-muted-foreground font-medium italic">Inventario de vida y productividad de tu ganadería.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border shadow-sm">
            <MapPin className="w-4 h-4 text-muted-foreground" />
            <Select value={activeFincaId} onValueChange={setActiveFincaId}>
              <SelectTrigger className="w-[180px] border-none shadow-none focus:ring-0 h-7 text-[11px] font-black uppercase">
                <SelectValue placeholder="Todas las Fincas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todo el Hato</SelectItem>
                {fincas.map(f => <SelectItem key={f.id} value={f.id!}>{f.nombre}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={() => { resetForm(); setIsCreateOpen(true); }} className="bg-primary hover:bg-secondary text-white font-bold gap-2 h-11 px-8 rounded-xl shadow-lg">
            <Plus className="w-5 h-5" /> Nuevo Animal
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard title="Total Animales" value={filteredAnimals.length.toString()} icon={<Cow className="text-primary" />} />
        <KPICard title="Hembras" value={filteredAnimals.filter(a => a.sexo === 'HEMBRA').length.toString()} icon={<Activity className="text-secondary" />} />
        <KPICard title="Machos" value={filteredAnimals.filter(a => a.sexo === 'MACHO').length.toString()} icon={<TrendingUp className="text-accent" />} />
        <KPICard title="Productividad" value="85%" icon={<CheckCircle2 className="text-primary" />} />
      </div>

      <Card className="border-none shadow-sm overflow-hidden bg-white">
        <DataTableFilterBar 
          searchValue={search} 
          onSearchChange={setSearch} 
          onClear={() => setSearch("")}
          placeholder="Buscar por chapa, nombre o consecutivo..."
        >
          <Button variant="outline" className="h-9 gap-2 text-xs font-bold bg-white">
            <Download className="w-4 h-4" /> Exportar
          </Button>
        </DataTableFilterBar>

        <div className="hidden md:block">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead className="w-16 text-center text-[10px] font-black uppercase py-4">#</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Chapa / Nombre</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Categoría / Sexo</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Hacienda / Lote</TableHead>
                <TableHead className="text-[10px] font-black uppercase">Ubicación (Potrero)</TableHead>
                <TableHead className="text-center text-[10px] font-black uppercase">Hierro</TableHead>
                <TableHead className="w-24 text-right pr-6 text-[10px] font-black uppercase">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedAnimals.map(a => (
                <TableRow key={a.id} className="hover:bg-muted/5 transition-colors group">
                  <TableCell className="text-center font-data font-bold text-muted-foreground">{a.consecutivo}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {a.fotos && a.fotos.length > 0 ? (
                        <div className="relative w-10 h-10 rounded-lg overflow-hidden border shadow-sm">
                          <Image src={a.fotos[0]} alt={a.nombre || 'animal'} fill className="object-cover" />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center border shadow-sm">
                          <Cow className="w-5 h-5 text-muted-foreground/30" />
                        </div>
                      )}
                      <div className="flex flex-col">
                        <div className="font-bold text-sm text-primary flex items-center gap-1.5">
                          {a.numeroIdentificacion || '---'} 
                          {a.esReproductor && <Badge variant="secondary" className="h-4 px-1.5 text-[8px] bg-accent/20 text-accent-foreground">R</Badge>}
                          {a.enOferta && <Badge className="h-4 px-1.5 text-[8px] bg-secondary text-white">OFERTA</Badge>}
                        </div>
                        <div className="text-[10px] font-bold text-muted-foreground uppercase">{a.nombre || '(Sin Nombre)'}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <Badge variant="outline" className="w-fit text-[9px] font-black h-4 px-1.5 border-primary/20 text-primary bg-primary/5">
                        {a.categoriaAbreviatura}
                      </Badge>
                      <div className={cn(
                        "text-[9px] font-black tracking-tighter uppercase px-1.5 rounded-full w-fit",
                        a.sexo === 'MACHO' ? 'bg-blue-50 text-blue-600' : 'bg-pink-50 text-pink-600'
                      )}>
                        {a.sexo}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <div className="text-xs font-bold text-foreground truncate max-w-[120px]">{a.fincaNombre}</div>
                      <div className="text-[10px] text-muted-foreground font-medium italic">{a.loteNombre || 'Sin Lote'}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Layers className="w-3.5 h-3.5 text-secondary" />
                      <div className="text-xs font-medium text-foreground">{a.potreroNombre || 'No asignado'}</div>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    {a.hierroId ? (
                      <div className="inline-flex flex-col items-center gap-0.5">
                        <Stamp className="w-3.5 h-3.5 text-accent" />
                        <span className="text-[10px] font-data font-black">{a.hierroIniciales}</span>
                      </div>
                    ) : '---'}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-8 w-8"><Info className="w-3.5 h-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/5"><Trash2 className="w-3.5 h-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {paginatedAnimals.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="h-48 text-center text-muted-foreground italic">
                    <div className="flex flex-col items-center gap-2">
                      <Cow className="w-12 h-12 opacity-10" />
                      <div>No se encontraron animales registrados.</div>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <div className="grid grid-cols-1 gap-4 md:hidden p-4 bg-muted/5">
          {paginatedAnimals.map(a => (
            <Card key={a.id} className="border shadow-none bg-white">
              <CardContent className="p-4 space-y-4">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-12 h-12 rounded-xl flex items-center justify-center font-data font-bold text-white shadow-inner relative",
                      a.sexo === 'MACHO' ? 'bg-blue-500' : 'bg-pink-500'
                    )}>
                      {a.fotos && a.fotos.length > 0 ? (
                        <Image src={a.fotos[0]} alt="animal" fill className="object-cover rounded-xl" />
                      ) : (
                        a.consecutivo
                      )}
                    </div>
                    <div>
                      <div className="font-bold text-primary flex items-center gap-2">
                        <div>{a.numeroIdentificacion || 'S/N'}</div>
                        {a.esReproductor && <Badge className="bg-accent h-4 text-[8px]">REP</Badge>}
                        {a.enOferta && <Badge className="bg-secondary h-4 text-[8px]">OFERTA</Badge>}
                      </div>
                      <div className="text-[10px] uppercase font-black text-muted-foreground">{a.nombre || 'Sin nombre'}</div>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-[9px] font-black border-primary/20 bg-primary/5 text-primary">
                    {a.categoriaAbreviatura}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-4 py-3 border-y border-dashed border-muted-foreground/20">
                  <div className="space-y-0.5">
                    <div className="text-[9px] font-black uppercase text-muted-foreground">Ubicación</div>
                    <div className="text-xs font-bold truncate">{a.fincaNombre}</div>
                    <div className="text-[10px] text-muted-foreground italic">{a.potreroNombre || 'Sin potrero'}</div>
                  </div>
                  <div className="text-right space-y-0.5">
                    <div className="text-[9px] font-black uppercase text-muted-foreground">Propietario</div>
                    <div className="text-xs font-bold truncate">{a.propietarioNombre}</div>
                    <div className="text-[10px] font-data font-bold text-accent">{a.hierroIniciales || 'Sin hierro'}</div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <Button variant="outline" size="sm" className="h-9 px-4 font-bold text-primary border-primary/20">Gestionar</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <DataTablePagination 
          totalItems={filteredAnimals.length} 
          pageSize={pageSize} 
          onPageSizeChange={setPageSize} 
          currentPage={currentPage} 
          onPageChange={setCurrentPage} 
          label="ejemplares" 
        />
      </Card>

      <Dialog open={isCreateOpen} onOpenChange={(open) => { setIsCreateOpen(open); if (!open) resetForm(); }}>
        <DialogContent className="sm:max-w-[850px] max-h-[95vh] overflow-y-auto">
          <form key={formKey} onSubmit={handleSave}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-2xl font-headline">
                <Cow className="w-6 h-6 text-primary" />
                Registrar Nuevo Ejemplar
              </DialogTitle>
              <DialogDescription>Completa la ficha técnica para el ingreso oficial al hato.</DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 py-6">
              <div className="lg:col-span-7 space-y-6">
                
                {/* SECCIÓN DE FOTOS */}
                <div className="space-y-4">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-2">
                    <Camera className="w-4 h-4 text-accent" /> Registro Fotográfico (Máx 3)
                  </Label>
                  <div className="grid grid-cols-3 gap-4">
                    {tempPhotos.map((photo, i) => (
                      <div key={i} className="relative aspect-square rounded-2xl border overflow-hidden group">
                        <Image src={photo.preview} alt={`preview ${i}`} fill className="object-cover" />
                        <button 
                          type="button" 
                          onClick={() => removePhoto(i)}
                          className="absolute top-1 right-1 bg-destructive text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                    {tempPhotos.length < 3 && (
                      <label className="aspect-square rounded-2xl border-2 border-dashed border-muted-foreground/20 flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-muted/50 transition-colors">
                        <UploadCloud className="w-6 h-6 text-muted-foreground/40" />
                        <span className="text-[9px] font-black uppercase text-muted-foreground/60 text-center px-2">Subir Foto</span>
                        <input type="file" accept="image/*" className="hidden" onChange={handlePhotoSelect} />
                      </label>
                    )}
                  </div>
                  <p className="text-[9px] text-muted-foreground italic">* El sistema optimizará automáticamente tus fotos a formato WebP ligero.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Número / Arete / Chapa</Label>
                    <Input defaultValue={formData.numeroIdentificacion} onChange={e => setFormData({...formData, numeroIdentificacion: e.target.value.toUpperCase()})} placeholder="OPCIONAL" className="font-bold uppercase h-11" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Nombre del Animal</Label>
                    <Input defaultValue={formData.nombre} onChange={e => setFormData({...formData, nombre: e.target.value.toUpperCase()})} placeholder="OPCIONAL" className="font-bold uppercase h-11" />
                  </div>
                </div>

                <div className="p-4 bg-muted/20 rounded-2xl border border-dashed border-primary/20 space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="text-[10px] uppercase font-black text-primary flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5" /> Biometría de Nacimiento
                    </Label>
                    <Badge variant="secondary" className="font-data font-bold text-[10px]">{ageInfo}</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-[9px] font-bold">Fecha Nacimiento</Label>
                      <Input type="date" defaultValue={formData.fechaNacimiento} onChange={e => setFormData({...formData, fechaNacimiento: e.target.value})} className="h-10" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[9px] font-bold">Sexo</Label>
                      <div className="flex rounded-lg border overflow-hidden h-10">
                        <button 
                          type="button" 
                          onClick={() => setFormData({...formData, sexo: 'MACHO'})}
                          className={cn("flex-1 text-[10px] font-black uppercase transition-all", formData.sexo === 'MACHO' ? "bg-blue-600 text-white" : "bg-white text-muted-foreground hover:bg-muted/50")}
                        >Macho</button>
                        <button 
                          type="button" 
                          onClick={() => setFormData({...formData, sexo: 'HEMBRA'})}
                          className={cn("flex-1 text-[10px] font-black uppercase transition-all", formData.sexo === 'HEMBRA' ? "bg-pink-600 text-white" : "bg-white text-muted-foreground hover:bg-muted/50")}
                        >Hembra</button>
                      </div>
                    </div>
                  </div>
                  {formData.sexo === 'MACHO' && (
                    <div className="flex items-center gap-3 bg-white p-2 rounded-lg border">
                      <Switch checked={formData.esReproductor} onCheckedChange={v => setFormData({...formData, esReproductor: v})} />
                      <Label className="text-[10px] font-black uppercase text-accent">¿Es Reproductor / Semental?</Label>
                    </div>
                  )}
                </div>

                {/* SECCIÓN MARKETPLACE */}
                <div className="p-4 bg-secondary/5 rounded-2xl border border-secondary/20 space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="text-[10px] uppercase font-black text-secondary flex items-center gap-2">
                      <ShoppingBag className="w-3.5 h-3.5" /> Estatus Comercial
                    </Label>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase">{formData.enOferta ? 'Ofertado' : 'No Ofertado'}</span>
                      <Switch checked={formData.enOferta} onCheckedChange={v => setFormData({...formData, enOferta: v})} />
                    </div>
                  </div>
                  
                  {formData.enOferta && (
                    <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
                      <div className="space-y-1.5">
                        <Label className="text-[9px] font-bold">Tipo de Oferta para Marketplace</Label>
                        <Select value={formData.tipoOferta} onValueChange={(v: any) => setFormData({...formData, tipoOferta: v})}>
                          <SelectTrigger className="h-10">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="VENTA">Venta Directa</SelectItem>
                            <SelectItem value="SUBASTA">Subasta</SelectItem>
                            <SelectItem value="REPRODUCCION">Reproducción (Servicio)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <p className="text-[9px] text-secondary font-medium italic flex items-center gap-1.5">
                        <Store className="w-3 h-3" /> El animal será visible en la tienda global de GanaderíaPC.
                      </p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Categoría Técnica</Label>
                    <Select value={formData.categoriaId} onValueChange={v => setFormData({...formData, categoriaId: v})} required>
                      <SelectTrigger className="h-11">
                        <SelectValue placeholder="Seleccionar categoría..." />
                      </SelectTrigger>
                      <SelectContent className="max-h-64">
                        {availableCategories.map(c => (
                          <SelectItem key={c.id} value={c.id!}>
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="text-[8px] h-4">{c.abreviatura}</Badge>
                              <span>{c.nombre}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground">Color / Pelaje</Label>
                    <Select value={formData.colorId} onValueChange={v => setFormData({...formData, colorId: v})} required>
                      <SelectTrigger className="h-11">
                        <SelectValue placeholder="Seleccionar color..." />
                      </SelectTrigger>
                      <SelectContent className="max-h-64">
                        {colores.filter(c => c.activo).map(c => (
                          <SelectItem key={c.id} value={c.id!}>
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full border border-muted" style={{ backgroundColor: c.codigoHex }} />
                              <span>{c.nombre}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-6">
                <div className="space-y-4">
                  <div className="text-[10px] font-black uppercase text-secondary flex items-center gap-2 border-b pb-1">
                    <User className="w-3.5 h-3.5" /> Responsables y Propiedad
                  </div>
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label className="text-[9px] font-bold">Propietario Legal</Label>
                      <Select value={formData.propietarioId} onValueChange={v => setFormData({...formData, propietarioId: v})} required>
                        <SelectTrigger className="h-10">
                          <SelectValue placeholder="Seleccionar dueño..." />
                        </SelectTrigger>
                        <SelectContent className="max-h-48">
                          {terceros.filter(t => t.activo && ['PROPIETARIO', 'VETERINARIO', 'SOCIO', 'ADMINISTRADOR'].includes(t.relacion)).map(t => (
                            <SelectItem key={t.id} value={t.id!}>{t.nombreCompleto} ({t.relacion})</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[9px] font-bold">Criador / Responsable (Opcional)</Label>
                      <Select value={formData.criadorId} onValueChange={v => setFormData({...formData, criadorId: v})}>
                        <SelectTrigger className="h-10">
                          <SelectValue placeholder="Seleccionar responsable..." />
                        </SelectTrigger>
                        <SelectContent className="max-h-48">
                          {terceros.filter(t => t.activo && ['VETERINARIO', 'MAYORDOMO', 'EMPLEADO', 'ADMINISTRADOR', 'PROPIETARIO', 'SOCIO'].includes(t.relacion)).map(t => (
                            <SelectItem key={t.id} value={t.id!}>{t.nombreCompleto} ({t.relacion})</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="text-[10px] font-black uppercase text-primary flex items-center gap-2 border-b pb-1">
                    <MapPin className="w-3.5 h-3.5" /> Ubicación en Finca
                  </div>
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label className="text-[9px] font-bold">Seleccionar Hacienda</Label>
                      <Select value={formData.fincaId} onValueChange={v => setFormData({...formData, fincaId: v, potreroId: "", loteId: "", grupoId: ""})} required>
                        <SelectTrigger className="h-10">
                          <SelectValue placeholder="Elija ubicación..." />
                        </SelectTrigger>
                        <SelectContent>
                          {fincas.map(f => <SelectItem key={f.id} value={f.id!}>{f.nombre}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>

                    {formData.fincaId && (
                      <div className="grid grid-cols-1 gap-3 pt-1 animate-in fade-in slide-in-from-top-2 duration-300">
                        <div className="space-y-1.5">
                          <Label className="text-[9px] font-bold">Potrero / División</Label>
                          <Select value={formData.potreroId} onValueChange={v => setFormData({...formData, potreroId: v})}>
                            <SelectTrigger className="h-9"><SelectValue placeholder="No definido" /></SelectTrigger>
                            <SelectContent>{potreros.map(p => <SelectItem key={p.id} value={p.id!}>{p.nombre}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1.5">
                            <Label className="text-[9px] font-bold">Lote</Label>
                            <Select value={formData.loteId} onValueChange={v => setFormData({...formData, loteId: v})}>
                              <SelectTrigger className="h-9"><SelectValue placeholder="Ninguno" /></SelectTrigger>
                              <SelectContent>{lotes.map(l => <SelectItem key={l.id} value={l.id!}>{l.nombre}</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[9px] font-bold">Grupo</Label>
                            <Select value={formData.grupoId} onValueChange={v => setFormData({...formData, grupoId: v})}>
                              <SelectTrigger className="h-9"><SelectValue placeholder="Ninguno" /></SelectTrigger>
                              <SelectContent>{grupos.map(g => <SelectItem key={g.id} value={g.id!}>{g.nombre}</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="text-[10px] font-black uppercase text-accent flex items-center gap-2 border-b pb-1">
                    <History className="w-3.5 h-3.5" /> Linaje / Progenitores
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5"><Label className="text-[9px] font-bold">Padre (Chapa)</Label><Input defaultValue={formData.padreId} onChange={e => setFormData({...formData, padreId: e.target.value.toUpperCase()})} placeholder="Ej: 001" className="h-9" /></div>
                    <div className="space-y-1.5"><Label className="text-[9px] font-bold">Madre (Chapa)</Label><Input defaultValue={formData.madreId} onChange={e => setFormData({...formData, madreId: e.target.value.toUpperCase()})} placeholder="Ej: V-45" className="h-9" /></div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black text-muted-foreground">Observaciones Generales</Label>
                  <Textarea defaultValue={formData.observaciones} onChange={e => setFormData({...formData, observaciones: e.target.value})} placeholder="Detalles médicos o de crianza..." className="h-20 resize-none text-xs" />
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 border-t pt-4">
              <Button type="button" variant="ghost" onClick={() => setIsCreateOpen(false)}>Cerrar</Button>
              <Button type="submit" className="bg-primary font-bold px-12 h-11" disabled={saving || !formData.fincaId}>
                {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                Ingresar Animal al Hato
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function KPICard({ title, value, icon }: { title: string, value: string, icon: React.ReactNode }) {
  return (
    <Card className="border-none shadow-sm bg-white overflow-hidden">
      <CardContent className="p-5 flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest leading-none mb-1">{title}</p>
          <p className="text-3xl font-data font-bold text-primary leading-none">{value}</p>
        </div>
        <div className="bg-muted/50 p-3 rounded-2xl">{icon}</div>
      </CardContent>
    </Card>
  );
}
