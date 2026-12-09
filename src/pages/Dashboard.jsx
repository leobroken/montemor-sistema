
import { useState } from "react";
import { signOut } from "firebase/auth";
import { auth } from "../config/firebase";
import { rodarSeedInicial } from "../services/seedService";

export default function Dashboard({ user }) {
  const [seeding, setSeeding] = useState(false);
  const [msg, setMsg] = useState("");

  async function handleSeed() {
    setSeeding(true);
    setMsg("");
    try {
      await rodarSeedInicial();
      setMsg("Etapas e tabelas de apoio gravadas no Firestore com sucesso.");
    } catch (err) {
      setMsg("Erro ao gravar: " + err.message);
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div style={{ maxWidth: 680, margin: "40px auto", padding: 24 }}>
      <h2>Projeto Montemor — Painel Inicial</h2>
      <p>
        Usuário conectado: <strong>{user.email}</strong>
      </p>

      <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
        <button type="button" onClick={handleSeed} disabled={seeding}>
          {seeding ? "Gravando..." : "Popular Etapas e Tabelas no Firestore"}
        </button>
        <button type="button" onClick={() => signOut(auth)}>
          Sair
        </button>
      </div>

      {msg && <p style={{ marginTop: 16 }}>{msg}</p>}
    </div>
  );
}
