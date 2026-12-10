// Dados de referência da Montemor Planejados.
//
// Fluxo visível de 12 etapas, conforme os mockups aprovados (telas "Painel dos
// sócios" e "Clientes" — arquivos 1000763587_2_8a4m.jpg e 1000763588_1_0ng6.jpg).
// O documento do Patrick ("Estrutura Organizacional e Fluxo de Cadastros", 21
// páginas) detalha o mesmo fluxo em 14 etapas; a versão de 12 etapas é a que
// aparece nas telas e foi adotada como fluxo visível. A etapa única "Entrega e
// montagem" foi dividida em "Entrega" (10) e "Montagem" (11) em 10/12/2026, a
// pedido do Patrick: com uma etapa só não dava para saber se o cliente apenas
// recebeu o móvel ou se a montagem já começou — muitas vezes a entrega acontece
// e a montagem só depois, por necessidade do cliente. Se o Patrick quiser o
// detalhamento de 14, basta trocar a lista ETAPAS abaixo — as telas leem daqui.

export const EMAILS_EMPRESA = [
  "patricksn@gmail.com",
  "leonuneslorena@gmail.com",
];

export const DEPARTAMENTOS = [
  "Projetos",
  "Comercial",
  "Marketing",
  "Técnico",
  "Entrega e Montagem",
  "Financeiro",
  "Assistência Técnica",
];

// Andamento — 12 etapas (ordem 99 = Perdido).
export const ETAPAS = [
  { ordem: 1, nome: "Captação de lead", departamento: "Comercial / Marketing", tempoMaximoDias: 3 },
  { ordem: 2, nome: "Qualificação", departamento: "Comercial", tempoMaximoDias: 5 },
  { ordem: 3, nome: "Briefing e medição", departamento: "Comercial / Técnico", tempoMaximoDias: 7 },
  { ordem: 4, nome: "Projeto de venda", departamento: "Projetos", tempoMaximoDias: 10 },
  { ordem: 5, nome: "Orçamento", departamento: "Comercial", tempoMaximoDias: 5 },
  { ordem: 6, nome: "Fechamento / contrato", departamento: "Comercial / Financeiro", tempoMaximoDias: 7 },
  { ordem: 7, nome: "Projeto Executivo", departamento: "Projetos / Técnico", tempoMaximoDias: 15 },
  { ordem: 8, nome: "Compras", departamento: "Comercial / Financeiro", tempoMaximoDias: 5 },
  { ordem: 9, nome: "Produção", departamento: "Produção", tempoMaximoDias: 20 },
  { ordem: 10, nome: "Entrega", departamento: "Entrega e Montagem", tempoMaximoDias: 3 },
  { ordem: 11, nome: "Montagem", departamento: "Entrega e Montagem", tempoMaximoDias: 5 },
  { ordem: 12, nome: "Assistência técnica", departamento: "Assistência Técnica", tempoMaximoDias: null },
  { ordem: 99, nome: "Perdido", departamento: "Comercial", tempoMaximoDias: null },
];

// Só as 12 etapas do fluxo (sem o Perdido), na ordem em que o cliente acompanha.
export const ETAPAS_FLUXO = ETAPAS.filter((e) => e.ordem !== 99);

export const SIGLAS_AMBIENTES = [
  { sigla: "CO", nome: "Cozinha" },
  { sigla: "DO", nome: "Dormitório" },
  { sigla: "SU", nome: "Suíte" },
  { sigla: "BA", nome: "Banho" },
  { sigla: "LA", nome: "Lavanderia" },
  { sigla: "AS", nome: "Área de Serviço" },
  { sigla: "LI", nome: "Living" },
  { sigla: "SA", nome: "Sala" },
  { sigla: "AD", nome: "Adega" },
  { sigla: "CL", nome: "Closet" },
  { sigla: "ES", nome: "Escritório" },
  { sigla: "OF", nome: "Office" },
  { sigla: "TE", nome: "Terraço" },
  { sigla: "AG", nome: "Área Gourmet" },
];

