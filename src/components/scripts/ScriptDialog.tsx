import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, RefreshCw, Download, ExternalLink, Trash2, AlertTriangle, FileText } from "lucide-react";
import { toast } from "sonner";
import { extractDocId, importGoogleDoc, type Script } from "@/lib/scripts";
import { ScriptViewer } from "./ScriptViewer";
import { RichTextEditor } from "./RichTextEditor";
import { useAuth } from "@/hooks/use-auth";
import { createLogger } from "@/lib/logger";
import { confirmDialog } from "@/components/ConfirmHost";

const logger = createLogger("script-dialog");

function plainTextToHtml(text: string): string {
  if (!text) return "";
  return text
    .split(/\r?\n/)
    .map((line) => `<p>${line.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") || "<br>"}</p>`)
    .join("");
}

function stripHtml(html: string): string {
  if (!html) return "";
  const tmp = document.createElement("div");
  tmp.innerHTML = html;
  return (tmp.textContent || tmp.innerText || "").trim();
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  script: Script | null;
  onSave: (patch: Partial<Script> & { title: string }) => Promise<Script | void>;
  onDelete?: (id: string) => Promise<void>;
}

export function ScriptDialog({ open, onOpenChange, script, onSave, onDelete }: Props) {
  const { user, isAdmin } = useAuth();
  const [title, setTitle] = useState("");
  const [driveUrl, setDriveUrl] = useState("");
  const [content, setContent] = useState("");
  const [contentHtml, setContentHtml] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [importing, setImporting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle(script?.title ?? "");
    setDriveUrl(script?.drive_url ?? "");
    setContent(script?.content ?? "");
    setContentHtml(script?.content_html ?? (script?.content ? plainTextToHtml(script.content) : ""));
    setTagsInput((script?.tags ?? []).join(", "));
    setError(null);
  }, [open, script]);

  const canEdit = !script || script.created_by === user?.id || isAdmin;
  const docId = extractDocId(driveUrl);

  async function handleImport() {
    if (!docId) {
      setError("Cole um link válido do Google Docs.");
      return;
    }
    setImporting(true);
    setError(null);
    try {
      const result = await importGoogleDoc(driveUrl);
      setContent(result.content);
      setContentHtml(plainTextToHtml(result.content));
      if (!title.trim() && result.title) setTitle(result.title);
      toast.success("Roteiro importado do Google Docs");
    } catch (e) {
      const msg = (e as Error).message;
      logger.error("import-google-doc", e);
      setError(msg);
      toast.error(msg);
    } finally {
      setImporting(false);
    }
  }

  async function handleSave() {
    if (!title.trim()) {
      setError("Dê um título ao roteiro.");
      return;
    }
    setSaving(true);
    try {
      const tags = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const plain = stripHtml(contentHtml) || content;
      await onSave({
        title: title.trim(),
        drive_url: driveUrl.trim() || null,
        doc_id: docId,
        content: plain,
        content_html: contentHtml || null,
        tags,
        import_status: plain.trim() ? "ok" : "empty",
        imported_at: plain.trim() ? new Date().toISOString() : null,
        import_error: null,
      });
      toast.success(script ? "Roteiro atualizado" : "Roteiro criado");
      onOpenChange(false);
    } catch (e) {
      const msg = (e as Error).message;
      logger.error("script.save", e);
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!script || !onDelete) return;
    if (!(await confirmDialog("Apagar este roteiro? Esta ação não pode ser desfeita."))) return;
    try {
      await onDelete(script.id);
      toast.success("Roteiro apagado");
      onOpenChange(false);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            {script ? "Editar roteiro" : "Novo roteiro"}
          </DialogTitle>
          <DialogDescription>
            Cole o link do Google Docs e clique em <b>Importar</b>. O texto do documento
            aparecerá aqui embaixo. O Docs precisa estar com compartilhamento
            <b> “Qualquer pessoa com o link”</b>.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="grid gap-1.5">
            <Label htmlFor="script-title">Título</Label>
            <Input
              id="script-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Roteiro — Especial Halloween"
              disabled={!canEdit}
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="script-url">Link do Google Docs</Label>
            <div className="flex gap-2">
              <Input
                id="script-url"
                value={driveUrl}
                onChange={(e) => setDriveUrl(e.target.value)}
                placeholder="https://docs.google.com/document/d/…"
                disabled={!canEdit}
              />
              <Button
                type="button"
                onClick={handleImport}
                disabled={!canEdit || !docId || importing}
                className="shrink-0"
              >
                {importing ? (
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                ) : script?.content ? (
                  <RefreshCw className="h-4 w-4 mr-1.5" />
                ) : (
                  <Download className="h-4 w-4 mr-1.5" />
                )}
                {script?.content ? "Re-importar" : "Importar"}
              </Button>
              {driveUrl && docId && (
                <Button aria-label="Abrir link" asChild type="button" variant="outline" size="icon" className="shrink-0">
                  <a href={driveUrl} target="_blank" rel="noopener noreferrer" aria-label="Abrir Docs">
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </Button>
              )}
            </div>
            {driveUrl && !docId && (
              <p className="text-xs text-destructive">Link do Google Docs inválido.</p>
            )}
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="script-tags">Tags (separadas por vírgula)</Label>
            <Input
              id="script-tags"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="Ex.: halloween, reels, ZFORCE"
              disabled={!canEdit}
            />
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="grid gap-1.5">
            <Label>Conteúdo</Label>
            {canEdit ? (
              <RichTextEditor
                value={contentHtml}
                onChange={(html, text) => {
                  setContentHtml(html);
                  setContent(text);
                }}
                placeholder="Escreva ou importe o roteiro. Use a barra de ferramentas para formatar como no Google Docs."
              />
            ) : (
              <div className="rounded-md border bg-muted/30 p-3 max-h-[50vh] overflow-y-auto">
                <ScriptViewer content={content} contentHtml={contentHtml} />
              </div>
            )}
            <p className="text-[11px] text-muted-foreground">
              {(stripHtml(contentHtml) || content).length.toLocaleString("pt-BR")} caracteres
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          <div>
            {script && canEdit && onDelete && (
              <Button type="button" variant="ghost" className="text-destructive" onClick={handleDelete}>
                <Trash2 className="h-4 w-4 mr-1.5" /> Apagar
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="button" onClick={handleSave} disabled={!canEdit || saving}>
              {saving && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              Salvar
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
