
import { useState } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
} from "firebase/auth";
import { auth, googleProvider } from "../config/firebase";

export default function Login() {
  const [cadastro, setCadastro] = useState(false);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setErro("");
    try {
      if (cadastro) {
        await createUserWithEmailAndPassword(auth, email, senha);
      } else {
        await signInWithEmailAndPassword(auth, email, senha);
      }
    } catch (err) {
      setErro(err.message);
    }
  }

  async function handleGoogle() {
    setErro("");
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setErro(err.message);
    }
  }

  return (
    <div style={{ maxWidth: 380, margin: "48px auto", padding: 24 }}>
      <h2>Montemor Planejados — Login</h2>
      <form onSubmit={handleSubmit} style={{ display: "grid", gap: 12 }}>
        <input
          type="email"
          placeholder="Seu e-mail"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Senha (mín. 6 caracteres)"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          required
        />
        <button type="submit">
          {cadastro ? "Criar conta" : "Entrar"}
        </button>
      </form>

      <button
        type="button"
        onClick={handleGoogle}
        style={{ marginTop: 12, width: "100%" }}
      >
        Entrar com Google
      </button>

      <button
        type="button"
        onClick={() => setCadastro(!cadastro)}
        style={{ marginTop: 12, width: "100%", background: "transparent" }}
      >
        {cadastro ? "Já tenho conta — Entrar" : "Criar conta agora"}
      </button>

      {erro && <p style={{ color: "crimson", marginTop: 12 }}>{erro}</p>}
    </div>
  );
}
