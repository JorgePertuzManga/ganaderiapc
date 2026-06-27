"use client";

import { useState, useMemo, useEffect } from "react";
import { useFirestore, useCollection, useUser, useDoc } from "@/firebase";
import { 
  Animal, 
  Finca, 
  UsuarioEmpresa
} from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Download, 
  Dog as Cow, 
  Loader2, 
  MapPin, 
  Layers, 
  Activity,
  CheckCircle2,
  TrendingUp,
  Stamp,
  Trash2,
  Edit,
  AlertTriangle,
  Info
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { 
  collection, 
  doc, 
  query, 
  where, 
  getDocs, 
  limit, 
  writeBatch, 
  increment 
} from "firebase/firestore";
import { DataTableFilterBar } from "@/components/DataTableFilterBar";
import { DataTablePagination } from "@/components/DataTablePagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle 
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import { deleteAnimalPhotos } from "@/app/actions/animal-actions";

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

  const fincas = (fincasRaw as Finca[]) || [];
  const animales = (animalesRaw as Animal[]) || [];

  const [activeFincaId, setActiveFincaId] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Estados para la eliminación
  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
  const [animalToDelete, setAnimalToDelete] = useState<Animal | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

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

  const handleDeleteClick = (a: Animal) => {
    setAnimalToDelete(a);
    setIsDeleteAlertOpen(true);
  };

  const confirmDelete = async () => {
    if (!animalToDelete || !empresaId) return;
    
    setIsDeleting(true);
    try {
      // 1. ELIMINAR FOTOS DE CLOUDINARY PRIMERO
      if (animalToDelete.fotos && animalToDelete.fotos.length > 0) {
        const photoCleanup = await deleteAnimalPhotos(animalToDelete.fotos);
        if (!photoCleanup.success) {
          console.warn("Advertencia: No se pudieron borrar algunas fotos de Cloudinary:", photoCleanup.error);
        }
      }

      // 2. PROCEDER CON EL BORRADO EN FIRESTORE (BATCH)
      const batch = writeBatch(db);
      const UGG_VAL = 1;

      // Eliminar documento del animal
      batch.delete(doc(db, `empresas/${empresaId}/animales`, animalToDelete.id!));

      // Si estaba en oferta, eliminar del marketplace
      if (animalToDelete.enOferta) {
        batch.delete(doc(db, "animalesOfertados", animalToDelete.id!));
      }

      // Revertir cargas (U.G.G) en las ubicaciones
      if (animalToDelete.potreroId) {
        batch.update(doc(db, `empresas/${empresaId}/fincas/${animalToDelete.fincaId}/potreros`, animalToDelete.potreroId), {
          cargaActual: increment(-UGG_VAL)
        });
      }
      if (animalToDelete.loteId) {
        batch.update(doc(db, `empresas/${empresaId}/fincas/${animalToDelete.fincaId}/lotes`, animalToDelete.loteId), {
          cargaActual: increment(-UGG_VAL)
        });
      }
      if (animalToDelete.grupoId) {
        batch.update(doc(db, `empresas/${empresaId}/fincas/${animalToDelete.fincaId}/grupos`, animalToDelete.grupoId), {
          cargaActual: increment(-UGG_VAL)
        });
      }

      await batch.commit();
      
      toast({ 
        title: "Ejemplar Eliminado", 
        description: `El animal #${animalToDelete.consecutivo} y sus fotos han sido removidos.` 
      });
      
      setIsDeleteAlertOpen(false);
      setAnimalToDelete(null);
    } catch (e) {
      console.error("Error al eliminar animal:", e);
      toast({ 
        variant: "destructive", 
        title: "Error Crítico", 
        description: "No se pudo completar la eliminación del registro." 
      });
    } finally {
      setIsDeleting(false);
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
            <select 
              value={activeFincaId} 
              onChange={(e) => setActiveFincaId(e.target.value)}
              className="bg-transparent border-none focus:ring-0 text-[11px] font-black uppercase outline-none cursor-pointer"
            >
              <option value="ALL">Todo el Hato</option>
              {fincas.map(f => <option key={f.id} value={f.id!}>{f.nombre}</option>)}
            </select>
          </div>
          <Button asChild className="bg-primary hover:bg-secondary text-white font-bold gap-2 h-11 px-8 rounded-xl shadow-lg">
            <Link href="/dashboard/animals/create">
              <Plus className="w-5 h-5" /> Nuevo Animal
            </Link>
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
                      <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                        <Link href={`/dashboard/animals/${a.id}/edit`}>
                          <Edit className="w-3.5 h-3.5" />
                        </Link>
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/5" onClick={() => handleDeleteClick(a)}><Trash2 className="w-3.5 h-3.5" /></Button>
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
                      </div>
                      <div className="text-[10px] uppercase font-black text-muted-foreground">{a.nombre || 'Sin nombre'}</div>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-[9px] font-black border-primary/20 bg-primary/5 text-primary">
                    {a.categoriaAbreviatura}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-4 py-3 border-y border-muted-foreground/20 border-dashed">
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
                  <Button variant="outline" size="sm" className="h-9 px-4 font-bold text-primary border-primary/20" asChild>
                    <Link href={`/dashboard/animals/${a.id}/edit`}>Gestionar</Link>
                  </Button>
                  <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive bg-destructive/5" onClick={() => handleDeleteClick(a)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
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

      {/* MODAL DE ELIMINACIÓN ELEGANTE */}
      <AlertDialog open={isDeleteAlertOpen} onOpenChange={setIsDeleteAlertOpen}>
        <AlertDialogContent className="sm:max-w-[500px]">
          <AlertDialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="bg-destructive/10 p-3 rounded-full">
                <AlertTriangle className="w-6 h-6 text-destructive" />
              </div>
              <AlertDialogTitle className="text-2xl font-headline font-bold text-primary">¿Eliminar Ejemplar?</AlertDialogTitle>
            </div>
            <AlertDialogDescription className="text-sm text-muted-foreground leading-relaxed">
              Estás a punto de eliminar al animal <span className="font-bold text-primary">#{animalToDelete?.consecutivo} {animalToDelete?.nombre}</span>. 
              Esta acción es irreversible y realizará lo siguiente:
              <ul className="list-disc pl-5 mt-3 space-y-1 font-medium">
                <li><span className="text-primary font-bold">Eliminará físicamente las fotos</span> de Cloudinary.</li>
                <li>Eliminará la ficha técnica del inventario privado.</li>
                <li>Dará de baja la publicación en el marketplace si existía.</li>
                <li><span className="text-primary">Actualizará las métricas de carga (U.G.G)</span> en potreros, lotes y grupos vinculados.</li>
              </ul>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 mt-4">
            <AlertDialogCancel className="rounded-xl font-bold h-11">Cancelar y Volver</AlertDialogCancel>
            <AlertDialogAction 
              onClick={(e) => {
                e.preventDefault();
                confirmDelete();
              }}
              disabled={isDeleting}
              className="bg-destructive hover:bg-destructive/90 text-white font-bold h-11 px-8 rounded-xl shadow-lg"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Limpiando Datos...
                </>
              ) : (
                "Sí, Eliminar Todo"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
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
