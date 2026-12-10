// Painel dos sócios — visão geral da operação (mockup "Painel dos sócios").
// Cards: leads ativos, em projeto/orçamento, em execução e chamados abertos;
// "Clientes por etapa" (barras por etapa do fluxo de 12 etapas + Perdidos);
// "Próximas montagens" e "Orçamentos aguardando retorno".
// Os números são calculados dos projetos recebidos (reais do Firestore ou
// fictícios, quando ainda não há projetos cadastrados).
import { ETAPAS, ETAPAS_FLUXO, etapaPorOrdem, formatarValor } from "../data/montemor";
import { CHAMADOS_ABERTOS, PROXIMAS_MONTAGENS, orcamentosAguardandoRetorno } from "../data/dadosExemplo";

function semanaAtual() {
  const hoje = new Date();
  const dia = hoje.getDay();
  const segunda = new Date(hoje);
  segunda.setDate(hoje.getDate() - (dia === 0 ? 6 : dia - 1));
  const sexta = new Date(segunda);
  sexta.setDate(segunda.getDate() + 4);
  const fmt = (d) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  return `Semana de ${fmt(segunda)} a ${fmt(sexta)}`;
}

export default function PainelSocios({ projetos }) {
  const lista = projetos || [];

  const leadsAtivos = lista.filter((p) => p.etapa === 1 || p.etapa === 2).length;
  const emProjeto = lista.filter((p) => p.etapa >= 4 && p.etapa <= 7).length;
  const emExecucao = lista.filter((p) => p.etapa >= 7 && p.etapa <= 11).length;
  const aguardando = orcamentosAguardandoRetorno(lista);
  const valorEmAberto = aguardando.reduce((s, o) => s + (o.valor || 0), 0);

  const porEtapa = ETAPAS.map((etapa) => ({
    ...etapa,
    total: lista.filter((p) => p.etapa === etapa.ordem).length,
  }));
  const maior = Math.max(1, ...porEtapa.map((e) => e.total));

  return (
    <div>
      <div className="mm-topo">
        <div>
          <span className="mm-kicker">Painel dos sócios</span>
          <h1 className="mm-h1">Visão geral da operação</h1>
        </div>
        <span className="mm-sub">{semanaAtual()}</span>
      </div>

      <div className="mm-cards">
        <div className="mm-card">
          <span className="mm-card-label">Leads ativos</span>
          <div className="mm-card-num">{leadsAtivos}</div>
          <div className="mm-card-sub">captação e qualificação</div>
        </div>
        <div className="mm-card">
          <span className="mm-card-label">Em projeto / orçamento</span>
          <div className="mm-card-num">{emProjeto}</div>
          <div className="mm-card-sub">{formatarValor(valorEmAberto)} em aberto</div>
        </div>
        <div className="mm-card">
          <span className="mm-card-label">Em execução</span>
          <div className="mm-card-num">{emExecucao}</div>
          <div className="mm-card-sub">PE, compras, produção, montagem</div>
        </div>
        <div className="mm-card">
          <span className="mm-card-label">Chamados abertos</span>
          <div className="mm-card-num">{CHAMADOS_ABERTOS.length}</div>
          <div className="mm-card-sub">assistência técnica</div>
        </div>
      </div>

      <div className="mm-grid-painel">
        <div className="mm-card">
          <h2 className="mm-h2">Clientes por etapa</h2>
          {porEtapa.map((etapa) => {
            const cor =
              etapa.ordem === 99 ? "#a8a29e" : etapa.ordem <= 6 ? "#8a6d3b" : "#4c7a5b";
            return (
              <div className="mm-bar-row" key={etapa.ordem}>
                <span>
                  {etapa.ordem === 99 ? "Perdidos" : `${etapa.ordem}. ${etapa.nome}`}
                </span>
                <div className="mm-bar-track">
                  <div
                    className="mm-bar-fill"
                    style={{ width: `${(etapa.total / maior) * 100}%`, background: cor }}
                  />
                </div>
                <b>{etapa.total}</b>
              </div>
            );
          })}
          <p className="mm-sub" style={{ marginTop: 10 }}>
            {lista.length} {lista.length === 1 ? "projeto" : "projetos"} no total.
            Clique em um cliente no menu Clientes para ver o detalhe.
          </p>
        </div>

        <div>
          <div className="mm-card" style={{ marginBottom: 14 }}>
            <h2 className="mm-h2">Próximas montagens</h2>
            {PROXIMAS_MONTAGENS.map((m, i) => (
              <div className="mm-montagem" key={i}>
                <div className="mm-data">
                  <b>{m.dia}</b>
                  <span>{m.diaSemana}</span>
                </div>
                <div>
                  <b>{m.projeto}</b>
                  <div className="mm-sub">{m.detalhe}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="mm-card">
            <h2 className="mm-h2">Orçamentos aguardando retorno</h2>
            {aguardando.length === 0 && (
              <p className="mm-sub">Nenhum orçamento aguardando retorno no momento.</p>
            )}
            {aguardando.map((o) => (
              <div className="mm-linha" key={o.id}>
                <span>
                  {o.projeto} — {etapaPorOrdem(o.etapa)?.nome || ""}
                </span>
                <b>{formatarValor(o.valor)}</b>
              </div>
            ))}
          </div>

          <div className="mm-card" style={{ marginTop: 14 }}>
            <h2 className="mm-h2">Chamados abertos</h2>
            {CHAMADOS_ABERTOS.map((c) => (
              <div className="mm-linha" key={c.id}>
                <span>
                  {c.projeto} — {c.assunto}
                </span>
                <span className="mm-sub">{c.responsavel}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="mm-sub" style={{ marginTop: 16 }}>
        Etapas do fluxo: {ETAPAS_FLUXO.map((e) => e.nome).join(" → ")}.
      </p>
    </div>
  );
}
