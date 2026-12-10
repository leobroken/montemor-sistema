// Painel do usuário — expande dentro da sidebar ao clicar na foto/nome.
// Opções: Perfil, Trocar foto e (só para administradores) Cadastrar usuário.
// A troca de foto envia a imagem para o Firebase Storage e atualiza o perfil
// do Auth; se o Storage negar, mostra erro claro sem quebrar a tela.
import { useEffect, useRef, useState } from "react";
import { updateProfile } from "firebase/auth";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { auth, storage } from "../config/firebase";
import { DEPARTAMENTOS, ROLES } from "../data/montemor";
import {
  listarAutorizacoes,
  listarClientes,
  normalizarEmail,
  papelNome,
  removerAutorizacao,
  salvarAutorizacao,
  salvarPerfil,
} from "../services/montemorService";

export default function PainelUsuario({ user, perfil, onSair, onFotoTrocada }) {
  const [aba, setAba] = useState("perfil");
  const [clientes, setClientes] = useState([]);
  const [autorizacoes, setAutorizacoes] = useState([]);
  const [carregandoListas, setCarregandoListas] = useState(false);
  const [msg, setMsg] = useState(null);
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const inputFotoRef = useRef(null);

  // Formulário de cadastro de usuário (só admin).
  const [cadNome, setCadNome] = useState("");
  const [cadEmail, setCadEmail] = useState("");
  const [cadPapel, setCadPapel] = useState("colaborador");
  const [cadClienteId, setCadClienteId] = useState("");
  const [cadDeptos, setCadDeptos] = useState([]);
  const [salvandoCad, setSalvandoCad] = useState(false);
  const [confirmarRemocao, setConfirmarRemocao] = useState("");

  const ehAdmin = perfil?.papel === "admin";

  useEffect(() => {
    async function carregar() {
      setCarregandoListas(true);
      try {
        const [listaClientes, listaAuth] = await Promise.all([
          listarClientes(),
          ehAdmin ? listarAutorizacoes() : Promise.resolve([]),
        ]);
        setClientes(listaClientes);
        setAutorizacoes(listaAuth);
      } catch (err) {
        setMsg({ ok: false, texto: "Não foi possível carregar as listas: " + err.message });
      } finally {
        setCarregandoListas(false);
      }
    }
    carregar();
  }, [ehAdmin]);

  function nomeCliente(id) {
    if (!id) return "—";
    const c = clientes.find((cl) => cl.id === id);
    if (!c) return id;
    return `${c.nomeCompleto || c.nome || c.razaoSocial || c.email || "Cliente"}${c.codigo ? ` (${c.codigo})` : ""}`;
  }

  async function handleFoto(e) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    if (!arquivo.type.startsWith("image/")) {
      setMsg({ ok: false, texto: "Escolha um arquivo de imagem (JPG ou PNG)." });
      return;
    }
    if (arquivo.size > 5 * 1024 * 1024) {
      setMsg({ ok: false, texto: "A foto precisa ter menos de 5 MB." });
      return;
    }
    setEnviandoFoto(true);
    setMsg(null);
    try {
      const caminho = `fotos-perfil/${user.uid}/${Date.now()}-${arquivo.name}`;
      const refFoto = ref(storage, caminho);
      await uploadBytes(refFoto, arquivo);
      const url = await getDownloadURL(refFoto);
      await updateProfile(auth.currentUser, { photoURL: url });
      await salvarPerfil(user.uid, { photoURL: url });
      setMsg({ ok: true, texto: "Foto atualizada." });
      if (onFotoTrocada) onFotoTrocada();
    } catch (err) {
      setMsg({
        ok: false,
        texto:
          "Não foi possível enviar a foto. O Storage pode estar sem permissão para o seu usuário — fale com o Leo ou o Patrick. (" +
          (err?.message || "erro desconhecido") +
          ")",
      });
    } finally {
      setEnviandoFoto(false);
    }
  }

  function alternarDepto(depto) {
    setCadDeptos((prev) =>
      prev.includes(depto) ? prev.filter((d) => d !== depto) : [...prev, depto]
    );
  }

  async function handleCadastrarUsuario(e) {
    e.preventDefault();
    setMsg(null);
    const emailNorm = normalizarEmail(cadEmail);
    if (!cadNome.trim()) {
      setMsg({ ok: false, texto: "Informe o nome da pessoa." });
      return;
    }
    if (!emailNorm || !emailNorm.includes("@")) {
      setMsg({ ok: false, texto: "Informe um e-mail válido." });
      return;
    }
    if (cadPapel === "cliente" && !cadClienteId) {
      setMsg({ ok: false, texto: "Para cliente, escolha o cliente vinculado." });
      return;
    }
    setSalvandoCad(true);
    try {
      await salvarAutorizacao(
        emailNorm,
        {
          nome: cadNome.trim(),
          papel: cadPapel,
          clienteId: cadPapel === "cliente" ? cadClienteId : "",
          departamentos: cadPapel === "cliente" ? [] : cadDeptos,
        },
        user.email
      );
      setAutorizacoes(await listarAutorizacoes());
      setMsg({
        ok: true,
        texto: `Acesso liberado para ${emailNorm}. No primeiro acesso, a pessoa cria a senha dela (ou entra com o Google).`,
      });
      setCadNome("");
      setCadEmail("");
      setCadPapel("colaborador");
      setCadClienteId("");
      setCadDeptos([]);
    } catch (err) {
      setMsg({ ok: false, texto: "Não foi possível cadastrar: " + err.message });
    } finally {
      setSalvandoCad(false);
    }
  }

  async function handleRemoverAutorizacao(email) {
    if (confirmarRemocao !== email) {
      setConfirmarRemocao(email);
      return;
    }
    setConfirmarRemocao("");
    setMsg(null);
    try {
      await removerAutorizacao(email);
      setAutorizacoes(await listarAutorizacoes());
      setMsg({ ok: true, texto: `Autorização de ${email} removida.` });
    } catch (err) {
      setMsg({ ok: false, texto: "Não foi possível remover: " + err.message });
    }
  }

  const papel = perfil?.papel || "—";

  return (
    <div className="mm-painel-usuario">
      <div className="mm-painel-usuario-abas">
        <button
          type="button"
          className={aba === "perfil" ? "ativo" : ""}
          onClick={() => setAba("perfil")}
        >
          Perfil
        </button>
        <button
          type="button"
          className={aba === "foto" ? "ativo" : ""}
          onClick={() => setAba("foto")}
        >
          Trocar foto
        </button>
        {ehAdmin && (
          <button
            type="button"
            className={aba === "cadastrar" ? "ativo" : ""}
            onClick={() => setAba("cadastrar")}
          >
            Cadastrar usuário
          </button>
        )}
      </div>

      {aba === "perfil" && (
        <div className="mm-painel-usuario-conteudo">
          <div className="mm-linha-perfil">
            <span>Nome</span>
            <b>{perfil?.nome || user.displayName || "—"}</b>
          </div>
          <div className="mm-linha-perfil">
            <span>E-mail</span>
            <b>{user.email || "—"}</b>
          </div>
          <div className="mm-linha-perfil">
            <span>Papel</span>
            <b>{papelNome(papel)}</b>
          </div>
          {papel === "cliente" && (
            <div className="mm-linha-perfil">
              <span>Projeto vinculado</span>
              <b>{nomeCliente(perfil?.clienteId)}</b>
            </div>
          )}
          {papel !== "cliente" && (perfil?.departamentos || []).length > 0 && (
            <div className="mm-linha-perfil">
              <span>Departamentos</span>
              <b>{perfil.departamentos.join(", ")}</b>
            </div>
          )}
          <button type="button" className="mm-btn mm-btn-block" onClick={onSair}>
            Sair
          </button>
        </div>
      )}

      {aba === "foto" && (
        <div className="mm-painel-usuario-conteudo">
          <p className="mm-sub" style={{ marginTop: 0 }}>
            A foto aparece no topo da barra e na sua conta. Use uma imagem JPG ou
            PNG de até 5 MB.
          </p>
          <input
            ref={inputFotoRef}
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={handleFoto}
          />
          <button
            type="button"
            className="mm-btn mm-btn-primary mm-btn-block"
            disabled={enviandoFoto}
            onClick={() => inputFotoRef.current?.click()}
          >
            {enviandoFoto ? "Enviando…" : "Escolher foto"}
          </button>
        </div>
      )}

      {aba === "cadastrar" && ehAdmin && (
        <div className="mm-painel-usuario-conteudo">
          <form onSubmit={handleCadastrarUsuario}>
            <label className="mm-card-label" htmlFor="cad-nome">
              Nome
            </label>
            <input
              id="cad-nome"
              className="mm-input mm-input-escuro"
              value={cadNome}
              onChange={(e) => setCadNome(e.target.value)}
              placeholder="Ex.: Francieli Silva"
            />
            <label className="mm-card-label" htmlFor="cad-email" style={{ marginTop: 10, display: "block" }}>
              E-mail
            </label>
            <input
              id="cad-email"
              type="email"
              className="mm-input mm-input-escuro"
              value={cadEmail}
              onChange={(e) => setCadEmail(e.target.value)}
              placeholder="pessoa@email.com"
            />
            <label className="mm-card-label" htmlFor="cad-papel" style={{ marginTop: 10, display: "block" }}>
              Papel
            </label>
            <select
              id="cad-papel"
              className="mm-select mm-input-escuro"
              value={cadPapel}
              onChange={(e) => {
                setCadPapel(e.target.value);
                setCadClienteId("");
                setCadDeptos([]);
              }}
            >
              {ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nome}
                </option>
              ))}
            </select>

            {cadPapel === "cliente" && (
              <>
                <label className="mm-card-label" htmlFor="cad-cliente" style={{ marginTop: 10, display: "block" }}>
                  Cliente vinculado
                </label>
                <select
                  id="cad-cliente"
                  className="mm-select mm-input-escuro"
                  value={cadClienteId}
                  onChange={(e) => setCadClienteId(e.target.value)}
                >
                  <option value="">Escolha o cliente…</option>
                  {clientes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nomeCompleto || c.nome || c.razaoSocial || c.email}
                      {c.codigo ? ` (${c.codigo})` : ""}
                    </option>
                  ))}
                </select>
              </>
            )}

            {(cadPapel === "colaborador" || cadPapel === "montagem") && (
              <div style={{ marginTop: 10 }}>
                <span className="mm-card-label">Departamentos</span>
                <div className="mm-checks">
                  {DEPARTAMENTOS.map((d) => (
                    <label key={d} className="mm-check">
                      <input
                        type="checkbox"
                        checked={cadDeptos.includes(d)}
                        onChange={() => alternarDepto(d)}
                      />{" "}
                      {d}
                    </label>
                  ))}
                </div>
              </div>
            )}

            <button
              type="submit"
              className="mm-btn mm-btn-primary mm-btn-block"
              disabled={salvandoCad}
            >
              {salvandoCad ? "Salvando…" : "Liberar acesso"}
            </button>
            <p className="mm-sub" style={{ marginBottom: 0 }}>
              Liberar o acesso é o que permite o primeiro login dessa pessoa (com
              senha ou com Google). A senha é criada por ela, não aqui.
            </p>
          </form>

          <h3 className="mm-painel-usuario-h3">Usuários autorizados</h3>
          {carregandoListas ? (
            <p className="mm-sub">Carregando…</p>
          ) : autorizacoes.length === 0 ? (
            <p className="mm-sub">
              Nenhum usuário cadastrado aqui ainda. Leo e Patrick entram como
              administradores iniciais.
            </p>
          ) : (
            autorizacoes.map((a) => (
              <div key={a.id} className="mm-linha-perfil">
                <span>
                  {a.nome || a.email}
                  <br />
                  <span className="mm-sub">
                    {a.email} · {papelNome(a.papel)}
                  </span>
                </span>
                <button
                  type="button"
                  className="mm-btn-perigo"
                  onClick={() => handleRemoverAutorizacao(a.email)}
                >
                  {confirmarRemocao === a.email ? "Confirmar?" : "Remover"}
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {msg && <div className={`mm-msg${msg.ok ? "" : " erro"}`}>{msg.texto}</div>}
    </div>
  );
}
