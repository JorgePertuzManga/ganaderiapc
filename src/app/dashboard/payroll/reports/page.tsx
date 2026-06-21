
"use client";

import { useState, useEffect, useMemo } from "react";
import { useFirestore, useUser, useDoc, useCollection } from "@/firebase";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  FileText, 
  Download, 
  ShieldAlert, 
  Loader2, 
  Printer,
  Table as TableIcon,
  Calendar,
  Building2
} from "lucide-react";
import { query, collection, where, getDocs, limit } from "firebase/firestore";
import { UsuarioEmpresa, NominaRegistro, Finca, Tercero } from "@/lib/types";
import { AccessDeniedState } from "@/components/AccessDeniedState";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

export default function PayrollReportsPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const { data: profile } = useDoc(user ? `users/${user.uid}` : null);
  
  const [empresaId, setEmpresaId] = useState<string | null>(null);
  const [assignedFincaIds, setAssignedFincaIds] = useState<string[]>([]);
  const [loadingContext, setLoadingContext] = useState(true);

  // Filtros
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [month, setMonth] = useState((new Date().getMonth() + 1).toString());
  const [fincaId, setFincaId] = useState("ALL");
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    async function checkAccess() {
      if (!user?.email || !db || !profile) {
        if (!user || (user && profile === null)) setLoadingContext(false);
        return;
      }
      try {
        const email = user.email.toLowerCase().trim();
        const q = query(collection(db, "vinculaciones"), where("email", "==", email), where("activo", "==", true));
        const snap = await getDocs(q);
        
        if (!snap.empty) {
          const vData = snap.docs[0].data() as UsuarioEmpresa;
          setEmpresaId(vData.empresaId);
          setAssignedFincaIds(vData.fincasAsignadas || []);
        } else if (profile?.role === 'Administrator') {
          const companiesSnap = await getDocs(query(collection(db, "empresas"), limit(1)));
          if (!companiesSnap.empty) {
            setEmpresaId(companiesSnap.docs[0].id);
            setAssignedFincaIds([]);
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingContext(false);
      }
    }
    checkAccess();
  }, [user, db, profile]);

  const { data: fincasRaw } = useCollection(empresaId ? `empresas/${empresaId}/fincas` : null);
  const isGlobalAdmin = profile?.role === 'Administrator';

  const fincas = useMemo(() => {
    return ((fincasRaw as Finca[]) || []).filter(f => {
      if (!f.activo) return false;
      if (isGlobalAdmin && assignedFincaIds.length === 0) return true;
      return assignedFincaIds.includes(f.id!);
    });
  }, [fincasRaw, isGlobalAdmin, assignedFincaIds]);

  const handlePrintColillas = async () => {
    if (!empresaId) return;
    setIsGenerating(true);
    try {
      let q = query(
        collection(db, `empresas/${empresaId}/nomina`),
        where("año", "==", Number(year)),
        where("mes", "==", Number(month))
      );

      const snap = await getDocs(q);
      let records = snap.docs.map(d => ({ id: d.id, ...d.data() } as NominaRegistro));
      
      if (fincaId !== "ALL") {
        records = records.filter(r => r.fincaId === fincaId);
      }

      if (records.length === 0) {
        toast({ variant: "destructive", title: "Sin datos", description: "No hay registros de nómina para el periodo y finca seleccionados." });
        return;
      }

      const printWindow = window.open('', '_blank');
      if (!printWindow) return;

      const html = `
        <html>
          <head>
            <title>Colillas de Pago - ${month}/${year}</title>
            <style>
              body { font-family: sans-serif; padding: 20px; color: #333; }
              .stub { border: 2px solid #000; padding: 20px; margin-bottom: 40px; page-break-inside: avoid; }
              .header { display: flex; justify-content: space-between; border-bottom: 1px solid #ccc; padding-bottom: 10px; margin-bottom: 15px; }
              .title { font-size: 18px; font-weight: bold; text-transform: uppercase; }
              .grid { display: grid; grid-template-cols: 1fr 1fr; gap: 10px; font-size: 12px; }
              .table { width: 100%; border-collapse: collapse; margin-top: 15px; }
              .table th, .table td { border: 1px solid #eee; padding: 8px; text-align: left; font-size: 11px; }
              .total-row { background: #f9f9f9; font-weight: bold; }
              .footer { margin-top: 30px; display: flex; justify-content: space-between; }
              .signature { border-top: 1px solid #000; width: 200px; text-align: center; font-size: 10px; padding-top: 5px; margin-top: 40px; }
            </style>
          </head>
          <body>
            ${records.map(r => `
              <div class="stub">
                <div class="header">
                  <div class="title">Comprobante de Pago de Nómina</div>
                  <div style="text-align: right; font-size: 10px;">Periodo: ${r.año}-${r.mes}-${r.periodo}</div>
                </div>
                <div class="grid">
                  <div><strong>Colaborador:</strong> ${r.terceroNombre}</div>
                  <div><strong>Hacienda:</strong> ${r.fincaNombre}</div>
                  <div><strong>Sueldo Básico:</strong> $${r.salarioBasico.toLocaleString()}</div>
                  <div><strong>Días Trabajados:</strong> ${r.diasTrabajados}</div>
                </div>
                <table class="table">
                  <thead>
                    <tr><th>Concepto</th><th style="text-align: right;">Ingresos</th><th style="text-align: right;">Deducciones</th></tr>
                  </thead>
                  <tbody>
                    <tr><td>Sueldo Devengado</td><td style="text-align: right;">$${(r.ingresos?.sueldoDevengado || 0).toLocaleString()}</td><td></td></tr>
                    <tr><td>Auxilio Transporte</td><td style="text-align: right;">$${(r.ingresos?.auxilioTransporte || 0).toLocaleString()}</td><td></td></tr>
                    ${(r.ingresos?.otrosIngresos || 0) > 0 ? `<tr><td>Otros Ingresos / Extras</td><td style="text-align: right;">$${r.ingresos.otrosIngresos.toLocaleString()}</td><td></td></tr>` : ''}
                    <tr><td>Salud Empleado</td><td></td><td style="text-align: right;">$${(r.deducciones?.saludEmpleado || 0).toLocaleString()}</td></tr>
                    <tr><td>Pensión Empleado</td><td></td><td style="text-align: right;">$${(r.deducciones?.pensionEmpleado || 0).toLocaleString()}</td></tr>
                    ${(r.deducciones?.otrosDescuentos || 0) > 0 ? `<tr><td>Otros Descuentos / Anticipos</td><td></td><td style="text-align: right;">$${r.deducciones.otrosDescuentos.toLocaleString()}</td></tr>` : ''}
                    <tr class="total-row"><td>TOTALES</td><td style="text-align: right;">$${((r.ingresos?.sueldoDevengado || 0) + (r.ingresos?.auxilioTransporte || 0) + (r.ingresos?.otrosIngresos || 0)).toLocaleString()}</td><td style="text-align: right;">$${((r.deducciones?.saludEmpleado || 0) + (r.deducciones?.pensionEmpleado || 0) + (r.deducciones?.otrosDescuentos || 0)).toLocaleString()}</td></tr>
                  </tbody>
                </table>
                <div style="margin-top: 15px; text-align: right;">
                  <span style="font-size: 16px; font-weight: bold; background: #eee; padding: 5px 15px;">NETO A PAGAR: $${(r.netoPagar || 0).toLocaleString()}</span>
                </div>
                <div class="footer">
                  <div class="signature">Firma del Empleador</div>
                  <div class="signature">Firma del Trabajador / C.C.</div>
                </div>
              </div>
            `).join('')}
          </body>
        </html>
      `;

      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.print();
    } catch (e) {
      console.error(e);
      toast({ variant: "destructive", title: "Error", description: "No se pudieron generar las colillas." });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExportCSV = async () => {
    if (!empresaId) return;
    setIsGenerating(true);
    try {
      const q = query(
        collection(db, `empresas/${empresaId}/nomina`),
        where("año", "==", Number(year)),
        where("mes", "==", Number(month))
      );
      const snap = await getDocs(q);
      let records = snap.docs.map(d => ({ id: d.id, ...d.data() } as NominaRegistro));
      
      if (fincaId !== "ALL") records = records.filter(r => r.fincaId === fincaId);
      if (records.length === 0) {
        toast({ variant: "destructive", title: "Sin datos", description: "No hay registros para exportar." });
        return;
      }

      // Traer terceros para la identificación
      const tSnap = await getDocs(collection(db, `empresas/${empresaId}/terceros`));
      const tercerosMap = new Map();
      tSnap.docs.forEach(d => {
        const t = d.data() as Tercero;
        tercerosMap.set(d.id, t.identificacion);
      });

      const headers = ["Identificación", "Colaborador", "Finca", "Periodo", "Salario Básico", "Días Trabajados", "Neto a Pagar", "Costo Total Empresa"];
      const csvRows = [headers.join(",")];

      records.forEach(r => {
        const row = [
          tercerosMap.get(r.terceroId) || "N/A",
          `"${r.terceroNombre}"`,
          `"${r.fincaNombre}"`,
          `${r.año}-${r.mes}-${r.periodo}`,
          r.salarioBasico,
          r.diasTrabajados,
          r.netoPagar,
          r.costoTotalEmpresa
        ];
        csvRows.push(row.join(","));
      });

      const csvString = csvRows.join("\n");
      const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", `Reporte_Nomina_${month}_${year}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast({ title: "Reporte Generado", description: "El archivo CSV se ha descargado correctamente." });
    } catch (e) {
      console.error(e);
      toast({ variant: "destructive", title: "Error de exportación" });
    } finally {
      setIsGenerating(false);
    }
  };

  if (loadingContext) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
        <p className="text-muted-foreground font-bold uppercase text-xs">Abriendo archivador digital...</p>
      </div>
    );
  }

  if (!empresaId) {
    return (
      <AccessDeniedState 
        title="Reportes Bloqueados"
        description="Debes estar vinculado a una empresa para generar reportes y colillas de pago."
        userEmail={user?.email}
        icon={ShieldAlert}
        actionHref="/dashboard/admin/empresas"
        actionLabel="Gestionar Mis Empresas"
      />
    );
  }

  const meses = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="bg-primary/10 p-4 rounded-2xl">
            <FileText className="w-8 h-8 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-headline font-bold text-primary">Centro de Reportes</h1>
            <p className="text-muted-foreground">Generación de documentos legales y financieros de nómina.</p>
          </div>
        </div>
      </div>

      <Card className="border-none shadow-sm bg-white overflow-hidden">
        <div className="p-4 bg-muted/20 border-b flex flex-col md:flex-row gap-4 items-center">
          <div className="flex items-center gap-2 flex-1 w-full">
            <Calendar className="w-4 h-4 text-muted-foreground" />
            <Select value={year} onValueChange={setYear}>
              <SelectTrigger className="w-full md:w-[120px] bg-white h-10 font-bold"><SelectValue placeholder="Año" /></SelectTrigger>
              <SelectContent>
                {[2024, 2025, 2026, 2027].map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={month} onValueChange={setMonth}>
              <SelectTrigger className="w-full md:w-[150px] bg-white h-10 font-bold"><SelectValue placeholder="Mes" /></SelectTrigger>
              <SelectContent>
                {meses.map((m, i) => <SelectItem key={i} value={(i+1).toString()}>{m}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2 flex-1 w-full">
            <Building2 className="w-4 h-4 text-muted-foreground" />
            <Select value={fincaId} onValueChange={setFincaId}>
              <SelectTrigger className="w-full bg-white h-10 font-bold"><SelectValue placeholder="Todas las Fincas" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todas las Haciendas</SelectItem>
                {fincas.map(f => <SelectItem key={f.id} value={f.id!}>{f.nombre}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          <ReportActionCard 
            title="Imprimir Colillas de Pago"
            description="Genera el formato de impresión o archivo PDF de los desprendibles del periodo filtrado para firma física del colaborador."
            icon={<Printer className="w-8 h-8 text-accent" />}
            onAction={handlePrintColillas}
            buttonLabel="Generar Impresión"
            loading={isGenerating}
          />
          
          <ReportActionCard 
            title="Resumen de Costos (Excel)"
            description="Exporta un reporte básico en Excel (CSV) con el listado de empleados y totales devengados del periodo para el contador externo."
            icon={<TableIcon className="w-8 h-8 text-secondary" />}
            onAction={handleExportCSV}
            buttonLabel="Descargar CSV"
            loading={isGenerating}
          />
        </div>
      </Card>
    </div>
  );
}

function ReportActionCard({ title, description, icon, onAction, buttonLabel, loading }: { 
  title: string, 
  description: string, 
  icon: React.ReactNode, 
  onAction: () => void,
  buttonLabel: string,
  loading?: boolean
}) {
  return (
    <Card className="border-none shadow-sm hover:shadow-md transition-all group bg-muted/5">
      <CardHeader className="pb-4">
        <div className="bg-white w-16 h-16 rounded-2xl flex items-center justify-center mb-4 shadow-sm group-hover:scale-110 transition-transform">
          {icon}
        </div>
        <CardTitle className="text-xl font-headline font-bold text-primary">{title}</CardTitle>
        <CardDescription className="text-sm font-medium leading-relaxed min-h-[60px]">{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button 
          onClick={onAction} 
          disabled={loading}
          className="w-full bg-primary hover:bg-secondary font-bold gap-2 h-12 shadow-md rounded-xl"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          {buttonLabel}
        </Button>
      </CardContent>
    </Card>
  );
}
