"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { aiVeterinaryAdvisorSuggestions, AIVeterinaryAdvisorSuggestionsOutput } from "@/ai/flows/ai-veterinary-advisor-suggestions";
import { Stethoscope, Loader2, CheckCircle2, AlertTriangle, Syringe, Info } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function AIVeterinaryAdvisor() {
  const [animalId, setAnimalId] = useState("");
  const [history, setHistory] = useState("");
  const [logs, setLogs] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AIVeterinaryAdvisorSuggestionsOutput | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const suggestions = await aiVeterinaryAdvisorSuggestions({
        animalId,
        healthHistory: history,
        symptomLogs: logs,
      });
      setResult(suggestions);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center gap-4">
        <div className="bg-primary/10 p-4 rounded-2xl">
          <Stethoscope className="w-8 h-8 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Asesor Veterinario AI</h1>
          <p className="text-muted-foreground">Analiza síntomas e historial para obtener recomendaciones preventivas.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <Card className="md:col-span-1 border-none shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Entrada de Datos</CardTitle>
            <CardDescription>Proporciona el contexto del animal.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">ID del Animal</label>
                <Input value={animalId} onChange={(e) => setAnimalId(e.target.value)} placeholder="Ej: #452" required />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Historial Médico</label>
                <Textarea 
                  value={history} 
                  onChange={(e) => setHistory(e.target.value)} 
                  placeholder="Resumen de enfermedades pasadas..." 
                  className="min-h-[100px]"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Sintomatología Actual</label>
                <Textarea 
                  value={logs} 
                  onChange={(e) => setLogs(e.target.value)} 
                  placeholder="Describe comportamientos o signos inusuales..." 
                  className="min-h-[100px]"
                  required
                />
              </div>
              <Button type="submit" className="w-full bg-primary hover:bg-secondary font-bold" disabled={loading}>
                {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Analizando...</> : "Generar Diagnóstico AI"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="md:col-span-2 space-y-6">
          {!result && !loading && (
            <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-white rounded-xl border border-dashed border-muted-foreground/30 text-muted-foreground">
              <Info className="w-12 h-12 mb-4 opacity-20" />
              <p className="text-lg font-medium">Completa el formulario para recibir recomendaciones de la inteligencia artificial.</p>
            </div>
          )}

          {loading && (
            <div className="h-full flex flex-col items-center justify-center space-y-4">
              <Loader2 className="w-12 h-12 text-accent animate-spin" />
              <p className="font-headline text-xl text-primary animate-pulse">Procesando datos clínicos...</p>
            </div>
          )}

          {result && (
            <div className="space-y-6 animate-fade-in-up">
              <Alert className="bg-secondary/10 border-secondary">
                <AlertTriangle className="h-4 w-4 text-secondary" />
                <AlertTitle className="font-bold">Aviso Importante</AlertTitle>
                <AlertDescription className="text-xs">
                  Esta es una sugerencia basada en IA y no reemplaza el diagnóstico de un veterinario profesional presencial.
                </AlertDescription>
              </Alert>

              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-primary">
                    <AlertTriangle className="w-5 h-5 text-accent" /> Posibles Diagnósticos
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {result.potentialDiagnoses.map((d, i) => (
                    <div key={i} className="p-3 bg-muted/30 rounded-lg text-sm font-medium border-l-4 border-accent">{d}</div>
                  ))}
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="border-none shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-secondary" /> Medidas Preventivas
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {result.preventiveMeasures.map((m, i) => (
                      <p key={i} className="text-sm text-muted-foreground">• {m}</p>
                    ))}
                  </CardContent>
                </Card>

                <Card className="border-none shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Syringe className="w-4 h-4 text-primary" /> Vacunación Sugerida
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {result.vaccinationScheduleOptimizations.map((v, i) => (
                      <p key={i} className="text-sm text-muted-foreground">• {v}</p>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}