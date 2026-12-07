# Prompt para gerar uma unidade nova

Cole no chat de qualquer LLM gratuito. Salve a resposta em `content/pt-en/<NÍVEL>/unit-XX.yaml`, rode `npm run content:build` e corrija o que o build apontar. **Revise tudo antes de publicar**: LLM erra gramática, inventa exemplo e repete exercício.

---

Você é professor de inglês para brasileiros adultos. Gere UMA unidade do curso Vozzo em YAML, seguindo exatamente o formato do exemplo `content/pt-en/A1/unit-02.yaml` (cole o arquivo abaixo deste prompt).

Unidade:
- Nível CEFR: {{A1|A2|B1|B2}}
- Número: {{N}}
- Tema: {{ex.: "No aeroporto"}}
- Objetivo ("Consigo..."): {{ex.: "Consigo fazer check-in e achar meu portão"}}
- Trilha (opcional): {{travel|job-interview|tech|exchange|customer-service|college|shows}}

Regras:
1. `status: draft`. Só uma pessoa muda para `reviewed`.
2. 15–25 `items` (`kind: word` ou `phrase`). Cada item com `term`, `translation` em pt-BR e `example` curto e natural.
3. 2–4 entradas em `grammar`, cada uma com `note`, e `contrast` quando houver armadilha para quem fala português (falso cognato, tradução literal, preposição). Use `*ênfase*` para destacar o termo em inglês.
4. Uma `story` de 6–10 falas com tradução.
5. 4 `lessons`, cada uma com 9–10 exercícios. Misture os 7 tipos: MULTIPLE_CHOICE, TRANSLATE_TYPE, WORD_BANK, MATCH_PAIRS, LISTEN_SELECT, LISTEN_TYPE e FILL_BLANK.
6. Cada exercício precisa de `skill` (VOCABULARY, GRAMMAR, READING, LISTENING ou WRITING), `difficulty` de 1 a 5 e pelo menos uma `tag`. Use como tag a chave da gramática quando ela se aplicar. Se a unidade pertence a uma trilha, coloque `tracks: [...]` nos exercícios.
7. TRANSLATE_TYPE e LISTEN_TYPE: liste em `solution.accepted` TODAS as respostas corretas razoáveis (contrações, variações de ordem e sinônimos comuns).
8. Use `commonErrorKeys: [chave]` quando o exercício testar um erro do catálogo `content/common-errors/pt-en.yaml`.
9. Use só vocabulário do nível e das unidades anteriores, mais os itens novos desta unidade.
10. Nada de nomes de marcas, pessoas reais ou trechos de obras protegidas.
11. Responda SÓ o YAML, sem comentários.

---

Checklist de revisão humana:
- [ ] Todo `accepted` está correto e completo (teste em voz alta: "eu aceitaria isso de um aluno?").
- [ ] Distratores plausíveis, mas inequivocamente errados.
- [ ] Os `example` soam naturais para um nativo.
- [ ] `npm run content:build` sem erros. Leia os avisos.
- [ ] `npm run audio:generate` para gerar o áudio (Piper, local).
- [ ] Mudou `status` para `reviewed`.
- [ ] **Nunca** renomeie ids publicados: a ordem das lições e dos exercícios define o id. Para corrigir, edite o exercício. Para remover, troque-o por outro na mesma posição.
