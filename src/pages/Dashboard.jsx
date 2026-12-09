import { useEffect, useRef, useState } from "react";
import { signOut } from "firebase/auth";
import {
  addDoc,
  collection,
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
  card: {
    background: "#ffffff",
    borderRadius: "16px",
    padding: "24px",
    border: "1px solid #e2e8f0",
    boxShadow: "0 4px 16px rgba(15, 23, 42, 0.05)",
    marginBottom: "20px",
  },
  cardTitle: {
    margin: "0 0 4px",
    fontSize: "17px",
    fontWeight: 700,
    color: "#0f172a",
  },
  cardDesc: {
    margin: "0 0 18px",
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
    marginTop: "14px",
    padding: "11px 14px",
    borderRadius: "10px",
    background: "#ecfdf5",
    border: "1px solid #a7f3d0",
    color: "#065f46",
    fontSize: "13px",
    fontWeight: 500,
  },
  msgErr: {
    marginTop: "14px",
    padding: "11px 14px",
    borderRadius: "10px",
    background: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#991b1b",
    fontSize: "13px",
    fontWeight: 500,
  },
  clientList: {
    display: "grid",
    gap: "12px",
  },
  clientItem: {
    padding: "14px 16px",
    borderRadius: "12px",
    border: "1px solid #e2e8f0",
    background: "#f8fafc",
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: "12px",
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
    lineHeight: 1.45,
  },
  badgeTipo: {
    alignSelf: "flex-start",
    fontSize: "11px",
    fontWeight: 700,
    padding: "4px 10px",
    borderRadius: "999px",
    background: "#fef3c7",
    color: "#92400e",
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

  const [form, setForm] = useState(FORM_VAZIO);
  const [salvando, setSalvando] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);
  const [clientes, setClientes] = useState([]);
  const [carregandoClientes, setCarregandoClientes] = useState(false);

  const emailAtual = (user?.email || "").toLowerCase().trim();
  const autorizado = EMAILS_EMPRESA_AUTORIZADOS.includes(emailAtual);

  useEffect(() => {
    if (user && !autorizado) {
      signOut(auth);
    }
  }, [user
