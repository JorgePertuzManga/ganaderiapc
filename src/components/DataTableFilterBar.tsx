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
      <div className="relative flex-grow w-full">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input 
          placeholder={placeholder}
          className="pl-10 bg-white"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>
      <div className="flex gap-2 w-full lg:w-auto justify-end">
        {children}
        <Button 
          variant="outline" 
          size="icon" 
          onClick={onClear} 
          title="Limpiar filtros"
          className="bg-white shrink-0"
        >
          <FilterX className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
