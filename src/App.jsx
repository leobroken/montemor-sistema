import { Component, useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "./config/firebase.js";
import Login from "./pages/Login.jsx";
import PainelSocios from "./pages/PainelSocios.jsx";
import Clientes from "./pages/Clientes.jsx";
import NovoProjeto from "./pages/NovoProjeto.jsx";
import PainelUsuario from "./components/PainelUsuario.jsx";
import {
  adicionarAtualizacao,
  garantirPerfilUsuario,
  listarProjetos,
  moverEtapa,
  papelNome,
} from "./services/montemorService.js";
import { PROJETOS_EXEMPLO } from "./data/dadosExemplo";
import { departamentoDaEtapa, normalizarEtapa } from "./data/montemor";
import "./styles/montemor.css";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 24, fontFamily: "sans-serif", color: "#991b1b" }}>
          <h3>Erro ao renderizar a aplicação</h3>
          <pre style={{ whiteSpace: "pre-wrap" }}>
            {String(this.state.error?.message || this.state.error)}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

// Normaliza um projeto do Firestore para o formato usado pelas telas
// (Painel dos sócios e Clientes). Projetos antigos sem os campos novos
// aparecem com "—" no lugar.
function normalizarProjeto(p) {
  return {
    id: p.id,
    codigo: p.codigo || "",
    clienteId: p.clienteId || "",
    residencia: p.nome || p.clienteNome || "Projeto sem nome",
    clienteNome: p.clienteNome || "",
    origem: p.origem || "—",
    etapa: normalizarEtapa(p.etapaAtual) || 1,
    arquiteto: p.arquiteto || "—",
    rt: p.rt || "—",
    responsavel:
      (p.responsaveis || []).map((r) => `${r.nome} (${r.papel})`).join(", ") || "—",
    responsaveis: p.responsaveis || [],
    valorOrcamento: p.valorOrcamento ?? null,
    tituloProjeto: p.nome || "Interiores",
    dataEntradaEtapa: p.dataEntradaEtapa || "",
    prazoEntrega: p.prazoEntrega || "",
    atualizacoes: p.atualizacoes || [],
    ambientes: (p.ambientes || []).map((a) => ({
      nome: a.nome || "",
      status: a.status || "—",
      caixa: a.caixa || "—",
      portas: a.portas || "—",
      puxador: a.puxador || "—",
      ferragens: a.ferragens || "—",
    })),
  };
}

const ITENS_MENU_ADMIN = [
  { id: "painel", nome: "Painel" },
  { id: "clientes", nome: "Clientes" },
  { id: "novo-projeto", nome: "Novo projeto" },
];

const ITENS_MENU_EQUIPE = [{ id: "projetos", nome: "Meus projetos" }];

const ITENS_MENU_CLIENTE = [{ id: "projetos", nome: "Meu projeto" }];

const ITENS_EM_BREVE = ["Funil comercial", "Produção e montagem", "Assistência técnica"];

// Filtro por papel. Admin vê tudo; cliente só os próprios projetos;
// colaborador/montagem só os projetos em que é responsável ou do seu
// departamento. Sem regras do Firestore configuradas, este filtro é só
// visual no cliente — não é segurança real (ver relatório da entrega).
function filtrarProjetosPorPapel(projetosBrutos, perfil, user) {
  if (!perfil) return [];
  if (perfil.papel === "admin") return projetosBrutos;
  if (perfil.papel === "cliente") {
    const nomePerfil = (perfil.nome || "").trim().toLowerCase();
    return projetosBrutos.filter(
      (p) =>
        (perfil.clienteId && p.clienteId === perfil.clienteId) ||
        (nomePerfil && (p.clienteNome || "").trim().toLowerCase() === nomePerfil)
    );
  }
  // colaborador / montagem
  const nomes = [perfil.nome, user?.displayName, (user?.email || "").split("@")[0]]
    .filter(Boolean)
    .map((n) => String(n).trim().toLowerCase());
  const deptos = (perfil.departamentos || []).map((d) => String(d).trim().toLowerCase());
  return projetosBrutos.filter((p) => {
    const responsaveis = (p.responsaveis || []).map((r) =>
      String(r.nome || "").trim().toLowerCase()
    );
    const ehResponsavel = responsaveis.some((r) => nomes.includes(r));
    const deptoEtapa = departamentoDaEtapa(p.etapaAtual).toLowerCase();
    const ehDoDepartamento =
      deptos.length > 0 && deptos.some((d) => deptoEtapa.includes(d));
    return ehResponsavel || ehDoDepartamento;
  });
}

