
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUser, useFirestore, useDoc } from "@/firebase";
import { SidebarProvider, Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarGroup, SidebarGroupLabel, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { 
  LayoutDashboard, 
  Dog as Cow, 
  CalendarDays, 
  Scale, 
  FileBarChart, 
  Bell,
  Search,
  Stethoscope,
  Heart,
  LogOut,
  User,
  Settings,
  ChevronDown,
  Building2,
  ShieldAlert,
  Loader2,
  AlertCircle,
  DollarSign,
  Calculator,
  History,
  FileText,
  MapPin,
  Library
} from "lucide-react";
import Link from "next/link";
import { signOut } from "firebase/auth";
import { useAuth } from "@/firebase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useUser();
  const auth = useAuth();
  const router = useRouter();
  
  const { data: profile, loading: profileLoading } = useDoc(user ? `users/${user.uid}` : null);
  const [showError, setShowError] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (!profileLoading && user && !profile) {
      timer = setTimeout(() => {
        setShowError(true);
      }, 5000);
    } else {
      setShowError(false);
    }
    return () => clearTimeout(timer);
  }, [profile, profileLoading, user]);

  const handleLogout = async () => {
    if (auth) {
      await signOut(auth);
      router.push("/login");
    }
  };

  if (authLoading || (profileLoading && !profile)) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-background gap-4">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
        <p className="text-primary font-bold animate-pulse">Cargando GanaderíaPC...</p>
      </div>
    );
  }

  if (!user) return null;

  if (showError && !profile) {
    return (
      <div className="h-screen w-screen flex items-center justify-center p-4 bg-background">
        <Card className="max-w-md w-full shadow-lg border-destructive/20">
          <CardHeader>
            <CardTitle className="text-destructive flex items-center gap-2">
              <AlertCircle className="w-6 h-6" /> Error de Perfil
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground text-sm">
              Tu cuenta de acceso fue creada, pero no pudimos encontrar tu perfil de datos en la base de datos. 
            </p>
            <div className="flex flex-col gap-2 pt-2">
              <Button onClick={() => window.location.reload()} className="w-full bg-primary">Reintentar</Button>
              <Button variant="outline" onClick={handleLogout} className="w-full">Cerrar Sesión</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!profile) return null;

  const isGlobalAdmin = profile.role === 'Administrator';
  const isBusinessman = profile.role === 'Businessman';
  const isRancher = profile.role === 'Rancher';
  const isEmployee = profile.role === 'Employee';

  const hasPayrollAccess = isGlobalAdmin || isBusinessman;

  const menuItems = [
    { title: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
    { title: "Haciendas", icon: MapPin, href: (isGlobalAdmin || isBusinessman) ? "/dashboard/admin/empresas" : "/dashboard/fincas" },
    { title: "Animales", icon: Cow, href: "/dashboard/animals" },
    { title: "Salud e IA", icon: Stethoscope, href: "/dashboard/ai-advisor" },
    { title: "Reproducción", icon: Heart, href: "/dashboard/breeding" },
  ];

  const payrollItems = hasPayrollAccess ? [
    { title: "Dashboard Nómina", icon: LayoutDashboard, href: "/dashboard/payroll" },
    { title: "Liquidación", icon: Calculator, href: "/dashboard/payroll/liquidation" },
    { title: "Novedades", icon: History, href: "/dashboard/payroll/novedades" },
    { title: "Reportes", icon: FileText, href: "/dashboard/payroll/reports" },
  ] : [];

  const adminItems = isGlobalAdmin ? [
    { title: "Empresas", icon: Building2, href: "/dashboard/admin/empresas" },
    { title: "Catálogo Global", icon: Library, href: "/dashboard/catalog" },
    { title: "Gestión Global", icon: ShieldAlert, href: "/dashboard/admin/global" },
  ] : isBusinessman ? [
    { title: "Mis Empresas", icon: Building2, href: "/dashboard/admin/empresas" },
  ] : [];

  const manageItems = [
    { title: "Eventos", icon: CalendarDays, href: "/dashboard/events" },
    { title: "Pesajes", icon: Scale, href: "/dashboard/weights" },
    { title: "Reportes", icon: FileBarChart, href: "/dashboard/reports" },
  ];

  const roleLabels: Record<string, string> = {
    Administrator: "Administrador",
    Businessman: "Gerente",
    Rancher: "Mayordomo",
    Employee: "Operario"
  };
  
  const currentRoleLabel = roleLabels[profile.role] || profile.role || "Usuario";

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="flex min-h-screen w-full bg-background">
        <Sidebar className="border-r border-border/40">
          <SidebarHeader className="p-4 border-b">
            <Link href="/" className="flex items-center gap-2">
              <div className="bg-primary p-1.5 rounded-lg">
                <span className="text-white font-headline text-xl font-black">G</span>
              </div>
              <span className="text-xl font-headline font-bold text-primary">GanaderíaPC</span>
            </Link>
          </SidebarHeader>
          <SidebarContent className="py-4">
            <SidebarGroup>
              <SidebarGroupLabel className="px-4 text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">Principal</SidebarGroupLabel>
              <SidebarMenu>
                {menuItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild tooltip={item.title}>
                      <Link href={item.href} className="flex items-center gap-3 py-2">
                        <item.icon className="w-5 h-5 text-primary/70" />
                        <span className="font-medium text-primary/80">{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>

            {hasPayrollAccess && (
              <SidebarGroup>
                <SidebarGroupLabel className="px-4 text-[10px] font-bold uppercase tracking-widest text-secondary mb-2">Módulo Nóminas</SidebarGroupLabel>
                <SidebarMenu>
                  {payrollItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton asChild tooltip={item.title}>
                        <Link href={item.href} className="flex items-center gap-3 py-2">
                          <item.icon className="w-5 h-5 text-secondary" />
                          <span className="font-medium text-primary/80">{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroup>
            )}

            {(isGlobalAdmin || isBusinessman) && (
              <SidebarGroup>
                <SidebarGroupLabel className="px-4 text-[10px] font-bold uppercase tracking-widest text-accent mb-2">
                  {isGlobalAdmin ? "Administración Global" : "Mi Empresa"}
                </SidebarGroupLabel>
                <SidebarMenu>
                  {adminItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton asChild tooltip={item.title}>
                        <Link href={item.href} className="flex items-center gap-3 py-2">
                          <item.icon className="w-5 h-5 text-accent" />
                          <span className="font-medium text-primary/80">{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroup>
            )}

            <SidebarGroup>
              <SidebarGroupLabel className="px-4 text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">Operaciones</SidebarGroupLabel>
              <SidebarMenu>
                {manageItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild tooltip={item.title}>
                      <Link href={item.href} className="flex items-center gap-3 py-2">
                        <item.icon className="w-5 h-5 text-primary/70" />
                        <span className="font-medium text-primary/80">{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>

        <SidebarInset className="flex flex-col">
          <header className="h-16 border-b bg-white flex items-center justify-between px-6 sticky top-0 z-10">
            <div className="flex items-center gap-4">
              <SidebarTrigger />
              <div className="relative hidden md:block">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input 
                  type="text" 
                  placeholder="Búsqueda global..." 
                  className="bg-muted/50 border-none rounded-full pl-10 pr-4 py-1.5 text-sm w-64 focus:ring-1 focus:ring-primary/20 transition-all"
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button className="p-2 rounded-full hover:bg-muted relative">
                <Bell className="w-5 h-5 text-primary/70" />
                <span className="absolute top-2 right-2 w-2 h-2 bg-accent rounded-full border border-white"></span>
              </button>
              <div className="h-8 w-[1px] bg-border mx-2"></div>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2 pr-3 hover:bg-muted/50 p-1.5 rounded-full transition-colors outline-none">
                    <Avatar className="w-8 h-8 border">
                      <AvatarImage src={profile.photoURL} />
                      <AvatarFallback className="bg-primary text-white text-[10px] font-bold uppercase">
                        {profile.displayName?.charAt(0) || user.email?.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="hidden sm:block text-left">
                      <p className="text-xs font-bold text-primary leading-tight">{profile.displayName}</p>
                      <p className="text-[10px] text-muted-foreground leading-tight uppercase font-bold tracking-tighter">{currentRoleLabel}</p>
                    </div>
                    <ChevronDown className="w-4 h-4 text-muted-foreground" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 mt-1 p-2">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-bold leading-none">{profile.displayName}</p>
                      <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild className="cursor-pointer">
                    <Link href="/dashboard/profile" className="flex items-center gap-2">
                      <User className="w-4 h-4" />
                      <span>Mi Perfil</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="cursor-pointer">
                    <Settings className="w-4 h-4 mr-2" />
                    <span>Configuración</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    className="text-destructive focus:text-destructive cursor-pointer font-medium"
                    onClick={handleLogout}
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    <span>Cerrar Sesión</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
          <main className="flex-1 p-6 overflow-y-auto">
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
