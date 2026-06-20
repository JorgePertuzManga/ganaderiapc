import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  ArrowRight, 
  CheckCircle2, 
  TrendingUp, 
  ShieldCheck, 
  Settings, 
  BarChart3, 
  Calendar, 
  Smartphone,
  Quote
} from 'lucide-react';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export default function LandingPage() {
  const getImg = (id: string) => PlaceHolderImages.find(img => img.id === id);
  const DEFAULT_IMAGE = "https://picsum.photos/seed/placeholder/800/600";

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <header className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b">
        <div className="container mx-auto px-4 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-primary p-1.5 rounded-lg">
              <span className="text-white font-headline text-2xl font-black">G</span>
            </div>
            <span className="text-2xl font-headline font-bold text-primary">GanaderíaPC</span>
          </div>
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
            <Link href="#features" className="hover:text-primary transition-colors text-primary/70">Características</Link>
            <Link href="#pricing" className="hover:text-primary transition-colors text-primary/70">Planes</Link>
            <Link href="#testimonials" className="hover:text-primary transition-colors text-primary/70">Testimonios</Link>
            <Link href="/dashboard" className="text-primary-foreground bg-primary px-4 py-2 rounded-md hover:bg-secondary transition-colors font-bold">
              Ir al Dashboard
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-grow pt-20">
        {/* Hero Section */}
        <section className="relative overflow-hidden py-20 lg:py-32 bg-background">
          <div className="container mx-auto px-4 grid lg:grid-cols-2 gap-12 items-center">
            <div className="flex flex-col gap-6 animate-fade-in-up">
              <h1 className="text-5xl lg:text-7xl font-black text-primary leading-tight">
                Ganadería de <span className="text-accent">Precisión</span> para el Siglo XXI
              </h1>
              <p className="text-xl text-muted-foreground leading-relaxed max-w-lg">
                La plataforma inteligente que transforma tu hato en un negocio rentable, sostenible y digitalizado.
              </p>
              <div className="flex flex-wrap gap-4 pt-4">
                <Button size="lg" className="bg-accent text-primary font-bold hover:bg-accent/90 text-lg px-8">
                  Comienza tu prueba gratuita
                </Button>
                <Button size="lg" variant="outline" className="border-primary text-primary font-bold text-lg px-8">
                  Ver demo
                </Button>
              </div>
            </div>
            <div className="relative aspect-video lg:aspect-square rounded-2xl overflow-hidden shadow-2xl border-4 border-white animate-fade-in-up delay-100">
              <Image 
                src={getImg('hero-farm')?.imageUrl || DEFAULT_IMAGE}
                alt="Ganadería Moderna"
                fill
                className="object-cover"
                data-ai-hint="livestock technology"
              />
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="bg-primary py-16">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center text-white">
              <div className="flex flex-col gap-1">
                <span className="text-4xl font-data font-bold">+15,000</span>
                <span className="text-sm opacity-80 uppercase tracking-wider">Animales Gestionados</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-4xl font-data font-bold">98%</span>
                <span className="text-sm opacity-80 uppercase tracking-wider">Eficiencia Reproductiva</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-4xl font-data font-bold">3.2M</span>
                <span className="text-sm opacity-80 uppercase tracking-wider">Kilos Registrados</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-4xl font-data font-bold">95%</span>
                <span className="text-sm opacity-80 uppercase tracking-wider">Retención de Clientes</span>
              </div>
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section className="py-24">
          <div className="container mx-auto px-4 text-center mb-16">
            <h2 className="text-4xl font-headline font-bold text-primary mb-4">¿Por qué elegir GanaderíaPC?</h2>
            <div className="w-24 h-1 bg-accent mx-auto"></div>
          </div>
          <div className="container mx-auto px-4 grid md:grid-cols-3 gap-8">
            <BenefitCard 
              icon={<Settings className="w-10 h-10 text-accent" />}
              title="Control Total"
              description="Gestiona cada animal desde su nacimiento hasta su venta con trazabilidad completa."
            />
            <BenefitCard 
              icon={<TrendingUp className="w-10 h-10 text-accent" />}
              title="Datos Inteligentes"
              description="Toma decisiones basadas en datos reales y análisis predictivo generado por IA."
            />
            <BenefitCard 
              icon={<ShieldCheck className="w-10 h-10 text-accent" />}
              title="Seguridad y Confianza"
              description="Tu información está segura en la nube, accede desde cualquier lugar y dispositivo."
            />
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="py-24 bg-white">
          <div className="container mx-auto px-4 flex flex-col md:flex-row items-center gap-16 mb-24">
            <div className="flex-1 space-y-6">
              <h2 className="text-4xl font-headline font-bold text-primary">Reproducción Inteligente</h2>
              <p className="text-lg text-muted-foreground">Optimiza el crecimiento de tu hato con herramientas avanzadas de gestión reproductiva.</p>
              <ul className="space-y-3">
                <li className="flex items-center gap-3 text-primary/80"><CheckCircle2 className="text-accent w-5 h-5" /> Registro de celos y entores</li>
                <li className="flex items-center gap-3 text-primary/80"><CheckCircle2 className="text-accent w-5 h-5" /> Cálculo automático de fechas de parto</li>
                <li className="flex items-center gap-3 text-primary/80"><CheckCircle2 className="text-accent w-5 h-5" /> Alertas de eventos reproductivos</li>
              </ul>
            </div>
            <div className="flex-1 rounded-2xl overflow-hidden shadow-xl aspect-video relative">
              <Image 
                src={getImg('grazing')?.imageUrl || "https://picsum.photos/seed/grazing/800/600"} 
                alt="Reproduction Management" 
                fill 
                className="object-cover" 
                data-ai-hint="pasture cattle"
              />
            </div>
          </div>

          <div className="container mx-auto px-4 flex flex-col md:flex-row-reverse items-center gap-16">
            <div className="flex-1 space-y-6">
              <h2 className="text-4xl font-headline font-bold text-primary">Seguimiento de Peso</h2>
              <p className="text-lg text-muted-foreground">Monitorea la eficiencia alimenticia y el crecimiento de tus lotes en tiempo real.</p>
              <ul className="space-y-3">
                <li className="flex items-center gap-3 text-primary/80"><CheckCircle2 className="text-accent w-5 h-5" /> Curvas de crecimiento individuales</li>
                <li className="flex items-center gap-3 text-primary/80"><CheckCircle2 className="text-accent w-5 h-5" /> Ganancia diaria de peso (GDP)</li>
                <li className="flex items-center gap-3 text-primary/80"><CheckCircle2 className="text-accent w-5 h-5" /> Alertas de pérdida de condición</li>
              </ul>
            </div>
            <div className="flex-1 rounded-2xl overflow-hidden shadow-xl aspect-video relative">
              <Image 
                src={getImg('cattle-portrait')?.imageUrl || "https://picsum.photos/seed/weight/800/600"} 
                alt="Weight Monitoring" 
                fill 
                className="object-cover" 
                data-ai-hint="cattle livestock"
              />
            </div>
          </div>
        </section>

        {/* Testimonials Section */}
        <section id="testimonials" className="py-24 bg-muted/30">
          <div className="container mx-auto px-4 text-center mb-16">
            <h2 className="text-4xl font-headline font-bold text-primary mb-4">Lo que dicen nuestros ganaderos</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">Cientos de productores ya están transformando sus fincas con GanaderíaPC.</p>
          </div>
          <div className="container mx-auto px-4 grid md:grid-cols-3 gap-8">
            <TestimonialCard 
              image={getImg('testimonial-1')?.imageUrl || "https://picsum.photos/seed/person1/200/200"}
              name="Ricardo Pertuz"
              role="Propietario, Finca El Recreo"
              quote="Desde que usamos GanaderíaPC, hemos reducido los días abiertos en un 25%. La IA realmente predice los celos con precisión."
            />
            <TestimonialCard 
              image={getImg('testimonial-2')?.imageUrl || "https://picsum.photos/seed/person2/200/200"}
              name="Dra. Sofía Méndez"
              role="Médico Veterinaria"
              quote="El asesor de salud IA es una herramienta increíble para el monitoreo preventivo. Facilita mucho mi trabajo con los clientes."
            />
            <TestimonialCard 
              image={getImg('testimonial-3')?.imageUrl || "https://picsum.photos/seed/person3/200/200"}
              name="Juan Carlos Mesa"
              role="Administrador de Hato"
              quote="La trazabilidad de pesaje es impecable. Puedo ver el rendimiento de cada lote en mi celular mientras estoy en el campo."
            />
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="py-24 bg-background">
          <div className="container mx-auto px-4 text-center mb-16">
            <h2 className="text-4xl font-headline font-bold text-primary mb-4">Planes que Crecen con Tu Negocio</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">Elige la opción que mejor se adapte al tamaño de tu operación ganadera.</p>
          </div>
          <div className="container mx-auto px-4 grid md:grid-cols-3 gap-8">
            <PricingCard 
              title="GRATUITO"
              price="$0"
              features={["50 animales", "Gestión básica", "1 usuario", "Soporte email"]}
            />
            <PricingCard 
              title="PROFESIONAL"
              price="$49"
              highlighted
              features={["500 animales", "Todas las funciones", "5 usuarios", "Soporte prioritario"]}
            />
            <PricingCard 
              title="EMPRESARIAL"
              price="$199"
              features={["Ilimitado", "Funciones avanzadas", "Usuarios ilimitados", "API personalizada"]}
            />
          </div>
        </section>
      </main>

      <footer className="bg-primary text-white py-16 border-t border-white/10">
        <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-4 gap-12">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="bg-accent p-1 rounded-lg">
                <span className="text-primary font-headline font-black">G</span>
              </div>
              <span className="text-2xl font-headline font-bold">GanaderíaPC</span>
            </div>
            <p className="text-sm opacity-70">Liderando la revolución tecnológica en el campo latinoamericano con precisión y datos.</p>
          </div>
          <div>
            <h4 className="font-bold mb-4 uppercase text-accent tracking-widest text-xs">Producto</h4>
            <ul className="space-y-2 text-sm opacity-80">
              <li><Link href="#features">Funcionalidades</Link></li>
              <li><Link href="#pricing">Precios</Link></li>
              <li><Link href="#testimonials">Testimonios</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold mb-4 uppercase text-accent tracking-widest text-xs">Soporte</h4>
            <ul className="space-y-2 text-sm opacity-80">
              <li><Link href="#">Centro de Ayuda</Link></li>
              <li><Link href="#">Documentación</Link></li>
              <li><Link href="#">Contacto</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold mb-4 uppercase text-accent tracking-widest text-xs">Newsletter</h4>
            <p className="text-xs mb-4 opacity-70">Suscríbete para recibir consejos de gestión ganadera.</p>
            <div className="flex gap-2">
              <input className="bg-white/10 rounded px-3 py-2 text-sm flex-grow border border-white/20" placeholder="Tu email" />
              <Button size="sm" className="bg-accent text-primary">Ok</Button>
            </div>
          </div>
        </div>
        <div className="container mx-auto px-4 mt-16 pt-8 border-t border-white/10 text-xs opacity-50 flex justify-between">
          <p>© 2024 GanaderíaPC. Todos los derechos reservados.</p>
          <div className="flex gap-4">
            <Link href="#">Términos</Link>
            <Link href="#">Privacidad</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function BenefitCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <Card className="border-none shadow-lg bg-white group hover:-translate-y-2 transition-transform duration-300">
      <CardContent className="p-10 flex flex-col items-center text-center gap-6">
        <div className="bg-background p-4 rounded-2xl group-hover:scale-110 transition-transform">{icon}</div>
        <h3 className="text-2xl font-headline font-bold text-primary">{title}</h3>
        <p className="text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}

function TestimonialCard({ image, name, role, quote }: { image: string, name: string, role: string, quote: string }) {
  return (
    <Card className="border-none shadow-md bg-white p-8 relative overflow-hidden">
      <Quote className="absolute -top-2 -right-2 w-24 h-24 text-primary/5 -rotate-12" />
      <CardContent className="p-0 flex flex-col gap-6 relative z-10">
        <p className="text-primary/90 italic leading-relaxed">"{quote}"</p>
        <div className="flex items-center gap-4 pt-4 border-t">
          <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-accent">
            <Image src={image} alt={name} fill className="object-cover" />
          </div>
          <div>
            <h4 className="font-bold text-primary text-sm">{name}</h4>
            <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">{role}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function PricingCard({ title, price, features, highlighted = false }: { title: string, price: string, features: string[], highlighted?: boolean }) {
  return (
    <Card className={`relative overflow-hidden ${highlighted ? 'border-accent border-2 shadow-2xl scale-105 z-10' : 'border-none shadow-xl'}`}>
      {highlighted && <div className="absolute top-0 right-0 bg-accent text-primary px-4 py-1 font-bold text-xs">RECOMENDADO</div>}
      <CardContent className="p-10 flex flex-col items-center text-center">
        <h4 className="text-lg font-bold opacity-60 mb-2">{title}</h4>
        <div className="flex items-baseline gap-1 mb-8">
          <span className="text-4xl font-data font-bold text-primary">{price}</span>
          <span className="text-muted-foreground">/mes</span>
        </div>
        <ul className="space-y-4 mb-10 w-full">
          {features.map((f, i) => (
            <li key={i} className="flex items-center justify-center gap-2 text-primary/80 font-medium border-b border-muted pb-4 last:border-0">
              <CheckCircle2 className="w-5 h-5 text-accent" /> {f}
            </li>
          ))}
        </ul>
        <Button className={`w-full py-6 font-bold text-lg ${highlighted ? 'bg-primary text-white hover:bg-secondary' : 'bg-accent text-primary hover:bg-accent/80'}`}>
          Elegir Plan
        </Button>
      </CardContent>
    </Card>
  );
}
