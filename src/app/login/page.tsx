
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { Loader2, CheckCircle2, TrendingUp, ShieldCheck, AlertCircle } from "lucide-react";
import Image from "next/image";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const auth = useAuth();
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    
    setLoading(true);
    setError("");

    try {
      await signInWithEmailAndPassword(auth, email, password);
      router.push("/dashboard");
    } catch (err: any) {
      console.error("Error en login:", err);
      let friendlyMessage = "Error al intentar iniciar sesión.";
      
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        friendlyMessage = "Correo o contraseña incorrectos. Verifica tus credenciales.";
      } else if (err.code === 'auth/invalid-email') {
        friendlyMessage = "El formato del correo electrónico no es válido.";
      } else if (err.code === 'auth/too-many-requests') {
        friendlyMessage = "Demasiados intentos fallidos. Tu cuenta ha sido temporalmente bloqueada.";
      }
      
      setError(friendlyMessage);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <div className="flex-1 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md space-y-8">
          <div className="flex items-center gap-2 mb-8">
            <div className="bg-primary p-1.5 rounded-lg">
              <span className="text-white font-headline text-2xl font-black">G</span>
            </div>
            <span className="text-2xl font-headline font-bold text-primary">GanaderíaPC</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight text-primary">Bienvenido de nuevo</h1>
            <p className="text-muted-foreground">Ingrese sus credenciales para acceder a su hato.</p>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error de Acceso</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Correo Electrónico</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder="ejemplo@correo.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required 
              />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <Label htmlFor="password">Contraseña</Label>
                <Link href="#" className="text-sm text-accent font-medium hover:underline">¿Olvidó su contraseña?</Link>
              </div>
              <Input 
                id="password" 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required 
              />
            </div>
            <Button type="submit" className="w-full h-11 text-lg font-bold" disabled={loading}>
              {loading ? <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Iniciando sesión...</> : "Iniciar Sesión"}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground pt-4">
            ¿No tiene una cuenta?{" "}
            <Link href="/register" className="text-primary font-bold hover:underline">Regístrese aquí</Link>
          </p>
        </div>
      </div>

      <div className="hidden md:flex flex-1 bg-primary relative overflow-hidden items-center justify-center text-white p-12">
        <div className="absolute inset-0 opacity-20">
          <Image 
            src="https://picsum.photos/seed/farm-login/1200/1200" 
            alt="Marketing" 
            fill 
            className="object-cover"
            data-ai-hint="farm cattle"
          />
        </div>
        <div className="relative z-10 max-w-lg space-y-8">
          <div className="inline-block bg-accent/20 border border-accent/30 text-accent-foreground px-4 py-1.5 rounded-full text-sm font-bold tracking-wide uppercase">
            Nueva Función: IA Reproductiva
          </div>
          <h2 className="text-5xl font-headline font-bold leading-tight">
            Optimiza tu hato con <span className="text-accent italic">Inteligencia Artificial</span>
          </h2>
          <div className="space-y-6">
            <div className="flex gap-4">
              <div className="bg-white/10 p-2 rounded-lg h-fit">
                <CheckCircle2 className="w-6 h-6 text-accent" />
              </div>
              <div>
                <h4 className="font-bold text-xl">Gestión de Precisión</h4>
                <p className="opacity-80">Control total de pesajes, salud y eventos reproductivos.</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="bg-white/10 p-2 rounded-lg h-fit">
                <TrendingUp className="w-6 h-6 text-accent" />
              </div>
              <div>
                <h4 className="font-bold text-xl">Reportes Predictivos</h4>
                <p className="opacity-80">Anticípate a los celos y optimiza los ciclos de monta.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
