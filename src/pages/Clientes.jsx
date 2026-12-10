// Tela Clientes — lista de clientes/projetos à esquerda e detalhe à direita
// (mockup "Clientes"): valor do orçamento, etapa atual, arquiteto/RT,
// responsável, andamento nas 11 etapas e tabela de ambientes com status,
// caixa, portas/frentes, puxador e ferragens.
// O gestor pode avançar a etapa ou marcar o projeto como perdido daqui;
// em dados fictícios a mudança vale só na tela, em dados reais ela é
// gravada no Firestore (com histórico) e recarrega a lista.
import { useEffect, useState } from "react";
import {
  ETAPAS_FLUXO,
  diasEntre,
  etapaPorOrdem,
  formatarData,
  formatarValor,
  podeMarcarPerdido,
} from "../data/montemor";

export default function Clientes({
  projetos,
  usandoExemplo,
  onAvancarEtapa,
  projetoSelecionadoId,
  // modo: "admin" (tudo) | "equipe" (registra atualização da sua parte) |
  // "cliente" (só acompanha os próprios projetos, sem RT e sem controles).
  modo = "admin",
  onRegistrarAtualizacao,
}) {
  const permitirAvancar = modo === "admin";
  const permitirAtualizacao = modo === "equipe";
  const ocultarRT = modo === "cliente";
  const lista = projetos || [];
  const [selecionadoId, setSelecionadoId] = useState(null);
  const [observacao, setObservacao] = useState("");
  const [msg, setMsg] = useState(null);
  const [avancando, setAvancando] = useState(false);
  const [textoAtualizacao, setTextoAtualizacao] = useState("");
  const [atualizacaoVisivelCliente, setAtualizacaoVisivelCliente] = useState(true);
  const [registrandoAtualizacao, setRegistrandoAtualizacao] = useState(false);

  useEffect(() => {
    // Depois de criar um projeto, o App pede para abrir o detalhe dele.
    if (projetoSelecionadoId && lista.some((p) => p.id === projetoSelecionadoId)) {
      setSelecionadoId(projetoSelecionadoId);
      return;
    }
    if (lista.length > 0 && !lista.some((p) => p.id === selecionadoId)) {
      setSelecionadoId(lista[0].id);
    }
  }, [lista, selecionadoId, projetoSelecionadoId]);

  const projeto = lista.find((p) => p.id === selecionadoId) || null;
  const etapaAtual = projeto ? etapaPorOrdem(projeto.etapa) : null;
  const proxima = projeto && projeto.etapa < 11 ? etapaPorOrdem(projeto.etapa + 1) : null;

  async function mudarEtapa(destino) {
    if (!projeto) return;
    setAvancando(true);
    setMsg(null);
    try {
      await onAvancarEtapa(projeto, destino, observacao.trim());
      setMsg({
        ok: true,
        texto:
          destino === 99
            ? "Projeto marcado como Perdido."
            : `Projeto avançado para "${etapaPorOrdem(destino)?.nome}".`,
      });
      setObservacao("");
    } catch (err) {
      setMsg({ ok: false, texto: "Não foi possível mudar a etapa: " + err.message });
    } finally {
      setAvancando(false);
    }
  }

  // A equipe registra como está a sua parte do trabalho (não muda a etapa —
  // isso é decisão do gestor). Pode marcar se o cliente pode ver.
  async function registrarAtualizacao() {
    if (!projeto || !textoAtualizacao.trim()) return;
    setRegistrandoAtualizacao(true);
    setMsg(null);
    try {
      await onRegistrarAtualizacao(projeto, textoAtualizacao.trim(), atualizacaoVisivelCliente);
      setMsg({ ok: true, texto: "Atualização registrada." });
      setTextoAtualizacao("");
    } catch (err) {
      setMsg({ ok: false, texto: "Não foi possível registrar: " + err.message });
    } finally {
      setRegistrandoAtualizacao(false);
    }
  }

  // Atualizações do projeto: o cliente só vê as marcadas como visíveis.
  const atualizacoesVisiveis = (projeto?.atualizacoes || []).filter(
    (a) => modo !== "cliente" || a.visivelCliente
  );

  return (
    <div className="mm-grid-clientes">
      <div className="mm-card" style={{ padding: 10 }}>
        <span className="mm-card-label" style={{ padding: "6px 12px 0", display: "block" }}>
          Clientes
        </span>
        {lista.length === 0 && <p className="mm-sub" style={{ padding: 12 }}>Nenhum projeto por aqui ainda.</p>}
        {lista.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`mm-cliente-item${p.id === selecionadoId ? " ativo" : ""}`}
            onClick={() => {
              setSelecionadoId(p.id);
              setMsg(null);
            }}
          >
            <b>{p.residencia}</b>
            <span>{etapaPorOrdem(p.etapa)?.nome || "—"}</span>
          </button>
        ))}
      </div>

      <div>
        {!projeto && <div className="mm-card"><p className="mm-sub">Selecione um cliente na lista ao lado.</p></div>}

        {projeto && (
          <>
            <div className="mm-card">
              <div className="mm-topo">
                <div>
                  <span className="mm-card-label">Cliente</span>
                  <h1 className="mm-h1">{projeto.residencia}</h1>
                  <p className="mm-sub" style={{ margin: "6px 0 0" }}>
                    {projeto.clienteNome} · Origem: {projeto.origem || "—"}
                    {projeto.codigo ? ` · ${projeto.codigo}` : ""}
                  </p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span className="mm-card-label">Valor do orçamento</span>
                  <div className="mm-card-num" style={{ fontSize: 28 }}>
                    {formatarValor(projeto.valorOrcamento)}
                  </div>
                </div>
              </div>

              <div className="mm-detail-cards">
                <div className="mm-detail-card">
                  <span className="mm-card-label">Etapa atual</span>
                  <b>{etapaAtual?.nome || "—"}</b>
                  <div className="mm-sub">
                    há {diasEntre(projeto.dataEntradaEtapa)} {diasEntre(projeto.dataEntradaEtapa) === 1 ? "dia" : "dias"} nesta etapa
                    {projeto.prazoEntrega ? ` · entrega prevista ${formatarData(projeto.prazoEntrega)}` : ""}
                  </div>
                </div>
                <div className="mm-detail-card">
                  <span className="mm-card-label">Arquiteto / especificador</span>
                  <b>{projeto.arquiteto || "—"}</b>
                </div>
                {!ocultarRT && (
                  <div className="mm-detail-card">
                    <span className="mm-card-label">Reserva técnica (RT)</span>
                    <b>{projeto.rt || "—"}</b>
                  </div>
                )}
                <div className="mm-detail-card">
                  <span className="mm-card-label">Responsável</span>
                  <b>{projeto.responsavel || "—"}</b>
                  <div className="mm-sub">{etapaAtual ? `Departamento: ${etapaAtual.departamento}` : ""}</div>
                </div>
              </div>
            </div>

            <div className="mm-card" style={{ marginTop: 14 }}>
              <h2 className="mm-h2">Andamento — 11 etapas</h2>
              {projeto.etapa === 99 ? (
                <p>
                  <span className="mm-tag mm-tag-vermelha">Perdido</span>{" "}
                  <span className="mm-sub">Este projeto foi marcado como perdido.</span>
                </p>
              ) : (
                <div className="mm-stepper">
                  {ETAPAS_FLUXO.map((etapa) => {
                    const estado =
                      etapa.ordem < projeto.etapa ? "feito" : etapa.ordem === projeto.etapa ? "atual" : "";
                    return (
                      <div className={`mm-step ${estado}`} key={etapa.ordem}>
                        <div className="mm-step-circle">{etapa.ordem}</div>
                        <div className="mm-step-label">{etapa.nome}</div>
                      </div>
                    );
                  })}
                </div>
              )}

              {permitirAvancar && (
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
                  <input
                    className="mm-input"
                    style={{ flex: "1 1 220px" }}
                    placeholder="Observação da mudança de etapa (opcional)"
                    value={observacao}
                    onChange={(e) => setObservacao(e.target.value)}
                  />
                  {proxima && (
                    <button className="mm-btn mm-btn-primary" disabled={avancando} onClick={() => mudarEtapa(proxima.ordem)}>
                      Avançar para {proxima.nome}
                    </button>
                  )}
                  {podeMarcarPerdido(projeto.etapa) && (
                    <button className="mm-btn mm-btn-danger" disabled={avancando} onClick={() => mudarEtapa(99)}>
                      Marcar como perdido
                    </button>
                  )}
                </div>
              )}
              {permitirAtualizacao && (
                <div style={{ marginTop: 14 }}>
                  <label className="mm-card-label" htmlFor="atualizacao-texto">
                    Como está a sua parte do trabalho?
                  </label>
                  <textarea
                    id="atualizacao-texto"
                    className="mm-input"
                    rows={2}
                    style={{ marginTop: 6 }}
                    placeholder="Ex.: Cozinha em produção, previsão de entrega na sexta."
                    value={textoAtualizacao}
                    onChange={(e) => setTextoAtualizacao(e.target.value)}
                  />
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginTop: 10 }}>
                    <label style={{ fontSize: 13, display: "flex", gap: 6, alignItems: "center" }}>
                      <input
                        type="checkbox"
                        checked={atualizacaoVisivelCliente}
                        onChange={(e) => setAtualizacaoVisivelCliente(e.target.checked)}
                      />
                      O cliente pode ver esta atualização
                    </label>
                    <button
                      className="mm-btn mm-btn-primary"
                      disabled={registrandoAtualizacao || !textoAtualizacao.trim()}
                      onClick={registrarAtualizacao}
                    >
                      {registrandoAtualizacao ? "Registrando…" : "Registrar atualização"}
                    </button>
                  </div>
                </div>
              )}
              {msg && <div className={`mm-msg${msg.ok ? "" : " erro"}`}>{msg.texto}</div>}
              {atualizacoesVisiveis.length > 0 && (
                <div style={{ marginTop: 14 }}>
                  <h3 className="mm-h2" style={{ fontSize: 15 }}>Atualizações</h3>
                  {atualizacoesVisiveis.map((a, i) => (
                    <div className="mm-linha" key={i}>
                      <span>
                        {a.texto}
                        <br />
                        <span className="mm-sub">
                          {a.autor || "Equipe"}
                          {a.dataHora ? ` · ${new Date(a.dataHora).toLocaleDateString("pt-BR")}` : ""}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {usandoExemplo && (
                <p className="mm-sub" style={{ marginTop: 10 }}>
                  Dados fictícios: a mudança de etapa aqui vale só nesta tela.
                </p>
              )}
            </div>

            <div className="mm-card" style={{ marginTop: 14 }}>
              <div className="mm-topo">
                <h2 className="mm-h2" style={{ margin: 0 }}>
                  Projeto {projeto.codigo || "01"} — {projeto.tituloProjeto || "Interiores"}
                </h2>
                <span className="mm-sub">{(projeto.ambientes || []).length} ambientes</span>
              </div>
              {(projeto.ambientes || []).length === 0 ? (
                <p className="mm-sub">Os ambientes deste projeto ainda não foram cadastrados.</p>
              ) : (
                <div className="mm-table-wrap">
                  <table className="mm-table">
                    <thead>
                      <tr>
                        <th>Ambiente</th>
                        <th>Status</th>
                        <th>Caixa</th>
                        <th>Portas / frentes</th>
                        <th>Puxador</th>
                        <th>Ferragens</th>
                      </tr>
                    </thead>
                    <tbody>
                      {projeto.ambientes.map((amb, i) => (
                        <tr key={i}>
                          <td><b>{amb.nome}</b></td>
                          <td>{amb.status || "—"}</td>
                          <td>{amb.caixa || "—"}</td>
                          <td>{amb.portas || "—"}</td>
                          <td>{amb.puxador || "—"}</td>
                          <td>{amb.ferragens || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {projeto.etapa === 7 && (
                <p className="mm-sub" style={{ marginTop: 10 }}>
                  Projeto em execução no Projeto Executivo.
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
