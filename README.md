# Vozzo

Aprenda inglês do zero (A1) ao avançado (C2) com lições diárias curtas, prova semanal com nível CEFR, mapa da sua memória (FSRS) e foco nos **erros típicos de brasileiros**. Sem vidas, sem bloqueios. Custo zero de infraestrutura.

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
