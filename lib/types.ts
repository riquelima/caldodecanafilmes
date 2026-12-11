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
  /** modelo visual do documento: "" (padrão) ou "traco" */
  modelo: string;
  aprovacao: Aprovacao | null;
};

/** Pessoa do catálogo da produtora, com o valor da diária. */
export type Profissional = {
  id: string;
  nome: string;
  pronomes: string;
  funcao: string;
  diaria: number;
  foto: string | null;
};

/** Item de equipamento do catálogo, com o valor cobrado. */
export type Equipamento = {
  id: string;
  nome: string;
  valor: number;
};

/** Inscrição de push (Web Push) de um aparelho do administrador. */
export type PushInscricao = {
  endpoint: string;
  p256dh: string;
  auth: string;
  agente?: string;
};

/** Tema visual gerado para o documento (guardado em caldo_modelos). */
export type ModeloTema = {
  id: string;
  nome: string;
  base: "" | "traco" | "editorial" | "bloco";
  cores: {
    verde: string;
    creme: string;
    laranja: string;
    amarelo: string;
    tinta: string;
  };
  raio: number;
  fotoRedonda: boolean;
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
  cancelamento: string;
  pagamentoNota: string;
  validadeDias: number;
};

/** Chave de acesso (passkey) registrada neste aparelho/servidor. */
export type Passkey = {
  id: string;
  nome: string;
  criadoEm: string;
};

export type PasskeyCompleta = Passkey & {
  publicKey: string;
  counter: number;
  transports?: string[];
};

export type DB = {
  version: 1;
  propostas: Proposta[];
  studio: Studio;
  profissionais: Profissional[];
  equipamentos: Equipamento[];
  modelos: ModeloTema[];
  passkeys: PasskeyCompleta[];
};
