"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Users, 
  TrendingUp, 
  Calendar, 
  Activity, 
  Dog as Cow, 
  Heart, 
  Scale, 
  AlertCircle 
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  AreaChart, 
  Area 
} from 'recharts';

export default function DashboardOverview() {
  const weightData = [
    { name: 'Ene', peso: 400 },
    { name: 'Feb', peso: 420 },
    { name: 'Mar', peso: 450 },
    { name: 'Abr', peso: 440 },
    { name: 'May', peso: 480 },
    { name: 'Jun', peso: 510 },
  ];

  const recentActivity = [
    { id: 1, type: 'breeding', text: 'Vaca #452 registrada con celo activo', time: 'Hace 2 horas', status: 'pending' },
    { id: 2, type: 'health', text: 'Tratamiento de vacunación completado Lote A', time: 'Hace 5 horas', status: 'success' },
    { id: 3, type: 'weight', text: 'Pesaje masivo realizado: Promedio +0.8kg/día', time: 'Ayer', status: 'success' },
    { id: 4, type: 'alert', text: 'Vaca #221 próxima a fecha de parto estimada', time: 'Ayer', status: 'warning' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-headline font-bold text-primary">Resumen del Hato</h1>
        <p className="text-muted-foreground">Bienvenido de nuevo, Ricardo. Aquí está el estado actual de tu ganadería.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Animales" value="452" subValue="+12 este mes" icon={<Cow className="w-5 h-5 text-primary" />} />
        <StatCard title="Tasa Preñez" value="88.2%" subValue="Meta: 90%" icon={<Heart className="w-5 h-5 text-accent" />} />
        <StatCard title="Ganancia Diaria" value="0.92 kg" subValue="Promedio del lote" icon={<Scale className="w-5 h-5 text-secondary" />} />
        <StatCard title="Alertas Salud" value="3" subValue="Requiere atención" icon={<AlertCircle className="w-5 h-5 text-destructive" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Growth Chart */}
        <Card className="lg:col-span-2 border-none shadow-sm overflow-hidden">
          <CardHeader className="bg-white border-b border-muted">
            <CardTitle className="text-lg font-headline font-bold text-primary flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-accent" /> Evolución de Peso Promedio
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weightData}>
                  <defs>
                    <linearGradient id="colorPeso" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12}} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                  <Area type="monotone" dataKey="peso" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorPeso)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="border-none shadow-sm">
          <CardHeader className="bg-white border-b border-muted">
            <CardTitle className="text-lg font-headline font-bold text-primary flex items-center gap-2">
              <Activity className="w-5 h-5 text-accent" /> Actividad Reciente
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-6">
              {recentActivity.map((act) => (
                <div key={act.id} className="flex gap-4 group">
                  <div className={`mt-1 h-2 w-2 rounded-full shrink-0 ${
                    act.status === 'warning' ? 'bg-accent' : 
                    act.status === 'success' ? 'bg-secondary' : 'bg-primary'
                  }`}></div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-primary leading-tight group-hover:text-accent transition-colors">{act.text}</p>
                    <p className="text-[10px] uppercase font-bold text-muted-foreground">{act.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <SummaryCard 
          title="Resumen Reproductivo"
          items={[
            { label: 'Gestantes', value: '152' },
            { label: 'Próximos Partos (7d)', value: '8' },
            { label: 'Celos Activos', value: '12' },
          ]}
        />
        <SummaryCard 
          title="Inventario de Hato"
          items={[
            { label: 'Vacas Paridas', value: '180' },
            { label: 'Novillas', value: '45' },
            { label: 'Terneros', value: '120' },
          ]}
        />
        <SummaryCard 
          title="Uso de Pasturas"
          items={[
            { label: 'Potreros en Uso', value: '12' },
            { label: 'Potreros en Descanso', value: '18' },
            { label: 'Capacidad Carga', value: '2.5 UA/Ha' },
          ]}
        />
      </div>
    </div>
  );
}

function StatCard({ title, value, subValue, icon }: { title: string, value: string, subValue: string, icon: React.ReactNode }) {
  return (
    <Card className="border-none shadow-sm hover:shadow-md transition-shadow duration-300">
      <CardContent className="p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{title}</span>
          <div className="bg-muted p-2 rounded-lg">{icon}</div>
        </div>
        <div className="space-y-1">
          <h3 className="text-2xl font-data font-bold text-primary">{value}</h3>
          <p className="text-xs text-muted-foreground font-medium">{subValue}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function SummaryCard({ title, items }: { title: string, items: { label: string, value: string }[] }) {
  return (
    <Card className="border-none shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-bold text-primary/70 uppercase tracking-widest">{title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-4 space-y-4">
        {items.map((item, i) => (
          <div key={i} className="flex justify-between items-center border-b border-muted pb-3 last:border-0 last:pb-0">
            <span className="text-sm font-medium text-muted-foreground">{item.label}</span>
            <span className="text-lg font-data font-bold text-primary">{item.value}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}