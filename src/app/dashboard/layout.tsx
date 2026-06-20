import { SidebarProvider, Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarGroup, SidebarGroupLabel, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { 
  LayoutDashboard, 
  Dog as Cow, 
  CalendarDays, 
  Scale, 
  FileBarChart, 
  Users, 
  Home, 
  Layers, 
  Target, 
  Settings,
  Bell,
  Search,
  User,
  Stethoscope,
  Heart
} from "lucide-react";
import Link from "next/link";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const menuItems = [
    { title: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
    { title: "Animales", icon: Cow, href: "/dashboard/animals" },
    { title: "Salud e IA", icon: Stethoscope, href: "/dashboard/ai-advisor" },
    { title: "Reproducción", icon: Heart, href: "/dashboard/breeding" },
  ];

  const manageItems = [
    { title: "Eventos", icon: CalendarDays, href: "/dashboard/events" },
    { title: "Pesajes", icon: Scale, href: "/dashboard/weights" },
    { title: "Reportes", icon: FileBarChart, href: "/dashboard/reports" },
  ];

  const farmItems = [
    { title: "Potreros", icon: Home, href: "/dashboard/pastures" },
    { title: "Lotes", icon: Layers, href: "/dashboard/lots" },
    { title: "Grupos", icon: Target, href: "/dashboard/groups" },
  ];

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
              <SidebarMenu>
                {menuItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild tooltip={item.title} className="hover:bg-accent/10">
                      <Link href={item.href} className="flex items-center gap-3 py-2 text-primary/80 font-medium">
                        <item.icon className="w-5 h-5" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>

            <SidebarGroup>
              <SidebarGroupLabel className="px-4 text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">Operaciones</SidebarGroupLabel>
              <SidebarMenu>
                {manageItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild tooltip={item.title} className="hover:bg-accent/10">
                      <Link href={item.href} className="flex items-center gap-3 py-2 text-primary/80 font-medium">
                        <item.icon className="w-5 h-5" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>

            <SidebarGroup>
              <SidebarGroupLabel className="px-4 text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">Estructura</SidebarGroupLabel>
              <SidebarMenu>
                {farmItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild tooltip={item.title} className="hover:bg-accent/10">
                      <Link href={item.href} className="flex items-center gap-3 py-2 text-primary/80 font-medium">
                        <item.icon className="w-5 h-5" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>

        <SidebarInset className="flex flex-col">
          <header className="h-16 border-b bg-white flex items-center justify-between px-6 sticky top-0 z-10 shadow-sm">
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
              <button className="flex items-center gap-2 hover:bg-muted p-1 rounded-full pr-3 transition-colors">
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-xs font-bold">
                  RP
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-bold text-primary leading-tight">Ricardo Pertuz</p>
                  <p className="text-[10px] text-muted-foreground leading-tight uppercase font-bold tracking-tighter">Admin Empresa</p>
                </div>
              </button>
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