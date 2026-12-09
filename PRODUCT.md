# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js 15 (App Router) + React 19 + TypeScript, CSS próprio com tokens. Persistência em Vercel Blob (privado) com fallback local em `.data/` para desenvolvimento. Autenticação por senha única da produtora via cookie assinado. PDF gerado pela impressão do navegador a partir de uma página A4 dedicada. Hospedagem: Vercel.

## Users

Henrique e a equipe da Caldo de Cana Filmes, em celular, muitas vezes entre uma diária e outra ou na frente do cliente. Precisam montar e enviar uma proposta em minutos, sem abrir editor de texto nem diagramar nada.

## Product Purpose

Transformar o modelo de proposta da Caldo em um sistema onde a pessoa entra, preenche os campos do documento uma vez e recebe a proposta pronta em PDF — com histórico, status e um link público para o cliente aprovar. Sucesso é enviar uma proposta completa em menos de cinco minutos, direto do celular, sem quebrar o padrão visual da casa.

## Positioning

O documento não é um formulário impresso: é a peça editorial da Caldo, com a mesma diagramação do modelo aprovado, gerada a partir de um preenchimento curto. O sistema guarda o histórico e o link de aprovação, mas o que o cliente vê continua sendo a proposta da produtora, não uma tela de software.

## Operating Context

- O modelo de referência é `Proposta_Caldo_de_Cana_Filmes_MODELO_v2.pdf` (A4, uma página, verde/creme/laranja, Barlow Condensed + serifada).
- A proposta é enviada por WhatsApp e por link; o cliente costuma aprovar respondendo mensagem.
- Valores em reais, sinal de 20%, Pix, diárias, cronograma de captação e entrega.
- A equipe é apresentada com foto, nome, pronomes e função.
- O sistema é usado principalmente no celular; no computador serve para revisar e imprimir.

## Capabilities and Constraints

- Login com senha única compartilhada pela produtora (sem cadastro multiusuário).
- CRUD de propostas com numeração automática, duplicação, busca e status (rascunho, enviada, aprovada).
- Formulário em etapas com salvamento automático, valores calculados (total, sinal, hora extra).
- Documento A4 fiel ao modelo, com textos padrão editáveis em Ajustes.
- Link público por token para o cliente ler e aprovar; propostas em rascunho não abrem publicamente.
- PDF pela impressão do navegador (A4, margem zero, cores preservadas); não há geração server-side.
- Fotos da equipe comprimidas no navegador e guardadas em armazenamento privado, servidas por rota própria.
- Idioma: português do Brasil. Sem integrações de pagamento ou assinatura eletrônica.

## Brand Commitments

- Paleta do modelo: verde `#1C6F45`, creme `#FFF0D4`, laranja `#F89432`, tinta `#1F2A24`.
- Tipografia: Barlow Condensed (títulos, rótulos, números) e Source Serif 4 (texto corrido).
- Marca: copo de caldo de cana com canudo e folha, extraído do modelo; wordmark "CALDO DE CANA FILMES" em caixa alta espaçada.
- Assinatura: "Narrativas que conectam pessoas, cultura e cinema".
- Tom de voz: próximo, direto, sem jargão de agência; fala de cinema e de gente.
- O PDF gerado deve ser reconhecível como o mesmo documento do modelo aprovado.

## Evidence on Hand

- `Proposta_Caldo_de_Cana_Filmes_MODELO_v2.pdf` — modelo visual e textual de referência.
- `public/assets/marca-caldo.png` — marca extraída do modelo em alta resolução.
- Telefone e e-mail no rodapé do modelo: (81) 99724.4984 e caldodecanafilmes@gmail.com.
- Não há depoimentos, números de clientes ou provas públicas verificadas; não inventar.

## Product Principles

1. O documento manda: toda decisão de tela existe para chegar a uma proposta bonita e correta.
2. Preencher pouco, entregar muito: textos padrão já vêm preenchidos, o específico do cliente é o que se digita.
3. Celular primeiro, de verdade: uma mão, alvos grandes, teclado certo em cada campo.
4. Nada de proposta pela metade: o sistema avisa o que falta antes de enviar.
5. O cliente vê a Caldo, não o sistema.

## Accessibility & Inclusion

Alvos de toque mínimos de 44px, contraste mínimo AA, foco visível, campos com rótulo explícito, respeito a `prefers-reduced-motion`, textos alternativos nas imagens e leitura confortável em telas de 360px.
