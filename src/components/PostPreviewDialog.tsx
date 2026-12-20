import { memo, useMemo, useState } from "react";
import { Calendar, Clock, Pencil, User, FileText, CheckCircle2, Link2, ChevronDown } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DriveLinkPreview } from "@/components/DriveLinkPreview";
import { PriorityBadge } from "@/components/operational/PriorityBadge";
import { BlockedBadge } from "@/components/operational/BlockedBadge";
import { getPlatform } from "@/lib/platforms";
import {
  getDisplayStatus,
  getDriveLinks,
  typeColor,
  type Post,
} from "@/lib/posts";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  post: Post | null;
  onEdit: (post: Post) => void;
  onToggleComplete?: (post: Post) => void;
}

function formatDatePt(date: string): string {
  try {
    return new Date(date + "T00:00:00").toLocaleDateString("pt-BR", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  } catch {
    return date;
  }
}

function PostPreviewDialogBase({ open, onOpenChange, post, onEdit, onToggleComplete }: Props) {
  const info = useMemo(() => {
    if (!post) return null;
    const status = getDisplayStatus(post);
    const driveLinks = getDriveLinks(post);
    return { status, driveLinks, accent: typeColor(post.type) };
  }, [post]);

  if (!post || !info) return null;

  const { status, driveLinks, accent } = info;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-start gap-2">
            <span
              aria-hidden
              className="mt-1 h-4 w-1 rounded-full shrink-0"
              style={{ backgroundColor: accent }}
            />
            <DialogTitle className="flex-1 text-left leading-tight">
              {post.title}
            </DialogTitle>
          </div>
        </DialogHeader>

        <div className="space-y-4 text-sm">
          {/* Chips: status / tipo / prioridade / bloqueio */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium border"
              style={{
                color: status.color,
                borderColor: `${status.color}55`,
                backgroundColor: `${status.color}18`,
              }}
            >
              <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: status.color }} />
              {status.label}
            </span>
            <Badge variant="outline" className="text-[11px]">{post.type}</Badge>
            <PriorityBadge priority={post.priority} />
            {post.is_blocked && (
              <BlockedBadge reason={post.blocked_reason ?? undefined} />
            )}
            {post.completed && (
              <span className="inline-flex items-center gap-1 text-[11px] text-success">
                <CheckCircle2 className="h-3.5 w-3.5" /> Concluído
              </span>
            )}
          </div>

          {/* Data / horário */}
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Calendar className="h-4 w-4 shrink-0" />
              <span className="text-foreground">{formatDatePt(post.date)}</span>
            </div>
            {post.time && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="h-4 w-4 shrink-0" />
                <span className="text-foreground tabular-nums">{post.time.slice(0, 5)}</span>
              </div>
            )}
          </div>

          {/* Responsável */}
          {post.owner && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <User className="h-4 w-4 shrink-0" />
              <span className="text-foreground">{post.owner}</span>
            </div>
          )}

          {/* Plataformas */}
          {post.platforms && post.platforms.length > 0 && (
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Redes
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {post.platforms.map((pv) => {
                  const pl = getPlatform(pv);
                  if (!pl) return null;
                  const Icon = pl.icon;
                  return (
                    <span
                      key={pv}
                      className="inline-flex items-center gap-1 rounded-md border border-border/60 bg-muted/40 px-1.5 py-0.5 text-[11px]"
                    >
                      <span
                        aria-hidden
                        className="h-3.5 w-3.5 rounded-[3px] flex items-center justify-center text-white"
                        style={{ backgroundColor: pl.color }}
                      >
                        <Icon className="h-2.5 w-2.5" />
                      </span>
                      {pl.label}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Roteiro */}
          {post.script_id && (
            <div className="flex items-center gap-2 text-muted-foreground text-[12px]">
              <FileText className="h-4 w-4 shrink-0" />
              <span>Roteiro vinculado</span>
            </div>
          )}

          {/* Observações */}
          {post.notes && (
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                Observações
              </div>
              <p className="whitespace-pre-wrap text-foreground/90 line-clamp-6 text-[13px]">
                {post.notes}
              </p>
            </div>
          )}

          {/* Legenda */}
          {post.caption && <CaptionReveal caption={post.caption} />}

          {/* Links */}
          {driveLinks.length > 0 && (
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-1">
                <Link2 className="h-3.5 w-3.5" /> Links
              </div>
              <div className="flex flex-wrap gap-1.5">
                {driveLinks.map((link, idx) => (
                  <DriveLinkPreview
                    key={idx}
                    url={link.url}
                    label={link.label}
                    className="px-2 py-1 bg-muted/70 text-foreground/90 hover:bg-muted rounded-md text-[12px]"
                  />
                ))}
              </div>
            </div>
          )}

          {/* Capa */}
          {post.cover_url && (
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Capa
              </div>
              <img
                src={post.cover_url}
                alt=""
                loading="lazy"
                className="max-h-48 rounded-lg border border-border/60 object-cover"
              />
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0 flex-col-reverse sm:flex-row">
          {onToggleComplete && (
            <Button
              variant="ghost"
              className="sm:mr-auto"
              onClick={() => onToggleComplete(post)}
            >
              <CheckCircle2 className="h-4 w-4 mr-2" />
              {post.completed ? "Reabrir" : "Concluir"}
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
          <Button onClick={() => onEdit(post)}>
            <Pencil className="h-4 w-4 mr-2" /> Editar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export const PostPreviewDialog = memo(PostPreviewDialogBase);

/** Legenda recolhida por padrão: um toque revela o texto inteiro. */
function CaptionReveal({ caption }: { caption: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors mb-1"
      >
        Legenda
        <span className="inline-flex items-center gap-1 normal-case tracking-normal text-xs font-medium text-primary">
          {open ? "Esconder" : "Revelar"}
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
        </span>
      </button>
      <p
        className={`whitespace-pre-wrap text-foreground/90 text-[13px] ${open ? "" : "line-clamp-1 text-muted-foreground"}`}
      >
        {caption}
      </p>
    </div>
  );
}
