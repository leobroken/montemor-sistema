// Tela Novo projeto — formulário para cadastrar um projeto novo.
// O cliente pode ser um já cadastrado no Firestore ou criado na hora
// (nome/celular/e-mail). O código do projeto (ex.: 0001-P01) e o código de
// cada ambiente (ex.: 0001-P01-BA02) são mostrados antes de salvar.
// Salva com criarProjeto (etapa 1, com histórico) e volta para o detalhe
// do projeto na tela Clientes.
import { useEffect, useMemo, useState } from "react";
import {
  PAPEIS_PROJETO,
  SIGLAS_AMBIENTES,
  codigoAmbiente,
  proximoCodigoCliente,
  proximoCodigoProjeto,
} from "../data/montemor";
import {
  criarCliente,
  criarProjeto,
  listarClientes,
} from "../services/montemorService";

const STATUS_AMBIENTE = [
  "A definir",
  "PE em andamento",
  "Em produção",
  "Pronto",
  "Instalado",
];

function nomeCliente(c) {
  return c.nomeCompleto || c.nome || c.razaoSocial || c.email || "Sem nome";
}

function nomeAmbienteAuto(sigla, ambientes) {
  const tipo = SIGLAS_AMBIENTES.find((s) => s.sigla === sigla);
  const base = tipo ? tipo.nome : "Ambiente";
  const n = ambientes.filter((a) => a.sigla === sigla).length + 1;
  return `${base} ${String(n).padStart(2, "0")}`;
}

