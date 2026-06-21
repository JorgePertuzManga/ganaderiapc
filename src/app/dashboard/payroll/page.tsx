
"use client";

import { useState, useMemo, useEffect } from "react";
import { useCollection, useUser, useDoc, useFirestore } from "@/firebase";
import { NominaRegistro, Finca, UsuarioEmpresa } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  DollarSign, 
  TrendingUp, 
  Wallet, 
  PieChart as PieIcon, 
  Filter, 
  Loader2,
  Calendar,
  Building2,
  ChevronDown,
  ShieldCheck,
  Briefcase,
  Layers,
  Info,
  ShieldAlert
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { query, collection, where, getDocs } from "firebase/firestore";

export default function PayrollDashboard() {
  const { user } = useUser();
  const db = useFirestore();
  const { data: profile } = useDoc(user ? `users/${user.uid}` : null);
  
  const [empresaId, setEmpresaId] = useState<string | null>(null);
  const [loadingEmpresa, setLoadingEmpresa] = useState(true);

  // Buscar la primera empresa vinculada para este usuario
  useEffect(() => {
    async function findLinkedEmpresa() {
      if (!user?.email || !db) return;
      try {
        const email = user.email.toLowerCase().trim();
        const q = query(collection(db, "vinculaciones"), where("email", "==", email), where("activo", "==", true));
        const snap = await getDocs(q);
        if (!snap.empty) {
          setEmpresaId((snap.docs[0].data() as UsuarioEmpresa).empresaId);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingEmpresa(false);
      }
    }
    findLinkedEmpresa();
  }, [user, db]);
  
  const { data: nominaRaw, loading: loadingNomina } = useCollection(empresaId ? `empresas/${empresaId}/nomina` : null);
  const { data: fincasRaw } = useCollection(empresaId ? `empresas/${empresaId}/fincas` : null);

  const currentYear = new Date().getFullYear().toString();
  const [yearFilter, setYearFilter] = useState(currentYear);
  const [fincaFilter, setFincaFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const nomina = nominaRaw as NominaRegistro[];
  const fincas = (fincasRaw as Finca[]).filter(f => f.activo);

  const formatCurrency = (value: number) => {
    return value.toLocaleString('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  const availableYears = useMemo(() => {
    const yearsSet = new Set<string>();
    nomina.forEach(n => {
      if (n.año) yearsSet.add(n.año.toString());
    });
    const years = Array.from(yearsSet);
    if (!years.includes(currentYear)) years.push(currentYear);
    return years.sort((a, b) => b.localeCompare(a));
  }, [nomina, currentYear]);

  const filteredData = useMemo(() => {
    return nomina.filter(n => {
      const matchesYear = yearFilter === "ALL" || n.año?.toString() === yearFilter;
      const matchesFinca = fincaFilter === "ALL" || n.fincaId === fincaFilter;
      const matchesStatus = statusFilter === "ALL" || n.estado === statusFilter;
      return matchesYear && matchesFinca && matchesStatus;
    });
  }, [nomina, yearFilter, fincaFilter, statusFilter]);

  const stats = useMemo(() => {
    const totalNeto = filteredData.reduce((acc, curr) => acc + (curr.netoPagar || 0), 0);
    const totalCosto = filteredData.reduce((acc, curr) => acc + (curr.costoTotalEmpresa || 0), 0);
    
    const totalProvisiones = filteredData.reduce((acc, curr) => {
      const p = curr.costoPatronal?.prestacionesSociales;
      return acc + (p?.prima || 0) + (p?.cesantias || 0) + (p?.interesesCesantias || 0) + (p?.vacaciones || 0);
    }, 0);

    const pagadas = filteredData.filter(n => n.estado === 'PAGADO').length;
    const borrador = filteredData.filter(n => n.estado === 'BORRADOR').length;
    const aprobadas = filteredData.filter(n => n.estado === 'APROBADO').length;

    return { totalNeto, totalCosto, totalProvisiones, pagadas, borrador, aprobadas };
  }, [filteredData]);

  const chartData = useMemo(() => {
    const months = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
    return months.map((m, i) => {
      const monthData = filteredData.filter(n => n.mes === i + 1);
      return {
        name: m,
        neto: monthData.reduce((acc, curr) => acc + (curr.netoPagar || 0), 0),
        costo: monthData.reduce((acc, curr) => acc + (curr.costoTotalEmpresa || 0), 0),
      };
    });
  }, [filteredData]);

  const pieData = [
    { name: 'Pagado', value: stats.pagadas, color: 'hsl(var(--secondary))' },
    { name: 'Borrador', value: stats.borrador, color: 'hsl(var(--accent))' },
    { name: 'Aprobado', value: stats.aprobadas, color: 'hsl(var(--primary))' },
  ].filter(d => d.value > 0);

  if (loadingEmpresa || (empresaId && loadingNomina)) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <Loader2 className="w-12 h-12 text-secondary animate-spin" />
        <p className="text-secondary font-bold animate-pulse text-lg">Procesando Inteligencia Financiera...</p>
      </div>
    );
  }

  if (!empresaId) {
    return (
      <div className="max-w-4xl mx-auto py-20 text-center animate-fade-in-up">
        <div className="bg-white p-12 rounded-3xl border shadow-sm space-y-6">
          <div className="bg-primary/10 w-20 h-20 rounded-full flex items-center justify-center mx-auto">
            <ShieldAlert className="w-10 h-10 text-primary" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-headline font-bold text-primary">Nómina Inactiva</h2>
            <p className="text-muted-foreground max-w-md mx-auto">
              Para acceder a la inteligencia de nómina, primero debes estar vinculado a una empresa.
            </p>
          </div>
          <div className="bg-accent/5 p-6 rounded-2xl border border-accent/20 text-left space-y-4">
            <p className="text-xs font-black uppercase text-accent tracking-widest">Pasos requeridos:</p>
            <ol className="text-sm text-primary/70 space-y-3 list-decimal pl-5">
              <li>Asegúrate de que un Administrador Global haya registrado tu empresa.</li>
              <li>Pide al administrador que vincule tu correo <strong>{user?.email}</strong> en la pestaña "Usuarios Empresa".</li>
              <li>Una vez vinculado, este dashboard mostrará automáticamente tus proyecciones y egresos.</li>
            </ol>
          </div>
          <Button asChild variant="outline" className="mt-4">
            <Link href="/dashboard/admin/empresas">Ir a Mis Empresas</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Inteligencia de Nómina</h1>
          <p className="text-muted-foreground italic">Control estratégico de costos laborales y cumplimiento legal.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border shadow-sm">
            <Calendar className="w-4 h-4 text-muted-foreground" />
            <Select value={yearFilter} onValueChange={setYearFilter}>
              <SelectTrigger className="w-[100px] border-none shadow-none focus:ring-0 h-7 text-[11px] font-black uppercase">
                <SelectValue placeholder="Año" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todo Tiempo</SelectItem>
                {availableYears.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border shadow-sm">
            <Building2 className="w-4 h-4 text-muted-foreground" />
            <Select value={fincaFilter} onValueChange={setFincaFilter}>
              <SelectTrigger className="w-[160px] border-none shadow-none focus:ring-0 h-7 text-[11px] font-black uppercase">
                <SelectValue placeholder="Fincas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todas las Fincas</SelectItem>
                {fincas.map(f => (
                  <SelectItem key={f.id} value={f.id!}>{f.nombre}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border shadow-sm">
            <Layers className="w-4 h-4 text-muted-foreground" />
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[130px] border-none shadow-none focus:ring-0 h-7 text-[11px] font-black uppercase">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos Estados</SelectItem>
                <SelectItem value="BORRADOR">Borrador</SelectItem>
                <SelectItem value="APROBADO">Aprobado</SelectItem>
                <SelectItem value="PAGADO">Pagado</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPIItem 
          title="Neto Pagado" 
          value={stats.totalNeto} 
          sub="Salidas de caja" 
          icon={<Wallet className="w-5 h-5 text-secondary" />} 
          color="secondary" 
          formatCurrency={formatCurrency}
        />
        <KPIItem 
          title="Costo Operativo" 
          value={stats.totalCosto} 
          sub="Carga prestacional incl." 
          icon={<TrendingUp className="w-5 h-5 text-primary" />} 
          color="primary" 
          formatCurrency={formatCurrency}
        />
        <KPIItem 
          title="Aprovisionamiento" 
          value={stats.totalProvisiones} 
          sub="Deuda social acumulada" 
          icon={<Briefcase className="w-5 h-5 text-accent" />} 
          color="accent" 
          formatCurrency={formatCurrency}
        />
        <Card className="border-none shadow-sm bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Estado Procesamiento</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-3xl font-data font-bold text-primary">{stats.pagadas + stats.aprobadas + stats.borrador}</p>
              <p className="text-[10px] font-medium text-muted-foreground">Colillas Totales</p>
            </div>
            <div className="h-14 w-14">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} innerRadius={18} outerRadius={26} paddingAngle={4} dataKey="value">
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 border-none shadow-sm overflow-hidden bg-white">
          <CardHeader className="bg-white border-b px-6 py-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <CardTitle className="text-lg font-headline font-bold text-primary">Flujo Mensual de Egresos</CardTitle>
                <CardDescription>Comparativa entre Costo Real y Pago Neto</CardDescription>
              </div>
              <div className="flex gap-4">
                <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-primary"></div><span className="text-[10px] font-black uppercase text-muted-foreground">Costo</span></div>
                <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-secondary"></div><span className="text-[10px] font-black uppercase text-muted-foreground">Neto</span></div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f5f5f5" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700, fill: '#666'}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#999'}} tickFormatter={(v) => `$${(v/1000000).toFixed(1)}M`} />
                  <Tooltip 
                    cursor={{fill: 'hsl(var(--muted)/0.2)'}}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.08)' }}
                    formatter={(value: any) => [formatCurrency(value), ""]}
                  />
                  <Bar dataKey="costo" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} barSize={28} />
                  <Bar dataKey="neto" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} barSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-xl bg-primary text-white flex flex-col">
          <CardHeader className="p-8">
            <CardTitle className="text-2xl font-headline font-bold">Distribución de Ciclos</CardTitle>
            <CardDescription className="text-white/60">Participación por tipo de periodo liquidado</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 p-8 space-y-8">
            <DistributionItem label="Quincena 1 (Q1)" value={filteredData.filter(n => n.periodo === 'Q1').length} total={filteredData.length} color="bg-accent" />
            <DistributionItem label="Quincena 2 (Q2)" value={filteredData.filter(n => n.periodo === 'Q2').length} total={filteredData.length} color="bg-secondary" />
            <DistributionItem label="Mensual Completo" value={filteredData.filter(n => n.periodo === 'MES').length} total={filteredData.length} color="bg-white/30" />
            
            <div className="pt-10 border-t border-white/10 mt-6">
              <div className="flex flex-col gap-1 mb-6">
                <span className="text-[10px] font-black uppercase tracking-widest text-white/50">Provisión Social Estimada</span>
                <span className="text-3xl font-data font-bold">
                  {formatCurrency(stats.totalProvisiones)}
                </span>
              </div>
              <div className="p-4 bg-white/10 rounded-xl border border-white/5 space-y-2">
                <p className="text-[10px] text-white/70 leading-relaxed italic flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-accent" />
                  Cálculo basado en snapshots legales al momento del registro.
                </p>
                <p className="text-[9px] text-white/50 uppercase font-bold tracking-tighter">
                  Incluye Prima, Cesantías, Intereses y Vacaciones.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function KPIItem({ title, value, sub, icon, color, formatCurrency }: { title: string, value: number, sub: string, icon: React.ReactNode, color: string, formatCurrency: (v: number) => string }) {
  return (
    <Card className="border-none shadow-sm group hover:scale-[1.02] transition-all duration-300 cursor-default bg-white">
      <CardContent className="p-6">
        <div className="flex justify-between items-start mb-4">
          <div className={cn("p-2.5 rounded-2xl", 
            color === 'primary' ? 'bg-primary/10' : 
            color === 'secondary' ? 'bg-secondary/10' : 'bg-accent/10'
          )}>
            {icon}
          </div>
          <Link href="/dashboard/payroll/liquidation">
            <Badge variant="outline" className="text-[8px] font-black uppercase tracking-tighter opacity-0 group-hover:opacity-100 transition-opacity border-muted-foreground/20 cursor-pointer hover:bg-muted">
              Auditar
            </Badge>
          </Link>
        </div>
        <div className="space-y-1">
          <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/70">{title}</p>
          <p className={cn("text-2xl font-data font-bold tracking-tight", 
            color === 'secondary' ? 'text-secondary' : 
            color === 'accent' ? 'text-accent' : 'text-primary'
          )}>
            {formatCurrency(value)}
          </p>
          <p className="text-[10px] font-medium text-muted-foreground/60">{sub}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function DistributionItem({ label, value, total, color }: { label: string, value: number, total: number, color: string }) {
  const percentage = total > 0 ? (value / total) * 100 : 0;
  return (
    <div className="space-y-3">
      <div className="flex justify-between text-[11px] font-black uppercase tracking-widest">
        <span>{label}</span>
        <span className="text-white/70">{value} registros</span>
      </div>
      <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
        <div 
          className={cn("h-full rounded-full transition-all duration-1000 ease-in-out", color)} 
          style={{ width: `${percentage}%` }}
        ></div>
      </div>
    </div>
  );
}
