"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { aiBreedingAdvisorPredictions, BreedingAdvisorOutput } from "@/ai/flows/ai-breeding-advisor-predictions";
import { Heart, Loader2, Calendar, Target, AlertCircle, Sparkles } from "lucide-react";
import { format } from "date-fns";

export default function AIBreedingAdvisor() {
  const [animalId, setAnimalId] = useState("Vaca-452");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BreedingAdvisorOutput | null>(null);

  const mockHeatCycles = ["2024-01-10", "2024-02-01", "2024-02-22"];
  const mockPalpations = [{ date: "2023-12-15", result: "not pregnant", notes: "Uterus normal" }];
  const mockCalving = ["2023-05-20"];

  const handlePredict = async () => {
    setLoading(true);
    try {
      const prediction = await aiBreedingAdvisorPredictions({
        animalId,
        breed: "Jersey",
        currentDate: format(new Date(), "yyyy-MM-dd"),
        heatCycles: mockHeatCycles,
        palpations: mockPalpations,
        calvingDates: mockCalving,
      });
      setResult(prediction);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="bg-accent/10 p-4 rounded-2xl">
            <Heart className="w-8 h-8 text-accent" />
          </div>
          <div>
            <h1 className="text-3xl font-headline font-bold text-primary">Asesor de Reproducción AI</h1>
            <p className="text-muted-foreground">Optimiza los ciclos de monta y predice fechas de parto.</p>
          </div>
        </div>
        <Button onClick={handlePredict} className="bg-primary hover:bg-secondary font-bold h-12 px-8" disabled={loading}>
          {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Analizando Ciclos...</> : <><Sparkles className="w-4 h-4 mr-2" /> Predecir Ventana Óptima</>}
        </Button>
      </div>

      {!result && !loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">Configuración de Análisis</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Animal Seleccionado</label>
                <Input value={animalId} onChange={(e) => setAnimalId(e.target.value)} />
              </div>
              <div className="p-4 bg-muted/30 rounded-xl space-y-2">
                <p className="text-xs font-bold text-primary uppercase">Datos Históricos Detectados:</p>
                <div className="flex flex-wrap gap-2">
                  <span className="text-xs bg-white px-2 py-1 rounded border">3 Celos</span>
                  <span className="text-xs bg-white px-2 py-1 rounded border">1 Palpación</span>
                  <span className="text-xs bg-white px-2 py-1 rounded border">1 Parto</span>
                </div>
              </div>
            </CardContent>
          </Card>
          <div className="flex flex-col items-center justify-center text-center p-8 bg-white/50 rounded-2xl border-2 border-dashed">
            <Calendar className="w-12 h-12 text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground">Haz clic en el botón superior para iniciar el análisis reproductivo basado en los datos históricos.</p>
          </div>
        </div>
      )}

      {loading && (
        <div className="py-24 flex flex-col items-center justify-center space-y-6">
          <div className="relative">
            <Loader2 className="w-16 h-16 text-accent animate-spin" />
            <Heart className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-primary animate-pulse" />
          </div>
          <div className="text-center">
            <h3 className="text-2xl font-headline font-bold text-primary">Calculando Ventana de Fertilidad</h3>
            <p className="text-muted-foreground">Analizando intervalos inter-parto y ciclos estrales...</p>
          </div>
        </div>
      )}

      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fade-in-up">
          <Card className="lg:col-span-2 bg-primary text-white border-none shadow-xl overflow-hidden relative">
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <Target className="w-32 h-32" />
            </div>
            <CardHeader>
              <CardTitle className="text-2xl font-headline flex items-center gap-2">
                <Calendar className="text-accent" /> Ventana de Monta Recomendada
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-col md:flex-row gap-8 items-center bg-white/10 p-6 rounded-2xl backdrop-blur-md">
                <div className="text-center">
                  <p className="text-xs uppercase font-bold text-accent/80 mb-1">Inicio</p>
                  <p className="text-3xl font-data font-bold">{result.optimalBreedingWindow.startDate}</p>
                </div>
                <div className="h-10 w-[1px] bg-white/20 hidden md:block"></div>
                <div className="text-center">
                  <p className="text-xs uppercase font-bold text-accent/80 mb-1">Fin</p>
                  <p className="text-3xl font-data font-bold">{result.optimalBreedingWindow.endDate}</p>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-white/80 leading-relaxed italic">
                  "{result.optimalBreedingWindow.reasoning}"
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">Probabilidad de Concepción</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {result.conceptionProbabilityFactors}
                </p>
                {result.nextCalvingPrediction && (
                  <div className="p-4 bg-secondary/10 rounded-xl border border-secondary/20">
                    <p className="text-xs font-bold text-secondary uppercase mb-1">Predicción de Parto</p>
                    <p className="text-xl font-data font-bold text-primary">{result.nextCalvingPrediction}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-3 border-none shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-accent" /> Irregularidades Detectadas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {result.potentialIrregularities.map((irr, i) => (
                  <div key={i} className="p-5 bg-muted/30 rounded-xl space-y-3">
                    <div className="flex justify-between items-start">
                      <span className="text-[10px] font-black uppercase tracking-widest text-accent bg-white px-2 py-1 rounded shadow-sm">{irr.type}</span>
                    </div>
                    <p className="text-sm font-bold text-primary leading-tight">{irr.description}</p>
                    <p className="text-xs text-muted-foreground border-t border-muted pt-2 font-medium">Sugerencia: {irr.suggestion}</p>
                  </div>
                ))}
                {result.potentialIrregularities.length === 0 && (
                  <p className="text-sm text-muted-foreground">No se detectaron irregularidades reproductivas.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}