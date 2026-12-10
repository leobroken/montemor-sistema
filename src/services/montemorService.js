// Acesso ao Firestore da Montemor.
// Coleções: users, colaboradores, equipeMontagem, clientes, projetos.
// Os projetos guardam o histórico completo de etapas e as atualizações de
// trabalho; datas de histórico são strings ISO para poderem ficar dentro de
// arrays (o serverTimestamp só é usado no topo do documento).
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../config/firebase";
import {
  EMAILS_EMPRESA,
  ROLES,
  normalizarEtapa,
  podeMarcarPerdido,
  proximoCodigoCliente,
  proximoCodigoProjeto,
} from "../data/montemor";

function comId(snap) {
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function listarColaboradores() {
  const snap = await getDocs(query(collection(db, "colaboradores"), orderBy("nome", "asc")));
  return comId(snap);
}

export async function listarMontagem() {
  const snap = await getDocs(query(collection(db, "equipeMontagem"), orderBy("nome", "asc")));
  return comId(snap);
}

export async function listarClientes() {
  const snap = await getDocs(query(collection(db, "clientes"), orderBy("criadoEm", "desc")));
  return comId(snap);
}

export async function listarProjetos() {
  const snap = await getDocs(query(collection(db, "projetos"), orderBy("criadoEm", "desc")));
  return comId(snap);
}

export async function listarUsuarios() {
  const snap = await getDocs(query(collection(db, "users"), orderBy("nome", "asc")));
  return comId(snap);
}

export async function criarColaborador(dados, cadastradoPor) {
  const ref = await addDoc(collection(db, "colaboradores"), {
    ...dados,
    cadastradoPor: cadastradoPor || "",
    criadoEm: serverTimestamp(),
  });
  return ref.id;
}

export async function criarMontagem(dados, cadastradoPor) {
  const ref = await addDoc(collection(db, "equipeMontagem"), {
    ...dados,
    cadastradoPor: cadastradoPor || "",
    criadoEm: serverTimestamp(),
  });
  return ref.id;
}

export async function excluirDocumento(colecao, id) {
  await deleteDoc(doc(db, colecao, id));
}

// Cria o cliente com código automático sequencial (0001, 0002...).
// Os campos seguem o Dashboard existente (nomeCompleto, cpfCnpj etc.) para o
// cadastro de clientes antigo continuar funcionando.
export async function criarCliente(dados, cadastradoPor) {
  const clientes = await listarClientes();
  const codigo = proximoCodigoCliente(clientes);
  const ref = await addDoc(collection(db, "clientes"), {
    codigo,
    situacao: dados.situacao || "Lead",
    ...dados,
    cadastradoPor: cadastradoPor || "",
    criadoEm: serverTimestamp(),
  });
  return { id: ref.id, codigo };
}

// Cria o projeto já na etapa 1, com o primeiro registro do histórico.
export async function criarProjeto(dados, criadoPor, criadoPorEmail) {
  const todos = await listarProjetos();
  const doCliente = todos.filter((p) => p.clienteId === dados.clienteId);
  const codigo = proximoCodigoProjeto(dados.clienteCodigo, doCliente);
  const agora = new Date().toISOString();
  const ref = await addDoc(collection(db, "projetos"), {
    codigo,
    clienteId: dados.clienteId,
    clienteCodigo: dados.clienteCodigo,
    clienteNome: dados.clienteNome,
    nome: dados.nome,
    // Campos do formulário de Novo projeto, lidos pelo detalhe em Clientes.
    arquiteto: dados.arquiteto || "",
    rt: dados.rt || "",
    valorOrcamento: dados.valorOrcamento ?? null,
    origem: dados.origem || "",
    enderecoEntrega: dados.enderecoEntrega || {},
    responsaveis: dados.responsaveis || [],
    ambientes: dados.ambientes || [],
    etapaAtual: 1,
    dataEntradaEtapa: agora,
    prazoEntrega: dados.prazoEntrega || "",
    dataAssinaturaContrato: dados.dataAssinaturaContrato || "",
    dataAssinaturaExecutivo: dados.dataAssinaturaExecutivo || "",
    observacoes: dados.observacoes || "",
    historicoEtapas: [
      {
        de: null,
        para: 1,
        por: criadoPor || "",
        porEmail: criadoPorEmail || "",
        dataHora: agora,
        observacao: "Projeto criado",
        diasNaEtapaAnterior: 0,
      },
    ],
    atualizacoes: [],
    criadoPor: criadoPorEmail || "",
    criadoEm: serverTimestamp(),
    atualizadoEm: serverTimestamp(),
  });
  return { id: ref.id, codigo };
}

export async function buscarProjeto(id) {
  const snap = await getDoc(doc(db, "projetos", id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

// Move o projeto de etapa registrando origem, destino, quem moveu, data/hora
// e observação, e guarda quantos dias ele ficou na etapa anterior.
export async function moverEtapa(projeto, novaOrdem, por, porEmail, observacao) {
  const origem = normalizarEtapa(projeto.etapaAtual) || 1;
  const destino = normalizarEtapa(novaOrdem);
  if (destino === null) throw new Error("Etapa inválida.");
  if (destino === origem) throw new Error("O projeto já está nessa etapa.");
  if (destino === 99 && !podeMarcarPerdido(origem)) {
    throw new Error("Um projeto só pode ser marcado como Perdido a partir de uma etapa comercial (1 a 6).");
  }
  const agora = new Date().toISOString();
  const inicio = projeto.dataEntradaEtapa ? new Date(projeto.dataEntradaEtapa).getTime() : Date.now();
  const diasNaEtapaAnterior = Math.max(0, Math.floor((Date.now() - inicio) / (1000 * 60 * 60 * 24)));
  const registro = {
    de: origem,
    para: destino,
    por: por || "",
    porEmail: porEmail || "",
    dataHora: agora,
    observacao: observacao || "",
    diasNaEtapaAnterior,
  };
  await updateDoc(doc(db, "projetos", projeto.id), {
    etapaAtual: destino,
    dataEntradaEtapa: agora,
    historicoEtapas: [...(projeto.historicoEtapas || []), registro],
    atualizadoEm: serverTimestamp(),
  });
  return registro;
}

// O funcionário / montador informa como está a sua parte do trabalho.
// visivelCliente = a atualização aparece na linha do tempo do cliente.
export async function adicionarAtualizacao(projeto, texto, autor, autorEmail, visivelCliente) {
  const agora = new Date().toISOString();
  const item = {
    texto: texto || "",
    autor: autor || "",
    autorEmail: autorEmail || "",
    visivelCliente: Boolean(visivelCliente),
    dataHora: agora,
  };
  await updateDoc(doc(db, "projetos", projeto.id), {
    atualizacoes: [...(projeto.atualizacoes || []), item],
    atualizadoEm: serverTimestamp(),
  });
  return item;
}

export async function salvarPerfil(uid, dados) {
  await setDoc(doc(db, "users", uid), { ...dados, atualizadoEm: serverTimestamp() }, { merge: true });
}

export async function buscarPorEmail(colecao, email) {
  const snap = await getDocs(query(collection(db, colecao), where("email", "==", email)));
  return comId(snap);
}

// ---- Acesso por papel: autorizações e perfil ----
// A coleção `autorizacoes` guarda, por e-mail normalizado (doc id = e-mail em
// minúsculas), quem pode entrar no sistema e com qual papel. É ela que libera
// o primeiro acesso (com senha ou com Google). Os dois administradores
// iniciais (Leo e Patrick, ver EMAILS_EMPRESA) valem como fallback no código
// enquanto a coleção ainda estiver vazia.
//
// ATENÇÃO: a verificação do login acontece antes de entrar, então a leitura
// de `autorizacoes` precisa estar liberada nas regras do Firestore (pelo
// menos `get` por id de documento). Sem isso, só os admins do fallback
// conseguem entrar. As regras do Firestore ainda não foram configuradas —
// a proteção por papel hoje é só visual no cliente, não é segurança real.
export function normalizarEmail(email) {
  return String(email || "")
    .trim()
    .toLowerCase();
}

export function papelNome(papel) {
  return ROLES.find((r) => r.id === papel)?.nome || papel || "—";
}

// Autorização de um e-mail: doc em `autorizacoes` ou, como fallback, um dos
// administradores iniciais (Leo e Patrick). Retorna a autorização ou null.
export async function buscarAutorizacao(email) {
  const emailNorm = normalizarEmail(email);
  if (!emailNorm) return null;
  try {
    const snap = await getDoc(doc(db, "autorizacoes", emailNorm));
    if (snap.exists()) return { id: snap.id, ...snap.data() };
  } catch (err) {
    // Se as regras do Firestore bloquearem a leitura sem login, cai no
    // fallback dos admins iniciais abaixo.
    console.warn("Não foi possível ler autorizacoes:", err?.message || err);
  }
  if (EMAILS_EMPRESA.map(normalizarEmail).includes(emailNorm)) {
    return {
      id: emailNorm,
      email: emailNorm,
      nome: "",
      papel: "admin",
      bootstrap: true,
    };
  }
  return null;
}

export async function listarAutorizacoes() {
  const snap = await getDocs(query(collection(db, "autorizacoes"), orderBy("email", "asc")));
  return comId(snap);
}

export async function salvarAutorizacao(email, dados, criadoPor) {
  const emailNorm = normalizarEmail(email);
  await setDoc(
    doc(db, "autorizacoes", emailNorm),
    {
      email: emailNorm,
      ...dados,
      criadoPor: criadoPor || "",
      criadoEm: serverTimestamp(),
      atualizadoEm: serverTimestamp(),
    },
    { merge: true }
  );
  return emailNorm;
}

export async function removerAutorizacao(email) {
  await deleteDoc(doc(db, "autorizacoes", normalizarEmail(email)));
}

export async function buscarPerfil(uid) {
  if (!uid) return null;
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

// Garante o perfil do usuário logado: se não existir doc em `users`, cria a
// partir da autorização do e-mail (ou do fallback de admin inicial).
// Retorna o perfil ou null quando o e-mail não está autorizado.
export async function garantirPerfilUsuario(firebaseUser) {
  if (!firebaseUser) return null;
  const existente = await buscarPerfil(firebaseUser.uid);
  if (existente) return existente;
  const emailNorm = normalizarEmail(firebaseUser.email);
  const autorizacao = await buscarAutorizacao(emailNorm);
  if (!autorizacao) return null;
  const perfil = {
    uid: firebaseUser.uid,
    nome: autorizacao.nome || firebaseUser.displayName || emailNorm,
    email: emailNorm,
    papel: autorizacao.papel || "colaborador",
    clienteId: autorizacao.clienteId || "",
    departamentos: autorizacao.departamentos || [],
  };
  await salvarPerfil(firebaseUser.uid, perfil);
  return { id: firebaseUser.uid, ...perfil };
}
