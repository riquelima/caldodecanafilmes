import type { Proposta, Studio } from "./types";
import { addDaysISO, todayISO } from "./dates";

export const uid = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2, 12);
};

export const STUDIO_PADRAO: Studio = {
  nome: "Caldo de Cana Filmes",
  tagline: "Narrativas que conectam pessoas, cultura e cinema",
  sobre:
    "Desde 2019 a Caldo de Cana Filmes cuida de produções audiovisuais da pré à pós: TV, teatro e dança, curtas e longas, documentários, eventos e conteúdo para redes. Prezamos por imagem e som de qualidade, enquadramentos pensados e cores com intenção. Apostamos em equipes LGBTQIA+, pretas e PCDs, por um audiovisual mais diverso e sem capacitismo.",
  instagram: "caldodecanafilmes",
  email: "caldodecanafilmes@gmail.com",
  telefone: "(81) 99724.4984",
  rodape:
    "Barretinho - DOP da CaldiCana | (81) 99724.4984 | caldodecanafilmes@gmail.com",
  pix: "",
  alteracoes:
    "1 rodada de ajustes inclusa: todos os ajustes enviados juntos, numa única mensagem. Cada rodada extra: R$ 100.\nDica: assista com calma e mande tudo de uma vez. Assim o vídeo fica do jeito que você quer, sem vai e volta.",
  cancelamento:
    "Em caso de cancelamento, o sinal não é devolvido. Remarcação conforme a agenda da equipe.",
  pagamentoNota: "Pix ou transferência bancária. Se precisar, emitimos nota fiscal.",
  validadeDias: 7,
};

export const SERVICOS_PADRAO = [
  "Pré-produção (equipamentos, baterias e cartões)",
  "Captação: 1 diária de 8 horas",
  "Edição: vídeo de até 1 minuto",
  "Entrega: vertical, até 60s, 1080x1920, por link no drive",
  "Backup dos arquivos por 3 meses em drive",
];

export const BOAS_VINDAS_PADRAO =
  "Que bom ter você aqui. A Caldo existe para contar histórias como a sua, com cuidado de cinema e jeito de gente. A gente combina tudo antes de gravar, para o resultado chegar do jeito que você imaginou.";

export const CRONOGRAMA_PADRAO = [
  "contato com a Caldo",
  "envio da proposta",
  "captação",
  "vídeo pra aprovação",
  "entrega final",
];

export const TIPOS_DE_TRABALHO = [
  "Vídeo institucional",
  "Conteúdo para redes",
  "Registro de espetáculo",
  "Videoclipe",
  "Documentário",
  "Cobertura de evento",
  "Curta-metragem",
  "Ensaio audiovisual",
];

export function criarProposta(numero: string, studio: Studio): Proposta {
  const hoje = todayISO();
  const now = new Date().toISOString();
  return {
    slug: uid().replace(/-/g, "").slice(0, 12),
    numero,
    status: "rascunho",
    criadoEm: now,
    atualizadoEm: now,
    emitidaEm: hoje,
    validadeEm: addDaysISO(hoje, studio.validadeDias || 7),
    tipo: "",
    cliente: "",
    projeto: "",
    contato: "",
    objetivo: "",
    boasVindas: BOAS_VINDAS_PADRAO,
    servicos: [...SERVICOS_PADRAO],
    linhas: [
      {
        id: uid(),
        label: "Serviço",
        detalhe: "1 diária de 8h, transporte e alimentação",
        valor: 0,
      },
      {
        id: uid(),
        label: "Aluguel de equipamentos",
        detalhe: "câmera, lentes e áudio",
        valor: 0,
      },
    ],
    sinalPct: 20,
    horaExtra: 10000,
    parcelas: "2x",
    pagamentoQuando: "na entrega",
    pix: studio.pix || "",
    cronograma: [
      { id: uid(), label: CRONOGRAMA_PADRAO[0], data: hoje },
      { id: uid(), label: CRONOGRAMA_PADRAO[1], data: hoje },
      { id: uid(), label: CRONOGRAMA_PADRAO[2], data: addDaysISO(hoje, 7) },
      { id: uid(), label: CRONOGRAMA_PADRAO[3], data: addDaysISO(hoje, 14) },
      { id: uid(), label: CRONOGRAMA_PADRAO[4], data: addDaysISO(hoje, 21) },
    ],
    equipe: [],
    aprovacao: null,
  };
}

export function textoPagamento(p: Proposta, studio: Studio) {
  const sinal = `${p.sinalPct}%`;
  const parcelas = p.parcelas?.trim();
  const dividir =
    parcelas && !/^1x$|à vista|a vista/i.test(parcelas)
      ? ` A partir de R$ 4.000 pode ser dividido em até ${parcelas}.`
      : "";
  const quando = p.pagamentoQuando?.trim() || "na entrega";
  return `${sinal} no fechamento reservam a data, já que antes da captação tem toda a pré-produção. O restante é pago ${quando}.${dividir} ${studio.pagamentoNota}`;
}

export function proximoNumero(numeros: string[]) {
  const maior = numeros.reduce((acc, n) => {
    const parsed = Number.parseInt(String(n).replace(/\D/g, ""), 10);
    return Number.isFinite(parsed) ? Math.max(acc, parsed) : acc;
  }, 0);
  return String(maior + 1).padStart(3, "0");
}

export function mensagemWhatsApp(p: Proposta) {
  const nome = p.cliente || "tudo bem";
  return `Oi, ${nome}! Sua proposta da Caldo de Cana Filmes está pronta: proposta nº ${p.numero}, ${p.projeto || p.tipo || "audiovisual"}. Dá uma olhada no link e qualquer coisa me chama.`;
}
