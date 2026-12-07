# Vozzo — regras para agentes

App PWA de idiomas (PT-BR → EN), Next.js 16 + Prisma 7 + Neon Free + Better Auth. **Custo zero é regra absoluta.**

@AGENTS.md

## Regras
- Regra de negócio só no servidor (`src/server/domain` puro e testado; `src/server/services` acessa o banco; `src/server/actions` = server actions finas com Zod).
- XP, streak, DailyActivity só mudam em `services/progress.ts#applyActivity`, dentro de transação.
- Solução de exercício nunca vai ao cliente antes da resposta (`content/public.ts#toPublic`).
- Datas de "dia" = string `YYYY-MM-DD` no fuso do usuário (`domain/dates.ts`). Nunca comparar UTC.
- Conteúdo do curso NÃO vai para o banco: `content/**/*.yaml` → `npm run content:build` → `src/generated/content.json`.
- IDs estáveis: `pt-en.A1.u03.l02.e05`, `pt-en.word.coffee`. Nunca renomear ids publicados (quebra progresso).
- Sem `any`, TS estrito, Zod em toda entrada. Código em inglês, UI em pt-BR.
- Antes de adicionar serviço/lib: precisa ser gratuito e sem cartão.

## Comandos
- `npm run dev` · `npm test` (Vitest) · `npm run test:e2e` (Playwright; `E2E_AUTH=true` habilita login de teste local)
- `npm run content:build` · `npm run audio:generate` (Piper, local) · `npm run db:migrate`
- Playwright neste container: `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium`

## Decisões
- `cacheComponents` desligado (menos atrito com sessão; app é quase todo dinâmico).
- Componentes UI próprios no estilo shadcn (cva + Tailwind) sem Radix — menos dependências.
- Avatar: foto do OAuth ou gradiente com iniciais gerado localmente (sem DiceBear).
- Placement e prova semanal usam `ExamAttempt` (`kind`).
- Sem fila offline de respostas: a correção precisa do servidor (a solução nunca vai ao cliente). Offline = `/offline` + áudio em cache.
- D5 diário usa a API pública do LanguageTool (`LANGUAGETOOL_URL`; dá para apontar para uma instância própria). D6 pronúncia usa Web Speech no navegador, e a nota é calculada no servidor.
- `/admin/usage` só para `ADMIN_EMAILS`. Acompanhar o tamanho do banco (Neon Free = 512 MB).