export default function NovoProjeto({ user, projetosBrutos, onProjetoCriado }) {
  const [clientes, setClientes] = useState([]);
  const [carregandoClientes, setCarregandoClientes] = useState(true);
  const [clienteId, setClienteId] = useState("");
  const [novoCliente, setNovoCliente] = useState(false);
  const [novoNome, setNovoNome] = useState("");
  const [novoTelefone, setNovoTelefone] = useState("");
  const [novoEmail, setNovoEmail] = useState("");

  const [nome, setNome] = useState("");
  const [arquiteto, setArquiteto] = useState("");
  const [rt, setRt] = useState("");
  const [valor, setValor] = useState("");
  const [origem, setOrigem] = useState("");
  const [dataContrato, setDataContrato] = useState("");
  const [dataExecutivo, setDataExecutivo] = useState("");
  const [prazoEntrega, setPrazoEntrega] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [endereco, setEndereco] = useState({
    cep: "",
    logradouro: "",
    numero: "",
    complemento: "",
    bairro: "",
    cidade: "",
    estado: "",
  });

  const [responsaveis, setResponsaveis] = useState([]);
  const [respNome, setRespNome] = useState("");
  const [respPapel, setRespPapel] = useState(PAPEIS_PROJETO[0]);

  const [ambientes, setAmbientes] = useState([]);
  const [ambSigla, setAmbSigla] = useState("CO");
  const [ambNome, setAmbNome] = useState("");
  const [ambStatus, setAmbStatus] = useState(STATUS_AMBIENTE[0]);
  const [ambCaixa, setAmbCaixa] = useState("");
  const [ambPortas, setAmbPortas] = useState("");
  const [ambPuxador, setAmbPuxador] = useState("");
  const [ambFerragens, setAmbFerragens] = useState("");

  const [salvando, setSalvando] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    async function carregar() {
      try {
        setClientes(await listarClientes());
      } catch (err) {
        setMsg({ ok: false, texto: "Não foi possível carregar os clientes: " + err.message });
      } finally {
        setCarregandoClientes(false);
      }
    }
    carregar();
  }, []);

  const cliente = useMemo(
    () => clientes.find((c) => c.id === clienteId) || null,
    [clientes, clienteId]
  );

  // Clientes antigos (cadastrados no Dashboard) podem não ter código; nesse
  // caso o código do projeto usa o próximo código livre, sem alterar o cliente.
  const codigoClienteBase = useMemo(() => {
    if (novoCliente) return proximoCodigoCliente(clientes);
    if (!cliente) return "";
    return cliente.codigo || proximoCodigoCliente(clientes);
  }, [cliente, clientes, novoCliente]);

  const codigoProjeto = useMemo(() => {
    if (!codigoClienteBase) return "";
    const doCliente = (projetosBrutos || []).filter((p) => p.clienteId === clienteId);
    return proximoCodigoProjeto(codigoClienteBase, doCliente);
  }, [codigoClienteBase, clienteId, projetosBrutos]);

  function setEnd(campo, valorCampo) {
    setEndereco((prev) => ({ ...prev, [campo]: valorCampo }));
  }

  function adicionarResponsavel() {
    if (!respNome.trim()) return;
    setResponsaveis((prev) => [...prev, { nome: respNome.trim(), papel: respPapel }]);
    setRespNome("");
  }

  function adicionarAmbiente() {
    const numero = ambientes.filter((a) => a.sigla === ambSigla).length + 1;
    const nomeFinal = ambNome.trim() || nomeAmbienteAuto(ambSigla, ambientes);
    setAmbientes((prev) => [
      ...prev,
      {
        sigla: ambSigla,
        numero,
        codigo: codigoProjeto ? codigoAmbiente(codigoProjeto, ambSigla, numero) : "",
        nome: nomeFinal,
        status: ambStatus,
        caixa: ambCaixa.trim(),
        portas: ambPortas.trim(),
        puxador: ambPuxador.trim(),
        ferragens: ambFerragens.trim(),
      },
    ]);
    setAmbNome("");
    setAmbCaixa("");
    setAmbPortas("");
    setAmbPuxador("");
    setAmbFerragens("");
  }

  async function salvar(e) {
    e.preventDefault();
    setMsg(null);

    if (!novoCliente && !cliente) {
      setMsg({ ok: false, texto: "Escolha um cliente ou cadastre um cliente novo." });
      return;
    }
    if (novoCliente && !novoNome.trim()) {
      setMsg({ ok: false, texto: "Informe o nome do cliente novo." });
      return;
    }
    if (!nome.trim()) {
      setMsg({ ok: false, texto: "Informe o nome do projeto (ex.: Apto Vila Romana)." });
      return;
    }

    setSalvando(true);
    try {
      let clienteFinal = cliente;
      let codigoFinal = codigoClienteBase;
      if (novoCliente) {
        const criado = await criarCliente(
          {
            nomeCompleto: novoNome.trim(),
            telefone: novoTelefone.trim(),
            email: novoEmail.trim(),
            tipoPessoa: "Pessoa Física",
          },
          user.email
        );
        clienteFinal = { id: criado.id, codigo: criado.codigo, nomeCompleto: novoNome.trim() };
        codigoFinal = criado.codigo;
      }

      const valorNumero = valor === "" ? null : Number(String(valor).replace(",", "."));
      const resultado = await criarProjeto(
        {
          clienteId: clienteFinal.id,
          clienteCodigo: codigoFinal,
          clienteNome: nomeCliente(clienteFinal),
          nome: nome.trim(),
          enderecoEntrega: endereco,
          responsaveis: responsaveis.filter((r) => r.nome),
          ambientes: ambientes.map((a) => ({
            codigo: a.codigo,
            sigla: a.sigla,
            nome: a.nome,
            status: a.status,
            caixa: a.caixa,
            portas: a.portas,
            puxador: a.puxador,
            ferragens: a.ferragens,
          })),
          arquiteto: arquiteto.trim(),
          rt: rt.trim(),
          valorOrcamento: valorNumero,
          origem: origem.trim(),
          prazoEntrega,
          dataAssinaturaContrato: dataContrato,
          dataAssinaturaExecutivo: dataExecutivo,
          observacoes: observacoes.trim(),
        },
        user.displayName || user.email,
        user.email
      );
      onProjetoCriado(resultado.id);
    } catch (err) {
      setMsg({ ok: false, texto: "Não foi possível salvar o projeto: " + err.message });
      setSalvando(false);
    }
  }

  return (
    <form onSubmit={salvar}>
      <div className="mm-topo" style={{ marginBottom: 14 }}>
        <div>
          <span className="mm-card-label">Novo projeto</span>
          <h1 className="mm-h1">Cadastrar projeto</h1>
          <p className="mm-sub" style={{ margin: "6px 0 0" }}>
            O projeto começa na etapa 1 — Captação de lead. O código é gerado
            automaticamente a partir do código do cliente.
          </p>
        </div>
        {codigoProjeto && (
          <div className="mm-detail-card" style={{ minWidth: 180, textAlign: "right" }}>
            <span className="mm-card-label">Código do projeto</span>
            <div style={{ fontSize: 22, fontWeight: 800 }}>{codigoProjeto}</div>
            <div className="mm-sub">
              {novoCliente ? "cliente novo" : `cliente ${codigoClienteBase}`} · etapa 1
            </div>
          </div>
        )}
      </div>

      {msg && (
        <p className={`mm-msg${msg.ok ? "" : " erro"}`} style={{ marginTop: 0 }}>
          {msg.texto}
        </p>
      )}

      <div className="mm-card" style={{ marginBottom: 14 }}>
        <h2 className="mm-h2">Cliente</h2>
        {carregandoClientes ? (
          <p className="mm-sub">Carregando clientes…</p>
        ) : (
          <>
            <div className="mm-form-grid">
              <div>
                <label className="mm-card-label" htmlFor="np-cliente">
                  Cliente cadastrado
                </label>
                <select
                  id="np-cliente"
                  className="mm-select"
                  value={novoCliente ? "" : clienteId}
                  disabled={novoCliente}
                  onChange={(ev) => setClienteId(ev.target.value)}
                >
                  <option value="">Selecione um cliente…</option>
                  {clientes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.codigo ? `${c.codigo} · ` : ""}
                      {nomeCliente(c)}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: "flex", alignItems: "flex-end" }}>
                <button
                  type="button"
                  className="mm-btn"
                  onClick={() => setNovoCliente((v) => !v)}
                >
                  {novoCliente ? "Usar cliente cadastrado" : "+ Cliente novo"}
                </button>
              </div>
            </div>
            {novoCliente && (
              <div className="mm-form-grid" style={{ marginTop: 12 }}>
                <div>
                  <label className="mm-card-label" htmlFor="np-novo-nome">
                    Nome do cliente *
                  </label>
                  <input
                    id="np-novo-nome"
                    className="mm-input"
                    value={novoNome}
                    onChange={(ev) => setNovoNome(ev.target.value)}
                    placeholder="Ex.: Fernanda Almeida"
                  />
                </div>
                <div>
                  <label className="mm-card-label" htmlFor="np-novo-tel">
                    Celular / WhatsApp
                  </label>
                  <input
                    id="np-novo-tel"
                    className="mm-input"
                    value={novoTelefone}
                    onChange={(ev) => setNovoTelefone(ev.target.value)}
                    placeholder="(12) 99999-9999"
                  />
                </div>
                <div>
                  <label className="mm-card-label" htmlFor="np-novo-email">
                    E-mail
                  </label>
                  <input
                    id="np-novo-email"
                    type="email"
                    className="mm-input"
                    value={novoEmail}
                    onChange={(ev) => setNovoEmail(ev.target.value)}
                    placeholder="cliente@email.com"
                  />
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <div className="mm-card" style={{ marginBottom: 14 }}>
        <h2 className="mm-h2">Projeto</h2>
        <div className="mm-form-grid">
          <div>
            <label className="mm-card-label" htmlFor="np-nome">
              Nome do projeto *
            </label>
            <input
              id="np-nome"
              className="mm-input"
              value={nome}
              onChange={(ev) => setNome(ev.target.value)}
              placeholder="Ex.: Apto Vila Romana"
            />
          </div>
          <div>
            <label className="mm-card-label" htmlFor="np-origem">
              Origem
            </label>
            <input
              id="np-origem"
              className="mm-input"
              value={origem}
              onChange={(ev) => setOrigem(ev.target.value)}
              placeholder="Ex.: Arquiteto, Indicação, Marketing"
            />
          </div>
          <div>
            <label className="mm-card-label" htmlFor="np-arquiteto">
              Arquiteto / especificador
            </label>
            <input
              id="np-arquiteto"
              className="mm-input"
              value={arquiteto}
              onChange={(ev) => setArquiteto(ev.target.value)}
              placeholder="Ex.: Studio Linha"
            />
          </div>
          <div>
            <label className="mm-card-label" htmlFor="np-rt">
              Reserva técnica (RT)
            </label>
            <input
              id="np-rt"
              className="mm-input"
              value={rt}
              onChange={(ev) => setRt(ev.target.value)}
              placeholder="Ex.: 10%"
            />
          </div>
          <div>
            <label className="mm-card-label" htmlFor="np-valor">
              Valor do orçamento (R$)
            </label>
            <input
              id="np-valor"
              type="number"
              min="0"
              step="0.01"
              className="mm-input"
              value={valor}
              onChange={(ev) => setValor(ev.target.value)}
              placeholder="Ex.: 186400"
            />
          </div>
          <div>
            <label className="mm-card-label" htmlFor="np-prazo">
              Prazo de entrega previsto
            </label>
            <input
              id="np-prazo"
              type="date"
              className="mm-input"
              value={prazoEntrega}
              onChange={(ev) => setPrazoEntrega(ev.target.value)}
            />
          </div>
          <div>
            <label className="mm-card-label" htmlFor="np-contrato">
              Assinatura do contrato
            </label>
            <input
              id="np-contrato"
              type="date"
              className="mm-input"
              value={dataContrato}
              onChange={(ev) => setDataContrato(ev.target.value)}
            />
          </div>
          <div>
            <label className="mm-card-label" htmlFor="np-executivo">
              Assinatura do executivo
            </label>
            <input
              id="np-executivo"
              type="date"
              className="mm-input"
              value={dataExecutivo}
              onChange={(ev) => setDataExecutivo(ev.target.value)}
            />
          </div>
        </div>
        <div style={{ marginTop: 12 }}>
          <label className="mm-card-label" htmlFor="np-obs">
            Observações
          </label>
          <textarea
            id="np-obs"
            className="mm-input"
            rows={3}
            value={observacoes}
            onChange={(ev) => setObservacoes(ev.target.value)}
            placeholder="Detalhes do projeto, combinações com o cliente…"
          />
        </div>
      </div>

      <div className="mm-card" style={{ marginBottom: 14 }}>
        <h2 className="mm-h2">Endereço de entrega</h2>
        <div className="mm-form-grid">
          <div>
            <label className="mm-card-label" htmlFor="np-cep">CEP</label>
            <input id="np-cep" className="mm-input" value={endereco.cep} onChange={(ev) => setEnd("cep", ev.target.value)} placeholder="00000-000" />
          </div>
          <div>
            <label className="mm-card-label" htmlFor="np-logradouro">Logradouro</label>
            <input id="np-logradouro" className="mm-input" value={endereco.logradouro} onChange={(ev) => setEnd("logradouro", ev.target.value)} placeholder="Rua, avenida…" />
          </div>
          <div>
            <label className="mm-card-label" htmlFor="np-numero">Número</label>
            <input id="np-numero" className="mm-input" value={endereco.numero} onChange={(ev) => setEnd("numero", ev.target.value)} />
          </div>
          <div>
            <label className="mm-card-label" htmlFor="np-complemento">Complemento</label>
            <input id="np-complemento" className="mm-input" value={endereco.complemento} onChange={(ev) => setEnd("complemento", ev.target.value)} placeholder="Apto, bloco…" />
          </div>
          <div>
            <label className="mm-card-label" htmlFor="np-bairro">Bairro</label>
            <input id="np-bairro" className="mm-input" value={endereco.bairro} onChange={(ev) => setEnd("bairro", ev.target.value)} />
          </div>
          <div>
            <label className="mm-card-label" htmlFor="np-cidade">Cidade</label>
            <input id="np-cidade" className="mm-input" value={endereco.cidade} onChange={(ev) => setEnd("cidade", ev.target.value)} />
          </div>
          <div>
            <label className="mm-card-label" htmlFor="np-estado">Estado</label>
            <input id="np-estado" className="mm-input" value={endereco.estado} onChange={(ev) => setEnd("estado", ev.target.value)} placeholder="SP" />
          </div>
        </div>
      </div>

      <div className="mm-card" style={{ marginBottom: 14 }}>
        <h2 className="mm-h2">Responsáveis</h2>
        <div className="mm-form-grid">
          <div>
            <label className="mm-card-label" htmlFor="np-resp-nome">Nome</label>
            <input
              id="np-resp-nome"
              className="mm-input"
              value={respNome}
              onChange={(ev) => setRespNome(ev.target.value)}
              placeholder="Ex.: Francieli"
            />
          </div>
          <div>
            <label className="mm-card-label" htmlFor="np-resp-papel">Papel</label>
            <select
              id="np-resp-papel"
              className="mm-select"
              value={respPapel}
              onChange={(ev) => setRespPapel(ev.target.value)}
            >
              {PAPEIS_PROJETO.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end" }}>
            <button type="button" className="mm-btn" onClick={adicionarResponsavel}>
              + Adicionar
            </button>
          </div>
        </div>
        {responsaveis.length > 0 && (
          <div style={{ marginTop: 10 }}>
            {responsaveis.map((r, i) => (
              <span key={i} className="mm-tag" style={{ margin: "0 6px 6px 0" }}>
                {r.nome} ({r.papel}){" "}
                <button
                  type="button"
                  aria-label="Remover responsável"
                  style={{ border: "none", background: "none", cursor: "pointer", fontWeight: 800 }}
                  onClick={() => setResponsaveis((prev) => prev.filter((_, j) => j !== i))}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mm-card" style={{ marginBottom: 14 }}>
        <h2 className="mm-h2">Ambientes</h2>
        <p className="mm-sub" style={{ marginTop: 0 }}>
          A sigla e o código do ambiente são gerados automaticamente (ex.:{" "}
          {codigoProjeto || "0001-P01"}-BA02). Caixa, portas, puxador e
          ferragens são opcionais e podem ser completados depois.
        </p>
        <div className="mm-form-grid">
          <div>
            <label className="mm-card-label" htmlFor="np-amb-tipo">Tipo de ambiente</label>
            <select
              id="np-amb-tipo"
              className="mm-select"
              value={ambSigla}
              onChange={(ev) => setAmbSigla(ev.target.value)}
            >
              {SIGLAS_AMBIENTES.map((s) => (
                <option key={s.sigla} value={s.sigla}>
                  {s.nome} ({s.sigla})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mm-card-label" htmlFor="np-amb-nome">Nome do ambiente</label>
            <input
              id="np-amb-nome"
              className="mm-input"
              value={ambNome}
              onChange={(ev) => setAmbNome(ev.target.value)}
              placeholder={nomeAmbienteAuto(ambSigla, ambientes)}
            />
          </div>
          <div>
            <label className="mm-card-label" htmlFor="np-amb-status">Status</label>
            <select
              id="np-amb-status"
              className="mm-select"
              value={ambStatus}
              onChange={(ev) => setAmbStatus(ev.target.value)}
            >
              {STATUS_AMBIENTE.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mm-card-label" htmlFor="np-amb-caixa">Caixa</label>
            <input id="np-amb-caixa" className="mm-input" value={ambCaixa} onChange={(ev) => setAmbCaixa(ev.target.value)} placeholder="Ex.: MDF Branco TX" />
          </div>
          <div>
            <label className="mm-card-label" htmlFor="np-amb-portas">Portas / frentes</label>
            <input id="np-amb-portas" className="mm-input" value={ambPortas} onChange={(ev) => setAmbPortas(ev.target.value)} placeholder="Ex.: Laca fosca Off White" />
          </div>
          <div>
            <label className="mm-card-label" htmlFor="np-amb-puxador">Puxador</label>
            <input id="np-amb-puxador" className="mm-input" value={ambPuxador} onChange={(ev) => setAmbPuxador(ev.target.value)} placeholder="Ex.: Zen perfil cava" />
          </div>
          <div>
            <label className="mm-card-label" htmlFor="np-amb-ferragens">Ferragens</label>
            <input id="np-amb-ferragens" className="mm-input" value={ambFerragens} onChange={(ev) => setAmbFerragens(ev.target.value)} placeholder="Ex.: Häfele · corrediça oculta" />
          </div>
          <div style={{ display: "flex", alignItems: "flex-end" }}>
            <button type="button" className="mm-btn" onClick={adicionarAmbiente}>
              + Adicionar ambiente
            </button>
          </div>
        </div>
        {ambientes.length > 0 && (
          <div className="mm-table-wrap" style={{ marginTop: 12 }}>
            <table className="mm-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Ambiente</th>
                  <th>Status</th>
                  <th>Caixa</th>
                  <th>Portas / frentes</th>
                  <th>Puxador</th>
                  <th>Ferragens</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {ambientes.map((a, i) => (
                  <tr key={i}>
                    <td>{a.codigo || "—"}</td>
                    <td>{a.nome}</td>
                    <td>{a.status}</td>
                    <td>{a.caixa || "—"}</td>
                    <td>{a.portas || "—"}</td>
                    <td>{a.puxador || "—"}</td>
                    <td>{a.ferragens || "—"}</td>
                    <td>
                      <button
                        type="button"
                        aria-label="Remover ambiente"
                        style={{ border: "none", background: "none", cursor: "pointer", fontWeight: 800 }}
                        onClick={() => setAmbientes((prev) => prev.filter((_, j) => j !== i))}
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button type="submit" className="mm-btn mm-btn-primary" disabled={salvando}>
          {salvando ? "Salvando…" : "Salvar projeto"}
        </button>
        <span className="mm-sub" style={{ alignSelf: "center" }}>
          Depois de salvar, você vai para o detalhe do projeto na tela Clientes.
        </span>
      </div>
    </form>
  );
}
