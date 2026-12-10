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
import { podeMarcarPerdido, proximoCodigoCliente, proximoCodigoProjeto } from "../data/montemor";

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
  const origem = Number(projeto.etapaAtual);
  const destino = Number(novaOrdem);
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
