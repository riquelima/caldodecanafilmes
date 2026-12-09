export type Status = "rascunho" | "enviada" | "aprovada";

export type Linha = {
  id: string;
  label: string;
  detalhe: string;
  valor: number;
};

export type Pessoa = {
  id: string;
  nome: string;
  pronomes: string;
  funcao: string;
  foto: string | null;
};

export type Etapa = {
  id: string;
  label: string;
  data: string;
};

export type Aprovacao = {
  em: string;
  por: string;
};

export type Proposta = {
  slug: string;
  numero: string;
  status: Status;
  criadoEm: string;
  atualizadoEm: string;
  emitidaEm: string;
  validadeEm: string;
  tipo: string;
  cliente: string;
  projeto: string;
  contato: string;
  objetivo: string;
  boasVindas: string;
  servicos: string[];
  linhas: Linha[];
  sinalPct: number;
  horaExtra: number;
  parcelas: string;
  pagamentoQuando: string;
  pix: string;
  cronograma: Etapa[];
  equipe: Pessoa[];
  aprovacao: Aprovacao | null;
};

export type Studio = {
  nome: string;
  tagline: string;
  sobre: string;
  instagram: string;
  email: string;
  telefone: string;
  rodape: string;
  pix: string;
  alteracoes: string;
  cancelamento: string;
  pagamentoNota: string;
  validadeDias: number;
};

export type DB = {
  version: 1;
  propostas: Proposta[];
  studio: Studio;
};
