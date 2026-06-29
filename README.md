# Calendários e ZForces

Calendário editorial colaborativo construído com Lovable Cloud.

## Segurança em CI

O workflow `.github/workflows/security-scan.yml` roda em cada push/PR para `main` e executa:

1. `bun audit --audit-level=high` — falha se houver vulnerabilidades altas/críticas nas dependências.
2. `bun run scripts/security-scan.ts` — chama o linter de segurança do backend (Supabase Management API) e **falha a build** se qualquer finding **novo** de nível `ERROR` for detectado.

### Configurar

No repositório GitHub, adicione os secrets:

- `SUPABASE_ACCESS_TOKEN` — personal access token (Supabase Account → Access Tokens).
- `SUPABASE_PROJECT_REF` — ref do projeto.

### Aceitar um finding intencional

Adicione o `cache_key` retornado pelo scan ao array `accepted` em `.security-baseline.json`. Findings listados ali não quebram o build.

```json
{
  "accepted": ["security_definer_view_public_meu_view"]
}
```

O relatório completo de cada execução é salvo como artifact `security-scan-report` (`security-report.json`).
