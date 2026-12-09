# Propostas · Caldo de Cana Filmes

Sistema interno da produtora para montar, enviar e acompanhar propostas — no celular
ou no computador. A proposta final é o documento A4 da Caldo, gerado pela impressão
do navegador a partir de uma página dedicada.

## O que dá pra fazer

- **Entrar com a senha da produtora** (senha única, sem cadastro).
- **Criar propostas em 5 passos** (Cliente · Escopo · Valores · Datas · Equipe), com
  salvamento automático a cada alteração.
- **Ver o documento pronto** antes de enviar, na diagramação exata do modelo
  aprovado (`Proposta_Caldo_de_Cana_Filmes_MODELO_v2.pdf`).
- **Enviar por WhatsApp ou copiar o link** público do cliente — o link marca a
  proposta como enviada.
- **Cliente aprova com o nome** na página pública; o status vira “Aprovada” com
  data e nome registrados.
- **Navegar por Proposta · Equipe · Histórico** na barra inferior do app.
- **Equipe e valores**: catálogo de diárias por pessoa e de equipamentos. Na
  proposta, marcar quem trabalha e o que entra já soma tudo nas linhas de valor.
- **Monte com a IA**: escreva do seu jeito (caixa baixa, com erros, abreviado) e a
  IA preenche cliente, tipo, objetivo, boas-vindas, serviços e valores — com
  preview antes de aplicar. Modelo: SubQ Savant 1.4 (OpenCode Go).
- **Gerar o PDF** pela janela de impressão (Salvar como PDF / Salvar em Arquivos).
- **Ajustes da produtora**: textos padrão, Pix, validade, contatos, linha do rodapé.
- **Splash de entrada**: depois do login, roda a animação da marca
  (`public/animacao/`, render de `_framemotion/logo-motion/`) — 9:16 no celular e
  quadrado no desktop, com direito a toque para pular.

## Stack

- Next.js 15.5 (App Router) + React 19 + TypeScript, sem bibliotecas de UI.
- CSS próprio com tokens da marca (`app/globals.css` para o sistema,
  `app/doc.css` para o documento A4).
- Persistência em **Postgres do projeto Intelektus (Supabase)**, tabelas
  `caldo_*` no schema `public`, acessadas por RLS com um cabeçalho secreto.
  Fotos da equipe e mídia ficam no **Vercel Blob** privado.
- Login por `APP_PASSWORD` com cookie assinado por HMAC (`AUTH_SECRET`).
- IA da proposta via **OpenCode Go** (`OPENCODE_API_KEY`, modelo
  `subq-savant-1.4-free`), chamada só no servidor.
- Fontes self-hosted em `public/fonts/`: Barlow Condensed (400–700) e
  Source Serif 4 (variável 400–700 + itálica).

## Rodando local

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

Crie `.env.local` (já existe na máquina local):

```
APP_PASSWORD=uma-senha-da-produtora
AUTH_SECRET=hex-aleatorio-de-32-bytes
SUPABASE_URL=https://SEU-PROJETO.supabase.co
SUPABASE_KEY=chave-publica-anon-do-projeto
CALDO_DB_KEY=chave-secreta-enviada-no-cabecalho-x-caldo-key
OPENCODE_API_KEY=oc_sk_...
```

Sem as variáveis do Supabase o app cai no `.data/db.json` local (e `.data/media/`
para as fotos). A IA só funciona com `OPENCODE_API_KEY` configurada.

## Deploy na Vercel

Projeto já criado na conta: **propostas-caldo-de-cana**
(`prj_TxTNyHiSZEM1bFSMvToFL5ho84hj`, time de Henrique), região **gru1**, ligado
ao repositório do GitHub.

Variáveis já configuradas:

- `APP_PASSWORD` — senha de acesso (troque em Project → Settings → Environment
  Variables quando quiser).
- `AUTH_SECRET` — chave que assina o cookie de sessão.
- `BLOB_READ_WRITE_TOKEN` — injetado ao conectar o store privado
  **propostas-caldo-dados** (`store_KgflEAvK2d4iBD3S`).
- `SUPABASE_URL`, `SUPABASE_KEY`, `CALDO_DB_KEY` — banco do projeto Intelektus.
- `OPENCODE_API_KEY` — chave da IA (OpenCode Go).

Para publicar: `git push` na `main` (deploy automático). Fallback pela CLI:
`pnpm dlx vercel --prod`.

O armazenamento é o Blob privado; as fotos da equipe sobem comprimidas (WebP,
máx. ~1000px) pelo editor e são servidas por `/api/media/...` (rota própria, sem
expor o store).

## Estrutura

```
app/
  (painel)/            # telas que exigem sessão (dashboard, editor, ver, equipe, histórico, ajustes)
  login/               # tela de entrada
  p/[token]/           # página pública do cliente + /pdf (impressão A4)
  actions/             # server actions (auth, propostas, IA)
  api/media/           # proxy das fotos guardadas no Blob
  doc.css              # documento A4 (réplica do modelo)
  globals.css          # sistema (tokens, componentes)
components/
  ProposalDoc.tsx      # o documento em si
  Editor.tsx           # formulário em 5 etapas com autosave e IA
  Dashboard.tsx        # lista, busca, filtros, status
  Equipe.tsx           # catálogo de diárias e equipamentos
  NavInferior.tsx      # abas Proposta · Equipe · Histórico
  ...
lib/
  types.ts  defaults.ts  store.ts  auth.ts  money.ts  dates.ts  imagem.ts  ia.ts
public/
  assets/marca-caldo.png   # marca extraída do modelo
  fonts/                   # Barlow Condensed + Source Serif 4
```

## Notas de design

- A página A4 do documento é `794 × 1123 px` (96dpi) e imprime com
  `@page { size: A4; margin: 0 }`. Cores e tipografia copiam o modelo aprovado.
- O documento é preenchido por dados da proposta: nada de layout paralelo.
- Rascunhos não abrem pelo link público; só quem está logado vê.
- Excluir uma proposta apaga também as fotos dela do armazenamento.

Repo: github.com/riquelima/caldodecanafilmes · deploys automáticos a cada push na main.
