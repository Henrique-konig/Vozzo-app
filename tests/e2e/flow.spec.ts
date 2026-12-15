import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import type { CompiledContent, Exercise } from "../../src/server/content/types";
import { easierExercise } from "../../src/server/domain/swap";
import { lookupGloss } from "../../src/server/domain/gloss";
import { tappableWords } from "../../src/lib/gloss";

const content = JSON.parse(readFileSync("src/generated/content.json", "utf8")) as CompiledContent;

/** Answers the exercise on screen correctly, using the compiled content (test-only knowledge). */
async function answerCorrectly(page: Page) {
  const section = page.locator('section[data-state="open"]');
  await expect(section).toHaveCount(1);
  const ex = content.exercises[(await section.getAttribute("data-exercise"))!] as Exercise;
  switch (ex.type) {
    case "MULTIPLE_CHOICE":
    case "LISTEN_SELECT":
      // Options are reordered on screen; the accessible name is "<shortcut number> <text>".
      return section.getByRole("radio", { name: new RegExp(`^\\d+\\s*${ex.options[ex.solution.index].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`) }).click();
    case "FILL_BLANK":
      if (ex.options) return section.getByRole("button", { name: ex.solution.accepted[0], exact: true }).click();
      return section.locator("textarea").fill(ex.solution.accepted[0]);
    case "TRANSLATE_TYPE":
    case "LISTEN_TYPE":
      return section.locator("textarea").fill(ex.solution.accepted[0]);
    case "WORD_BANK": {
      const bank = section.getByLabel("Palavras disponíveis");
      for (const t of ex.solution.accepted[0].split(" ")) await bank.getByRole("button", { name: t, exact: true }).first().click();
      return;
    }
    case "MATCH_PAIRS":
      for (const [a, b] of ex.pairs) {
        await section.getByRole("button", { name: a, exact: true }).click();
        await section.getByRole("button", { name: b, exact: true }).click();
      }
  }
}

async function finishLesson(page: Page, { makeOneMistake = false } = {}) {
  let mistake = makeOneMistake;
  for (let i = 0; i < 40; i++) {
    if (await page.getByRole("heading", { name: /Lição (concluída|perfeita)/ }).isVisible()) return;
    const check = page.getByRole("button", { name: "Verificar" });
    await expect(check.or(page.getByRole("heading", { name: /Lição (concluída|perfeita)/ }))).toBeVisible();
    if (!(await check.isVisible())) return;
    const section = page.locator('section[data-state="open"]');
    await expect(section).toHaveCount(1);
    if (mistake && (await section.locator("textarea").count())) {
      await section.locator("textarea").fill("I have 20 years");
      mistake = false;
    } else await answerCorrectly(page);
    await page.waitForTimeout(450); // anti-cheat ignores typed answers under 400 ms
    await check.click();
    await page.getByRole("button", { name: "Continuar" }).click();
  }
}

/** Picks the course, a goal and the defaults, up to the "already know some?" step. */
async function onboard(page: Page, course = "Inglês") {
  await expect(page.getByRole("heading", { name: /Que idioma você quer aprender/ })).toBeVisible();
  await page.getByRole("button", { name: course }).click();
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByRole("heading", { name: /Por que você quer aprender/ })).toBeVisible();
  await page.getByRole("button", { name: "Trabalho em TI" }).click();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("button", { name: "Continuar" }).click();
  if (course === "Inglês") await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByRole("button", { name: "Começar do zero" })).toBeVisible();
}

async function signUp(page: Page, course = "Inglês") {
  await page.goto("/login");
  await page.getByLabel("E-mail de teste").fill(`e2e-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@teste.dev`);
  await page.getByRole("button", { name: "Entrar (teste)" }).click();
  await onboard(page, course);
  await page.getByRole("button", { name: "Começar do zero" }).click();
  await expect(page).toHaveURL(/\/learn/);
}

