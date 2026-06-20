
"use client";

import { useState, useMemo } from "react";
import { useCollection, useFirestore } from "@/firebase";
import { Empresa } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
  Clock,
  Mail,
  Smartphone,
  CheckCircle2,
  XCircle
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

  // Filtros
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  
  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  // Diálogos
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedEmpresa, setSelectedEmpresa] = useState<Empresa | null>(null);
  const [saving, setSaving] = useState(false);

  // Estadísticas
  const stats = useMemo(() => {
    const data = empresasRaw as Empresa[];
    const total = data.length;
    const activas = data.filter(e => e.estado === 'ACTIVO').length;
    const suspendidas = data.filter(e => e.estado === 'SUSPENDIDO').length;
    const canceladas = data.filter(e => e.estado === 'CANCELADO').length;
    
    const hoy = new Date();
    const proximoMes = addDays(hoy, 30);
    const proximasAVencer = data.filter(e => {
      const vDate = e.fechaVencimiento instanceof Timestamp 
        ? e.fechaVencimiento.toDate() 
        : new Date(e.fechaVencimiento as string);
      return isAfter(vDate, hoy) && isBefore(vDate, proximoMes);
    }).length;

    return { total, activas, suspendidas, canceladas, proximasAVencer };
  }, [empresasRaw]);

  // Filtrado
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

      toast({ title: "Empresa registrada", description: "Se ha creado la empresa correctamente." });
      setIsCreateOpen(false);
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "No se pudo registrar la empresa." });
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

      toast({ title: "Empresa actualizada", description: "Cambios guardados con éxito." });
      setIsEditOpen(false);
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "No se pudo actualizar." });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
        <p className="text-muted-foreground animate-pulse font-medium">Sincronizando empresas...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Consola de Administración</h1>
          <p className="text-sm text-muted-foreground">Gestión centralizada de Clientes y Licencias.</p>
        </div>
        
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-secondary text-white gap-2 font-bold h-11">
              <Plus className="w-4 h-4" /> Registrar Empresa
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <form onSubmit={handleCreateEmpresa}>
              <DialogHeader>
                <DialogTitle>Nueva Empresa Cliente</DialogTitle>
                <DialogDescription>Ingresa los datos fiscales y de licenciamiento.</DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-6">
                <div className="md:col-span-2 space-y-2">
                  <Label>Razón Social</Label>
                  <Input name="razonSocial" required placeholder="Nombre legal" />
                </div>
                <div className="space-y-2">
                  <Label>NIT</Label>
                  <Input name="nit" required placeholder="000.000.000-0" />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input name="email" type="email" required placeholder="admin@empresa.com" />
                </div>
                <div className="space-y-2">
                  <Label>Teléfono</Label>
                  <Input name="telefono" required placeholder="Celular o Fijo" />
                </div>
                <div className="space-y-2">
                  <Label>Dirección</Label>
                  <Input name="direccion" required placeholder="Sede" />
                </div>
                <div className="space-y-2">
                  <Label>Tipo Licencia</Label>
                  <Select name="tipoLicencia" defaultValue="BASICO">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="BASICO">Básico</SelectItem>
                      <SelectItem value="PREMIUM">Premium</SelectItem>
                      <SelectItem value="EMPRESARIAL">Empresarial</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Capacidad Fincas</Label>
                  <Input name="maxFincas" type="number" defaultValue={1} required min={1} />
                </div>
                <div className="md:col-span-2 space-y-2">
                  <Label>Vencimiento Licencia</Label>
                  <Input name="fechaVencimiento" type="date" required />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setIsCreateOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={saving}>
                  {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                  Crear Registro
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Total" value={stats.total.toString()} icon={<Building2 className="w-5 h-5" />} color="bg-primary/10 text-primary" />
        <StatCard title="Activas" value={stats.activas.toString()} icon={<CheckCircle2 className="w-5 h-5" />} color="bg-secondary/10 text-secondary" />
        <StatCard title="Suspendidas" value={stats.suspendidas.toString()} icon={<AlertTriangle className="w-5 h-5" />} color="bg-accent/10 text-accent" />
        <StatCard title="Canceladas" value={stats.canceladas.toString()} icon={<XCircle className="w-5 h-5" />} color="bg-destructive/10 text-destructive" />
        <StatCard title="Vencen pronto" value={stats.proximasAVencer.toString()} icon={<Clock className="w-5 h-5" />} color="bg-destructive/20 text-destructive" />
      </div>

      <Card className="border-none shadow-sm overflow-hidden">
        <div className="p-4 border-b bg-muted/20 flex flex-col lg:flex-row gap-4">
          <div className="relative flex-grow">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Buscar por Razón Social, NIT o Email..." 
              className="pl-10 bg-white"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
          <div className="flex gap-2">
            <Select value={statusFilter} onValueChange={(val) => { setStatusFilter(val); setCurrentPage(1); }}>
              <SelectTrigger className="w-[180px] bg-white"><SelectValue placeholder="Estado" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos</SelectItem>
                <SelectItem value="ACTIVO">Activo</SelectItem>
                <SelectItem value="SUSPENDIDO">Suspendido</SelectItem>
                <SelectItem value="CANCELADO">Cancelado</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" onClick={() => { setSearchTerm(""); setStatusFilter("ALL"); setCurrentPage(1); }}>
              <FilterX className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Tabla Desktop */}
        <div className="hidden md:block">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead className="font-bold">Empresa</TableHead>
                <TableHead className="font-bold">NIT</TableHead>
                <TableHead className="font-bold">Licencia</TableHead>
                <TableHead className="font-bold">Estado</TableHead>
                <TableHead className="font-bold text-center">Fincas</TableHead>
                <TableHead className="font-bold text-right">Vencimiento</TableHead>
                <TableHead className="w-20"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedEmpresas.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-muted-foreground italic">No se encontraron registros.</TableCell>
                </TableRow>
              ) : (
                paginatedEmpresas.map((e) => (
                  <EmpresaTableRow 
                    key={e.id} 
                    empresa={e} 
                    onEdit={() => { setSelectedEmpresa(e); setIsEditOpen(true); }} 
                  />
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Vista Mobile (Cards) */}
        <div className="grid grid-cols-1 gap-4 md:hidden p-4 bg-muted/5">
          {paginatedEmpresas.map((e) => (
            <EmpresaMobileCard 
              key={e.id} 
              empresa={e} 
              onEdit={() => { setSelectedEmpresa(e); setIsEditOpen(true); }} 
            />
          ))}
        </div>

        {/* Paginador Avanzado */}
        <div className="p-4 border-t bg-muted/10 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground">
            <span>Mostrando {totalRecords > 0 ? startIndex + 1 : 0} al {endIndex} de {totalRecords} empresas</span>
            <div className="flex items-center gap-2">
              <span>Filas:</span>
              <Select value={pageSize.toString()} onValueChange={(v) => { setPageSize(Number(v)); setCurrentPage(1); }}>
                <SelectTrigger className="h-8 w-16 bg-white"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5</SelectItem>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="15">15</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>
              <ChevronsLeft className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} disabled={currentPage === 1}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <div className="px-4 text-xs font-bold text-primary">Pág {currentPage} de {totalPages || 1}</div>
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} disabled={currentPage === totalPages || totalPages === 0}>
              <ChevronRight className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || totalPages === 0}>
              <ChevronsRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Diálogo Edición */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[600px]">
          {selectedEmpresa && (
            <form onSubmit={handleUpdateEmpresa}>
              <DialogHeader>
                <DialogTitle>Gestionar Empresa: {selectedEmpresa.razonSocial}</DialogTitle>
                <DialogDescription>Actualiza el estado o términos de la licencia.</DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-6">
                <div className="md:col-span-2 space-y-2">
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
                  <Label>Estado de Cuenta</Label>
                  <Select name="estado" defaultValue={selectedEmpresa.estado}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVO">Activo</SelectItem>
                      <SelectItem value="SUSPENDIDO">Suspendido</SelectItem>
                      <SelectItem value="CANCELADO">Cancelado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Plan</Label>
                  <Select name="tipoLicencia" defaultValue={selectedEmpresa.tipoLicencia}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="BASICO">Básico</SelectItem>
                      <SelectItem value="PREMIUM">Premium</SelectItem>
                      <SelectItem value="EMPRESARIAL">Empresarial</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Capacidad Fincas</Label>
                  <Input name="maxFincas" type="number" defaultValue={selectedEmpresa.maxFincas} required />
                </div>
                <div className="space-y-2">
                  <Label>Vencimiento</Label>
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
                <div className="md:col-span-2 space-y-2">
                  <Label>Dirección</Label>
                  <Input name="direccion" defaultValue={selectedEmpresa.direccion} required />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setIsEditOpen(false)}>Cancelar</Button>
                <Button type="submit" className="bg-primary text-white" disabled={saving}>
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

// Helpers
function StatCard({ title, value, icon, color }: { title: string, value: string, icon: React.ReactNode, color: string }) {
  return (
    <Card className="border-none shadow-sm">
      <CardContent className="pt-6">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${color}`}>{icon}</div>
          <div>
            <p className="text-[10px] font-black uppercase text-muted-foreground tracking-tighter leading-none mb-1">{title}</p>
            <p className="text-xl font-data font-bold text-primary">{value}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function EmpresaTableRow({ empresa, onEdit }: { empresa: Empresa, onEdit: () => void }) {
  const { expirationDate, badgeClass } = getExpirationMetadata(empresa);

  return (
    <TableRow className="group">
      <TableCell>
        <div className="flex flex-col">
          <Link href={`/dashboard/admin/empresas/${empresa.id}`} className="font-bold text-primary hover:text-accent transition-colors leading-tight">
            {empresa.razonSocial}
          </Link>
          <span className="text-[10px] text-muted-foreground">{empresa.email}</span>
        </div>
      </TableCell>
      <TableCell className="font-data text-xs">{empresa.nit}</TableCell>
      <TableCell><Badge variant="outline" className="text-[9px] font-black uppercase tracking-tighter">{empresa.tipoLicencia}</Badge></TableCell>
      <TableCell>
        <Badge className={cn("text-[9px] font-black", getStatusColor(empresa.estado))}>
          {empresa.estado}
        </Badge>
      </TableCell>
      <TableCell className="text-center font-bold">{empresa.maxFincas}</TableCell>
      <TableCell className="text-right">
        <Badge className={cn("font-data border-none px-3 text-[10px]", badgeClass)}>
          {format(expirationDate, "dd/MM/yyyy")}
        </Badge>
      </TableCell>
      <TableCell>
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onEdit}><Edit className="w-4 h-4" /></Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
            <Link href={`/dashboard/admin/empresas/${empresa.id}`}><ChevronRight className="w-4 h-4" /></Link>
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

function EmpresaMobileCard({ empresa, onEdit }: { empresa: Empresa, onEdit: () => void }) {
  const { expirationDate, badgeClass } = getExpirationMetadata(empresa);

  return (
    <Card className="border shadow-none overflow-hidden">
      <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
        <Link href={`/dashboard/admin/empresas/${empresa.id}`} className="font-bold text-primary truncate flex-1 pr-2">
          {empresa.razonSocial}
        </Link>
        <Badge className={cn("text-[9px] font-black uppercase shrink-0", getStatusColor(empresa.estado))}>
          {empresa.estado}
        </Badge>
      </CardHeader>
      <CardContent className="p-4 pt-0 space-y-3">
        <div className="flex items-center gap-2 text-[10px] text-muted-foreground mb-2">
          <Smartphone className="w-3 h-3" /> {empresa.telefono} | <Mail className="w-3 h-3" /> {empresa.email}
        </div>
        <div className="grid grid-cols-2 gap-2 py-2 border-t border-b bg-muted/5">
          <div>
            <p className="text-[9px] uppercase font-bold text-muted-foreground">NIT</p>
            <p className="text-xs font-data">{empresa.nit}</p>
          </div>
          <div className="text-right">
            <p className="text-[9px] uppercase font-bold text-muted-foreground">Licencia</p>
            <Badge variant="outline" className="text-[9px] h-5 px-2 font-black">{empresa.tipoLicencia}</Badge>
          </div>
        </div>
        <div className="flex justify-between items-end gap-2 pt-1">
          <div className="flex-1">
            <p className="text-[9px] uppercase font-bold text-muted-foreground mb-1">Vence en</p>
            <Badge className={cn("font-data border-none px-3 w-full justify-center h-7 text-[10px]", badgeClass)}>
              {format(expirationDate, "dd/MM/yyyy")}
            </Badge>
          </div>
          <div className="flex gap-1 shrink-0">
            <Button variant="outline" size="sm" className="h-9 w-9 p-0" onClick={onEdit}><Edit className="w-4 h-4" /></Button>
            <Button size="sm" className="h-9 px-3" asChild>
              <Link href={`/dashboard/admin/empresas/${empresa.id}`}><ChevronRight className="w-4 h-4" /></Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function getExpirationMetadata(empresa: Empresa) {
  const expirationDate = empresa.fechaVencimiento instanceof Timestamp 
    ? empresa.fechaVencimiento.toDate() 
    : new Date(empresa.fechaVencimiento as string);
  
  const daysRemaining = differenceInDays(expirationDate, new Date());
  
  let badgeClass = "bg-muted text-muted-foreground";
  if (daysRemaining < 10) {
    badgeClass = "bg-destructive text-white";
  } else if (daysRemaining < 30) {
    badgeClass = "bg-accent text-primary";
  }

  return { expirationDate, badgeClass };
}

function getStatusColor(estado: string) {
  switch (estado) {
    case 'ACTIVO': return 'bg-secondary/10 text-secondary border-secondary/20';
    case 'SUSPENDIDO': return 'bg-accent/10 text-accent border-accent/20';
    case 'CANCELADO': return 'bg-destructive/10 text-destructive border-destructive/20';
    default: return 'bg-muted text-muted-foreground';
  }
}
