import { Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PrivacyPolicy() {
  const updated = "8 de julho de 2026";

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
        <Button variant="ghost" size="sm" asChild className="mb-6 -ml-2">
          <Link to="/">
            <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
          </Link>
        </Button>

        <header className="mb-8 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Política de Privacidade
            </h1>
            <p className="text-sm text-muted-foreground">
              Última atualização: {updated}
            </p>
          </div>
        </header>

        <div className="space-y-8 text-sm leading-relaxed text-foreground/90">
          <p className="text-muted-foreground">
            Esta página é mantida pela equipe ZForces para explicar, de forma
            transparente, como tratamos seus dados pessoais no calendário
            editorial em conformidade com a Lei Geral de Proteção de Dados
            (Lei nº 13.709/2018 — LGPD).
          </p>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">1. Dados que coletamos</h2>
            <ul className="ml-5 list-disc space-y-1 text-muted-foreground">
              <li>Nome, e-mail e telefone informados no cadastro/perfil.</li>
              <li>E-mail do Google Calendar (quando fornecido pelo usuário).</li>
              <li>
                Conteúdo criado por você: postagens, eventos, contatos,
                equipamentos e comentários.
              </li>
              <li>
                Registros técnicos essenciais (sessão autenticada, data e hora
                de acesso).
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">
              2. Finalidade e base legal
            </h2>
            <p className="text-muted-foreground">
              Tratamos os dados para execução do serviço contratado (art. 7º,
              V), cumprimento de obrigação legal (art. 7º, II) e legítimo
              interesse na segurança da plataforma (art. 7º, IX). Não vendemos
              seus dados nem os utilizamos para publicidade.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">3. Cookies</h2>
            <p className="text-muted-foreground">
              Utilizamos apenas cookies e armazenamento local{" "}
              <strong>estritamente necessários</strong> para manter sua sessão
              autenticada e suas preferências (ex.: tema). Não empregamos
              cookies de rastreamento, análise de terceiros ou publicidade.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">
              4. Compartilhamento e operadores
            </h2>
            <p className="text-muted-foreground">
              Os dados são armazenados em infraestrutura da Lovable Cloud
              (backend gerenciado). Quando você conecta o Google Calendar, os
              dados desse serviço são tratados pelo Google sob a política de
              privacidade deles.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">5. Segurança</h2>
            <p className="text-muted-foreground">
              Aplicamos controle de acesso por papéis (admin/membro),
              autenticação obrigatória, políticas de Row-Level Security no
              banco de dados e criptografia em trânsito (HTTPS).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">
              6. Seus direitos (art. 18 da LGPD)
            </h2>
            <ul className="ml-5 list-disc space-y-1 text-muted-foreground">
              <li>Confirmação e acesso aos seus dados.</li>
              <li>Correção de dados incompletos ou desatualizados.</li>
              <li>Anonimização, bloqueio ou eliminação de dados desnecessários.</li>
              <li>Portabilidade e revogação do consentimento.</li>
              <li>Exclusão da conta a qualquer momento.</li>
            </ul>
            <p className="text-muted-foreground">
              Para exercer seus direitos, entre em contato com o administrador
              da sua equipe ou envie um e-mail solicitando a ação desejada.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">7. Retenção</h2>
            <p className="text-muted-foreground">
              Mantemos seus dados enquanto sua conta estiver ativa. Após
              exclusão, os dados são removidos em prazo razoável, salvo
              obrigação legal de guarda.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold">8. Contato</h2>
            <p className="text-muted-foreground">
              Dúvidas sobre esta política ou sobre o tratamento dos seus dados
              podem ser encaminhadas ao responsável pela sua equipe no ZForces.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
