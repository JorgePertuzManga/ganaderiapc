'use client';

import { Search, FilterX } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface DataTableFilterBarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  placeholder?: string;
  onClear: () => void;
  children?: React.ReactNode;
}

/**
 * Componente de barra de filtros reutilizable con diseño "inteligente".
 * Permite búsqueda por texto y la inserción de filtros adicionales (Selects, etc.) como children.
 * El buscador ahora ocupa el espacio disponible en pantallas grandes.
 */
export function DataTableFilterBar({
  searchValue,
  onSearchChange,
  placeholder = "Buscar...",
  onClear,
  children
}: DataTableFilterBarProps) {
  return (
    <div className="p-4 border-b bg-muted/20 flex flex-col lg:flex-row gap-4 items-center">
      <div className="relative w-full lg:flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input 
          placeholder={placeholder}
          className="flex h-10 w-full rounded-md border border-input bg-white px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 pl-10"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>
      <div className="flex gap-2 w-full lg:w-auto shrink-0 items-center justify-end">
        {children}
        <Button 
          variant="outline" 
          size="icon" 
          onClick={onClear} 
          title="Limpiar filtros"
          className="bg-white shrink-0 h-9 w-9"
        >
          <FilterX className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
