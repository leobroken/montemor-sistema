import { useEffect, useRef, useState } from "react";
import { signOut } from "firebase/auth";
import { auth } from "../config/firebase";

const EMAILS_EMPRESA_AUTORIZADOS = [
  "patricksn@gmail.com",
  "leonuneslorena@gmail.com",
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
  pageHeader: {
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
  emptyCard: {
    background: "#ffffff",
    borderRadius: "16px",
    padding: "32px 24px",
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
    margin: 0,
    fontSize: "14px",
    color: "#64748b",
    lineHeight: 1.5,
  },
};

export default function Dashboard({ user }) {
  const [abaAtiva, setAbaAtiva] = useState("projetos");
  const [fotoCustom, setFotoCustom] = useState(null);
  const fileInputRef = useRef(null);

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
        // Caso a imagem seja muito grande para o localStorage, mantém apenas na sessão
      }
    };
    reader.readAsDataURL(file);
  }

  const avatarUrl = fotoCustom || user.photoURL;
  const inicial = (user.displayName || emailAtual || "M")[0].toUpperCase();

  return (
    <div style={styles.layout}>
      {/* BARRA VERTICAL À ESQUERDA */}
      <aside style={styles.sidebar}>
        <div>
          <div style={styles.brandHeader}>Montemor Planejados</div>

          {/* BLOCO DE PERFIL / LOGIN ACIMA */}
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

          {/* MENU ABAIXO DO PERFIL */}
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

      {/* ÁREA PRINCIPAL À DIREITA */}
      <main style={styles.main}>
        {abaAtiva === "projetos" && (
          <>
            <div style={styles.pageHeader}>
              <h1 style={styles.pageTitle}>Projetos</h1>
              <p style={styles.pageSubtitle}>
                Gerenciamento dos projetos planejados da Montemor
              </p>
            </div>

            <div style={styles.emptyCard}>
              <h2 style={styles.emptyTitle}>Base de Projetos pronta</h2>
              <p style={styles.emptyDesc}>
                Aqui vamos montar os campos e etapas exatas que vocês definirem
                para cada projeto.
              </p>
            </div>
          </>
        )}

        {abaAtiva === "clientes" && (
          <>
            <div style={styles.pageHeader}>
              <h1 style={styles.pageTitle}>Clientes</h1>
              <p style={styles.pageSubtitle}>
                Cadastro e histórico de clientes da empresa
              </p>
            </div>

            <div style={styles.emptyCard}>
              <h2 style={styles.emptyTitle}>Base de Clientes pronta</h2>
              <p style={styles.emptyDesc}>
                Aqui vamos adicionar os dados de cadastro de clientes conforme o
                modelo de atendimento de vocês.
              </p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
