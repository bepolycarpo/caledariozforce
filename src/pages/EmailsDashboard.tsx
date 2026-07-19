import { useEffect, useMemo, useState } from "react";
import { BackHomeButtons } from "@/components/BackHomeButtons";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Mail, RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";

type Row = {
  id: string;
  message_id: string | null;
  template_name: string | null;
  recipient_email: string | null;
  status: string | null;
  error_message: string | null;
  created_at: string;
};

type Range = "24h" | "7d" | "30d";

const RANGE_MS: Record<Range, number> = {
  "24h": 24 * 3600 * 1000,
  "7d": 7 * 24 * 3600 * 1000,
  "30d": 30 * 24 * 3600 * 1000,
};

const TEMPLATE_LABELS: Record<string, string> = {
  "new-post-notification": "Nova postagem",
  "post-reminder": "Lembrete",
  "post-deleted-report": "Exclusão",
  "welcome": "Boas-vindas",
  "script-actor-invite": "Convite ator",
  "daily-summary": "Resumo diário",
  "approval-pending": "Aprovação pendente",
  "system": "Sistema (bounce/spam)",
};

function statusTone(s: string | null): { label: string; className: string } {
  switch (s) {
    case "sent":
      return { label: "Enviado", className: "bg-success/15 text-success border-success/30" };
    case "pending":
      return { label: "Enviando", className: "bg-muted text-muted-foreground border-border" };
    case "dlq":
    case "failed":
      return { label: "Falhou", className: "bg-destructive/15 text-destructive border-destructive/30" };
    case "bounced":
      return { label: "Rejeitado", className: "bg-destructive/15 text-destructive border-destructive/30" };
    case "complained":
      return { label: "Spam", className: "bg-warning/20 text-warning-foreground border-warning/40" };
    case "suppressed":
      return { label: "Suprimido", className: "bg-warning/20 text-warning-foreground border-warning/40" };
    default:
      return { label: s ?? "—", className: "bg-muted text-muted-foreground border-border" };
  }
}

