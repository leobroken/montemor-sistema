import { useEffect, useRef, useState } from "react";
import { signOut } from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "../config/firebase";

const EMAILS_EMPRESA_AUTORIZADOS = [
  "patricksn@gmail.com",
  "leonuneslorena@gmail.com",
];

const ESTADOS_BR = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA",
  "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN",
  "RS", "RO", "RR", "SC", "SP", "SE", "TO",
];

const styles = {
  layout: {
    minHeight: "100vh",
    display: "flex",
    flexWrap: "wrap",
    background: "#f1f5f9",
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    color: "#0f172a",
  },
  sidebar: {
    width: "260px",
    flexShrink: 0,
    background: "#0f172a",
    color: "#ffffff",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    padding: "22px 16px",
    boxSizing: "border-box",
  },
  brandHeader: {
    fontSize: "12px",
    fontWeight: 700,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "#fbbf24",
    marginBottom: "18px",
    paddingLeft: "6px",
  },
  profileCard: {
    background: "rgba(255, 255, 255, 0.06)",
    border: "1px solid rgba(255, 255, 255, 0.1)",
    borderRadius: "14px",
    padding: "16px 12px",
    textAlign: "center",
    marginBottom: "22px",
  },
  avatarWrapper: {
    position: "relative",
    width: "72px",
    height: "72px",
    margin: "0 auto 10px",
    cursor: "pointer",
  },
  avatarImg: {
    width: "72px",
    height: "72px",
    borderRadius: "50%",
    objectFit: "cover",
    border: "2px solid #fbbf24",
    background: "#1e293b",
  },
  avatarPlaceholder: {
    width: "72px",
    height: "72px",
    borderRadius: "50%",
    background: "#1e293b",
    border: "2px solid #fbbf24",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "24px",
    fontWeight: 700,
    color: "#fbbf24",
  },
  photoHint: {
    display: "inline-block",
    fontSize: "11px",
    color: "#cbd5e1",
    background: "rgba(255, 255, 255, 0.1)",
    padding: "3px 9px",
    borderRadius: "999px",
    marginBottom: "8px",
    cursor: "pointer",
  },
  userName: {
    margin: "4px 0 2px",
    fontSize: "14px",
    fontWeight: 600,
    color: "#ffffff",
    wordBreak: "break-word",
  },
  userEmail: {
    margin: 0,
    fontSize: "11px",
    color: "#94a3b8",
    wordBreak: "break-all",
  },
  navLabel: {
    fontSize: "11px",
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.06em",
    color: "#64748b",
    padding: "0 8px",
    marginBottom: "8px",
  },
  navList: {
    display: "grid",
    gap: "6px",
  },
  navBtn: (ativo) => ({
    width: "100%",
    textAlign: "left",
    padding: "11px 14px",
    borderRadius: "10px",
    border: "none",
    background: ativo ? "#fbbf24" : "transparent",
    color: ativo ? "#0f172a" : "#e2e8f0",
    fontSize: "14px",
    fontWeight: ativo ? 700 : 500,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  }),
  logoutBtn: {
    width: "100%",
    padding: "10px 14px",
    borderRadius: "10px",
    border: "1px solid rgba(255, 255, 255, 0.16)",
    background: "transparent",
    color: "#cbd5e1",
    fontSize: "13px",
    fontWeight: 600,
    cursor: "pointer",
    marginTop: "24px",
  },
  main: {
    flex: 1,
    minWidth: "280px",
    padding: "28px 24px",
    boxSizing: "border-box",
  },
  pageHeaderRow: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "12px",
    marginBottom: "20px",
  },
  pageTitle: {
    margin: 0,
    fontSize: "22px",
    fontWeight: 700,
    color: "#0f172a",
  },
  pageSubtitle: {
    margin: "4px 0 0",
    fontSize: "14px",
    color: "#64748b",
  },
  addClientBtn: {
    padding: "11px 18px",
    borderRadius: "10px",
    border: "none",
    background: "#0f172a",
    color: "#ffffff",
    fontSize: "14px",
    fontWeight: 700,
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    boxShadow: "0 4px 12px rgba(15, 23, 42, 0.15)",
  },
  emptyCard: {
    background: "#ffffff",
    borderRadius: "16px",
    padding: "36px 24px",
    border: "1px dashed #cbd5e1",
    textAlign: "center",
    maxWidth: "680px",
  },
  emptyTitle: {
    margin: "0 0 8px",
    fontSize: "17px",
    fontWeight: 700,
    color: "#0f172a",
  },
  emptyDesc: {
    margin: "0 0 20px",
    fontSize: "14px",
    color: "#64748b",
    lineHeight: 1.5,
  },
  card: {
    background: "#ffffff",
    borderRadius: "16px",
    padding: "24px",
    border: "1px solid #e2e8f0",
    boxShadow: "0 4px 16px rgba(15, 23, 42, 0.05)",
    marginBottom: "20px",
  },
  cardHeaderRow: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "10px",
    marginBottom: "14px",
  },
  cardTitle: {
    margin: 0,
    fontSize: "17px",
    fontWeight: 700,
    color: "#0f172a",
  },
  cardDesc: {
    margin: "4px 0 16px",
    fontSize: "13px",
    color: "#64748b",
  },
  sectionSub: {
    fontSize: "12px",
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.05em",
    color: "#475569",
    margin: "16px 0 10px",
    paddingBottom: "6px",
    borderBottom: "1px solid #e2e8f0",
  },
  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
    gap: "14px",
  },
  fullSpan: {
    gridColumn: "1 / -1",
  },
  label: {
    display: "block",
    fontSize: "12px",
    fontWeight: 600,
    color: "#334155",
    marginBottom: "5px",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px 12px",
    fontSize: "14px",
    borderRadius: "10px",
    border: "1px solid #cbd5e1",
    background: "#f8fafc",
    color: "#0f172a",
  },
  textarea: {
    width: "100%",
    minHeight: "76px",
    boxSizing: "border-box",
    padding: "10px 12px",
    fontSize: "14px",
    borderRadius: "10px",
    border: "1px solid #cbd5e1",
    background: "#f8fafc",
    color: "#0f172a",
    resize: "vertical",
    fontFamily: "inherit",
  },
  actionsRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
    marginTop: "18px",
  },
  primaryBtn: {
    padding: "11px 18px",
    borderRadius: "10px",
    border: "none",
    background: "#0f172a",
    color: "#ffffff",
    fontSize: "14px",
    fontWeight: 600,
    cursor: "pointer",
  },
  secondaryBtn: {
    padding: "11px 16px",
    borderRadius: "10px",
    border: "1px solid #cbd5e1",
    background: "#ffffff",
    color: "#334155",
    fontSize: "14px",
    fontWeight: 600,
    cursor: "pointer",
  },
  msgOk: {
    marginBottom: "16px",
    padding: "11px 14px",
    borderRadius: "10px",
    background: "#ecfdf5",
    border: "1px solid #a7f3d0",
    color: "#065f46",
    fontSize: "13px",
    fontWeight: 600,
  },
  msgErr: {
    marginBottom: "16px",
    padding: "11px 14px",
    borderRadius: "10px",
    background: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#991b1b",
    fontSize: "13px",
    fontWeight: 600,
  },
  searchInput: {
    width: "100%",
    maxWidth: "340px",
    boxSizing: "border-box",
    padding: "9px 12px",
    fontSize: "13px",
    borderRadius: "9px",
    border: "1px solid #cbd5e1",
    background: "#f8fafc",
    color: "#0f172a",
  },
  clientList: {
    display: "grid",
    gap: "12px",
  },
  clientItem: {
    padding: "15px 16px",
    borderRadius: "12px",
    border: "1px solid #e2e8f0",
    background: "#f8fafc",
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "12px",
  },
  clientRightCol: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    gap: "8px",
  },
  clientName: {
    margin: "0 0 4px",
    fontSize: "15px",
    fontWeight: 700,
    color: "#0f172a",
  },
  clientMeta: {
    fontSize: "13px",
    color: "#475569",
    lineHeight: 1.5,
  },
  badgeTipo: {
    fontSize: "11px",
    fontWeight: 700,
    padding: "4px 10px",
    borderRadius: "999px",
    background: "#fef3c7",
    color: "#92400e",
  },
  deleteBtn: {
    padding: "6px 11px",
    borderRadius: "8px",
    border: "1px solid #fecaca",
    background: "#ffffff",
    color: "#b91c1c",
    fontSize: "12px",
    fontWeight: 600,
    cursor: "pointer",
  },
  confirmDeleteBtn: {
    padding: "6px 11px",
    borderRadius: "8px",
    border: "none",
    background: "#dc2626",
    color: "#ffffff",
    fontSize: "12px",
    fontWeight: 700,
    cursor: "pointer",
  },
  cancelSmallBtn: {
    padding: "6px 10px",
    borderRadius: "8px",
    border: "1px solid #cbd5e1",
    background: "#ffffff",
    color: "#475569",
    fontSize: "12px",
    fontWeight: 600,
    cursor: "pointer",
  },
};

