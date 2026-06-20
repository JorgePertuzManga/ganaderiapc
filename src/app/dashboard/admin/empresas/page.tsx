
"use client";

import { useState, useMemo } from "react";
import { useCollection, useFirestore } from "@/firebase";
import { Empresa } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { 
  Building2, 
  Plus, 
  Search, 
  ChevronRight, 
  Loader2, 
  Globe, 
  Calendar, 
  Edit, 
  MoreVertical, 
  ChevronLeft, 
  ChevronsLeft, 
  ChevronsRight, 
  FilterX,
  AlertTriangle,
  Clock
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { collection, addDoc, updateDoc, doc, serverTimestamp, Timestamp } from "firebase/firestore";
import Link from "next/link";
import { format, addDays, isBefore, isAfter, differenceInDays } from "date-fns";
import { cn } from "@/lib/utils";

export default function EmpresasAdminPage() {
  const { data: empresasRaw, loading } = useCollection("empresas");
  const db = useFirestore();
  const { toast } = useToast();

  // Estados para Filtros e Inteligencia
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  
  // Estados para Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  // Estados para Diálogos (Crear/Editar)
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedEmpresa, setSelectedEmpresa] = useState<Empresa | null>(null);
  const [saving, setSaving] = useState(false);

  // Cálculos Estadísticos
  const stats = useMemo(() => {
    const total = empresasRaw.length;
    const activas = (empresasRaw as Empresa[]).filter(e => e.estado === 'ACTIVO').length;
    const inactivas = (empresasRaw as Empresa[]).filter(e => e.estado === 'SUSPENDIDO' || e.estado === 'CANCELADO').length;
    
    const hoy = new Date();
    const proximoMes = addDays(hoy, 30);
    const proximasAVencer = (empresasRaw as Empresa[]).filter(e => {
      const vDate = e.fechaVencimiento instanceof Timestamp 
        ? e.fechaVencimiento.toDate() 
        : new Date(e.fechaVencimiento as string);
      return isAfter(vDate, hoy) && isBefore(vDate, proximoMes);
    }).length;

    return { total, activas, inactivas, proximasAVencer };
  }, [empresasRaw]);

  // Filtrado Inteligente para la Tabla
  const filteredEmpresas = useMemo(() => {
    return (empresasRaw as Empresa[]).filter((emp) => {
      const matchesSearch = 
        emp.razonSocial.toLowerCase().includes(searchTerm.toLowerCase()) || 
        emp.nit.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.email.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === "ALL" || emp.estado === statusFilter;
      
      return matchesSearch && matchesStatus;
    });
  }, [empresasRaw, searchTerm, statusFilter]);

  // Lógica de Paginación
  const totalRecords = filteredEmpresas.length;
  const totalPages = Math.ceil(totalRecords / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalRecords);
  const paginatedEmpresas = filteredEmpresas.slice(startIndex, endIndex);

  const handleCreateEmpresa = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    const formData = new FormData(e.currentTarget);
    
    try {
      const fechaVenc = formData.get("fechaVencimiento") as string;
      
      await addDoc(collection(db, "empresas"), {
        razonSocial: formData.get("razonSocial"),
        nit: formData.get("nit"),
        email: formData.get("email"),
        telefono: formData.get("telefono"),
        direccion: formData.get("direccion"),
        estado: "ACTIVO",
        tipoLicencia: formData.get("tipoLicencia"),
        maxFincas: Number(formData.get("maxFincas")),
        fechaRegistro: serverTimestamp(),
        fechaVencimiento: Timestamp.fromDate(new Date(fechaVenc)),
      });

      toast({ title: "Empresa creada", description: "La empresa ha sido registrada correctamente." });
      setIsCreateOpen(false);
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "No se pudo crear la empresa." });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateEmpresa = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedEmpresa?.id) return;
    setSaving(true);
    const formData = new FormData(e.currentTarget);
    
    try {
      const fechaVenc = formData.get("fechaVencimiento") as string;
      const empRef = doc(db, "empresas", selectedEmpresa.id);
      
      await updateDoc(empRef, {
        razonSocial: formData.get("razonSocial"),
        nit: formData.get("nit"),
        email: formData.get("email"),
        telefono: formData.get("telefono"),
        direccion: formData.get("direccion"),
        estado: formData.get("estado"),
        tipoLicencia: formData.get("tipoLicencia"),
        maxFincas: Number(formData.get("maxFincas")),
        fechaVencimiento: Timestamp.fromDate(new Date(fechaVenc)),
      });

      toast({ title: "Empresa actualizada", description: "Los cambios se guardaron con éxito." });
      setIsEditOpen(false);
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Error al actualizar la empresa." });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
        <p className="text-muted-foreground animate-pulse">Cargando empresas...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Gestión de Empresas</h1>
          <p className="text-muted-foreground">Administra los clientes y licencias del sistema.</p>
        </div>
        
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary text-white gap-2 font-bold h-11">
              <Plus className="w-4 h-4" /> Nueva Empresa
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <form onSubmit={handleCreateEmpresa}>
              <DialogHeader>
                <DialogTitle>Registrar Nueva Empresa</DialogTitle>
                <DialogDescription>Completa los datos para dar de alta un nuevo cliente.</DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-4 py-6">
                <div className="col-span-2 space-y-2">
                  <Label>Razón Social</Label>
                  <Input name="razonSocial" required placeholder="Nombre legal de la empresa" />
                </div>
                <div className="space-y-2">
                  <Label>NIT</Label>
                  <Input name="nit" required placeholder="123456789-0" />
                </div>
                <div className="space-y-2">
                  <Label>Email Corporativo</Label>
                  <Input name="email" type="email" required placeholder="admin@empresa.com" />
                </div>
                <div className="space-y-2">
                  <Label>Teléfono</Label>
                  <Input name="telefono" required placeholder="(+57) ..." />
                </div>
                <div className="space-y-2">
                  <Label>Dirección</Label>
                  <Input name="direccion" required placeholder="Sede principal" />
                </div>
                <div className="space-y-2">
                  <Label>Tipo de Licencia</Label>
                  <Select name="tipoLicencia" defaultValue="BASICO">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="BASICO">Básico</SelectItem>
                      <SelectItem value="PREMIUM">Premium</SelectItem>
                      <SelectItem value="EMPRESARIAL">Empresarial</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Max Fincas</Label>
                  <Input name="maxFincas" type="number" defaultValue={1} required />
                </div>
                <div className="col-span-2 space-y-2">
                  <Label>Fecha de Vencimiento Licencia</Label>
                  <Input name="fechaVencimiento" type="date" required />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={saving}>
                  {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                  Crear Empresa
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Empresas" value={stats.total.toString()} icon={<Building2 className="w-6 h-6 text-primary" />} color="bg-primary/10" />
        <StatCard title="Activas" value={stats.activas.toString()} icon={<Globe className="w-6 h-6 text-secondary" />} color="bg-secondary/10" />
        <StatCard title="Inactivas" value={stats.inactivas.toString()} icon={<AlertTriangle className="w-6 h-6 text-destructive" />} color="bg-destructive/10" />
        <StatCard title="Próximas a vencer" value={stats.proximasAVencer.toString()} icon={<Clock className="w-6 h-6 text-accent" />} color="bg-accent/10" />
      </div>

      <Card className="border-none shadow-sm overflow-hidden">
        <div className="p-4 border-b bg-muted/20 flex flex-col md:flex-row gap-4">
          <div className="relative flex-grow">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Filtrar por nombre, NIT o email..." 
              className="pl-10 h-11 bg-white"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
          <Select 
            value={statusFilter} 
            onValueChange={(val) => {
              setStatusFilter(val);
              setCurrentPage(1);
            }}
          >
            <SelectTrigger className="w-full md:w-[180px] bg-white h-11">
              <SelectValue placeholder="Estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos los estados</SelectItem>
              <SelectItem value="ACTIVO">Activo</SelectItem>
              <SelectItem value="SUSPENDIDO">Suspendido</SelectItem>
              <SelectItem value="CANCELADO">Cancelado</SelectItem>
            </SelectContent>
          </Select>
          <Button 
            variant="ghost" 
            className="h-11 px-3 text-muted-foreground"
            onClick={() => {
              setSearchTerm("");
              setStatusFilter("ALL");
              setCurrentPage(1);
            }}
          >
            <FilterX className="w-4 h-4 mr-2" /> Limpiar
          </Button>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="font-bold">Empresa</TableHead>
              <TableHead className="font-bold">Identificación (NIT)</TableHead>
              <TableHead className="font-bold">Licencia</TableHead>
              <TableHead className="font-bold">Estado</TableHead>
              <TableHead className="font-bold text-center">Fincas Max</TableHead>
              <TableHead className="font-bold text-right">Vencimiento</TableHead>
              <TableHead className="w-20"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedEmpresas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center text-muted-foreground italic">
                  {empresasRaw.length === 0 ? "No hay empresas registradas aún." : "No se encontraron resultados para los filtros aplicados."}
                </TableCell>
              </TableRow>
            ) : (
              paginatedEmpresas.map((e) => {
                const expirationDate = e.fechaVencimiento instanceof Timestamp 
                  ? e.fechaVencimiento.toDate() 
                  : new Date(e.fechaVencimiento as string);
                
                const daysRemaining = differenceInDays(expirationDate, new Date());
                
                let expirationBadgeClass = "bg-muted text-muted-foreground";
                if (daysRemaining < 10) {
                  expirationBadgeClass = "bg-destructive text-white";
                } else if (daysRemaining < 30) {
                  expirationBadgeClass = "bg-accent text-primary";
                }

                return (
                  <TableRow key={e.id} className="hover:bg-muted/30 transition-colors group">
                    <TableCell>
                      <div className="flex flex-col">
                        <Link href={`/dashboard/admin/empresas/${e.id}`} className="font-bold text-primary hover:text-accent transition-colors">
                          {e.razonSocial}
                        </Link>
                        <span className="text-[10px] text-muted-foreground">{e.email}</span>
                      </div>
                    </TableCell>
                    <TableCell className="font-data">{e.nit}</TableCell>
                    <TableCell><Badge variant="outline" className="font-bold text-[10px] uppercase">{e.tipoLicencia}</Badge></TableCell>
                    <TableCell>
                      <Badge className={
                        e.estado === 'ACTIVO' ? 'bg-secondary' : 
                        e.estado === 'SUSPENDIDO' ? 'bg-destructive' : 'bg-muted text-muted-foreground'
                      }>
                        {e.estado}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center font-bold">{e.maxFincas}</TableCell>
                    <TableCell className="text-right">
                      <Badge className={cn("font-data border-none px-3", expirationBadgeClass)}>
                        {format(expirationDate, "dd/MM/yyyy")}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-2">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-muted-foreground hover:text-primary"
                          onClick={() => {
                            setSelectedEmpresa(e);
                            setIsEditOpen(true);
                          }}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" asChild>
                          <Link href={`/dashboard/admin/empresas/${e.id}`}>
                            <ChevronRight className="w-4 h-4" />
                          </Link>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>

        {/* Paginación Moderna */}
        <div className="p-4 border-t bg-muted/10 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <p className="text-xs text-muted-foreground font-medium">
              Mostrando <span className="font-bold text-primary">{totalRecords > 0 ? startIndex + 1 : 0}</span> al <span className="font-bold text-primary">{endIndex}</span> de <span className="font-bold text-primary">{totalRecords}</span> empresas
            </p>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Filas:</span>
              <Select 
                value={pageSize.toString()} 
                onValueChange={(val) => {
                  setPageSize(Number(val));
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="h-8 w-[70px] bg-white text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5</SelectItem>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="15">15</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <Button 
              variant="outline" 
              size="icon" 
              className="h-8 w-8" 
              onClick={() => setCurrentPage(1)} 
              disabled={currentPage === 1}
            >
              <ChevronsLeft className="w-4 h-4" />
            </Button>
            <Button 
              variant="outline" 
              size="icon" 
              className="h-8 w-8" 
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} 
              disabled={currentPage === 1}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            
            <div className="flex items-center px-4">
              <span className="text-xs font-bold text-primary">Página {currentPage} de {totalPages || 1}</span>
            </div>

            <Button 
              variant="outline" 
              size="icon" 
              className="h-8 w-8" 
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} 
              disabled={currentPage === totalPages || totalPages === 0}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
            <Button 
              variant="outline" 
              size="icon" 
              className="h-8 w-8" 
              onClick={() => setCurrentPage(totalPages)} 
              disabled={currentPage === totalPages || totalPages === 0}
            >
              <ChevronsRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Diálogo de Edición */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[600px]">
          {selectedEmpresa && (
            <form onSubmit={handleUpdateEmpresa}>
              <DialogHeader>
                <DialogTitle>Editar Empresa: {selectedEmpresa.razonSocial}</DialogTitle>
                <DialogDescription>Modifica los parámetros de la licencia o datos de contacto.</DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-4 py-6">
                <div className="col-span-2 space-y-2">
                  <Label>Razón Social</Label>
                  <Input name="razonSocial" defaultValue={selectedEmpresa.razonSocial} required />
                </div>
                <div className="space-y-2">
                  <Label>NIT</Label>
                  <Input name="nit" defaultValue={selectedEmpresa.nit} required />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input name="email" type="email" defaultValue={selectedEmpresa.email} required />
                </div>
                <div className="space-y-2">
                  <Label>Estado</Label>
                  <Select name="estado" defaultValue={selectedEmpresa.estado}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVO">Activo</SelectItem>
                      <SelectItem value="SUSPENDIDO">Suspendido</SelectItem>
                      <SelectItem value="CANCELADO">Cancelado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Tipo de Licencia</Label>
                  <Select name="tipoLicencia" defaultValue={selectedEmpresa.tipoLicencia}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="BASICO">Básico</SelectItem>
                      <SelectItem value="PREMIUM">Premium</SelectItem>
                      <SelectItem value="EMPRESARIAL">Empresarial</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Max Fincas</Label>
                  <Input name="maxFincas" type="number" defaultValue={selectedEmpresa.maxFincas} required />
                </div>
                <div className="space-y-2">
                  <Label>Vencimiento Licencia</Label>
                  <Input 
                    name="fechaVencimiento" 
                    type="date" 
                    defaultValue={selectedEmpresa.fechaVencimiento instanceof Timestamp ? format(selectedEmpresa.fechaVencimiento.toDate(), "yyyy-MM-dd") : ""} 
                    required 
                  />
                </div>
                <div className="space-y-2">
                  <Label>Teléfono</Label>
                  <Input name="telefono" defaultValue={selectedEmpresa.telefono} required />
                </div>
                <div className="col-span-2 space-y-2">
                  <Label>Dirección</Label>
                  <Input name="direccion" defaultValue={selectedEmpresa.direccion} required />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>Cancelar</Button>
                <Button type="submit" className="bg-primary" disabled={saving}>
                  {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Edit className="w-4 h-4 mr-2" />}
                  Guardar Cambios
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatCard({ title, value, icon, color }: { title: string, value: string, icon: React.ReactNode, color: string }) {
  return (
    <Card className="border-none shadow-sm">
      <CardContent className="pt-6">
        <div className="flex items-center gap-4">
          <div className={`p-2 ${color} rounded-lg`}>{icon}</div>
          <div>
            <p className="text-xs font-bold text-muted-foreground uppercase">{title}</p>
            <p className="text-2xl font-data font-bold">{value}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
