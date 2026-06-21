
"use client";

import { useState, useMemo } from "react";
import { useCollection, useUser, useDoc } from "@/firebase";
import { NominaRegistro, Finca } from "@/lib/types";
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
  ChevronDown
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

export default function PayrollDashboard() {
  const { user } = useUser();
  const { data: profile } = useDoc(user ? `users/${user.uid}` : null);
  
  // En un sistema real, necesitaríamos saber a qué empresa pertenece el gerente.
  // Por ahora, si es Global Admin, puede ver todo. Si no, asumimos una empresa fija o la detectamos.
  const empresaId = "6xLa1pEjoGcfDxiS9kIt"; // ID de ejemplo, debería ser dinámico basado en el perfil
  
  const { data: nominaRaw, loading: loadingNomina } = useCollection(`empresas/${empresaId}/nomina`);
  const { data: fincasRaw } = useCollection(`empresas/${empresaId}/fincas`);

  const [yearFilter, setYearFilter] = useState("2024");
  const [fincaFilter, setFincaFilter] = useState("ALL");

  const nomina = nominaRaw as NominaRegistro[];
  const fincas = fincasRaw as Finca[];

  const filteredData = useMemo(() => {
    return nomina.filter(n => {
      const matchesYear = yearFilter === "ALL" || n.año.toString() === yearFilter;
      const matchesFinca = fincaFilter === "ALL" || n.fincaId === fincaFilter;
      return matchesYear && matchesFinca;
    });
  }, [nomina, yearFilter, fincaFilter]);

  const stats = useMemo(() => {
    const totalNeto = filteredData.reduce((acc, curr) => acc + (curr.netoPagar || 0), 0);
    const totalCosto = filteredData.reduce((acc, curr) => acc + (curr.costoTotalEmpresa || 0), 0);
    const totalDeducciones = filteredData.reduce((acc, curr) => 
      acc + (curr.deducciones?.saludEmpleado || 0) + (curr.deducciones?.pensionEmpleado || 0) + (curr.deducciones?.otrosDescuentos || 0), 0
    );
    
    const pagadas = filteredData.filter(n => n.estado === 'PAGADO').length;
    const borrador = filteredData.filter(n => n.estado === 'BORRADOR').length;
    const aprobadas = filteredData.filter(n => n.estado === 'APROBADO').length;

    return { totalNeto, totalCosto, totalDeducciones, pagadas, borrador, aprobadas };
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
    { name: 'Borrador', value: stats.borrador, color: 'hsl(var(--muted-foreground))' },
    { name: 'Aprobado', value: stats.aprobadas, color: 'hsl(var(--accent))' },
  ].filter(d => d.value > 0);

  if (loadingNomina) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <Loader2 className="w-12 h-12 text-secondary animate-spin" />
        <p className="text-secondary font-bold animate-pulse">Cargando Inteligencia de Nómina...</p>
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
          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border shadow-sm">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <Select value={yearFilter} onValueChange={setYearFilter}>
              <SelectTrigger className="w-[100px] border-none shadow-none focus:ring-0 h-7 text-xs font-bold">
                <SelectValue placeholder="Año" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="2024">2024</SelectItem>
                <SelectItem value="2023">2023</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border shadow-sm">
            <Building2 className="w-4 h-4 text-muted-foreground" />
            <Select value={fincaFilter} onValueChange={setFincaFilter}>
              <SelectTrigger className="w-[180px] border-none shadow-none focus:ring-0 h-7 text-xs font-bold">
                <SelectValue placeholder="Todas las Fincas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todas las Fincas</SelectItem>
                {fincas.map(f => (
                  <SelectItem key={f.id} value={f.id!}>{f.nombre}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPIItem title="Neto Pagado" value={stats.totalNeto} sub="A los colaboradores" icon={<Wallet className="w-5 h-5 text-secondary" />} color="secondary" />
        <KPIItem title="Costo Empresa" value={stats.totalCosto} sub="Incluye provisiones" icon={<TrendingUp className="w-5 h-5 text-primary" />} color="primary" />
        <KPIItem title="Deducciones" value={stats.totalDeducciones} sub="Retenciones de ley" icon={<DollarSign className="w-5 h-5 text-accent" />} color="accent" />
        <Card className="border-none shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Estado Procesamiento</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-2xl font-data font-bold text-primary">{stats.pagadas + stats.aprobadas + stats.borrador}</p>
              <p className="text-[10px] font-medium text-muted-foreground">Total Colillas</p>
            </div>
            <div className="h-12 w-12">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} innerRadius={15} outerRadius={24} paddingAngle={5} dataKey="value">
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
        {/* Main Chart */}
        <Card className="lg:col-span-2 border-none shadow-sm overflow-hidden">
          <CardHeader className="bg-white border-b">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg font-headline text-primary">Flujo Mensual de Nómina</CardTitle>
                <CardDescription>Costo Empresa vs Neto Pagado</CardDescription>
              </div>
              <div className="flex gap-4">
                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-primary"></div><span className="text-[10px] font-bold uppercase">Costo</span></div>
                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-secondary"></div><span className="text-[10px] font-bold uppercase">Neto</span></div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10}} tickFormatter={(v) => `$${(v/1000000).toFixed(1)}M`} />
                  <Tooltip 
                    cursor={{fill: 'hsl(var(--muted)/0.3)'}}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}
                    formatter={(value: any) => [`$${value.toLocaleString()}`, ""]}
                  />
                  <Bar dataKey="costo" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} barSize={24} />
                  <Bar dataKey="neto" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Breakdown Card */}
        <Card className="border-none shadow-sm bg-primary text-white">
          <CardHeader>
            <CardTitle className="text-lg font-headline">Distribución de Periodo</CardTitle>
            <CardDescription className="text-white/60">Registros por tipo de liquidación</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <DistributionItem label="Quincena 1 (Q1)" value={filteredData.filter(n => n.periodo === 'Q1').length} total={filteredData.length} color="bg-accent" />
            <DistributionItem label="Quincena 2 (Q2)" value={filteredData.filter(n => n.periodo === 'Q2').length} total={filteredData.length} color="bg-secondary" />
            <DistributionItem label="Mensual Completo" value={filteredData.filter(n => n.periodo === 'MES').length} total={filteredData.length} color="bg-white/40" />
            
            <div className="pt-6 border-t border-white/10 mt-6">
              <div className="flex justify-between items-center mb-4">
                <span className="text-sm opacity-70">Provisiones Estimadas</span>
                <span className="text-lg font-data font-bold">
                  ${filteredData.reduce((acc, curr) => acc + (curr.costoPatronal?.prestacionesSociales?.prima || 0) + (curr.costoPatronal?.prestacionesSociales?.cesantias || 0), 0).toLocaleString()}
                </span>
              </div>
              <p className="text-[10px] text-white/50 leading-relaxed italic">
                Cálculo basado en snapshot legal vigente en cada registro. Incluye Primas y Cesantías proyectadas.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function KPIItem({ title, value, sub, icon, color }: { title: string, value: number, sub: string, icon: React.ReactNode, color: string }) {
  return (
    <Card className="border-none shadow-sm group hover:scale-[1.02] transition-transform cursor-default">
      <CardContent className="p-6">
        <div className="flex justify-between items-start mb-4">
          <div className={cn("p-2 rounded-xl", color === 'primary' ? 'bg-primary/10' : color === 'secondary' ? 'bg-secondary/10' : 'bg-accent/10')}>
            {icon}
          </div>
          <Badge variant="outline" className="text-[9px] font-black uppercase opacity-0 group-hover:opacity-100 transition-opacity">Ver Detalle</Badge>
        </div>
        <div className="space-y-1">
          <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{title}</p>
          <p className={cn("text-2xl font-data font-bold", color === 'secondary' ? 'text-secondary' : 'text-primary')}>
            ${value.toLocaleString()}
          </p>
          <p className="text-[10px] font-medium text-muted-foreground">{sub}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function DistributionItem({ label, value, total, color }: { label: string, value: number, total: number, color: string }) {
  const percentage = total > 0 ? (value / total) * 100 : 0;
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-xs font-bold uppercase tracking-tighter">
        <span>{label}</span>
        <span>{value}</span>
      </div>
      <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
        <div className={cn("h-full rounded-full transition-all duration-1000", color)} style={{ width: `${percentage}%` }}></div>
      </div>
    </div>
  );
}
