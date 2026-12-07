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
- Sem correção offline (a solução nunca vai ao cliente). Queda de rede no meio da lição: `experimental.useOffline` do Next reenvia a server action quando volta, só se ela nunca chegou ao servidor. O Serwist fica com `reloadOnOnline={false}`, senão recarrega a página e a lição se perde. Sem rede ao abrir o app: `/offline` + áudio em cache.
- D5 diário: o NAVEGADOR chama o LanguageTool (CORS aberto, limite por IP de cada usuário). Se falhar, o servidor tenta. Se o servidor também falhar, salva mesmo assim só com o catálogo D2 (`grammarChecked: false`). `LANGUAGETOOL_URL` pode apontar para instância própria.
- D6 pronúncia: Web Speech (Chrome/Edge/Safari), com a nota calculada no servidor. Sem a API (Firefox): grava e compara de ouvido, e o áudio fica no aparelho.
- FILL_BLANK com opções e WORD_BANK são exatos (sem "quase"). O teste `scripts/build-content.test.ts` garante que toda resposta oficial é aceita e toda opção errada é recusada.
- D9 tandem não feito: todo usuário hoje é brasileiro aprendendo inglês, então não existe par do outro lado. Só faz sentido com o curso en-pt.
- `/admin/usage` só para `ADMIN_EMAILS`. Acompanhar o tamanho do banco (Neon Free = 1 GB por projeto). Banco Neon em AWS us-east-2 (Ohio); funções na Vercel em `cle1` (Cleveland, `vercel.json`) para ficar perto do banco.
- Desbloqueio (`domain/unlock.ts`): lição abre se a anterior foi feita OU se o `estimatedLevel` (nivelamento/prova) está acima dela. A primeira lição do seu nível abre na hora. Trilha, lição diária e `startAttempt` usam `lessonPath()`; não duplicar a regra.
