import { useState } from "react";
import { signOut } from "firebase/auth";
import { auth } from "../config/firebase";
import { rodarSeedInicial } from "../services/seedService";
import { ETAPAS_INICIAIS, TABELAS_APOIO_INICIAIS } from "../config/seedData";

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f1f5f9",
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    color: "#0f172a",
    paddingBottom: "40px",
  },
  topbar: {
    background: "#0f172a",
    color: "#ffffff",
    padding: "16px 24px",
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "12px",
  },
  brand: {
    fontSize: "17px",
    fontWeight: 700,
    margin: 0,
  },
  userRow: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    fontSize: "13px",
    color: "#cbd5e1",
  },
  logoutBtn: {
    padding: "7px 12px",
    borderRadius: "8px",
    border: "1px solid #475569",
    background: "transparent",
    color: "#ffffff",
    fontSize: "12px",
    fontWeight: 600,
    cursor: "pointer",
  },
  container: {
    maxWidth: "880px",
    margin: "24px auto 0",
    padding: "0 18px",
    display: "grid",
    gap: "18px",
  },
  card: {
    background: "#ffffff",
    borderRadius: "14px",
    padding: "20px",
    boxShadow: "0 4px 16px rgba(15, 23, 42, 0.06)",
    border: "1px solid #e2e8f0",
  },
  seedBtn: {
    padding: "11px 16px",
    borderRadius: "10px",
    border: "none",
    background: "#d97706",
    color: "#ffffff",
    fontWeight: 600,
    fontSize: "14px",
    cursor: "pointer",
  },
  tabs: {
    display: "flex",
    gap: "8px",
    flexWrap: "wrap",
    marginBottom: "14px",
  },
  tabBtn: (active) => ({
    padding: "8px 14px",
    borderRadius: "8px",
    border: active ? "1px solid #0f172a" : "1px solid #cbd5e1",
    background: active ? "#0f172a" : "#f8fafc",
    color: active ? "#ffffff" : "#334155",
    fontSize: "13px",
    fontWeight: 600,
    cursor: "pointer",
  }),
  list: {
    display: "grid",
    gap: "8px",
  },
  itemRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "10px 12px",
    borderRadius: "8px",
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    fontSize: "13px",
    gap: "12px",
  },
  pill: {
    fontSize: "11px",
    fontWeight: 600,
    padding: "3px 8px",
    borderRadius: "999px",
    background: "#e2e8f0",
    color: "#334155",
    whiteSpace: "nowrap",
  },
  msgOk: {
    marginTop: "12px",
    padding: "10px 12px",
    borderRadius: "8px",
    background: "#ecfdf5",
    color: "#065f46",
    border: "1px solid #a7f3d0",
    fontSize: "13px",
  },
  msgErr: {
    marginTop: "12px",
    padding: "10px 12px",
    borderRadius: "8px",
    background: "#fef2f2",
    color: "#991b1b",
    border: "1px solid #fecaca",
    fontSize: "13px",
  },
};

export default function Dashboard({ user }) {
  const [seeding, setSeeding] = useState(false);
  const [status, setStatus] = useState(null);
  const [aba, setAba] = useState("etapas");

  async function handleSeed() {
    setSeeding(true);
    setStatus(null);
    try {
      await rodarSeedInicial();
      setStatus({
        ok: true,
        texto: "Etapas e tabelas de apoio gravadas no Firestore com sucesso.",
      });
    } catch (err) {
      setStatus({
        ok: false,
        texto: "Erro ao gravar: " + err.message,
      });
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div style={styles.page}>
      <header style={styles.topbar}>
        <h1 style={styles.brand}>Montemor Planejados</h1>
        <div style={styles.userRow}>
          <span>{user.email}</span>
          <button type="button" onClick={() => signOut(auth)} style={styles.logoutBtn}>
            Sair
          </button>
        </div>
      </header>

      <main style={styles.container}>
        <section style={styles.card}>
          <h2 style={{ margin: "0 0 6px", fontSize: "18px" }}>
            Inicialização da Base no Firestore
          </h2>
          <p style={{ margin: "0 0 14px", fontSize: "14px", color: "#64748b" }}>
            Envie as {ETAPAS_INICIAIS.length} etapas do funil/execução e as tabelas de apoio
            iniciais para o banco.
          </p>

          <button type="button" onClick={handleSeed} disabled={seeding} style={styles.seedBtn}>
            {seeding ? "Gravando no Firestore..." : "Popular Etapas e Tabelas no Firestore"}
          </button>

          {status && (
            <div style={status.ok ? styles.msgOk : styles.msgErr}>{status.texto}</div>
          )}
        </section>

        <section style={styles.card}>
          <div style={styles.tabs}>
            <button
              type="button"
              onClick={() => setAba("etapas")}
              style={styles.tabBtn(aba === "etapas")}
            >
              Etapas ({ETAPAS_INICIAIS.length})
            </button>
            <button
              type="button"
              onClick={() => setAba("ambientes")}
              style={styles.tabBtn(aba === "ambientes")}
            >
              Ambientes ({TABELAS_APOIO_INICIAIS.siglasAmbientes.length})
            </button>
            <button
              type="button"
              onClick={() => setAba("arquivos")}
              style={styles.tabBtn(aba === "arquivos")}
            >
              Tipos de Arquivo ({TABELAS_APOIO_INICIAIS.tiposArquivo.length})
            </button>
          </div>

          {aba === "etapas" && (
            <div style={styles.list}>
              {ETAPAS_INICIAIS.map((etapa) => (
                <div key={etapa.id} style={styles.itemRow}>
                  <div>
                    <strong>{etapa.nome}</strong>
                    <div style={{ fontSize: "12px", color: "#64748b" }}>
                      {etapa.departamento}
                    </div>
                  </div>
                  <span style={styles.pill}>
                    {etapa.tempoMaximoDias ? `${etapa.tempoMaximoDias}d` : "Livre"}
                  </span>
                </div>
              ))}
            </div>
          )}

          {aba === "ambientes" && (
            <div style={styles.list}>
              {TABELAS_APOIO_INICIAIS.siglasAmbientes.map((item) => (
                <div key={item.sigla} style={styles.itemRow}>
                  <strong>{item.nome}</strong>
                  <span style={styles.pill}>{item.sigla}</span>
                </div>
              ))}
            </div>
          )}

          {aba === "arquivos" && (
            <div style={styles.list}>
              {TABELAS_APOIO_INICIAIS.tiposArquivo.map((arq) => (
                <div key={arq.nome} style={styles.itemRow}>
                  <strong>{arq.nome}</strong>
                  <span style={styles.pill}>
                    {arq.obrigatorioMedicao ? "Obrigatório medição" : "Opcional"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
