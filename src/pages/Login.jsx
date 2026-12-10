// Login único da Montemor.
//
// Fluxo por e-mail:
//   1. o usuário digita o e-mail; verificamos se está autorizado (coleção
//      `autorizacoes` no Firestore, com fallback para os admins iniciais
//      Leo e Patrick). Sem autorização: "E-mail não autorizado. Fale com o
//      Leo ou o Patrick."
//   2. se autorizado e ainda não existe conta Auth com esse e-mail, pedimos
//      para criar uma senha (primeiro acesso); se já existe conta, pedimos
//      a senha para entrar.
// Fluxo Google: entra com o Google e verificamos a autorização depois; se
// o e-mail não estiver autorizado, saímos e mostramos o erro. E-mail
// autorizado entra direto, sem senha.
// O perfil (papel, cliente vinculado etc.) é criado/carregado pelo App
// a partir da autorização — o login só autentica.
import { useState } from "react";
import {
  createUserWithEmailAndPassword,
  fetchSignInMethodsForEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { auth, googleProvider } from "../config/firebase";
import { buscarAutorizacao, normalizarEmail } from "../services/montemorService";

const ERRO_NAO_AUTORIZADO = "E-mail não autorizado. Fale com o Leo ou o Patrick.";

function mensagemErroAuth(err) {
  const codigo = err?.code || "";
  if (codigo === "auth/wrong-password" || codigo === "auth/invalid-credential") {
    return "Senha incorreta. Confira e tente de novo.";
  }
  if (codigo === "auth/user-not-found") {
    return "Ainda não há senha criada para este e-mail. Use “Primeiro acesso” para criar a sua.";
  }
  if (codigo === "auth/invalid-email") return "E-mail inválido. Confira e tente de novo.";
  if (codigo === "auth/too-many-requests") {
    return "Muitas tentativas. Aguarde alguns minutos e tente de novo.";
  }
  if (codigo === "auth/email-already-in-use") {
    return "Já existe uma conta com este e-mail. Use “Entrar” com a sua senha.";
  }
  if (codigo === "auth/weak-password") {
    return "A senha precisa ter pelo menos 6 caracteres.";
  }
  if (codigo === "auth/popup-closed-by-user") {
    return "A janela do Google foi fechada antes de concluir. Tente de novo.";
  }
  if (codigo === "auth/network-request-failed") {
    return "Sem conexão. Verifique a internet e tente de novo.";
  }
  return err?.message || "Não foi possível entrar. Tente de novo.";
}

export default function Login() {
  // passo: "email" | "senha" | "criar-senha"
  const [passo, setPasso] = useState("email");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [primeiroAcesso, setPrimeiroAcesso] = useState(false);
  const [erro, setErro] = useState("");
  const [info, setInfo] = useState("");
  const [carregando, setCarregando] = useState(false);

  function voltarEmail() {
    setPasso("email");
    setSenha("");
    setConfirmarSenha("");
    setErro("");
    setInfo("");
  }

  // Verifica a autorização do e-mail e descobre se já existe conta com senha.
  async function verificarEmail(emailInformado) {
    const emailNorm = normalizarEmail(emailInformado);
    if (!emailNorm || !emailNorm.includes("@")) {
      setErro("Informe um e-mail válido.");
      return null;
    }
    const autorizacao = await buscarAutorizacao(emailNorm);
    if (!autorizacao) {
      setErro(ERRO_NAO_AUTORIZADO);
      return null;
    }
    let metodos = [];
    try {
      metodos = await fetchSignInMethodsForEmail(auth, emailNorm);
    } catch (err) {
      // Sem conseguir listar os métodos, seguimos para a senha: o Firebase
      // vai dizer se a conta existe ou não na hora de entrar/criar.
      console.warn("fetchSignInMethodsForEmail falhou:", err?.message || err);
    }
    return { emailNorm, autorizacao, temSenha: metodos.includes("password") };
  }

  async function handleContinuar(e) {
    e.preventDefault();
    setErro("");
    setInfo("");
    setCarregando(true);
    try {
      const verificado = await verificarEmail(email);
      if (!verificado) return;
      if (verificado.temSenha) {
        if (primeiroAcesso) {
          setInfo("Você já tem uma senha criada. Entre com ela abaixo.");
        }
        setPasso("senha");
      } else if (primeiroAcesso) {
        setPasso("criar-senha");
      } else {
        setInfo(
          "Ainda não há senha para este e-mail. Crie a sua senha abaixo para o primeiro acesso."
        );
        setPasso("criar-senha");
      }
    } catch (err) {
      setErro(mensagemErroAuth(err));
    } finally {
      setCarregando(false);
    }
  }

  async function handleEntrarSenha(e) {
    e.preventDefault();
    setErro("");
    setCarregando(true);
    try {
      // Confere a autorização antes de entrar (o App também confere o perfil).
      const autorizacao = await buscarAutorizacao(email);
      if (!autorizacao) {
        setErro(ERRO_NAO_AUTORIZADO);
        return;
      }
      await signInWithEmailAndPassword(auth, normalizarEmail(email), senha);
    } catch (err) {
      setErro(mensagemErroAuth(err));
    } finally {
      setCarregando(false);
    }
  }

  async function handleCriarSenha(e) {
    e.preventDefault();
    setErro("");
    if (senha.length < 6) {
      setErro("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    if (senha !== confirmarSenha) {
      setErro("As senhas não conferem. Digite a mesma senha nos dois campos.");
      return;
    }
    setCarregando(true);
    try {
      const autorizacao = await buscarAutorizacao(email);
      if (!autorizacao) {
        setErro(ERRO_NAO_AUTORIZADO);
        return;
      }
      // O App cria o perfil (users) a partir da autorização ao detectar o login.
      await createUserWithEmailAndPassword(auth, normalizarEmail(email), senha);
    } catch (err) {
      setErro(mensagemErroAuth(err));
    } finally {
      setCarregando(false);
    }
  }

  async function handleLoginGoogle() {
    setErro("");
    setInfo("");
    setCarregando(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const emailLogado = normalizarEmail(result.user?.email);
      const autorizacao = await buscarAutorizacao(emailLogado);
      if (!autorizacao) {
        await signOut(auth);
        setErro(`${ERRO_NAO_AUTORIZADO} (${emailLogado})`);
      }
      // Se autorizado, o App carrega/cria o perfil e abre o painel certo.
    } catch (err) {
      setErro(mensagemErroAuth(err));
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="mm-login-shell">
      <aside className="mm-login-marca">
        <div>
          <div className="mm-login-marca-nome">MONTEMOR</div>
          <div className="mm-login-marca-sub">Mobiliário Sob Medida · Gestão</div>
        </div>
        <p className="mm-login-marca-frase">
          Móveis planejados que transformam ambientes em lugares para viver.
        </p>
        <div className="mm-login-marca-rodape">Montemor Planejados</div>
      </aside>

      <div className="mm-login-area">
        <div className="mm-login-card">
          <div className="mm-login-card-marca">MONTEMOR</div>
          <h1 className="mm-login-title">Entrar</h1>

          {passo === "email" && (
            <form onSubmit={handleContinuar} style={{ marginTop: 22 }}>
              <label className="mm-card-label" htmlFor="login-email">
                E-mail
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                className="mm-input"
                style={{ marginTop: 8 }}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@email.com"
              />
              <button
                type="submit"
                className="mm-btn mm-btn-primary mm-btn-block"
                disabled={carregando}
              >
                {carregando ? "Verificando…" : "Continuar"}
              </button>
              <div className="mm-login-divisor">
                <span>ou</span>
              </div>
              <button
                type="button"
                className="mm-btn mm-btn-google mm-btn-block"
                disabled={carregando}
                onClick={handleLoginGoogle}
              >
                <span className="mm-google-g" aria-hidden="true">G</span>
                Entrar com Google
              </button>
              <button
                type="button"
                className="mm-login-link"
                onClick={() => {
                  setPrimeiroAcesso(true);
                  setErro("");
                  setInfo("Primeiro acesso: digite o e-mail autorizado para criar a sua senha.");
                }}
              >
                Primeiro acesso / criar senha
              </button>
            </form>
          )}

          {passo === "senha" && (
            <form onSubmit={handleEntrarSenha} style={{ marginTop: 22 }}>
              <p className="mm-sub" style={{ marginTop: 0 }}>
                Entrando como <b>{normalizarEmail(email)}</b>{" "}
                <button type="button" className="mm-login-link-inline" onClick={voltarEmail}>
                  trocar e-mail
                </button>
              </p>
              <label className="mm-card-label" htmlFor="login-senha">
                Senha
              </label>
              <input
                id="login-senha"
                type="password"
                autoComplete="current-password"
                className="mm-input"
                style={{ marginTop: 8 }}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Sua senha"
              />
              <button
                type="submit"
                className="mm-btn mm-btn-primary mm-btn-block"
                disabled={carregando}
              >
                {carregando ? "Entrando…" : "Entrar"}
              </button>
              <button type="button" className="mm-login-link" onClick={voltarEmail}>
                Voltar
              </button>
            </form>
          )}

          {passo === "criar-senha" && (
            <form onSubmit={handleCriarSenha} style={{ marginTop: 22 }}>
              <p className="mm-sub" style={{ marginTop: 0 }}>
                Primeiro acesso de <b>{normalizarEmail(email)}</b>. Crie a senha que
                você vai usar para entrar.{" "}
                <button type="button" className="mm-login-link-inline" onClick={voltarEmail}>
                  trocar e-mail
                </button>
              </p>
              <label className="mm-card-label" htmlFor="login-nova-senha">
                Criar senha
              </label>
              <input
                id="login-nova-senha"
                type="password"
                autoComplete="new-password"
                className="mm-input"
                style={{ marginTop: 8 }}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Mínimo de 6 caracteres"
              />
              <label
                className="mm-card-label"
                htmlFor="login-confirmar-senha"
                style={{ marginTop: 14, display: "block" }}
              >
                Confirmar senha
              </label>
              <input
                id="login-confirmar-senha"
                type="password"
                autoComplete="new-password"
                className="mm-input"
                style={{ marginTop: 8 }}
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                placeholder="Digite a senha novamente"
              />
              <button
                type="submit"
                className="mm-btn mm-btn-primary mm-btn-block"
                disabled={carregando}
              >
                {carregando ? "Criando…" : "Criar senha e entrar"}
              </button>
              <button type="button" className="mm-login-link" onClick={voltarEmail}>
                Voltar
              </button>
            </form>
          )}

          {info && <div className="mm-msg">{info}</div>}
          {erro && <div className="mm-msg erro">{erro}</div>}
        </div>
      </div>
    </div>
  );
}