export default function EmailsDashboard() {
  const [range, setRange] = useState<Range>("7d");
  const [template, setTemplate] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const pageSize = 50;

  useEffect(() => {
    document.title = "E-mails — ZFORCE";
  }, []);

  const load = async () => {
    setLoading(true);
    const since = new Date(Date.now() - RANGE_MS[range]).toISOString();
    const { data, error } = await supabase
      .from("email_send_log")
      .select("id,message_id,template_name,recipient_email,status,error_message,created_at")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(2000);
    if (error) toast.error("Erro ao carregar log de e-mails");
    else setRows((data ?? []) as Row[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range]);

  // Dedup latest per message_id
  const deduped = useMemo(() => {
    const seen = new Map<string, Row>();
    for (const r of rows) {
      const key = r.message_id ?? r.id;
      if (!seen.has(key)) seen.set(key, r); // rows already sorted DESC by created_at
    }
    return Array.from(seen.values());
  }, [rows]);

  const templates = useMemo(() => {
    const set = new Set<string>();
    for (const r of deduped) if (r.template_name) set.add(r.template_name);
    return Array.from(set).sort();
  }, [deduped]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return deduped.filter((r) => {
      if (template !== "all" && r.template_name !== template) return false;
      if (status !== "all") {
        if (status === "failed" && !["dlq", "failed", "bounced"].includes(r.status ?? "")) return false;
        if (status === "sent" && r.status !== "sent") return false;
        if (status === "suppressed" && !["suppressed", "complained"].includes(r.status ?? "")) return false;
      }
      if (q) {
        const hay = `${r.recipient_email ?? ""} ${r.template_name ?? ""} ${r.error_message ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [deduped, template, status, search]);

  const stats = useMemo(() => {
    const s = { total: filtered.length, sent: 0, failed: 0, suppressed: 0 };
    for (const r of filtered) {
      if (r.status === "sent") s.sent++;
      else if (["dlq", "failed", "bounced"].includes(r.status ?? "")) s.failed++;
      else if (["suppressed", "complained"].includes(r.status ?? "")) s.suppressed++;
    }
    return s;
  }, [filtered]);

  const pageRows = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

  const rateLabel = stats.total ? `${Math.round((stats.sent / stats.total) * 100)}%` : "—";

  return (
    <main className="min-h-dvh bg-background p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link to="/" className="inline-flex items-center text-sm text-primary hover:underline">
            <ArrowLeft className="h-4 w-4 mr-1.5" /> Voltar ao calendário
          </Link>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            Atualizar
          </Button>
        </div>

        <header className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center shadow-md">
            <Mail className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-primary leading-tight">E-mails</h1>
            <p className="text-sm text-muted-foreground">Tudo que a ZFORCE mandou — entregas, falhas e supressões.</p>
          </div>
        </header>

        {/* Filters */}
        <div className="bg-card border rounded-xl p-4 grid gap-3 sm:grid-cols-[auto_1fr_1fr_2fr]">
          <div className="flex gap-1 bg-muted rounded-lg p-1">
            {(["24h", "7d", "30d"] as Range[]).map((r) => (
              <button
                key={r}
                onClick={() => { setRange(r); setPage(0); }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition ${
                  range === r ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {r === "24h" ? "24 horas" : r === "7d" ? "7 dias" : "30 dias"}
              </button>
            ))}
          </div>
          <Select value={template} onValueChange={(v) => { setTemplate(v); setPage(0); }}>
            <SelectTrigger><SelectValue placeholder="Todos os tipos" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os tipos</SelectItem>
              {templates.map((t) => (
                <SelectItem key={t} value={t}>{TEMPLATE_LABELS[t] ?? t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={(v) => { setStatus(v); setPage(0); }}>
            <SelectTrigger><SelectValue placeholder="Todos os status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os status</SelectItem>
              <SelectItem value="sent">Entregues</SelectItem>
              <SelectItem value="failed">Falhas / rejeitados</SelectItem>
              <SelectItem value="suppressed">Suprimidos / spam</SelectItem>
            </SelectContent>
          </Select>
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar por e-mail, template ou erro…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              className="pl-9"
            />
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Total únicos", value: stats.total, tone: "text-foreground" },
            { label: "Entregues", value: stats.sent, tone: "text-success" },
            { label: "Falhas", value: stats.failed, tone: "text-destructive" },
            { label: "Taxa de entrega", value: rateLabel, tone: "text-primary" },
          ].map((s) => (
            <div key={s.label} className="bg-card border rounded-xl p-4">
              <div className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{s.label}</div>
              <div className={`text-2xl font-bold mt-1 ${s.tone}`}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* Table */}
        <div className="bg-card border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b flex items-center justify-between text-sm">
            <span className="font-medium">
              {loading ? "Carregando…" : `${filtered.length} e-mail(is)`}
            </span>
            {totalPages > 1 && (
              <div className="flex items-center gap-2 text-xs">
                <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(p => Math.max(0, p - 1))}>
                  Anterior
                </Button>
                <span className="text-muted-foreground">Página {page + 1} de {totalPages}</span>
                <Button size="sm" variant="outline" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>
                  Próxima
                </Button>
              </div>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Tipo</th>
                  <th className="px-4 py-2.5 font-medium">Para</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Quando</th>
                  <th className="px-4 py-2.5 font-medium">Detalhe</th>
                </tr>
              </thead>
              <tbody>
                {!loading && pageRows.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                    Nenhum e-mail no período. Se a ZFORCE ainda não mandou nada, isso é bom.
                  </td></tr>
                )}
                {pageRows.map((r) => {
                  const tone = statusTone(r.status);
                  const d = new Date(r.created_at);
                  return (
                    <tr key={r.id} className="border-t hover:bg-muted/30">
                      <td className="px-4 py-2.5">
                        <span className="text-xs font-medium">
                          {TEMPLATE_LABELS[r.template_name ?? ""] ?? r.template_name ?? "—"}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs">{r.recipient_email ?? "—"}</td>
                      <td className="px-4 py-2.5">
                        <Badge variant="outline" className={`text-xs ${tone.className}`}>
                          {tone.label}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground whitespace-nowrap">
                        {d.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground max-w-[280px] truncate" title={r.error_message ?? ""}>
                        {r.error_message ?? "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          O log mostra o último status de cada mensagem (deduplicado por identificador). Rejeitados e spam ficam
          na lista de supressão automaticamente.
        </p>
      </div>
    </main>
  );
}
