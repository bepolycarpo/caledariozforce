import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { BackHomeButtons } from "@/components/BackHomeButtons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EquipmentDialog } from "@/components/EquipmentDialog";
import { printEquipmentLabel } from "@/lib/equipment-print";
import { exportEquipmentLabelJpeg, exportEquipmentLabelsPdf } from "@/lib/equipment-export-lazy";
import { statusLabel, type Equipment } from "@/lib/equipment";
import { Printer, Pencil, Hash, PackageSearch, Users, FileText, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { createLogger } from "@/lib/logger";

const log = createLogger("EquipmentDetail");

export default function EquipmentDetail() {
  const { id } = useParams<{ id: string }>();
  const [params] = useSearchParams();
  const numberParam = params.get("n");
  const [equipment, setEquipment] = useState<Equipment | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [activeAssignment, setActiveAssignment] = useState<{ team_name: string; event_name?: string } | null>(null);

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
        
        if (mounted && data) {
          const item = data as any;
          setEquipment(item);
          
          // Buscar atribuição atual se o status for 'em_uso'
          if (item.status === 'em_uso') {
            const { data: assignmentData } = await supabase
              .from("event_team_equipment" as any)
              .select("team_id, event_teams(team_name, event_name)")
              .eq("equipment_id", item.id)
              .eq("returned", false)
              .maybeSingle();
            
            const result = assignmentData as any;
            if (result?.event_teams) {
              setActiveAssignment({
                team_name: result.event_teams.team_name,
                event_name: result.event_teams.event_name
              });
            }
          } else {
            setActiveAssignment(null);
          }
        }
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
            <CardContent className="space-y-6">
              {activeAssignment && (
                <div className="p-3 bg-primary/5 border border-primary/10 rounded-lg flex items-start gap-3">
                  <div className="mt-0.5 p-1.5 bg-primary/10 rounded-md">
                    <Users className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary/70">Atribuído no momento</p>
                    <p className="text-sm font-medium">Equipe: {activeAssignment.team_name}</p>
                    {activeAssignment.event_name && (
                      <p className="text-xs text-muted-foreground">Evento: {activeAssignment.event_name}</p>
                    )}
                  </div>
                </div>
              )}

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
                <Button
                  variant="outline"
                  onClick={async () => {
                    try {
                      await exportEquipmentLabelsPdf([equipment]);
                      toast.success("PDF da etiqueta gerado.");
                    } catch {
                      toast.error("Não foi possível gerar o PDF.");
                    }
                  }}
                >
                  <FileText className="h-4 w-4 mr-1.5" /> Baixar PDF
                </Button>
                <Button
                  variant="outline"
                  onClick={async () => {
                    try {
                      await exportEquipmentLabelJpeg(equipment);
                      toast.success("Imagem da etiqueta gerada.");
                    } catch {
                      toast.error("Não foi possível gerar a imagem.");
                    }
                  }}
                >
                  <ImageIcon className="h-4 w-4 mr-1.5" /> Baixar JPEG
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