test("sign up → onboarding → complete a lesson → streak lit, next lesson unlocked", async ({ page }) => {
  await signUp(page);
  await expect(page.getByTitle("Sequência apagada")).toBeVisible();
  await page.getByRole("link", { name: "Cumprimentos" }).click();
  await finishLesson(page, { makeOneMistake: true });

  await expect(page.getByRole("heading", { name: "Lição concluída!" })).toBeVisible();
  await expect(page.getByText("1 dia de sequência")).toBeVisible();
  await expect(page.getByText("Primeira chama")).toBeVisible();
  await page.getByRole("link", { name: "Continuar" }).click();

  await expect(page.getByTitle("Sequência acesa hoje")).toBeVisible();
  await expect(page.getByRole("link", { name: "Cumprimentos (concluída)" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Meu nome é…", exact: true })).toBeVisible();
});

test("toque na palavra: a prompt word shows its translation and the lesson no longer counts as perfect", async ({ page }) => {
  await signUp(page);
  await page.getByRole("link", { name: "Cumprimentos" }).click();
  const section = page.locator('section[data-state="open"]');
  for (let i = 0; i < 20; i++) {
    await expect(section).toHaveCount(1);
    const ex = content.exercises[(await section.getAttribute("data-exercise"))!] as Exercise;
    const text = "text" in ex.prompt ? ex.prompt.text : "";
    const hit = tappableWords(ex.type, text)
      .map((w) => ({ word: w.word, g: lookupGloss(content.glossary["pt-en"], w.word, w.side) }))
      .find((w) => w.g);
    if (ex.type !== "MATCH_PAIRS" && !ex.type.startsWith("LISTEN") && hit) {
      await section.locator("[data-gloss]", { hasText: new RegExp(`^${hit.word}$`) }).first().click();
      await expect(page.getByRole("tooltip")).toContainText(hit.g!.gloss);
      await expect(page.getByRole("tooltip")).toContainText("conta como dica");
      await page.keyboard.press("Escape");
      await expect(page.getByRole("tooltip")).toHaveCount(0);
      break;
    }
    await answerCorrectly(page);
    await page.waitForTimeout(450);
    await page.getByRole("button", { name: "Verificar" }).click();
    await page.getByRole("button", { name: "Continuar" }).click();
  }
  await finishLesson(page);
  await expect(page.getByRole("heading", { name: "Lição concluída!" })).toBeVisible();
});

test("treinar erros da semana: a missed word opens a focused session", async ({ page }) => {
  await signUp(page);
  await page.getByRole("link", { name: "Cumprimentos" }).click();
  await finishLesson(page, { makeOneMistake: true });
  await page.goto("/review");
  await page.getByRole("link", { name: /Treinar erros da semana \(\d+\)/ }).click();
  await expect(page).toHaveURL(/practice\?erros=1/);
  await expect(page.locator('section[data-state="open"]')).toHaveCount(1);
});

test("daily lesson and the mistake notebook", async ({ page }) => {
  await signUp(page);
  await page.goto("/daily?min=5");
  await finishLesson(page);
  await expect(page.getByRole("heading", { name: /Lição (concluída|perfeita)/ })).toBeVisible();
});

test("weekly exam → CEFR result → profile report card", async ({ page }) => {
  await signUp(page);
  await page.goto("/exam");
  await page.getByRole("link", { name: "Começar prova" }).click();
  for (let i = 0; i < 40; i++) {
    const btn = page.getByRole("button", { name: "Responder" });
    await expect(btn.or(page.getByRole("heading", { name: /%$/ }))).toBeVisible();
    if (!(await btn.isVisible())) break;
    const prev = await page.locator('section[data-state="open"]').getAttribute("data-exercise");
    await answerCorrectly(page);
    await page.waitForTimeout(450);
    await btn.click();
    await expect(page.locator(`section[data-exercise="${prev}"]`)).toHaveCount(0);
  }
  await expect(page.getByRole("heading", { name: "100%" })).toBeVisible();
  await expect(page.getByText("Nível CEFR estimado")).toBeVisible();
  const og = await page.request.get(page.url().split("?")[0].replace(/\/exam\/(\w+)$/, "/api/og/exam/$1"));
  expect(og.headers()["content-type"]).toBe("image/png");
  await page.goto("/achievements");
  // Shown twice on the first visit: in the "new" banner and in its tile.
  await expect(page.getByRole("heading", { name: /conquistas? novas?!/i })).toBeVisible();
  await expect(page.getByText("Nota máxima").first()).toBeVisible();
});

test("import a text → known ratio, new words, practice link", async ({ page }) => {
  await signUp(page);
  await page.goto("/lesson/pt-en.A1.u01.l01");
  await finishLesson(page);
  await page.goto("/import");
  await page.getByLabel("Título").fill("Meu texto");
  await page.getByLabel("Texto em inglês").fill("Hello! My name is Ana. The weather is lovely today, and the weather report says it will stay lovely.");
  await page.getByRole("button", { name: "Analisar" }).click();
  await expect(page.getByRole("heading", { name: "Meu texto" })).toBeVisible();
  await expect(page.getByText(/Você já conhece \d+%/)).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "lovely ×2" })).toBeVisible();
  await page.getByRole("link", { name: "Praticar pronúncia desta frase" }).first().click();
  await expect(page.getByRole("heading", { name: "Pronúncia" })).toBeVisible();
  await page.goto("/journal");
  await expect(page.getByRole("heading", { name: "Diário" })).toBeVisible();
  // The browser calls LanguageTool directly; stub it with a real response shape so CI does not depend on it.
  await page.route("https://api.languagetool.org/**", (r) =>
    r.fulfill({ json: { matches: [{ offset: 8, length: 3, message: "The pronoun ‘I’ must be used with a non-third-person form of a verb.", replacements: [{ value: "have" }] }] } }),
  );
  await page.getByLabel("Hoje eu…").fill("Today I has a coffee with my friend.");
  await page.getByRole("button", { name: "Corrigir" }).click();
  await expect(page.getByText("Today I have a coffee with my friend.").first()).toBeVisible();
  await expect(page.getByText("+10 XP")).toBeVisible();
  expect((await page.goto("/admin/usage"))?.status()).toBe(404);
});

