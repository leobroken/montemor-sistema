import { Component, useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "./config/firebase.js";
import Login from "./pages/Login.jsx";
import PainelSocios from "./pages/PainelSocios.jsx";
import Clientes from "./pages/Clientes.jsx";
import NovoProjeto from "./pages/NovoProjeto.jsx";
import { listarProjetos, moverEtapa } from "./services/montemorService.js";
import { PROJETOS_EXEMPLO } from "./data/dadosExemplo";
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
    residencia: p.nome || p.clienteNome || "Projeto sem nome",
    clienteNome: p.clienteNome || "",
    origem: p.origem || "—",
    etapa: Number(p.etapaAtual) || 1,
    arquiteto: p.arquiteto || "—",
    rt: p.rt || "—",
    responsavel:
      (p.responsaveis || []).map((r) => `${r.nome} (${r.papel})`).join(", ") || "—",
    valorOrcamento: p.valorOrcamento ?? null,
    tituloProjeto: p.nome || "Interiores",
    dataEntradaEtapa: p.dataEntradaEtapa || "",
    prazoEntrega: p.prazoEntrega || "",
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

const ITENS_MENU = [
  { id: "painel", nome: "Painel" },
  { id: "clientes", nome: "Clientes" },
  { id: "novo-projeto", nome: "Novo projeto" },
];

const ITENS_EM_BREVE = ["Funil comercial", "Produção e montagem", "Assistência técnica"];

function ConteudoApp() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [tela, setTela] = useState("painel");
  const [secaoEmBreve, setSecaoEmBreve] = useState("");
  const [projetos, setProjetos] = useState([]);
  const [projetosBrutos, setProjetosBrutos] = useState({});
  const [projetoSelecionadoId, setProjetoSelecionadoId] = useState(null);
  const [usandoExemplo, setUsandoExemplo] = useState(true);
  const [carregandoProjetos, setCarregandoProjetos] = useState(false);

  useEffect(() => {
    try {
      const unsubscribe = onAuthStateChanged(
        auth,
        (currentUser) => {
          setUser(currentUser);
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

  async function carregarProjetos() {
    setCarregandoProjetos(true);
    try {
      const reais = await listarProjetos();
      if (reais.length > 0) {
        const brutos = {};
        reais.forEach((p) => {
          brutos[p.id] = p;
        });
        setProjetosBrutos(brutos);
        setProjetos(reais.map(normalizarProjeto));
        setUsandoExemplo(false);
      } else {
        setProjetosBrutos({});
        setProjetos(PROJETOS_EXEMPLO);
        setUsandoExemplo(true);
      }
    } catch {
      // Sem acesso ao Firestore ou coleção vazia: mostra os dados fictícios.
      setProjetosBrutos({});
      setProjetos(PROJETOS_EXEMPLO);
      setUsandoExemplo(true);
    } finally {
      setCarregandoProjetos(false);
    }
  }

  useEffect(() => {
    if (user) carregarProjetos();
  }, [user]);

  // Depois de criar um projeto, recarrega a lista e abre o detalhe dele
  // na tela Clientes.
  async function irParaProjetoCriado(id) {
    setProjetoSelecionadoId(id);
    await carregarProjetos();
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
    await carregarProjetos();
  }

  if (authError) {
    return (
      <div style={{ padding: 24, fontFamily: "sans-serif", color: "#991b1b" }}>
        <h3>Erro na autenticação / Firebase</h3>
        <pre style={{ whiteSpace: "pre-wrap" }}>{authError}</pre>
      </div>
    );
  }

  if (loading) {
    return <div style={{ padding: 24, fontFamily: "sans-serif" }}>Carregando...</div>;
  }

  if (!user) {
    return <Login />;
  }

  function irPara(idTela) {
    setTela(idTela);
    setSecaoEmBreve("");
  }

  const nomeUsuario = user.displayName || user.email || "";
  const inicialUsuario = nomeUsuario.trim().charAt(0).toUpperCase() || "?";

  return (
    <div className="mm-layout">
      <aside className="mm-sidebar">
        <div className="mm-brand">MONTEMOR</div>
        <div className="mm-brand-sub">Mobiliário Sob Medida · Gestão</div>
        <div className="mm-usuario">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt=""
              className="mm-avatar"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="mm-avatar mm-avatar-inicial" aria-hidden="true">
              {inicialUsuario}
            </span>
          )}
          <div className="mm-usuario-dados">
            <span className="mm-usuario-nome">{nomeUsuario}</span>
            {user.displayName && user.email && (
              <span className="mm-usuario-email">{user.email}</span>
            )}
          </div>
        </div>
        {ITENS_MENU.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`mm-nav-btn${tela === item.id && !secaoEmBreve ? " ativo" : ""}`}
            onClick={() => irPara(item.id)}
          >
            {item.nome}
          </button>
        ))}
        {ITENS_EM_BREVE.map((nome) => (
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
          <button
            type="button"
            className="mm-nav-btn"
            style={{ padding: "6px 0" }}
            onClick={() => signOut(auth)}
          >
            Sair
          </button>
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
        ) : tela === "novo-projeto" ? (
          <NovoProjeto
            user={user}
            projetosBrutos={Object.values(projetosBrutos)}
            onProjetoCriado={irParaProjetoCriado}
          />
        ) : tela === "painel" ? (
          <PainelSocios projetos={projetos} />
        ) : (
          <Clientes
            projetos={projetos}
            usandoExemplo={usandoExemplo}
            onAvancarEtapa={avancarEtapa}
            projetoSelecionadoId={projetoSelecionadoId}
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
