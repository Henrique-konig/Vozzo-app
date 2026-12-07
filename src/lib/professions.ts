/** Professional tracks: technical vocabulary per field. Content lives in content/<course>/tracks/<slug>/. */
export const PROFESSIONS = {
  electrical: { name: "Elétrica", emoji: "⚡", blurb: "Instalações, quadro, segurança e ferramentas", hue: 85 },
  tech: { name: "TI e software", emoji: "💻", blurb: "Daily, bugs, deploy, code review", hue: 250 },
  healthcare: { name: "Saúde e enfermagem", emoji: "🩺", blurb: "Sintomas, plantão, medicação, paciente", hue: 160 },
  construction: { name: "Construção civil", emoji: "🏗️", blurb: "Obra, materiais, medidas, segurança", hue: 40 },
  hospitality: { name: "Cozinha e hotelaria", emoji: "🍳", blurb: "Pedidos, cozinha, recepção, hóspedes", hue: 20 },
  mechanics: { name: "Mecânica automotiva", emoji: "🔧", blurb: "Motor, freios, diagnóstico, orçamento", hue: 0 },
  logistics: { name: "Logística e armazém", emoji: "📦", blurb: "Estoque, empilhadeira, entrega, turno", hue: 300 },
  office: { name: "Escritório e administração", emoji: "🗂️", blurb: "E-mails, reuniões, planilhas, prazos", hue: 200 },
  sales: { name: "Vendas e atendimento", emoji: "🛍️", blurb: "Loja, caixa, trocas, cliente difícil", hue: 130 },
  beauty: { name: "Beleza e estética", emoji: "💇", blurb: "Salão, corte, cor, unhas, agendamento", hue: 330 },
  care: { name: "Cuidados e limpeza", emoji: "🧺", blurb: "Babá, cuidador de idosos, faxina", hue: 275 },
  driving: { name: "Motorista e entregas", emoji: "🚗", blurb: "Corridas, rotas, entregas, trânsito", hue: 60 },
} as const;

export type Profession = keyof typeof PROFESSIONS;
export const isProfession = (s: string): s is Profession => s in PROFESSIONS;
