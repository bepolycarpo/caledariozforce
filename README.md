# Calendário ZFORCE

Calendário editorial colaborativo da equipe ZFORCE: postagens, eventos, Dia a Dia,
missões da semana, roteiros, ideias, equipamentos e contatos, num só lugar.

## Stack

- React 18 + TypeScript + Vite 6
- Tailwind CSS + shadcn/ui (Radix), fonte Sora (Manual de Marca ZFORCE)
- Supabase (Lovable Cloud): banco Postgres, autenticação, realtime e edge functions
- Testes com Vitest + Testing Library

## Rodar localmente

```bash
bun install        # ou npm install
bun run dev        # http://localhost:8080
bun run test       # vitest
bun run build
```

As variáveis do Supabase ficam em `.env` (só a chave pública, feita para o navegador).

## Onde fica cada coisa

| Pasta | O quê |
| --- | --- |
| `src/pages` | Telas (calendário, Missões da semana, Lixeira, Pendências, Inventário…) |
| `src/components` | Componentes de interface; `ui/` são os primitivos shadcn |
| `src/hooks` | Dados do Supabase (eventos, Dia a Dia e chat são compartilhados por provider) |
| `src/lib` | Regras puras e testadas (datas locais, gargalos, semana, lixeira…) |
| `supabase/functions` | Edge functions (resumo diário, lembretes, push, e-mails) |
| `drizzle/migrations` | Migrações do banco aplicadas pelo Lovable |

## Regras do projeto

- Datas sempre no fuso local (`localDateISO`), nunca `toISOString().slice(0, 10)`.
- Buscas grandes usam `fetchAllRows` (o Supabase corta em 1.000 linhas).
- Funções agendadas exigem o cabeçalho `x-cron-secret` (secret `CRON_SECRET`).
- Logs passam pelo `createLogger` de `src/lib/logger.ts`.
- Nome da marca: **ZFORCE**, sem hífen.

## Publicar

O Lovable sincroniza com o ramo `main`. Depois do merge, clique em **Publicar** no Lovable.
Mudanças no banco e republicação de edge functions são feitas pelo chat do projeto no Lovable.
