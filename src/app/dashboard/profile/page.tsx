
"use client";

import { useState, useEffect } from "react";
import { useUser, useDoc, useFirestore, useAuth } from "@/firebase";
import { doc, updateDoc } from "firebase/firestore";
import { updatePassword } from "firebase/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { uploadProfilePicture } from "@/app/actions/profile-actions";
import { 
  User, 
  Camera, 
  Key, 
  Save, 
  Loader2, 
  Mail, 
  Shield, 
  CheckCircle2,
  AlertCircle
} from "lucide-react";

export default function ProfilePage() {
  const { user } = useUser();
  const auth = useAuth();
  const db = useFirestore();
  const { toast } = useToast();
  
  const { data: profile, loading: profileLoading } = useDoc(user ? `users/${user.uid}` : null);
  
  const [name, setName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updating, setUpdating] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.displayName || "");
    }
  }, [profile]);

  const handleUpdateInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !db) return;

    setUpdating(true);
    try {
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        displayName: name,
      });
      toast({
        title: "Perfil actualizado",
        description: "Tus datos personales se han guardado con éxito.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo actualizar el perfil.",
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    if (newPassword !== confirmPassword) {
      toast({
        variant: "destructive",
        title: "Error de validación",
        description: "Las contraseñas no coinciden.",
      });
      return;
    }

    setUpdating(true);
    try {
      await updatePassword(auth.currentUser, newPassword);
      setNewPassword("");
      setConfirmPassword("");
      toast({
        title: "Contraseña actualizada",
        description: "Tu contraseña ha sido cambiada correctamente.",
      });
    } catch (error: any) {
      let msg = "No se pudo cambiar la contraseña.";
      if (error.code === 'auth/requires-recent-login') {
        msg = "Por seguridad, debes cerrar sesión e ingresar de nuevo para cambiar tu contraseña.";
      }
      toast({
        variant: "destructive",
        title: "Error",
        description: msg,
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !db) return;

    // Validar tamaño (máx 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        variant: "destructive",
        title: "Archivo muy grande",
        description: "La imagen no debe superar los 5MB.",
      });
      return;
    }

    setUploadingImage(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        const result = await uploadProfilePicture(base64, user.uid);
        
        if (result.success && result.url) {
          const userRef = doc(db, "users", user.uid);
          await updateDoc(userRef, {
            photoURL: result.url,
          });
          toast({
            title: "Foto actualizada",
            description: "Tu imagen de perfil se ha subido correctamente.",
          });
        } else {
          throw new Error(result.error);
        }
      };
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error de subida",
        description: "Hubo un problema al subir la foto.",
      });
    } finally {
      setUploadingImage(false);
    }
  };

  if (profileLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
        <p className="text-muted-foreground animate-pulse font-medium">Cargando perfil...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in-up">
      <div className="flex flex-col md:flex-row items-center gap-6">
        <div className="relative group">
          <Avatar className="w-32 h-32 border-4 border-white shadow-xl">
            <AvatarImage src={profile?.photoURL} />
            <AvatarFallback className="bg-primary text-white text-4xl font-bold">
              {profile?.displayName?.charAt(0) || user?.email?.charAt(0)}
            </AvatarFallback>
          </Avatar>
          <label 
            htmlFor="photo-upload" 
            className="absolute bottom-1 right-1 bg-accent p-2 rounded-full cursor-pointer shadow-lg hover:scale-110 transition-transform"
          >
            {uploadingImage ? <Loader2 className="w-5 h-5 animate-spin" /> : <Camera className="w-5 h-5 text-primary" />}
            <input 
              id="photo-upload" 
              type="file" 
              className="hidden" 
              accept="image/*" 
              onChange={handleImageUpload}
              disabled={uploadingImage}
            />
          </label>
        </div>
        <div className="text-center md:text-left">
          <h1 className="text-3xl font-headline font-bold text-primary">{profile?.displayName || "Usuario"}</h1>
          <p className="text-muted-foreground flex items-center justify-center md:justify-start gap-2">
            <Mail className="w-4 h-4" /> {user?.email}
          </p>
          <div className="mt-2 inline-flex items-center gap-2 bg-secondary/10 text-secondary px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
            <Shield className="w-3 h-3" /> {profile?.role}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card className="border-none shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <User className="w-5 h-5 text-accent" /> Datos Personales
            </CardTitle>
            <CardDescription>Actualiza tu nombre y cómo te ven en la plataforma.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpdateInfo} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="displayName">Nombre Completo</Label>
                <Input 
                  id="displayName" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  placeholder="Tu nombre"
                />
              </div>
              <div className="space-y-2">
                <Label>Correo Electrónico</Label>
                <Input value={user?.email || ""} disabled className="bg-muted/50 opacity-70 cursor-not-allowed" />
                <p className="text-[10px] text-muted-foreground italic flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> El correo no se puede cambiar por ahora.
                </p>
              </div>
              <Button type="submit" className="w-full bg-primary font-bold" disabled={updating}>
                {updating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                Guardar Cambios
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <Key className="w-5 h-5 text-accent" /> Seguridad
            </CardTitle>
            <CardDescription>Cambia tu contraseña de acceso.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleChangePassword} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="newPassword">Nueva Contraseña</Label>
                <Input 
                  id="newPassword" 
                  type="password" 
                  value={newPassword} 
                  onChange={(e) => setNewPassword(e.target.value)} 
                  placeholder="Mínimo 6 caracteres"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirmar Contraseña</Label>
                <Input 
                  id="confirmPassword" 
                  type="password" 
                  value={confirmPassword} 
                  onChange={(e) => setConfirmPassword(e.target.value)} 
                  placeholder="Repite la contraseña"
                />
              </div>
              <Button type="submit" variant="outline" className="w-full border-primary text-primary font-bold" disabled={updating || !newPassword}>
                {updating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                Actualizar Contraseña
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="p-4 bg-muted/20 rounded-xl border border-dashed border-muted-foreground/30 flex items-start gap-4">
        <AlertCircle className="w-6 h-6 text-muted-foreground shrink-0 mt-1" />
        <div className="space-y-1">
          <h4 className="font-bold text-sm text-primary">Sobre tu privacidad</h4>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Tu foto de perfil se almacena de forma segura en nuestros servidores de Cloudinary. Solo es visible para ti y los administradores autorizados de tu hato dentro de la plataforma GanaderíaPC.
          </p>
        </div>
      </div>
    </div>
  );
}
