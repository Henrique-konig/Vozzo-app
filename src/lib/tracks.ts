export const TRACK_LABELS = {
  travel: "Viagem",
  "job-interview": "Entrevista de emprego",
  tech: "Trabalho em TI",
  exchange: "Intercâmbio",
  "customer-service": "Atendimento ao cliente",
  college: "Faculdade",
  shows: "Séries e filmes",
} as const;

export const ACCENT_LABELS = { "en-US": "Americano", "en-GB": "Britânico", "en-AU": "Australiano" } as const;

export const GOALS = [
  { xp: 10, label: "Leve", hint: "~5 min/dia" },
  { xp: 30, label: "Regular", hint: "~10 min/dia" },
  { xp: 50, label: "Sério", hint: "~15 min/dia" },
  { xp: 80, label: "Intenso", hint: "~25 min/dia" },
] as const;