const FORM_VAZIO = {
  tipoPessoa: "Pessoa Física",
  nomeCompleto: "",
  cpfCnpj: "",
  rgIe: "",
  dataNascimento: "",
  telefone: "",
  telefoneSecundario: "",
  email: "",
  cep: "",
  logradouro: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  estado: "SP",
  observacoes: "",
};

export default function Dashboard({ user }) {
  const [abaAtiva, setAbaAtiva] = useState("clientes");
  const [fotoCustom, setFotoCustom] = useState(null);
  const fileInputRef = useRef(null);

  const [mostrarFormCliente, setMostrarFormCliente] = useState(false);
  const [form, setForm] = useState(FORM_VAZIO);
  const [salvando, setSalvando] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);
  const [clientes, setClientes] = useState([]);
  const [carregandoClientes, setCarregandoClientes] = useState(false);
  const [busca, setBusca] = useState("");
  const [confirmandoExclusaoId, setConfirmandoExclusaoId] = useState(null);
  const [excluindoId, setExcluindoId] = useState(null);

  const emailAtual = (user?.email || "").toLowerCase().trim();
  const autorizado = EMAILS_EMPRESA_AUTORIZADOS.includes(emailAtual);

  useEffect(() => {
    if (user && !autorizado) {
      signOut(auth);
    }
  }, [user, autorizado]);

  useEffect(() => {
    if (emailAtual) {
      const salva = localStorage.getItem(`montemor_foto_${emailAtual}`);
      if (salva) setFotoCustom(salva);
    }
  }, [emailAtual]);

  async function carregarClientes() {
    setCarregandoClientes(true);
    try {
      const q = query(collection(db, "clientes"), orderBy("criadoEm", "desc"));
      const snap = await getDocs(q);
      setClientes(
        snap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }))
      );
    } catch (err) {
      setStatusMsg({
        ok: false,
        texto: "Não foi possível carregar os clientes: " + err.message,
      });
    } finally {
      setCarregandoClientes(false);
    }
  }

  useEffect(() => {
    if (autorizado) {
      carregarClientes();
    }
  }, [autorizado]);

  if (!autorizado) {
    return null;
  }

  function handleTrocarFoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const resultado = String(reader.result || "");
      setFotoCustom(resultado);
      try {
        localStorage.setItem(`montemor_foto_${emailAtual}`, resultado);
      } catch {
        // Mantém na sessão atual se exceder o limite do navegador
      }
    };
    reader.readAsDataURL(file);
  }

  function atualizarCampo(campo, valor) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  }

  async function handleSalvarCliente(e) {
    e.preventDefault();
    if (!form.nomeCompleto.trim()) return;

    setSalvando(true);
    setStatusMsg(null);

    try {
      await addDoc(collection(db, "clientes"), {
        tipoPessoa: form.tipoPessoa,
        nomeCompleto: form.nomeCompleto.trim(),
        cpfCnpj: form.cpfCnpj.trim(),
        rgIe: form.rgIe.trim(),
        dataNascimento: form.dataNascimento,
        telefone: form.telefone.trim(),
        telefoneSecundario: form.telefoneSecundario.trim(),
        email: form.email.trim(),
        cep: form.cep.trim(),
        logradouro: form.logradouro.trim(),
        numero: form.numero.trim(),
        complemento: form.complemento.trim(),
        bairro: form.bairro.trim(),
        cidade: form.cidade.trim(),
        estado: form.estado,
        observacoes: form.observacoes.trim(),
        cadastradoPor: emailAtual,
        criadoEm: serverTimestamp(),
      });

      setForm(FORM_VAZIO);
      setMostrarFormCliente(false);
      setStatusMsg({
        ok: true,
        texto: "Cliente cadastrado com sucesso!",
      });
      await carregarClientes();
    } catch (err) {
      setStatusMsg({
        ok: false,
        texto: "Erro ao salvar cliente: " + err.message,
      });
    } finally {
      setSalvando(false);
    }
  }

  async function handleExcluirCliente(clienteId) {
    setExcluindoId(clienteId);
    setStatusMsg(null);
    try {
      await deleteDoc(doc(db, "clientes", clienteId));
      setClientes((prev) => prev.filter((c) => c.id !== clienteId));
      setConfirmandoExclusaoId(null);
      setStatusMsg({
        ok: true,
        texto: "Cliente excluído com sucesso.",
      });
    } catch (err) {
      setStatusMsg({
        ok: false,
        texto: "Erro ao excluir cliente: " + err.message,
      });
    } finally {
      setExcluindoId(null);
    }
  }

  const clientesFiltrados = clientes.filter((c) => {
    const termo = busca.toLowerCase().trim();
    if (!termo) return true;
    return (
      (c.nomeCompleto || "").toLowerCase().includes(termo) ||
      (c.telefone || "").toLowerCase().includes(termo) ||
      (c.cpfCnpj || "").toLowerCase().includes(termo) ||
      (c.cidade || "").toLowerCase().includes(termo)
    );
  });

  const avatarUrl = fotoCustom || user.photoURL;
  const inicial = (user.displayName || emailAtual || "M")[0].toUpperCase();

  return (
    <div style={styles.layout}>
      <aside style={styles.sidebar}>
        <div>
          <div style={styles.brandHeader}>Montemor Planejados</div>

          <div style={styles.profileCard}>
            <div
              style={styles.avatarWrapper}
              onClick={() => fileInputRef.current?.click()}
              title="Clique para alterar a foto"
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt="Foto do perfil" style={styles.avatarImg} />
              ) : (
                <div style={styles.avatarPlaceholder}>{inicial}</div>
              )}
            </div>

            <span
              style={styles.photoHint}
              onClick={() => fileInputRef.current?.click()}
            >
              Alterar foto
            </span>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleTrocarFoto}
              style={{ display: "none" }}
            />

            <p style={styles.userName}>{user.displayName || "Equipe Montemor"}</p>
            <p style={styles.userEmail}>{emailAtual}</p>
          </div>

          <div style={styles.navLabel}>Menu Principal</div>
          <nav style={styles.navList}>
            <button
              type="button"
              onClick={() => setAbaAtiva("projetos")}
              style={styles.navBtn(abaAtiva === "projetos")}
            >
              <span>Projetos</span>
            </button>

            <button
              type="button"
              onClick={() => setAbaAtiva("clientes")}
              style={styles.navBtn(abaAtiva === "clientes")}
            >
              <span>Clientes</span>
            </button>
          </nav>
        </div>

        <button
          type="button"
          onClick={() => signOut(auth)}
          style={styles.logoutBtn}
        >
          Sair da conta
        </button>
      </aside>

      <main style={styles.main}>
        {abaAtiva === "projetos" && (
          <>
            <div style={styles.pageHeaderRow}>
              <div>
                <h1 style={styles.pageTitle}>Projetos</h1>
                <p style={styles.pageSubtitle}>
                  Gerenciamento dos projetos planejados da Montemor
                </p>
              </div>
            </div>

            <div style={styles.emptyCard}>
              <h2 style={styles.emptyTitle}>Base de Projetos pronta</h2>
              <p style={{ ...styles.emptyDesc, marginBottom: 0 }}>
                Aqui vamos montar os campos e etapas exatas que vocês definirem
                para cada projeto.
              </p>
            </div>
          </>
        )}

        {abaAtiva === "clientes" && (
          <>
            <div style={styles.pageHeaderRow}>
              <div>
                <h1 style={styles.pageTitle}>Clientes</h1>
                <p style={styles.pageSubtitle}>
                  Cadastro e histórico de clientes da empresa
                </p>
              </div>

              {!mostrarFormCliente && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusMsg(null);
                    setMostrarFormCliente(true);
                  }}
                  style={styles.addClientBtn}
                >
                  + Criar novo cliente
                </button>
              )}
            </div>

            {statusMsg && (
              <div style={statusMsg.ok ? styles.msgOk : styles.msgErr}>
                {statusMsg.texto}
              </div>
            )}

            {mostrarFormCliente && (
              <section style={styles.card}>
                <div style={styles.cardHeaderRow}>
                  <h2 style={styles.cardTitle}>Novo Cliente</h2>
                  <button
                    type="button"
                    onClick={() => setMostrarFormCliente(false)}
                    style={styles.secondaryBtn}
                  >
                    Fechar
                  </button>
                </div>
                <p style={styles.cardDesc}>
                  Preencha todas as formalidades cadastrais do cliente abaixo.
                </p>

                <form onSubmit={handleSalvarCliente}>
                  <div style={styles.sectionSub}>Dados Pessoais / Empresariais</div>
                  <div style={styles.formGrid}>
                    <div>
                      <label style={styles.label}>Tipo de cadastro</label>
                      <select
                        value={form.tipoPessoa}
                        onChange={(e) => atualizarCampo("tipoPessoa", e.target.value)}
                        style={styles.input}
                      >
                        <option value="Pessoa Física">Pessoa Física</option>
                        <option value="Pessoa Jurídica">Pessoa Jurídica</option>
                      </select>
                    </div>

                    <div>
                      <label style={styles.label}>
                        {form.tipoPessoa === "Pessoa Jurídica"
                          ? "Razão social / Nome fantasia *"
                          : "Nome completo *"}
                      </label>
                      <input
                        type="text"
                        required
                        placeholder={
                          form.tipoPessoa === "Pessoa Jurídica"
                            ? "Ex.: Construtora Horizonte Ltda"
                            : "Ex.: João da Silva"
                        }
                        value={form.nomeCompleto}
                        onChange={(e) => atualizarCampo("nomeCompleto", e.target.value)}
                        style={styles.input}
                      />
                    </div>

                    <div>
                      <label style={styles.label}>
                        {form.tipoPessoa === "Pessoa Jurídica" ? "CNPJ" : "CPF"}
                      </label>
                      <input
                        type="text"
                        placeholder={
                          form.tipoPessoa === "Pessoa Jurídica"
                            ? "00.000.000/0001-00"
                            : "000.000.000-00"
                        }
                        value={form.cpfCnpj}
                        onChange={(e) => atualizarCampo("cpfCnpj", e.target.value)}
                        style={styles.input}
                      />
                    </div>

                    <div>
                      <label style={styles.label}>
                        {form.tipoPessoa === "Pessoa Jurídica"
                          ? "Inscrição Estadual"
                          : "RG"}
                      </label>
                      <input
                        type="text"
                        placeholder={
                          form.tipoPessoa === "Pessoa Jurídica"
                            ? "Isento ou número"
                            : "00.000.000-0"
                        }
                        value={form.rgIe}
                        onChange={(e) => atualizarCampo("rgIe", e.target.value)}
                        style={styles.input}
                      />
                    </div>

                    {form.tipoPessoa === "Pessoa Física" && (
                      <div>
                        <label style={styles.label}>Data de nascimento</label>
                        <input
                          type="date"
                          value={form.dataNascimento}
                          onChange={(e) =>
                            atualizarCampo("dataNascimento", e.target.value)
                          }
                          style={styles.input}
                        />
                      </div>
                    )}

                    <div>
                      <label style={styles.label}>Telefone / WhatsApp principal</label>
                      <input
                        type="tel"
                        placeholder="(12) 99999-9999"
                        value={form.telefone}
                        onChange={(e) => atualizarCampo("telefone", e.target.value)}
                        style={styles.input}
                      />
                    </div>

                    <div>
                      <label style={styles.label}>Telefone secundário / Recado</label>
                      <input
                        type="tel"
                        placeholder="(12) 3333-3333"
                        value={form.telefoneSecundario}
                        onChange={(e) =>
                          atualizarCampo("telefoneSecundario", e.target.value)
                        }
                        style={styles.input}
                      />
                    </div>

                    <div>
                      <label style={styles.label}>E-mail</label>
                      <input
                        type="email"
                        placeholder="cliente@email.com"
                        value={form.email}
                        onChange={(e) => atualizarCampo("email", e.target.value)}
                        style={styles.input}
                      />
                    </div>
                  </div>

                  <div style={styles.sectionSub}>Endereço Completo</div>
                  <div style={styles.formGrid}>
                    <div>
                      <label style={styles.label}>CEP</label>
                      <input
                        type="text"
                        placeholder="00000-000"
                        value={form.cep}
                        onChange={(e) => atualizarCampo("cep", e.target.value)}
                        style={styles.input}
                      />
                    </div>

                    <div style={{ gridColumn: "span 2" }}>
                      <label style={styles.label}>Rua / Avenida / Logradouro</label>
                      <input
                        type="text"
                        placeholder="Ex.: Rua das Flores"
                        value={form.logradouro}
                        onChange={(e) => atualizarCampo("logradouro", e.target.value)}
                        style={styles.input}
                      />
                    </div>

                    <div>
                      <label style={styles.label}>Número</label>
                      <input
                        type="text"
                        placeholder="Ex.: 120"
                        value={form.numero}
                        onChange={(e) => atualizarCampo("numero", e.target.value)}
                        style={styles.input}
                      />
                    </div>

                    <div>
                      <label style={styles.label}>Complemento</label>
                      <input
                        type="text"
                        placeholder="Ex.: Apto 42, Bloco B"
                        value={form.complemento}
                        onChange={(e) => atualizarCampo("complemento", e.target.value)}
                        style={styles.input}
                      />
                    </div>

                    <div>
                      <label style={styles.label}>Bairro</label>
                      <input
                        type="text"
                        placeholder="Ex.: Centro"
                        value={form.bairro}
                        onChange={(e) => atualizarCampo("bairro", e.target.value)}
                        style={styles.input}
                      />
                    </div>

                    <div>
                      <label style={styles.label}>Cidade</label>
                      <input
                        type="text"
                        placeholder="Ex.: Lorena"
                        value={form.cidade}
                        onChange={(e) => atualizarCampo("cidade", e.target.value)}
                        style={styles.input}
                      />
                    </div>

                    <div>
                      <label style={styles.label}>Estado (UF)</label>
                      <select
                        value={form.estado}
                        onChange={(e) => atualizarCampo("estado", e.target.value)}
                        style={styles.input}
                      >
                        {ESTADOS_BR.map((uf) => (
                          <option key={uf} value={uf}>
                            {uf}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div style={styles.fullSpan}>
                      <label style={styles.label}>Observações cadastrais</label>
                      <textarea
                        placeholder="Referências, horário preferencial de contato, informações adicionais..."
                        value={form.observacoes}
                        onChange={(e) => atualizarCampo("observacoes", e.target.value)}
                        style={styles.textarea}
                      />
                    </div>
                  </div>

                  <div style={styles.actionsRow}>
                    <button
                      type="submit"
                      disabled={salvando}
                      style={styles.primaryBtn}
                    >
                      {salvando ? "Salvando cliente..." : "Salvar cliente"}
                    </button>

                    <button
                      type="button"
                      disabled={salvando}
                      onClick={() => setMostrarFormCliente(false)}
                      style={styles.secondaryBtn}
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              </section>
            )}

            {!carregandoClientes && clientes.length === 0 && !mostrarFormCliente && (
              <div style={styles.emptyCard}>
                <h2 style={styles.emptyTitle}>Nenhum cliente cadastrado ainda</h2>
                <p style={styles.emptyDesc}>
                  Clique no botão abaixo para cadastrar o primeiro cliente da Montemor Planejados.
                </p>
                <button
                  type="button"
                  onClick={() => setMostrarFormCliente(true)}
                  style={styles.addClientBtn}
                >
                  + Criar novo cliente
                </button>
              </div>
            )}

            {(carregandoClientes || clientes.length > 0) && (
              <section style={styles.card}>
                <div style={styles.cardHeaderRow}>
                  <h2 style={styles.cardTitle}>
                    Lista de Clientes ({clientes.length})
                  </h2>

                  {clientes.length > 0 && (
                    <input
                      type="text"
                      placeholder="Buscar por nome, telefone, CPF ou cidade..."
                      value={busca}
                      onChange={(e) => setBusca(e.target.value)}
                      style={styles.searchInput}
                    />
                  )}
                </div>

                {carregandoClientes ? (
                  <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>
                    Carregando clientes...
                  </p>
                ) : clientesFiltrados.length === 0 ? (
                  <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>
                    Nenhum cliente encontrado para &ldquo;{busca}&rdquo;.
                  </p>
                ) : (
                  <div style={styles.clientList}>
                    {clientesFiltrados.map((cli) => {
                      const pedindoConfirmacao = confirmandoExclusaoId === cli.id;
                      const estaExcluindo = excluindoId === cli.id;

                      return (
                        <div key={cli.id} style={styles.clientItem}>
                          <div>
                            <h3 style={styles.clientName}>{cli.nomeCompleto}</h3>
                            <div style={styles.clientMeta}>
                              {[
                                cli.telefone && `Tel: ${cli.telefone}`,
                                cli.email && `E-mail: ${cli.email}`,
                                cli.cpfCnpj && `Doc: ${cli.cpfCnpj}`,
                              ]
                                .filter(Boolean)
                                .join(" • ")}
                            </div>
                            {(cli.logradouro || cli.cidade || cli.estado) && (
                              <div style={styles.clientMeta}>
                                {[
                                  cli.logradouro &&
                                    `${cli.logradouro}${cli.numero ? `, ${cli.numero}` : ""}`,
                                  cli.complemento,
                                  cli.bairro,
                                  [cli.cidade, cli.estado].filter(Boolean).join(" - "),
                                  cli.cep && `CEP ${cli.cep}`,
                                ]
                                  .filter(Boolean)
                                  .join(" • ")}
                              </div>
                            )}
                            {cli.observacoes && (
                              <div
                                style={{
                                  ...styles.clientMeta,
                                  marginTop: "4px",
                                  fontStyle: "italic",
                                }}
                              >
                                {cli.observacoes}
                              </div>
                            )}
                          </div>

                          <div style={styles.clientRightCol}>
                            <span style={styles.badgeTipo}>
                              {cli.tipoPessoa || "Pessoa Física"}
                            </span>

                            {!pedindoConfirmacao ? (
                              <button
                                type="button"
                                disabled={estaExcluindo}
                                onClick={() => setConfirmandoExclusaoId(cli.id)}
                                style={styles.deleteBtn}
                              >
                                Excluir
                              </button>
                            ) : (
                              <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                                <button
                                  type="button"
                                  disabled={estaExcluindo}
                                  onClick={() => handleExcluirCliente(cli.id)}
                                  style={styles.confirmDeleteBtn}
                                >
                                  {estaExcluindo ? "Excluindo..." : "Confirmar"}
                                </button>
                                <button
                                  type="button"
                                  disabled={estaExcluindo}
                                  onClick={() => setConfirmandoExclusaoId(null)}
                                  style={styles.cancelSmallBtn}
                                >
                                  Cancelar
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
