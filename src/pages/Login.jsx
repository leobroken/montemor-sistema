import { useState } from "react";
import { signInWithPopup, signOut } from "firebase/auth";
import { auth, googleProvider } from "../config/firebase";

const EMAILS_EMPRESA_AUTORIZADOS = [
  "patricksn@gmail.com",
  "leonuneslorena@gmail.com",
];

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "24px 16px",
    background: "linear-gradient(135deg, #090d16 0%, #111827 55%, #1e293b 100%)",
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    color: "#0f172a",
  },
  wrapper: {
    width: "100%",
    maxWidth: "820px",
  },
  header: {
    textAlign: "center",
    marginBottom: "28px",
    color: "#ffffff",
  },
  brandBadge: {
    display: "inline-block",
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "#fbbf24",
    background: "rgba(251, 191, 36, 0.14)",
    border: "1px solid rgba(251, 191, 36, 0.3)",
    padding: "5px 12px",
    borderRadius: "999px",
    marginBottom: "10px",
  },
  mainTitle: {
    margin: 0,
    fontSize: "26px",
    fontWeight: 700,
    letterSpacing: "-0.02em",
  },
  mainSubtitle: {
    margin: "6px 0 0",
    fontSize: "14px",
    color: "#94a3b8",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
    gap: "20px",
  },
  cardEmpresa: {
    background: "#ffffff",
    borderRadius: "16px",
    padding: "28px 24px",
    boxShadow: "0 20px 45px rgba(0, 0, 0, 0.35)",
    border: "1px solid #e2e8f0",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
  },
  cardCliente: {
    background: "rgba(255, 255, 255, 0.05)",
    borderRadius: "16px",
    padding: "28px 24px",
    border: "1px solid rgba(255, 255, 255, 0.12)",
    color: "#e2e8f0",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
  },
  tagAtivo: {
    display: "inline-block",
    alignSelf: "flex-start",
    fontSize: "11px",
    fontWeight: 700,
    padding: "4px 10px",
    borderRadius: "999px",
    background: "#dcfce7",
    color: "#166534",
    marginBottom: "12px",
  },
  tagBreve: {
    display: "inline-block",
    alignSelf: "flex-start",
    fontSize: "11px",
    fontWeight: 700,
    padding: "4px 10px",
    borderRadius: "999px",
    background: "rgba(148, 163, 184, 0.2)",
    color: "#cbd5e1",
    marginBottom: "12px",
  },
  cardTitle: {
    margin: "0 0 8px",
    fontSize: "20px",
    fontWeight: 700,
  },
  cardDesc: {
    margin: "0 0 22px",
    fontSize: "14px",
    lineHeight: 1.5,
    color: "#64748b",
  },
  cardDescCliente: {
    margin: "0 0 22px",
    fontSize: "14px",
    lineHeight: 1.5,
    color: "#94a3b8",
  },
  googleBtn: {
    width: "100%",
    padding: "13px 16px",
    fontSize: "14px",
    fontWeight: 600,
    color: "#ffffff",
    background: "#0f172a",
    border: "none",
    borderRadius: "10px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "10px",
  },
  disabledBtn: {
    width: "100%",
    padding: "13px 16px",
    fontSize: "14px",
    fontWeight: 600,
    color: "#94a3b8",
    background: "rgba(255, 255, 255, 0.08)",
    border: "1px solid rgba(255, 255, 255, 0.14)",
    borderRadius: "10px",
    cursor: "not-allowed",
  },
  errorBox: {
    marginTop: "14px",
    padding: "10px 12px",
    borderRadius: "10px",
    background: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#b91c1c",
    fontSize: "13px",
    lineHeight: 1.4,
  },
};

export default function Login() {
  const [erro, setErro] = useState("");
  const [entrando, setEntrando] = useState(false);

  async function handleLoginEmpresa() {
    setErro("");
    setEntrando(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const emailLogado = (result.user?.email || "").toLowerCase().trim();

      if (!EMAILS_EMPRESA_AUTORIZADOS.includes(emailLogado)) {
        await signOut(auth);
        setErro(
          `Acesso negado para ${emailLogado}. Apenas contas autorizadas da Montemor Planejados podem entrar.`
        );
      }
    } catch (err) {
      setErro(err.message);
    } finally {
      setEntrando(false);
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.wrapper}>
        <div style={styles.header}>
          <span style={styles.brandBadge}>Montemor Planejados</span>
          <h1 style={styles.mainTitle}>Portal de Acesso</h1>
          <p style={styles.mainSubtitle}>
            Selecione o perfil de entrada para continuar
          </p>
        </div>

        <div style={styles.grid}>
          {/* CARTÃO 1: ACESSO EMPRESA */}
          <div style={styles.cardEmpresa}>
            <div>
              <span style={styles.tagAtivo}>Acesso Restrito • Equipe</span>
              <h2 style={styles.cardTitle}>Sou da Empresa</h2>
              <p style={styles.cardDesc}>
                Acesso administrativo para gestão de projetos, clientes e
                acompanhamento interno da marcenaria.
              </p>
            </div>

            <div>
              <button
                type="button"
                onClick={handleLoginEmpresa}
                disabled={entrando}
                style={styles.googleBtn}
              >
                {entrando ? "Verificando permissão..." : "Entrar com Google"}
              </button>

              {erro && <div style={styles.errorBox}>{erro}</div>}
            </div>
          </div>

          {/* CARTÃO 2: ACESSO CLIENTE (BLOQUEADO POR ENQUANTO) */}
          <div style={styles.cardCliente}>
            <div>
              <span style={styles.tagBreve}>Em breve</span>
              <h2 style={{ ...styles.cardTitle, color: "#ffffff" }}>
                Sou Cliente
              </h2>
              <p style={styles.cardDescCliente}>
                Área exclusiva para acompanhar o andamento do seu projeto
                planejado, medições e entregas.
              </p>
            </div>

            <button type="button" disabled style={styles.disabledBtn}>
              Acesso indisponível no momento
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
