# Vozzo

Aprenda inglês do zero (A1) ao avançado (C2) com lições diárias curtas, prova semanal com nível CEFR, mapa da sua memória (FSRS) e foco nos **erros típicos de brasileiros**. Sem vidas, sem bloqueios. Custo zero de infraestrutura.

## O que tem
- Trilha A1 → C2 (36 unidades, 1303 exercícios) com 7 tipos de exercício; o nivelamento libera direto o seu nível, XP, sequência com congelamento, 42 conquistas.
- Revisão espaçada (FSRS) com mapa de memória transparente e caderno de "erros de brasileiro".
- Prova semanal com nível CEFR, radar de habilidades e card para compartilhar; teste de nivelamento.
- Diário corrigido (LanguageTool), pronúncia (Web Speech; grava e compara no Firefox), aprender com texto importado.
- Rede instável no meio da lição: a resposta é reenviada quando a conexão volta.
- Perfil público, seguir pessoas, lembretes por push (PWA instalável).
- Admin: `/admin/usage` (e-mails em `ADMIN_EMAILS`).

## Stack
Next.js 16 (App Router) · TypeScript · Tailwind v4 · Motion · Prisma 7 + Neon (Postgres) · Better Auth (Google/GitHub) · ts-fsrs · Zod · Vitest · Playwright · Serwist (PWA)

## Rodando local
```bash
cp .env.example .env   # preencha DATABASE_URL (Postgres local ou Neon branch dev)
npm install
npx prisma migrate dev
npm run dev
```
Sem OAuth configurado, use `E2E_AUTH="true"` no `.env` para um login de teste por e-mail (somente local).

## Conteúdo
Unidades em `content/<curso>/<nível>/unit-XX.yaml`, erros de brasileiro em `content/common-errors/`. Só `status: reviewed` é publicado.
- `npm run content:build` valida e compila (erros com arquivo e caminho).
- `npm run audio:generate` gera áudio com Piper TTS no seu computador (veja o cabeçalho do script).
- Prompt para rascunhar unidades em chats gratuitos: `docs/content-prompt.md`.

## Testes
`npm test` (domínio: streak, XP, correção, SRS, conquistas, lição diária, prova) · `npm run test:e2e`.

## Estrutura
- `src/server/domain` — lógica pura e testada
- `src/server/services` — acesso ao banco
- `src/server/actions` — server actions (Zod + sessão)
- `content/` — curso (YAML), conquistas, erros comuns
- `docs/` — guias (setup, conteúdo)

## Deploy (Vercel + Neon)
- Integração Neon na Vercel (banco em us-east-2, Ohio), **sem** "Managed Better Auth" (o app já tem o seu).
- Funções em `cle1` (Cleveland, `vercel.json`), perto do banco. Se mudar a região do banco, mude esta também.
- Crie `DIRECT_URL` com o valor de `DATABASE_URL_UNPOOLED` (migrations não passam pelo pooler).