function ConteudoApp() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [perfil, setPerfil] = useState(null);
  const [carregandoPerfil, setCarregandoPerfil] = useState(false);
  const [perfilErro, setPerfilErro] = useState("");
  const [tela, setTela] = useState("painel");
  const [secaoEmBreve, setSecaoEmBreve] = useState("");
  const [projetos, setProjetos] = useState([]);
  const [projetosBrutos, setProjetosBrutos] = useState({});
  const [projetoSelecionadoId, setProjetoSelecionadoId] = useState(null);
  const [usandoExemplo, setUsandoExemplo] = useState(true);
  const [carregandoProjetos, setCarregandoProjetos] = useState(false);
  const [painelUsuarioAberto, setPainelUsuarioAberto] = useState(false);
  const [fotoUrl, setFotoUrl] = useState("");

  useEffect(() => {
    try {
      const unsubscribe = onAuthStateChanged(
        auth,
        (currentUser) => {
          setUser(currentUser);
          setPerfil(null);
          setPerfilErro("");
          setFotoUrl(currentUser?.photoURL || "");
          setLoading(false);
        },
        (err) => {
          setAuthError(String(err?.message || err));
          setLoading(false);
        }
      );
      return () => unsubscribe();
    } catch (err) {
      setAuthError(String(err?.message || err));
      setLoading(false);
    }
  }, []);

  async function carregarPerfil(currentUser) {
    setCarregandoPerfil(true);
    try {
      const p = await garantirPerfilUsuario(currentUser);
      if (!p) {
        setPerfilErro(
          "Seu acesso ainda não foi configurado. Fale com o Leo ou o Patrick para liberarem o seu e-mail."
        );
        setPerfil(null);
        return null;
      }
      setPerfil(p);
      return p;
    } catch (err) {
      setPerfilErro("Não foi possível carregar o seu perfil: " + err.message);
      setPerfil(null);
      return null;
    } finally {
      setCarregandoPerfil(false);
    }
  }

  async function carregarProjetos(perfilAtual) {
    setCarregandoProjetos(true);
    try {
      const reais = await listarProjetos();
      const ehAdmin = perfilAtual?.papel === "admin";
      if (reais.length > 0) {
        const filtrados = filtrarProjetosPorPapel(reais, perfilAtual, user);
        const brutos = {};
        filtrados.forEach((p) => {
          brutos[p.id] = p;
        });
        setProjetosBrutos(brutos);
        setProjetos(filtrados.map(normalizarProjeto));
        setUsandoExemplo(false);
      } else if (ehAdmin) {
        // Sem projetos reais, o admin vê os dados fictícios de exemplo.
        setProjetosBrutos({});
        setProjetos(PROJETOS_EXEMPLO);
        setUsandoExemplo(true);
      } else {
        // Equipe e cliente nunca veem os dados fictícios de outros clientes.
        setProjetosBrutos({});
        setProjetos([]);
        setUsandoExemplo(false);
      }
    } catch {
      // Sem acesso ao Firestore: admin vê os fictícios; demais, lista vazia.
      if (perfilAtual?.papel === "admin") {
        setProjetosBrutos({});
        setProjetos(PROJETOS_EXEMPLO);
        setUsandoExemplo(true);
      } else {
        setProjetosBrutos({});
        setProjetos([]);
        setUsandoExemplo(false);
      }
    } finally {
      setCarregandoProjetos(false);
    }
  }

  useEffect(() => {
    if (!user) return;
    (async () => {
      const p = await carregarPerfil(user);
      if (p) {
        setTela(p.papel === "admin" ? "painel" : "projetos");
        await carregarProjetos(p);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Depois de criar um projeto, recarrega a lista e abre o detalhe dele
  // na tela Clientes.
  async function irParaProjetoCriado(id) {
    setProjetoSelecionadoId(id);
    await carregarProjetos(perfil);
    irPara("clientes");
  }

  // Avança a etapa: em dados fictícios vale só na tela; em dados reais
  // grava no Firestore (com histórico) e recarrega a lista.
  async function avancarEtapa(projeto, destino, observacao) {
    const bruto = projetosBrutos[projeto.id];
    if (!bruto) {
      const agora = new Date().toISOString();
      setProjetos((prev) =>
        prev.map((p) =>
          p.id === projeto.id ? { ...p, etapa: destino, dataEntradaEtapa: agora } : p
        )
      );
      return;
    }
    await moverEtapa(bruto, destino, user.displayName || user.email, user.email, observacao);
    await carregarProjetos(perfil);
  }

  // A equipe registra como está a sua parte do trabalho.
  async function registrarAtualizacao(projeto, texto, visivelCliente) {
    const bruto = projetosBrutos[projeto.id];
    if (!bruto) throw new Error("Projeto de exemplo: a atualização vale só nesta tela.");
    await adicionarAtualizacao(
      bruto,
      texto,
      perfil?.nome || user.displayName || user.email,
      user.email,
      visivelCliente
    );
    await carregarProjetos(perfil);
  }

  if (authError) {
    return (
      <div style={{ padding: 24, fontFamily: "sans-serif", color: "#991b1b" }}>
        <h3>Erro na autenticação / Firebase</h3>
        <pre style={{ whiteSpace: "pre-wrap" }}>{authError}</pre>
      </div>
    );
  }

  if (loading || carregandoPerfil) {
    return <div style={{ padding: 24, fontFamily: "sans-serif" }}>Carregando...</div>;
  }

  if (!user) {
    return <Login />;
  }

  if (perfilErro) {
    return (
      <div className="mm-login-page">
        <div className="mm-login-card">
          <div className="mm-login-brand">MONTEMOR</div>
          <h1 className="mm-login-title">Acesso não configurado</h1>
          <p className="mm-sub">{perfilErro}</p>
          <p className="mm-sub">Você entrou como {user.email}.</p>
          <button
            type="button"
            className="mm-btn mm-btn-primary mm-btn-block"
            onClick={() => signOut(auth)}
          >
            Sair e tentar outro e-mail
          </button>
        </div>
      </div>
    );
  }

  function irPara(idTela) {
    setTela(idTela);
    setSecaoEmBreve("");
  }

  const papel = perfil?.papel || "colaborador";
  const ehAdmin = papel === "admin";
  const itensMenu =
    papel === "admin"
      ? ITENS_MENU_ADMIN
      : papel === "cliente"
        ? ITENS_MENU_CLIENTE
        : ITENS_MENU_EQUIPE;
  const modoClientes = ehAdmin ? "admin" : papel === "cliente" ? "cliente" : "equipe";

  const nomeUsuario = perfil?.nome || user.displayName || user.email || "";
  const inicialUsuario = nomeUsuario.trim().charAt(0).toUpperCase() || "?";
  const fotoAtual = fotoUrl || user.photoURL || "";

  return (
    <div className="mm-layout">
      <aside className="mm-sidebar">
        <div className="mm-brand">MONTEMOR</div>
        <div className="mm-brand-sub">Mobiliário Sob Medida · Gestão</div>
        <div className="mm-usuario">
          <button
            type="button"
            className="mm-usuario-botao"
            onClick={() => setPainelUsuarioAberto((v) => !v)}
            aria-expanded={painelUsuarioAberto}
            title="Abrir meu painel"
          >
            {fotoAtual ? (
              <img
                src={fotoAtual}
                alt=""
                className="mm-avatar"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="mm-avatar mm-avatar-inicial" aria-hidden="true">
                {inicialUsuario}
              </span>
            )}
            <span className="mm-usuario-dados">
              <span className="mm-usuario-nome">{nomeUsuario}</span>
              {user.email && <span className="mm-usuario-email">{user.email}</span>}
              <span className="mm-usuario-papel">{papelNome(papel)}</span>
            </span>
          </button>
          <button
            type="button"
            className="mm-usuario-sair"
            onClick={() => signOut(auth)}
            title="Sair"
          >
            Sair
          </button>
        </div>
        {painelUsuarioAberto && (
          <PainelUsuario
            user={user}
            perfil={perfil}
            onSair={() => signOut(auth)}
            onFotoTrocada={() => setFotoUrl(auth.currentUser?.photoURL || "")}
          />
        )}
        {itensMenu.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`mm-nav-btn${tela === item.id && !secaoEmBreve ? " ativo" : ""}`}
            onClick={() => irPara(item.id)}
          >
            {item.nome}
          </button>
        ))}
        {ehAdmin &&
          ITENS_EM_BREVE.map((nome) => (
            <button
              key={nome}
              type="button"
              className="mm-nav-btn"
              onClick={() => setSecaoEmBreve(nome)}
            >
              {nome} <span style={{ opacity: 0.6, fontSize: 11 }}>· em breve</span>
            </button>
          ))}
        <div className="mm-sidebar-user">
          <span>
            Logado como {nomeUsuario} · {papelNome(papel)}
          </span>
        </div>
      </aside>

      <main className="mm-main">
        {usandoExemplo && (
          <div className="mm-banner">
            Preview com dados fictícios — estrutura baseada no documento “Estrutura da
            Empresa e seus Processos”. Os dados reais aparecem aqui assim que o primeiro
            projeto for cadastrado no Firestore.
          </div>
        )}
        {carregandoProjetos && <p className="mm-sub">Carregando projetos…</p>}

        {secaoEmBreve ? (
          <div className="mm-card">
            <h1 className="mm-h1">{secaoEmBreve}</h1>
            <p className="mm-sub">
              Esta seção ainda está em construção. Por enquanto, use o Painel e Clientes.
            </p>
          </div>
        ) : tela === "novo-projeto" && ehAdmin ? (
          <NovoProjeto
            user={user}
            projetosBrutos={Object.values(projetosBrutos)}
            onProjetoCriado={irParaProjetoCriado}
          />
        ) : tela === "painel" && ehAdmin ? (
          <PainelSocios projetos={projetos} />
        ) : (
          <Clientes
            projetos={projetos}
            usandoExemplo={usandoExemplo}
            onAvancarEtapa={avancarEtapa}
            projetoSelecionadoId={projetoSelecionadoId}
            modo={modoClientes}
            onRegistrarAtualizacao={registrarAtualizacao}
          />
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ConteudoApp />
    </ErrorBoundary>
  );
}
