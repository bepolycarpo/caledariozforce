import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { BackHomeButtons } from "@/components/BackHomeButtons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EquipmentDialog } from "@/components/EquipmentDialog";
import { printEquipmentLabel } from "@/lib/equipment-print";
import { statusLabel, type Equipment } from "@/lib/equipment";
import { Printer, Pencil, Hash, PackageSearch } from "lucide-react";
import { createLogger } from "@/lib/logger";

const log = createLogger("EquipmentDetail");

export default function EquipmentDetail() {
  const { id } = useParams<{ id: string }>();
  const [params] = useSearchParams();
  const numberParam = params.get("n");
  const [equipment, setEquipment] = useState<Equipment | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      try {
        let query = supabase.from("equipment" as any).select("*");
        const isLookup = !id || id === "buscar" || id === "novo";
        query = isLookup ? query.eq("number", numberParam ?? "") : query.eq("id", id);
        const { data, error } = await query.maybeSingle();
        if (error) throw error;
        if (mounted) setEquipment((data as unknown as Equipment) ?? null);
      } catch (e) {
        log.error("Falha ao carregar equipamento", e);
        if (mounted) setEquipment(null);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [id, numberParam, editing]);

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-2xl p-4 sm:p-6 space-y-4">
        <BackHomeButtons />

        {loading && <p className="text-sm text-muted-foreground">Carregando equipamento…</p>}

        {!loading && !equipment && (
          <Card>
            <CardContent className="py-10 text-center space-y-2">
              <PackageSearch className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="font-medium">Equipamento não encontrado</p>
              <p className="text-sm text-muted-foreground">
                A etiqueta pode ser de um item removido do inventário.
              </p>
            </CardContent>
          </Card>
        )}

        {!loading && equipment && (
          <Card>
            <CardHeader className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
                <Hash className="h-3 w-3" />{equipment.number}
              </div>
              <CardTitle className="text-2xl">{equipment.name}</CardTitle>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">{equipment.type}</Badge>
                {equipment.subtype && <Badge variant="outline">{equipment.subtype}</Badge>}
                <Badge>{statusLabel(equipment.status)}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {equipment.notes && (
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Observações</p>
                  <p className="text-sm whitespace-pre-wrap">{equipment.notes}</p>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => setEditing(true)}>
                  <Pencil className="h-4 w-4 mr-1.5" /> Editar
                </Button>
                <Button variant="outline" onClick={() => printEquipmentLabel(equipment)}>
                  <Printer className="h-4 w-4 mr-1.5" /> Imprimir etiqueta
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <EquipmentDialog open={editing} onOpenChange={setEditing} equipment={equipment} />
    </div>
  );
}
