"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth, useFirestore } from "@/firebase";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { Loader2, Sparkles, Star, Users, AlertCircle } from "lucide-react";
import Image from "next/image";
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("Businessman");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const auth = useAuth();
  const db = useFirestore();
  const router = useRouter();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !db) return;
    
    setLoading(true);
    setError("");

    try {
      // 1. Crear usuario en Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      const profileData = {
        uid: user.uid,
        email: user.email,
        displayName: name,
        role: role,
        createdAt: new Date().toISOString(),
      };

      // 2. Guardar perfil en Firestore
      const userDocRef = doc(db, "users", user.uid);
      
      // Realizamos el setDoc de manera que podamos capturar errores inmediatamente
      try {
        await setDoc(userDocRef, profileData);
        // 3. Redirigir al Dashboard si todo salió bien
        router.push("/dashboard");
      } catch (dbError: any) {
        console.error("Error al crear perfil en Firestore:", dbError);
        const permissionError = new FirestorePermissionError({
          path: userDocRef.path,
          operation: 'create',
          requestResourceData: profileData,
        });
        errorEmitter.emit('permission-error', permissionError);
        setError("La cuenta se creó pero hubo un problema al guardar tus datos de perfil. Por favor, intenta iniciar sesión o contacta a soporte.");
        setLoading(false);
      }

    } catch (err: any) {
      console.error("Error en registro:", err);
      let friendlyMessage = "Error al crear la cuenta. Intente de nuevo.";
      
      if (err.code === 'auth/email-already-in-use') friendlyMessage = "Este correo ya está registrado.";
      if (err.code === 'auth/invalid-email') friendlyMessage = "El correo no es válido.";
      if (err.code === 'auth/weak-password') friendlyMessage = "La contraseña es muy débil (mínimo 6 caracteres).";
      if (err.message?.includes('API key not valid')) friendlyMessage = "Error de configuración: La API Key de Firebase no es válida.";

      setError(friendlyMessage);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row-reverse">
      <div className="flex-1 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md space-y-8">
          <div className="flex items-center gap-2 mb-8">
            <div className="bg-primary p-1.5 rounded-lg">
              <span className="text-white font-headline text-2xl font-black">G</span>
            </div>
            <span className="text-2xl font-headline font-bold text-primary">GanaderíaPC</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight text-primary">Comience hoy gratis</h1>
            <p className="text-muted-foreground">Únase a la revolución tecnológica del campo.</p>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nombre Completo</Label>
              <Input 
                id="name" 
                placeholder="Ej: Juan Pérez" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                required 
              />
            </div>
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
              <Label htmlFor="password">Contraseña</Label>
              <Input 
                id="password" 
                type="password" 
                placeholder="Mínimo 6 caracteres"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="role">Tipo de Perfil</Label>
              <Select onValueChange={setRole} defaultValue="Businessman">
                <SelectTrigger>
                  <SelectValue placeholder="Seleccione su rol" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Businessman">Businessman (Propietario)</SelectItem>
                  <SelectItem value="Rancher">Rancher (Acceso Manager)</SelectItem>
                  <SelectItem value="Employee">Employee (Acceso Limitado)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" className="w-full h-11 text-lg font-bold" disabled={loading}>
              {loading ? <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Creando cuenta...</> : "Crear Cuenta"}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground pt-4">
            ¿Ya tiene una cuenta?{" "}
            <Link href="/login" className="text-primary font-bold hover:underline">Inicie Sesión</Link>
          </p>
        </div>
      </div>

      <div className="hidden md:flex flex-1 bg-secondary relative overflow-hidden items-center justify-center text-white p-12">
        <div className="absolute inset-0 opacity-20">
          <Image 
            src="https://picsum.photos/seed/farm-register/1200/1200" 
            alt="Marketing Register" 
            fill 
            className="object-cover"
            data-ai-hint="farm livestock"
          />
        </div>
        <div className="relative z-10 max-w-lg space-y-8">
          <div className="inline-block bg-primary/20 border border-primary/30 text-white px-4 py-1.5 rounded-full text-sm font-bold tracking-wide uppercase">
            Promo: 1 Mes Gratis Plan Pro
          </div>
          <h2 className="text-5xl font-headline font-bold leading-tight">
            Toma el control de tu <span className="text-accent italic">Productividad</span>
          </h2>
          <div className="space-y-6">
            <div className="p-6 bg-white/10 rounded-2xl backdrop-blur-sm border border-white/10">
              <Star className="w-8 h-8 text-accent mb-4" />
              <p className="text-lg italic leading-relaxed">
                "Desde que implementamos GanaderíaPC, la organización de nuestros lotes y el seguimiento sanitario es impecable."
              </p>
              <div className="mt-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center font-bold text-primary">RP</div>
                <div>
                  <p className="font-bold text-sm">Ricardo P.</p>
                  <p className="text-xs opacity-70 italic">Gerente, Finca La Esperanza</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4 p-4 bg-primary/20 rounded-xl border border-primary/30">
              <Users className="w-6 h-6 text-accent" />
              <p className="text-sm font-medium">Más de <span className="text-accent font-bold">2,500 ganaderos</span> ya confían en nosotros.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
