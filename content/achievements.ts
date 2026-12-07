import type { AchievementDef } from "../src/server/domain/achievements/engine";

// Ids are stable keys stored in UserAchievement.achievementId — never rename.
export const achievements: AchievementDef[] = [
  // Streak
  { id: "streak-1", title: "Primeira chama", description: "Complete sua primeira lição.", icon: "flame", tier: "bronze", rule: { type: "streak", days: 1 } },
  { id: "streak-3", title: "Esquentando", description: "3 dias seguidos.", icon: "flame", tier: "bronze", rule: { type: "streak", days: 3 } },
  { id: "streak-7", title: "Semana de fogo", description: "7 dias seguidos.", icon: "flame", tier: "silver", rule: { type: "streak", days: 7 } },
  { id: "streak-14", title: "Quinzena acesa", description: "14 dias seguidos.", icon: "flame", tier: "silver", rule: { type: "streak", days: 14 } },
  { id: "streak-30", title: "Mês em chamas", description: "30 dias seguidos.", icon: "flame", tier: "gold", rule: { type: "streak", days: 30 } },
  { id: "streak-100", title: "Inabalável", description: "100 dias seguidos.", icon: "flame", tier: "gold", rule: { type: "streak", days: 100 } },
  { id: "streak-365", title: "Fogo eterno", description: "Um ano inteiro sem falhar.", icon: "flame", tier: "legendary", rule: { type: "streak", days: 365 } },
  // XP
  { id: "xp-100", title: "Primeiros passos", description: "Ganhe 100 XP.", icon: "zap", tier: "bronze", rule: { type: "total_xp", xp: 100 } },
  { id: "xp-500", title: "Ritmo bom", description: "Ganhe 500 XP.", icon: "zap", tier: "bronze", rule: { type: "total_xp", xp: 500 } },
  { id: "xp-1000", title: "Mil faíscas", description: "Ganhe 1.000 XP.", icon: "zap", tier: "silver", rule: { type: "total_xp", xp: 1000 } },
  { id: "xp-5000", title: "Usina", description: "Ganhe 5.000 XP.", icon: "zap", tier: "gold", rule: { type: "total_xp", xp: 5000 } },
  { id: "xp-20000", title: "Reator", description: "Ganhe 20.000 XP.", icon: "zap", tier: "legendary", rule: { type: "total_xp", xp: 20000 } },
  // Lessons
  { id: "lessons-1", title: "Começou!", description: "Complete 1 lição.", icon: "book-open", tier: "bronze", rule: { type: "lessons_completed", count: 1 } },
  { id: "lessons-10", title: "Estudante", description: "Complete 10 lições.", icon: "book-open", tier: "bronze", rule: { type: "lessons_completed", count: 10 } },
  { id: "lessons-50", title: "Dedicado", description: "Complete 50 lições.", icon: "book-open", tier: "silver", rule: { type: "lessons_completed", count: 50 } },
  { id: "lessons-200", title: "Maratonista", description: "Complete 200 lições.", icon: "book-open", tier: "gold", rule: { type: "lessons_completed", count: 200 } },
  { id: "perfect-1", title: "Sem erros", description: "Uma lição perfeita.", icon: "sparkles", tier: "bronze", rule: { type: "perfect_lessons", count: 1 } },
  { id: "perfect-10", title: "Perfeccionista", description: "10 lições perfeitas.", icon: "sparkles", tier: "silver", rule: { type: "perfect_lessons", count: 10 } },
  { id: "perfect-50", title: "Cirúrgico", description: "50 lições perfeitas.", icon: "sparkles", tier: "gold", rule: { type: "perfect_lessons", count: 50 } },
  // Levels
  { id: "level-a2", title: "Saiu do zero", description: "Alcance o nível A2.", icon: "graduation-cap", tier: "silver", rule: { type: "level_reached", level: "A2" } },
  { id: "level-b1", title: "Independente", description: "Alcance o nível B1.", icon: "graduation-cap", tier: "gold", rule: { type: "level_reached", level: "B1" } },
  { id: "level-b2", title: "Fluente no dia a dia", description: "Alcance o nível B2.", icon: "graduation-cap", tier: "gold", rule: { type: "level_reached", level: "B2" } },
  { id: "level-c1", title: "Proficiente", description: "Alcance o nível C1.", icon: "graduation-cap", tier: "legendary", rule: { type: "level_reached", level: "C1" } },
  // Memory (D1)
  { id: "words-25", title: "Vocabulário nascendo", description: "Domine 25 palavras.", icon: "brain", tier: "bronze", rule: { type: "words_mastered", count: 25 } },
  { id: "words-100", title: "Memória afiada", description: "Domine 100 palavras.", icon: "brain", tier: "silver", rule: { type: "words_mastered", count: 100 } },
  { id: "words-500", title: "Dicionário ambulante", description: "Domine 500 palavras.", icon: "brain", tier: "gold", rule: { type: "words_mastered", count: 500 } },
  { id: "reviews-50", title: "Revisor", description: "Faça 50 revisões.", icon: "rotate-ccw", tier: "bronze", rule: { type: "reviews_done", count: 50 } },
  { id: "reviews-500", title: "Curva vencida", description: "Faça 500 revisões.", icon: "rotate-ccw", tier: "gold", rule: { type: "reviews_done", count: 500 } },
  // Exams (D3)
  { id: "exam-1", title: "Primeira prova", description: "Faça uma prova semanal.", icon: "clipboard-check", tier: "bronze", rule: { type: "exams_taken", count: 1 } },
  { id: "exam-10", title: "Boletim cheio", description: "Faça 10 provas semanais.", icon: "clipboard-check", tier: "silver", rule: { type: "exams_taken", count: 10 } },
  { id: "exam-80", title: "Aprovado com louvor", description: "Tire 80% numa prova.", icon: "award", tier: "silver", rule: { type: "exam_score", minScore: 0.8 } },
  { id: "exam-100", title: "Nota máxima", description: "Tire 100% numa prova semanal.", icon: "trophy", tier: "gold", rule: { type: "exam_score", minScore: 1 } },
  // Social
  { id: "following-1", title: "Primeira conexão", description: "Siga alguém.", icon: "user-plus", tier: "bronze", rule: { type: "following", count: 1 } },
  { id: "followers-5", title: "Turma formada", description: "Tenha 5 seguidores.", icon: "users", tier: "silver", rule: { type: "followers", count: 5 } },
  { id: "followers-25", title: "Referência", description: "Tenha 25 seguidores.", icon: "users", tier: "gold", rule: { type: "followers", count: 25 } },
  { id: "courses-2", title: "Poliglota em formação", description: "Estude 2 idiomas.", icon: "languages", tier: "silver", rule: { type: "courses", count: 2 } },
  // Journal (D5)
  { id: "journal-1", title: "Querido diário", description: "Escreva no diário.", icon: "notebook-pen", tier: "bronze", rule: { type: "journal_entries", count: 1 } },
  { id: "journal-30", title: "Escritor", description: "30 entradas no diário.", icon: "notebook-pen", tier: "gold", rule: { type: "journal_entries", count: 30 } },
  // Secret
  { id: "owl", title: "Coruja", description: "Estudou depois das 23h.", icon: "moon", tier: "silver", secret: true, rule: { type: "time_of_day", after: 23 } },
  { id: "early-bird", title: "Madrugador", description: "Estudou antes das 6h.", icon: "sunrise", tier: "silver", secret: true, rule: { type: "time_of_day", before: 6 } },
  { id: "phoenix", title: "Fênix", description: "Voltou depois de 30 dias longe.", icon: "bird", tier: "gold", secret: true, rule: { type: "comeback", daysAway: 30 } },
  { id: "comeback-7", title: "De volta", description: "Voltou depois de uma semana.", icon: "undo-2", tier: "bronze", secret: true, rule: { type: "comeback", daysAway: 7 } },
];