test("não sei: pulling the handle swaps for an easier question and the lesson still finishes", async ({ page }) => {
  await signUp(page);
  const lessonId = "pt-en.A1.u01.l01";
  await page.goto(`/lesson/${lessonId}`);
  const unit = content.units[content.lessons[lessonId].unitId];
  const pool = unit.lessonIds.flatMap((l) => content.lessons[l].exerciseIds.map((id) => content.exercises[id]));
  const session = new Set(content.lessons[lessonId].exerciseIds);
  for (let i = 0; i < 20; i++) {
    const section = page.locator('section[data-state="open"]');
    await expect(section).toHaveCount(1);
    const id = (await section.getAttribute("data-exercise"))!;
    const easier = easierExercise(content.exercises[id], pool, session);
    if (easier) {
      const handle = page.getByRole("button", { name: "Não sei: trocar por uma pergunta mais fácil" });
      const box = (await handle.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 120, { steps: 8 });
      await page.mouse.up();
      await expect(page.locator(`section[data-exercise="${easier.id}"]`)).toBeVisible();
      await expect(page.getByText("Trocamos por uma mais fácil")).toBeVisible();
      break;
    }
    await answerCorrectly(page);
    await page.waitForTimeout(450);
    await page.getByRole("button", { name: "Verificar" }).click();
    await page.getByRole("button", { name: "Continuar" }).click();
  }
  await expect(page.getByText("Trocamos por uma mais fácil")).toBeVisible();
  await finishLesson(page);
  await expect(page.getByRole("heading", { name: /Lição (concluída|perfeita)/ })).toBeVisible();
});

test("reportar problema: after answering, a report is sent and Enter in the note doesn't skip ahead", async ({ page }) => {
  await signUp(page);
  await page.goto("/lesson/pt-en.A1.u01.l01");
  await answerCorrectly(page);
  await page.waitForTimeout(450);
  await page.getByRole("button", { name: "Verificar" }).click();
  await page.getByRole("button", { name: "Reportar problema" }).click();
  await page.getByRole("radio", { name: "Minha resposta estava certa" }).click();
  const note = page.getByLabel("Detalhes (opcional)");
  await note.fill("teste");
  await note.press("Enter");
  await expect(page.getByRole("heading", { name: "O que está errado?" })).toBeVisible();
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByText("Obrigado! Vamos conferir esse exercício.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Continuar" })).toBeVisible();
});

test("network drop mid-lesson: answer is sent when the connection returns", async ({ page, context }) => {
  await signUp(page);
  await page.goto("/lesson/pt-en.A1.u01.l01");
  await expect(page.locator('section[data-state="open"]')).toHaveCount(1);
  await answerCorrectly(page);
  await page.waitForTimeout(450);
  await context.setOffline(true);
  await page.getByRole("button", { name: "Verificar" }).click();
  await expect(page.getByText("Sem conexão. Sua resposta vai ser enviada")).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByRole("button", { name: "Continuar" })).toBeVisible();
  await expect(page.getByText("Sem conexão.")).toHaveCount(0);
});

