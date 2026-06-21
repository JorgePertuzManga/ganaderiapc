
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
import { UsuarioEmpresa, NominaRegistro, Finca, Tercero, Empresa } from "@/lib/types";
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

  const { data: empresaData } = useDoc(empresaId ? `empresas/${empresaId}` : null);
  const { data: fincasRaw } = useCollection(empresaId ? `empresas/${empresaId}/fincas` : null);
  const { data: allNominaRaw } = useCollection(empresaId ? `empresas/${empresaId}/nomina` : null);

  const isGlobalAdmin = profile?.role === 'Administrator';

  const fincas = useMemo(() => {
    return ((fincasRaw as Finca[]) || []).filter(f => {
      if (!f.activo) return false;
      if (isGlobalAdmin && assignedFincaIds.length === 0) return true;
      return assignedFincaIds.includes(f.id!);
    });
  }, [fincasRaw, isGlobalAdmin, assignedFincaIds]);

  // AÑOS DINÁMICOS: Extraídos de los registros existentes
  const availableYears = useMemo(() => {
    const yearsSet = new Set<string>();
    const nomina = (allNominaRaw as NominaRegistro[]) || [];
    nomina.forEach(n => {
      if (n.año) yearsSet.add(n.año.toString());
    });
    
    // Asegurar que al menos el año actual esté si no hay registros
    if (yearsSet.size === 0) yearsSet.add(new Date().getFullYear().toString());
    
    return Array.from(yearsSet).sort((a, b) => b.localeCompare(a));
  }, [allNominaRaw]);

  // Función para imprimir usando un iframe oculto para evitar about:blank
  const printUsingIframe = (html: string) => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    
    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      
      // Esperar un momento para que el contenido se renderice en el iframe
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        // Eliminar el iframe después de imprimir (o cancelar)
        setTimeout(() => {
          document.body.removeChild(iframe);
        }, 1000);
      }, 500);
    }
  };

  const handlePrintColillas = async () => {
    if (!empresaId || !empresaData) return;
    const empresa = empresaData as Empresa;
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

      const html = `
        <html>
          <head>
            <title>Colillas de Pago - ${empresa.razonSocial}</title>
            <style>
              body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 20px; color: #1a1a1a; line-height: 1.4; background: #fff; }
              @media print {
                body { padding: 0; }
                .stub { page-break-after: always; border: 1px solid #eee; margin-bottom: 0; }
                @page { margin: 1cm; }
              }
              .stub { border: 1px solid #e2e8f0; padding: 30px; margin-bottom: 40px; background: #fff; box-sizing: border-box; }
              .membrete { text-align: center; border-bottom: 2px solid #1b4d3e; padding-bottom: 15px; margin-bottom: 20px; }
              .empresa-name { font-size: 20px; font-weight: 800; color: #1b4d3e; text-transform: uppercase; margin: 0; }
              .empresa-nit { font-size: 12px; color: #64748b; margin-top: 4px; font-weight: bold; }
              .doc-title { font-size: 14px; font-weight: bold; margin-top: 10px; background: #f1f5f9; display: inline-block; padding: 4px 12px; border-radius: 4px; }
              
              .info-grid { display: grid; grid-template-cols: 1fr 1fr; gap: 15px; font-size: 11px; margin-bottom: 20px; }
              .info-item { border-bottom: 1px solid #f1f5f9; padding: 4px 0; }
              .info-label { font-weight: bold; color: #64748b; text-transform: uppercase; font-size: 9px; }
              
              .table { width: 100%; border-collapse: collapse; margin-top: 10px; }
              .table th { background: #f8fafc; border: 1px solid #e2e8f0; padding: 8px; text-align: left; font-size: 10px; text-transform: uppercase; }
              .table td { border: 1px solid #e2e8f0; padding: 8px; font-size: 11px; }
              
              .total-row { background: #f8fafc; font-weight: bold; }
              .neto-box { margin-top: 20px; text-align: right; }
              .neto-value { font-size: 18px; font-weight: 800; background: #1b4d3e; color: #fff; padding: 8px 20px; border-radius: 4px; display: inline-block; }
              
              .signatures { margin-top: 50px; display: grid; grid-template-cols: 1fr 1fr; gap: 60px; }
              .sig-line { border-top: 1px solid #000; text-align: center; font-size: 10px; padding-top: 5px; font-weight: bold; }
              
              .footer-tag { margin-top: 30px; font-size: 8px; color: #94a3b8; text-align: left; border-top: 1px dashed #e2e8f0; padding-top: 10px; }
            </style>
          </head>
          <body>
            ${records.map(r => `
              <div class="stub">
                <div class="membrete">
                  <h1 class="empresa-name">${empresa.razonSocial}</h1>
                  <div class="empresa-nit">NIT: ${empresa.nit}</div>
                  <div class="doc-title">COMPROBANTE DE PAGO DE NÓMINA</div>
                </div>

                <div class="info-grid">
                  <div class="info-item">
                    <div class="info-label">Colaborador</div>
                    <div style="font-size: 13px; font-weight: bold;">${r.terceroNombre}</div>
                  </div>
                  <div class="info-item">
                    <div class="info-label">Hacienda / Finca</div>
                    <div style="font-weight: 600;">${r.fincaNombre}</div>
                  </div>
                  <div class="info-item">
                    <div class="info-label">Periodo Liquidado</div>
                    <div>${r.año} - Mes ${r.mes} - ${r.periodo}</div>
                  </div>
                  <div class="info-item">
                    <div class="info-label">Sueldo Base / Días</div>
                    <div>$${r.salarioBasico.toLocaleString()} / ${r.diasTrabajados} días laborados</div>
                  </div>
                </div>

                <table class="table">
                  <thead>
                    <tr>
                      <th>Descripción Concepto</th>
                      <th style="text-align: right;">Ingresos (+)</th>
                      <th style="text-align: right;">Deducciones (-)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Sueldo Básico Devengado</td>
                      <td style="text-align: right;">$${(r.ingresos?.sueldoDevengado || 0).toLocaleString()}</td>
                      <td></td>
                    </tr>
                    <tr>
                      <td>Auxilio de Transporte</td>
                      <td style="text-align: right;">$${(r.ingresos?.auxilioTransporte || 0).toLocaleString()}</td>
                      <td></td>
                    </tr>
                    ${(r.ingresos?.otrosIngresos || 0) > 0 ? `
                    <tr>
                      <td>Horas Extras / Bonificaciones</td>
                      <td style="text-align: right;">$${r.ingresos.otrosIngresos.toLocaleString()}</td>
                      <td></td>
                    </tr>` : ''}
                    <tr>
                      <td>Aporte Salud Empleado (4%)</td>
                      <td></td>
                      <td style="text-align: right;">$${(r.deducciones?.saludEmpleado || 0).toLocaleString()}</td>
                    </tr>
                    <tr>
                      <td>Aporte Pensión Empleado (4%)</td>
                      <td></td>
                      <td style="text-align: right;">$${(r.deducciones?.pensionEmpleado || 0).toLocaleString()}</td>
                    </tr>
                    ${(r.deducciones?.otrosDescuentos || 0) > 0 ? `
                    <tr>
                      <td>Anticipos / Otros Descuentos</td>
                      <td></td>
                      <td style="text-align: right;">$${r.deducciones.otrosDescuentos.toLocaleString()}</td>
                    </tr>` : ''}
                    <tr class="total-row">
                      <td>TOTALES</td>
                      <td style="text-align: right;">$${((r.ingresos?.sueldoDevengado || 0) + (r.ingresos?.auxilioTransporte || 0) + (r.ingresos?.otrosIngresos || 0)).toLocaleString()}</td>
                      <td style="text-align: right;">$${((r.deducciones?.saludEmpleado || 0) + (r.deducciones?.pensionEmpleado || 0) + (r.deducciones?.otrosDescuentos || 0)).toLocaleString()}</td>
                    </tr>
                  </tbody>
                </table>

                <div class="neto-box">
                  <div style="font-size: 9px; font-weight: bold; color: #1b4d3e; margin-bottom: 5px; text-transform: uppercase;">Total Neto Recibido</div>
                  <div class="neto-value">$${(r.netoPagar || 0).toLocaleString()}</div>
                </div>

                <div class="signatures">
                  <div class="sig-line">FIRMA EMPLEADOR</div>
                  <div class="sig-line">RECIBÍ CONFORME (TRABAJADOR)</div>
                </div>

                <div class="footer-tag">
                  Generado con GanaderíaPC - Gestión Ganadera de Precisión
                </div>
              </div>
            `).join('')}
          </body>
        </html>
      `;

      printUsingIframe(html);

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
                {availableYears.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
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
              <SelectTrigger className="w-full bg-white h-10 font-bold"><SelectValue placeholder="Todas las Haciendas" /></SelectTrigger>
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
          className="w-full bg-primary hover:bg-secondary text-white font-bold gap-2 h-12 shadow-md rounded-xl"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Printer className="w-4 h-4" />}
          {buttonLabel}
        </Button>
      </CardContent>
    </Card>
  );
}
