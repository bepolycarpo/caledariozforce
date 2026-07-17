import { memo } from "react";
import { Filter, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { DAILY_KINDS, KIND_META } from "@/lib/daily";
import type {
  DateFilter, KindFilter, SortKey, StatusFilter,
} from "@/components/daily/types";

interface Props {
  search: string;
  onSearchChange: (v: string) => void;
  kindFilter: KindFilter;
  onKindChange: (v: KindFilter) => void;
  dateFilter: DateFilter;
  onDateChange: (v: DateFilter) => void;
  responsibleOptions: string[];
  responsibleFilter: string;
  onResponsibleChange: (v: string) => void;
  sort: SortKey;
  onSortChange: (v: SortKey) => void;
  hideDone: boolean;
  onToggleHideDone: () => void;
  activeFilterCount: number;
  onClear: () => void;
  // statusFilter kept in shell — read-only reference not needed here
}

function DailyFiltersBase(props: Props) {
  const {
    search, onSearchChange, kindFilter, onKindChange, dateFilter, onDateChange,
    responsibleOptions, responsibleFilter, onResponsibleChange,
    sort, onSortChange, hideDone, onToggleHideDone, activeFilterCount, onClear,
  } = props;

  return (
    <div className="sticky top-0 z-10 bg-background/95 backdrop-blur -mx-2 sm:mx-0 px-2 sm:px-0 py-2 border-b sm:border-b-0" data-help-id="daily-filters">
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[180px] max-w-md">
          <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar título, responsável, observações…"
            className="pl-8 h-9"
          />
        </div>
        <Select value={kindFilter} onValueChange={(v) => onKindChange(v as KindFilter)}>
          <SelectTrigger className="w-[150px] h-9"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os tipos</SelectItem>
            {DAILY_KINDS.map((k) => <SelectItem key={k} value={k}>{KIND_META[k].label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={dateFilter} onValueChange={(v) => onDateChange(v as DateFilter)}>
          <SelectTrigger className="w-[140px] h-9"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as datas</SelectItem>
            <SelectItem value="today">Hoje</SelectItem>
            <SelectItem value="week">Próx. 7 dias</SelectItem>
            <SelectItem value="upcoming">Vem aí (7d)</SelectItem>
            <SelectItem value="month">Este mês</SelectItem>
            <SelectItem value="overdue">Atrasados</SelectItem>
          </SelectContent>
        </Select>
        {responsibleOptions.length > 0 && (
          <Select value={responsibleFilter} onValueChange={onResponsibleChange}>
            <SelectTrigger className="w-[140px] h-9"><SelectValue placeholder="Responsável" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos responsáveis</SelectItem>
              {responsibleOptions.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
        <Select value={sort} onValueChange={(v) => onSortChange(v as SortKey)}>
          <SelectTrigger className="w-[150px] h-9"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="date_desc">Data ↓ mais nova</SelectItem>
            <SelectItem value="date_asc">Data ↑ mais antiga</SelectItem>
            <SelectItem value="progress_desc">Progresso maior</SelectItem>
            <SelectItem value="progress_asc">Progresso menor</SelectItem>
            <SelectItem value="title">Título A→Z</SelectItem>
          </SelectContent>
        </Select>
        <Button
          size="sm"
          variant={hideDone ? "default" : "outline"}
          onClick={onToggleHideDone}
          className="h-9"
        >
          <Filter className="h-3.5 w-3.5 mr-1.5" /> Ocultar concluídos
        </Button>
        {activeFilterCount > 0 && (
          <Button size="sm" variant="ghost" onClick={onClear} className="h-9 text-muted-foreground">
            <X className="h-3.5 w-3.5 mr-1" /> Limpar {activeFilterCount}
          </Button>
        )}
      </div>
    </div>
  );
}

export const DailyFilters = memo(DailyFiltersBase);
