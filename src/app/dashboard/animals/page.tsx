import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search, Plus, Filter, Download, ChevronRight } from "lucide-react";

const animals = [
  { id: "452", name: "Blanca", category: "Vaca Parida", breed: "Jersey", weight: "450kg", status: "Gestante", lot: "Lote A" },
  { id: "221", name: "Estrella", category: "Novilla", breed: "Holstein", weight: "380kg", status: "En Celo", lot: "Lote B" },
  { id: "512", name: "Luna", category: "Vaca Seca", breed: "Gyr", weight: "490kg", status: "Vacía", lot: "Lote A" },
  { id: "334", name: "Pecas", category: "Ternera", breed: "Girolando", weight: "120kg", status: "Sana", lot: "Crías" },
  { id: "889", name: "Mora", category: "Vaca Parida", breed: "Jersey", weight: "465kg", status: "Gestante", lot: "Lote A" },
];

export default function AnimalList() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Gestión del Hato</h1>
          <p className="text-muted-foreground">Listado completo de animales registrados en la finca.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2">
            <Download className="w-4 h-4" /> Exportar
          </Button>
          <Button className="bg-primary text-white gap-2">
            <Plus className="w-4 h-4" /> Nuevo Animal
          </Button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-grow">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Buscar por nombre o número de chapa..." className="pl-10 h-11" />
        </div>
        <Button variant="outline" className="gap-2 h-11">
          <Filter className="w-4 h-4" /> Filtros Avanzados
        </Button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-24 font-bold">Chapa</TableHead>
              <TableHead className="font-bold">Nombre</TableHead>
              <TableHead className="font-bold">Categoría</TableHead>
              <TableHead className="font-bold">Raza</TableHead>
              <TableHead className="font-bold text-right">Peso</TableHead>
              <TableHead className="font-bold">Lote</TableHead>
              <TableHead className="font-bold">Estado</TableHead>
              <TableHead className="w-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {animals.map((animal) => (
              <TableRow key={animal.id} className="hover:bg-accent/5 cursor-pointer transition-colors group">
                <TableCell className="font-data font-bold text-primary">#{animal.id}</TableCell>
                <TableCell className="font-medium">{animal.name}</TableCell>
                <TableCell>{animal.category}</TableCell>
                <TableCell>{animal.breed}</TableCell>
                <TableCell className="text-right font-data">{animal.weight}</TableCell>
                <TableCell>
                  <Badge variant="secondary" className="bg-muted text-primary font-bold">{animal.lot}</Badge>
                </TableCell>
                <TableCell>
                  <Badge className={
                    animal.status === 'Gestante' ? 'bg-secondary' : 
                    animal.status === 'En Celo' ? 'bg-accent text-primary' : 'bg-muted text-muted-foreground'
                  }>
                    {animal.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="p-4 border-t bg-muted/20 flex items-center justify-between text-sm text-muted-foreground">
          <span>Mostrando 5 de 452 animales</span>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" disabled>Anterior</Button>
            <Button variant="ghost" size="sm">Siguiente</Button>
          </div>
        </div>
      </div>
    </div>
  );
}