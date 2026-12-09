import { useState } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
} from "firebase/auth";
import { auth, googleProvider } from "../config/firebase";

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px",
    background: "linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #334155 100%)",
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  },
  card: {
    width: "100%",
    maxWidth: "410px",
    background: "#ffffff",
    borderRadius: "16px",
    padding: "28px 24px",
    boxShadow: "0 20px 50px rgba(0, 0, 0, 0.35)",
    border: "1px solid rgba(15, 23, 42, 0.08)",
  },
  badge: {
    display: "inline-block",
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    color: "#b45309",
    background: "#fef3c7",
    padding: "4px 10px",
    borderRadius: "999px",
    marginBottom: "10px",
  },
  title: {
    margin: 0,
    fontSize: "22px",
    fontWeight: 700,
    color: "#0f172a",
  },
  subtitle: {
    margin: "6px 0 22px",
    fontSize: "14px",
    color: "#64748b",
    lineHeight: 1.45,
  },
  form: {
    display: "grid",
    gap: "14px",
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
    padding: "11px 13px",
    fontSize: "14px",
    borderRadius: "10px",
    border: "1px solid #cbd5e1",
    outline: "none",
    color: "#0f172a",
    background: "#f8fafc",
  },
  primaryBtn: {
    width: "100%",
    padding: "12px 16px",
    fontSize: "14px",
    fontWeight: 600,
    color: "#ffffff",
    background: "#0f172a",
    border: "none",
    borderRadius: "10px",
    cursor: "pointer",
    marginTop: "4px",
  },
  googleBtn: {
    width: "100%",
    padding: "11px 16px",
    fontSize: "14px",
    fontWeight: 600,
    color: "#0f172a",
    background: "#ffffff",
    border: "1px solid #cbd5e1",
    borderRadius: "10px",
    cursor: "pointer",
    marginTop: "12px",
  },
  switchBtn: {
    width: "100%",
    padding: "10px",
    fontSize: "13px",
    fontWeight: 600,
    color: "#475569",
    background: "transparent",
    border: "none",
    cursor: "pointer",
    marginTop: "10px",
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
  const [cadastro, setCadastro] = useState(false);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      if (cadastro) {
        await createUserWithEmailAndPassword(auth, email.trim(), senha);
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), senha);
      }
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  async function handleGoogle() {
    setErro("");
    setEnviando(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <span style={styles.badge}>Montemor Planejados</span>
        <h2 style={styles.title}>{cadastro ? "Criar acesso" : "Acessar sistema"}</h2>
        <p style={styles.subtitle}>
          {cadastro
            ? "Cadastre seu e-mail para começar a testar o painel e a base de dados."
            : "Entre com sua conta para gerenciar etapas, tabelas e projetos."}
        </p>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div>
            <label style={styles.label}>E-mail</label>
            <input
              type="email"
              placeholder="voce@montemor.com.br"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={enviando}
              style={styles.input}
            />
          </div>

          <div>
            <label style={styles.label}>Senha</label>
            <input
              type="password"
              placeholder="Mínimo de 6 caracteres"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
              disabled={enviando}
              style={styles.input}
            />
          </div>

          <button type="submit" disabled={enviando} style={styles.primaryBtn}>
            {enviando
              ? "Aguarde..."
              : cadastro
              ? "Criar conta"
              : "Entrar no sistema"}
          </button>
        </form>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={enviando}
          style={styles.googleBtn}
        >
          Continuar com Google
        </button>

        <button
          type="button"
          onClick={() => {
            setErro("");
            setCadastro(!cadastro);
          }}
          disabled={enviando}
          style={styles.switchBtn}
        >
          {cadastro ? "Já tem conta? Fazer login" : "Ainda não tem conta? Criar agora"}
        </button>

        {erro && <div style={styles.errorBox}>{erro}</div>}
      </div>
    </div>
  );
}
