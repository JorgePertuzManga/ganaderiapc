
"use client";

import { useState, useMemo, useEffect } from "react";
import { useCollection, useFirestore, useUser, useDoc } from "@/firebase";
import { Empresa, UsuarioEmpresa } from "@/lib/types";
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
  ChevronRight, 
  Loader2, 
  Edit, 
  AlertTriangle,
  Clock,
  Mail,
  Smartphone,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Users,
  Dog as Cow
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
import { collection, addDoc, updateDoc, doc, serverTimestamp, Timestamp, query, where, getDocs } from "firebase/firestore";
import Link from "next/link";
import { format, addDays, isBefore, isAfter, differenceInDays } from "date-fns";
import { cn } from "@/lib/utils";
import { DataTablePagination } from "@/components/DataTablePagination";
import { DataTableFilterBar } from "@/components/DataTableFilterBar";
import { AccessDeniedState } from "@/components/AccessDeniedState";

export default function EmpresasAdminPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const { data: profile } = useDoc(user ? `users/${user.uid}` : null);
  
  const isGlobalAdmin = profile?.role === 'Administrator';
  
  const { data: allEmpresasRaw, loading: loadingAll } = useCollection(isGlobalAdmin ? "empresas" : null);
  const [businessmanEmpresas, setBusinessmanEmpresas] = useState<Empresa[]>([]);
  const [loadingBusinessman, setLoadingBusinessman] = useState(!isGlobalAdmin);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedEmpresa, setSelectedEmpresa] = useState<Empresa | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function fetchLinkedEmpresas() {
      if (!user?.email || isGlobalAdmin || !db) {
        if (isGlobalAdmin) setLoadingBusinessman(false);
        return;
      }
      
      setLoadingBusinessman(true);
      try {
        const email = user.email.toLowerCase().trim();
        const q = query(collection(db, "vinculaciones"), where("email", "==", email), where("activo", "==", true));
        const snap = await getDocs(q);
        
        const empresaIds = Array.from(new Set(snap.docs.map(doc => (doc.data() as UsuarioEmpresa).empresaId)));
        const empresasList: Empresa[] = [];

        for (const id of empresaIds) {
          const empSnap = await getDocs(query(collection(db, "empresas"), where("__name__", "==", id)));
          if (!empSnap.empty) {
            empresasList.push({ id: empSnap.docs[0].id, ...empSnap.docs[0].data() } as Empresa);
          }
        }
        setBusinessmanEmpresas(empresasList);
      } catch (error) {
        console.error("Error al cargar empresas del gerente:", error);
      } finally {
        setLoadingBusinessman(false);
      }
    }

    fetchLinkedEmpresas();
  }, [user, isGlobalAdmin, db]);

  const empresasRaw = isGlobalAdmin ? (allEmpresasRaw || []) : businessmanEmpresas;
  const loading = isGlobalAdmin ? loadingAll : loadingBusinessman;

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

  const filteredEmpresas = useMemo(() => {
    return (empresasRaw as Empresa[]).filter((emp) => {
      const matchesSearch = 
        emp.razonSocial?.toLowerCase().includes(searchTerm.toLowerCase()) || 
        emp.nit?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.email?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === "ALL" || emp.estado === statusFilter;
      
      return matchesSearch && matchesStatus;
    });
  }, [empresasRaw, searchTerm, statusFilter]);

  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, filteredEmpresas.length);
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
        maxUsuarios: Number(formData.get("maxUsuarios")),
        maxAnimales: Number(formData.get("maxAnimales")),
        fechaRegistro: serverTimestamp(),
        fechaVencimiento: Timestamp.fromDate(new Date(fechaVenc)),
      });
      toast({ title: "Empresa registrada" });
      setIsCreateOpen(false);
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
      await updateDoc(doc(db, "empresas", selectedEmpresa.id), {
        razonSocial: formData.get("razonSocial"),
        nit: formData.get("nit"),
        email: formData.get("email"),
        telefono: formData.get("telefono"),
        direccion: formData.get("direccion"),
        estado: formData.get("estado"),
        tipoLicencia: formData.get("tipoLicencia"),
        maxFincas: Number(formData.get("maxFincas")),
        maxUsuarios: Number(formData.get("maxUsuarios")),
        maxAnimales: Number(formData.get("maxAnimales")),
        fechaVencimiento: Timestamp.fromDate(new Date(fechaVenc)),
      });
      toast({ title: "Empresa actualizada" });
      setIsEditOpen(false);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
        <p className="text-muted-foreground animate-pulse font-medium">Sincronizando empresas vinculadas...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">
            {isGlobalAdmin ? "Consola de Administración" : "Mis Empresas Vinculadas"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isGlobalAdmin ? "Gestión centralizada de Clientes y Licencias." : "Acceso a la gestión de tus compañías ganaderas."}
          </p>
        </div>
        {isGlobalAdmin && (
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-secondary text-white gap-2 font-bold h-11">
                <Plus className="w-4 h-4" /> Registrar Empresa
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[700px] max-h-[95vh] overflow-y-auto">
              <form onSubmit={handleCreateEmpresa}>
                <DialogHeader>
                  <DialogTitle>Nueva Empresa Cliente</DialogTitle>
                  <DialogDescription>Ingresa los datos fiscales y los límites del paquete contratado.</DialogDescription>
                </DialogHeader>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-6">
                  <div className="md:col-span-2 space-y-2"><Label>Razón Social</Label><Input name="razonSocial" required /></div>
                  <div className="space-y-2"><Label>NIT</Label><Input name="nit" required /></div>
                  <div className="space-y-2"><Label>Email</Label><Input name="email" type="email" required /></div>
                  <div className="space-y-2"><Label>Teléfono</Label><Input name="telefono" required /></div>
                  <div className="space-y-2"><Label>Dirección</Label><Input name="direccion" required /></div>
                  
                  <div className="md:col-span-2 border-t pt-4 mt-2">
                    <p className="text-xs font-black uppercase text-accent mb-4">Límites del Paquete</p>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-2"><Label>Máx Fincas</Label><Input name="maxFincas" type="number" defaultValue={1} required /></div>
                      <div className="space-y-2"><Label>Máx Usuarios</Label><Input name="maxUsuarios" type="number" defaultValue={5} required /></div>
                      <div className="space-y-2"><Label>Máx Animales</Label><Input name="maxAnimales" type="number" defaultValue={100} required /></div>
                    </div>
                  </div>

                  <div className="space-y-2"><Label>Tipo Licencia</Label>
                    <Select name="tipoLicencia" defaultValue="BASICO">
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="BASICO">Básico</SelectItem>
                        <SelectItem value="PREMIUM">Premium</SelectItem>
                        <SelectItem value="EMPRESARIAL">Empresarial</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2"><Label>Vencimiento Licencia</Label><Input name="fechaVencimiento" type="date" required /></div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="ghost" onClick={() => setIsCreateOpen(false)}>Cancelar</Button>
                  <Button type="submit" disabled={saving}>{saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}Crear Registro</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {empresasRaw.length > 0 ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard title="Total" value={stats.total.toString()} icon={<Building2 className="w-5 h-5" />} color="bg-primary/10 text-primary" />
            <StatCard title="Activas" value={stats.activas.toString()} icon={<CheckCircle2 className="w-5 h-5" />} color="bg-secondary/10 text-secondary" />
            <StatCard title="Suspendidas" value={stats.suspendidas.toString()} icon={<AlertTriangle className="w-5 h-5" />} color="bg-accent/10 text-accent" />
            <StatCard title="Canceladas" value={stats.canceladas.toString()} icon={<XCircle className="w-5 h-5" />} color="bg-destructive/10 text-destructive" />
            <StatCard title="Vencen pronto" value={stats.proximasAVencer.toString()} icon={<Clock className="w-5 h-5" />} color="bg-destructive/20 text-destructive" />
          </div>

          <Card className="border-none shadow-sm overflow-hidden">
            <DataTableFilterBar 
              searchValue={searchTerm}
              onSearchChange={(val) => { setSearchTerm(val); setCurrentPage(1); }}
              placeholder="Buscar por Razón Social, NIT o Email..."
              onClear={() => { setSearchTerm(""); setStatusFilter("ALL"); setCurrentPage(1); }}
            >
              <Select value={statusFilter} onValueChange={(val) => { setStatusFilter(val); setCurrentPage(1); }}>
                <SelectTrigger className="w-[180px] bg-white text-xs font-bold"><SelectValue placeholder="Estado" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Todos</SelectItem>
                  <SelectItem value="ACTIVO">Activo</SelectItem>
                  <SelectItem value="SUSPENDIDO">Suspendido</SelectItem>
                  <SelectItem value="CANCELADO">Cancelado</SelectItem>
                </SelectContent>
              </Select>
            </DataTableFilterBar>

            <div className="hidden md:block">
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow>
                    <TableHead className="font-bold">Empresa</TableHead>
                    <TableHead className="font-bold">NIT</TableHead>
                    <TableHead className="font-bold">Plan</TableHead>
                    <TableHead className="font-bold">Estado</TableHead>
                    <TableHead className="font-bold text-center">Capacidad (F/U/A)</TableHead>
                    <TableHead className="font-bold text-right">Vencimiento</TableHead>
                    <TableHead className="w-20"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedEmpresas.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="h-32 text-center text-muted-foreground italic">No se encontraron registros.</TableCell></TableRow>
                  ) : (
                    paginatedEmpresas.map((e) => (
                      <EmpresaTableRow key={e.id} empresa={e} onEdit={() => { setSelectedEmpresa(e); setIsEditOpen(true); }} isGlobalAdmin={isGlobalAdmin} />
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="grid grid-cols-1 gap-4 md:hidden p-4 bg-muted/5">
              {paginatedEmpresas.map((e) => (
                <EmpresaMobileCard key={e.id} empresa={e} onEdit={() => { setSelectedEmpresa(e); setIsEditOpen(true); }} isGlobalAdmin={isGlobalAdmin} />
              ))}
            </div>

            <DataTablePagination 
              totalItems={filteredEmpresas.length}
              pageSize={pageSize}
              onPageSizeChange={setPageSize}
              currentPage={currentPage}
              onPageChange={setCurrentPage}
              label="empresas"
            />
          </Card>
        </>
      ) : (
        <AccessDeniedState 
          title="Aún no tienes empresas vinculadas"
          description="Como Gerente (Businessman), un Administrador Global debe asignarte a una o más empresas para que puedas gestionarlas."
          userEmail={user?.email}
          icon={ShieldAlert}
          footerDescription={`Contacta al administrador principal de GanaderíaPC y bríndale tu correo electrónico: ${user?.email}. Una vez que te vinculen como Company Admin, podrás ver aquí tus empresas, haciendas y nóminas.`}
        />
      )}

      {isGlobalAdmin && (
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent className="sm:max-w-[700px] max-h-[95vh] overflow-y-auto">
            {selectedEmpresa && (
              <form onSubmit={handleUpdateEmpresa}>
                <DialogHeader>
                  <DialogTitle>Gestionar Empresa: {selectedEmpresa.razonSocial}</DialogTitle>
                  <DialogDescription>Actualiza el estado, términos de la licencia o límites de capacidad.</DialogDescription>
                </DialogHeader>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-6">
                  <div className="md:col-span-2 space-y-2"><Label>Razón Social</Label><Input name="razonSocial" defaultValue={selectedEmpresa.razonSocial} required /></div>
                  <div className="space-y-2"><Label>NIT</Label><Input name="nit" defaultValue={selectedEmpresa.nit} required /></div>
                  <div className="space-y-2"><Label>Email</Label><Input name="email" type="email" defaultValue={selectedEmpresa.email} required /></div>
                  
                  <div className="md:col-span-2 border-t pt-4 mt-2">
                    <p className="text-xs font-black uppercase text-accent mb-4">Ajustar Límites de Capacidad</p>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-2"><Label>Máx Fincas</Label><Input name="maxFincas" type="number" defaultValue={selectedEmpresa.maxFincas} required /></div>
                      <div className="space-y-2"><Label>Máx Usuarios</Label><Input name="maxUsuarios" type="number" defaultValue={selectedEmpresa.maxUsuarios || 5} required /></div>
                      <div className="space-y-2"><Label>Máx Animales</Label><Input name="maxAnimales" type="number" defaultValue={selectedEmpresa.maxAnimales || 100} required /></div>
                    </div>
                  </div>

                  <div className="space-y-2"><Label>Estado de Cuenta</Label>
                    <Select name="estado" defaultValue={selectedEmpresa.estado}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ACTIVO">Activo</SelectItem>
                        <SelectItem value="SUSPENDIDO">Suspendido</SelectItem>
                        <SelectItem value="CANCELADO">Cancelado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2"><Label>Plan</Label>
                    <Select name="tipoLicencia" defaultValue={selectedEmpresa.tipoLicencia}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="BASICO">Básico</SelectItem><SelectItem value="PREMIUM">Premium</SelectItem><SelectItem value="EMPRESARIAL">Empresarial</SelectItem></SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2"><Label>Vencimiento</Label><Input name="fechaVencimiento" type="date" defaultValue={selectedEmpresa.fechaVencimiento instanceof Timestamp ? format(selectedEmpresa.fechaVencimiento.toDate(), "yyyy-MM-dd") : ""} required /></div>
                  <div className="space-y-2"><Label>Teléfono</Label><Input name="telefono" defaultValue={selectedEmpresa.telefono} required /></div>
                  <div className="md:col-span-2 space-y-2"><Label>Dirección</Label><Input name="direccion" defaultValue={selectedEmpresa.direccion} required /></div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="ghost" onClick={() => setIsEditOpen(false)}>Cancelar</Button>
                  <Button type="submit" disabled={saving}>{saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Edit className="w-4 h-4 mr-2" />}Guardar Cambios</Button>
                </DialogFooter>
              </form>
            )}
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function StatCard({ title, value, icon, color }: { title: string, value: string, icon: React.ReactNode, color: string }) {
  return (
    <Card className="border-none shadow-sm">
      <CardContent className="pt-6"><div className="flex items-center gap-3"><div className={`p-2 rounded-lg ${color}`}>{icon}</div><div><p className="text-[10px] font-black uppercase text-muted-foreground tracking-tighter leading-none mb-1">{title}</p><p className="text-xl font-data font-bold text-primary">{value}</p></div></div></CardContent>
    </Card>
  );
}

function EmpresaTableRow({ empresa, onEdit, isGlobalAdmin }: { empresa: Empresa, onEdit: () => void, isGlobalAdmin: boolean }) {
  const { expirationDate, badgeClass } = getExpirationMetadata(empresa);
  return (
    <TableRow className="group">
      <TableCell><div className="flex flex-col"><Link href={`/dashboard/admin/empresas/${empresa.id}`} className="font-bold text-primary hover:text-accent transition-colors leading-tight">{empresa.razonSocial}</Link><span className="text-[10px] text-muted-foreground">{empresa.email}</span></div></TableCell>
      <TableCell className="font-data text-xs">{empresa.nit}</TableCell>
      <TableCell><Badge variant="outline" className="text-[9px] font-black uppercase tracking-tighter">{empresa.tipoLicencia}</Badge></TableCell>
      <TableCell><Badge className={cn("text-[9px] font-black", getStatusColor(empresa.estado))}>{empresa.estado}</Badge></TableCell>
      <TableCell className="text-center">
        <div className="flex flex-col gap-0.5 items-center">
          <span className="text-[10px] font-bold text-primary">F:{empresa.maxFincas}</span>
          <span className="text-[10px] font-bold text-accent">U:{empresa.maxUsuarios}</span>
          <span className="text-[10px] font-bold text-secondary">A:{empresa.maxAnimales}</span>
        </div>
      </TableCell>
      <TableCell className="text-right"><Badge className={cn("font-data border-none px-3 text-[10px]", badgeClass)}>{format(expirationDate, "dd/MM/yyyy")}</Badge></TableCell>
      <TableCell><div className="flex items-center justify-end gap-1">{isGlobalAdmin && <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onEdit}><Edit className="w-4 h-4" /></Button>}<Button variant="ghost" size="icon" className="h-8 w-8" asChild><Link href={`/dashboard/admin/empresas/${empresa.id}`}><ChevronRight className="w-4 h-4" /></Link></Button></div></TableCell>
    </TableRow>
  );
}

function EmpresaMobileCard({ empresa, onEdit, isGlobalAdmin }: { empresa: Empresa, onEdit: () => void, isGlobalAdmin: boolean }) {
  const { expirationDate, badgeClass } = getExpirationMetadata(empresa);
  return (
    <Card className="border shadow-none overflow-hidden">
      <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0"><Link href={`/dashboard/admin/empresas/${empresa.id}`} className="font-bold text-primary truncate flex-1 pr-2">{empresa.razonSocial}</Link><Badge className={cn("text-[9px] font-black uppercase shrink-0", getStatusColor(empresa.estado))}>{empresa.estado}</Badge></CardHeader>
      <CardContent className="p-4 pt-0 space-y-3">
        <div className="flex items-center gap-2 text-[10px] text-muted-foreground mb-2"><Smartphone className="w-3 h-3" /> {empresa.telefono} | <Mail className="w-3 h-3" /> {empresa.email}</div>
        <div className="grid grid-cols-2 gap-2 py-2 border-t bg-muted/5">
          <div><p className="text-[9px] uppercase font-bold text-muted-foreground">NIT</p><p className="text-xs font-data">{empresa.nit}</p></div>
          <div className="text-right"><p className="text-[9px] uppercase font-bold text-muted-foreground">Plan</p><Badge variant="outline" className="text-[9px] h-5 px-2 font-black">{empresa.tipoLicencia}</Badge></div>
        </div>
        
        <div className="grid grid-cols-3 gap-2 py-2 border-y bg-muted/5">
          <div className="text-center">
            <p className="text-[8px] uppercase font-bold text-muted-foreground">Fincas</p>
            <div className="flex items-center justify-center gap-1"><Building2 className="w-2 h-2 text-primary" /><span className="text-xs font-data font-bold">{empresa.maxFincas}</span></div>
          </div>
          <div className="text-center border-x">
            <p className="text-[8px] uppercase font-bold text-muted-foreground">Usuarios</p>
            <div className="flex items-center justify-center gap-1"><Users className="w-2 h-2 text-accent" /><span className="text-xs font-data font-bold">{empresa.maxUsuarios}</span></div>
          </div>
          <div className="text-center">
            <p className="text-[8px] uppercase font-bold text-muted-foreground">Animales</p>
            <div className="flex items-center justify-center gap-1"><Cow className="w-2 h-2 text-secondary" /><span className="text-xs font-data font-bold">{empresa.maxAnimales}</span></div>
          </div>
        </div>

        <div className="flex justify-between items-end gap-2 pt-1"><div className="flex-1"><p className="text-[9px] uppercase font-bold text-muted-foreground mb-1">Vence en</p><Badge className={cn("font-data border-none px-3 w-full justify-center h-7 text-[10px]", badgeClass)}>{format(expirationDate, "dd/MM/yyyy")}</Badge></div><div className="flex gap-1 shrink-0">{isGlobalAdmin && <Button variant="outline" size="sm" className="h-9 w-9 p-0" onClick={onEdit}><Edit className="w-4 h-4" /></Button>}<Button size="sm" className="h-9 px-3" asChild><Link href={`/dashboard/admin/empresas/${empresa.id}`}><ChevronRight className="w-4 h-4" /></Link></Button></div></div>
      </CardContent>
    </Card>
  );
}

function getExpirationMetadata(empresa: Empresa) {
  const expirationDate = empresa.fechaVencimiento instanceof Timestamp ? empresa.fechaVencimiento.toDate() : new Date(empresa.fechaVencimiento as string);
  const daysRemaining = differenceInDays(expirationDate, new Date());
  let badgeClass = "bg-muted text-muted-foreground";
  if (daysRemaining < 10) badgeClass = "bg-destructive text-white";
  else if (daysRemaining < 30) badgeClass = "bg-accent text-primary";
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
