# Propostas em HTML · Caldo de Cana Filmes

Quatro modelos de proposta prontos para editar, enviar e imprimir em A4.

| Arquivo | Estilo | Quando usar |
|---|---|---|
| `01-editorial.html` | Editorial creme/verde, serifada | Padrão da casa, propostas completas |
| `02-cinema.html` | Cartaz de cinema, fundo verde escuro | Projetos de ficção, curtas, festivais |
| `03-minimal.html` | Minimalista branco, grid suíço | Clientes corporativos, institucional |
| `04-bloco.html` | Blocos de cor, laranja/verde | Social mídia, eventos, projetos rápidos |

## Como usar

1. Abra o HTML no navegador (ou edite no VS Code).
2. Troque os textos entre **[colchetes]**: cliente, tipo de trabalho, valores, datas, equipe.
3. Para gerar o PDF: **Ctrl/Cmd + P** → destino "Salvar como PDF" → margens **Nenhuma** → marque **Gráficos de plano de fundo**.
4. Imprima em A4 retrato (os arquivos já estão no tamanho exato 210 × 297 mm).

## Estrutura

- `assets/marca.png` e `assets/marca-creme.png` — logo da Caldo (verde e creme)
- `assets/fonts/` — Barlow Condensed (400–700) e Source Serif 4 (normal e itálica)
- `assets/equipe-1.png`, `assets/equipe-2.png` — fotos de exemplo da equipe

As páginas são 100% CSS, sem JavaScript. Cada modelo tem 2 páginas A4:
capa/resumo/investimento na primeira, condições/cronograma/fechamento na segunda.