export const ROLES = [
  { id: "admin", nome: "Administrador / Gestor" },
  { id: "colaborador", nome: "Colaborador" },
  { id: "montagem", nome: "Equipe de Montagem" },
  { id: "cliente", nome: "Cliente" },
];

export const TIPOS_VINCULO = ["CLT", "PJ", "Sócio", "Prestador"];
export const SITUACOES_COLABORADOR = ["Ativo", "Afastado", "Desligado"];
export const SITUACOES_CLIENTE = ["Lead", "Em negociação", "Ativo", "Perdido", "Concluído"];
export const FUNCOES_MONTAGEM = ["Montador", "Ajudante", "Assistência"];
export const PAPEIS_PROJETO = ["Vendedor", "Projetista", "Técnico", "Montagem", "Financeiro", "Responsável"];

// Compatibilidade: projetos antigos podem guardar a etapa como nome em vez de
// número. A etapa única "Entrega e montagem" (antes da divisão em Entrega e
// Montagem) passa a ser "Entrega" (ordem 10); os demais nomes resolvem para a
// ordem correspondente. Valores numéricos passam direto.
export function normalizarEtapa(valor) {
  if (typeof valor === "string") {
    const nome = valor.trim().toLowerCase();
    if (nome === "entrega e montagem") return 10;
    const porNome = ETAPAS.find((e) => e.nome.toLowerCase() === nome);
    if (porNome) return porNome.ordem;
    const n = Number(valor);
    return Number.isNaN(n) ? null : n;
  }
  const n = Number(valor);
  return Number.isNaN(n) ? null : n;
}

export function etapaPorOrdem(ordem) {
  const n = normalizarEtapa(ordem);
  return n === null ? null : ETAPAS.find((e) => e.ordem === n) || null;
}

export function departamentoDaEtapa(ordem) {
  return etapaPorOrdem(ordem)?.departamento || "—";
}

export function diasEntre(isoInicio, isoFim) {
  if (!isoInicio) return 0;
  const inicio = new Date(isoInicio).getTime();
  const fim = isoFim ? new Date(isoFim).getTime() : Date.now();
  if (Number.isNaN(inicio) || Number.isNaN(fim)) return 0;
  return Math.max(0, Math.floor((fim - inicio) / (1000 * 60 * 60 * 24)));
}

export function formatarData(isoOuData) {
  if (!isoOuData) return "—";
  const d = new Date(isoOuData);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR");
}

export function formatarDataHora(isoOuData) {
  if (!isoOuData) return "—";
  const d = new Date(isoOuData);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function formatarValor(valor) {
  if (valor === null || valor === undefined || valor === "") return "—";
  return Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}

// Código do cliente: sequencial, 4 dígitos (ex.: 0001). Clientes antigos,
// cadastrados antes do código existir, são ignorados no cálculo.
export function proximoCodigoCliente(clientes) {
  let maior = 0;
  for (const c of clientes || []) {
    const n = parseInt(String(c.codigo || ""), 10);
    if (!Number.isNaN(n) && n > maior) maior = n;
  }
  return String(maior + 1).padStart(4, "0");
}

// Código do projeto: código do cliente + P + número do projeto dele (ex.: 0001-P01).
export function proximoCodigoProjeto(codigoCliente, projetosDoCliente) {
  let maior = 0;
  for (const p of projetosDoCliente || []) {
    const m = String(p.codigo || "").match(/-P(\d+)$/);
    if (m) maior = Math.max(maior, parseInt(m[1], 10));
  }
  return `${codigoCliente}-P${String(maior + 1).padStart(2, "0")}`;
}

// Código do ambiente: código do projeto + sigla + número (ex.: 0001-P01-BA02).
export function codigoAmbiente(codigoProjeto, sigla, numero) {
  return `${codigoProjeto}-${sigla}${String(numero).padStart(2, "0")}`;
}

// O projeto pode ir para "Perdido" só a partir de uma etapa comercial (1 a 6).
export function podeMarcarPerdido(ordemAtual) {
  return Number(ordemAtual) >= 1 && Number(ordemAtual) <= 6;
}