test("pronunciation falls back to record-and-compare without speech recognition (Firefox)", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    delete w.SpeechRecognition;
    delete w.webkitSpeechRecognition;
  });
  await signUp(page);
  await page.goto("/speak");
  await expect(page.getByText("Seu navegador não dá nota automática")).toBeVisible();
  await expect(page.getByRole("button", { name: "Gravar" })).toBeVisible();
  await page.getByRole("button", { name: "Próxima" }).click();
  await expect(page.getByText(/^2\//)).toBeVisible();
});

test("pronunciation never runs out: after the batch, more new sentences come", async ({ page }) => {
  await signUp(page);
  await page.goto("/speak");
  const first = new Set<string>();
  for (let k = 0; k < 12; k++) {
    first.add((await page.locator("p[lang]").first().textContent())!);
    if (k < 11) await page.getByRole("button", { name: "Próxima" }).click();
  }
  await page.getByRole("button", { name: "Mais frases" }).click();
  await expect(page.getByText("rodada 2")).toBeVisible();
  await expect(page.getByText(/^1\/12/)).toBeVisible();
  expect(first.has((await page.locator("p[lang]").first().textContent())!)).toBe(false);
});

test("perfect placement → C2 path opens right away, lower levels stay free", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("E-mail de teste").fill(`e2e-pl-${Date.now()}@teste.dev`);
  await page.getByRole("button", { name: "Entrar (teste)" }).click();
  await onboard(page);
  await page.getByRole("button", { name: "Fazer teste de nivelamento" }).click();
  for (let i = 0; i < 40; i++) {
    const btn = page.getByRole("button", { name: "Responder" });
    await expect(btn.or(page.getByText("Seu nível estimado"))).toBeVisible();
    if (!(await btn.isVisible())) break;
    const prev = await page.locator('section[data-state="open"]').getAttribute("data-exercise");
    await answerCorrectly(page);
    await page.waitForTimeout(450);
    await btn.click();
    await expect(page.locator(`section[data-exercise="${prev}"]`)).toHaveCount(0);
  }
  await expect(page.getByText("C2", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Proficiente")).toBeVisible();
  await page.getByRole("button", { name: "Ir para a trilha" }).click();
  await expect(page.getByRole("link", { name: "Caso precise...", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Que ele chegue na hora (bloqueada)" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Assistir, atender, pretender", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Cumprimentos", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Caso precise...", exact: true }).click();
  await expect(page.locator('section[data-state="open"]')).toHaveCount(1);
});

test("German course: lesson graded in German, switching back keeps each course's progress", async ({ page }) => {
  await signUp(page, "Alemão");
  await expect(page.getByRole("heading", { name: "Hallo!" })).toBeVisible();
  await page.getByRole("link", { name: "Cumprimentos", exact: true }).click();
  await finishLesson(page);
  await expect(page.getByRole("heading", { name: /Lição (concluída|perfeita)/ })).toBeVisible();
  await page.getByRole("link", { name: "Continuar" }).click();
  await expect(page.getByRole("link", { name: "Cumprimentos (concluída)" })).toBeVisible();

  await page.goto("/courses");
  await page.getByRole("button", { name: /Estudar inglês/i }).click();
  await expect(page).toHaveURL(/\/learn/);
  await expect(page.getByRole("link", { name: "Cumprimentos", exact: true })).toBeVisible();

  await page.goto("/courses");
  await page.getByRole("button", { name: /Estudar alemão/i }).click();
  await expect(page.getByRole("link", { name: "Cumprimentos (concluída)" })).toBeVisible();
});

test("professional track: pick Elétrica, finish its first lesson, next one opens", async ({ page }) => {
  await signUp(page);
  await page.goto("/tracks");
  await page.getByRole("link", { name: /Elétrica/ }).click();
  await expect(page.getByRole("heading", { name: "Elétrica" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Problemas (bloqueada)" })).toBeVisible();
  await page.getByRole("link", { name: "Ferramentas e peças", exact: true }).click();
  await finishLesson(page);
  await expect(page.getByRole("heading", { name: /Lição (concluída|perfeita)/ })).toBeVisible();
  await page.goto("/tracks/electrical");
  await expect(page.getByRole("link", { name: "Ferramentas e peças (concluída)" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Problemas", exact: true })).toBeVisible();
});
