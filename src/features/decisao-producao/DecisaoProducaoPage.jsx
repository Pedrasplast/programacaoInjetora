import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  Factory,
  Gauge,
  LoaderCircle,
  RefreshCw,
  Search,
  TriangleAlert,
} from "lucide-react";
import { supabase } from "../../lib/supabaseClient";
import {
  CENARIOS_PRODUCAO,
  obterMaquinaPrincipal,
  obterRecomendacao,
  simularFilaCenario,
} from "./calculosCenarios";
import "./DecisaoProducaoPage.css";

function formatarNumero(valor, casas = 0) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

function formatarHoras(valor) {
  const horas = Number(valor || 0);
  if (!Number.isFinite(horas) || horas <= 0) return "-";
  const minutos = Math.ceil(horas * 60);
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return `${h}h ${String(m).padStart(2, "0")}min`;
}

function formatarDataHora(valor) {
  if (!valor) return "-";
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return "-";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(data);
}

function formatarData(valor) {
  if (!valor) return "-";
  const match = String(valor).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : String(valor);
}

function dataLocalInput(data = new Date()) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  const hora = String(data.getHours()).padStart(2, "0");
  const minuto = String(data.getMinutes()).padStart(2, "0");
  return `${ano}-${mes}-${dia}T${hora}:${minuto}`;
}

function DecisaoProducaoPage() {
  const [necessidades, setNecessidades] = useState([]);
  const [capacidades, setCapacidades] = useState([]);
  const [produtosPendentes, setProdutosPendentes] = useState(new Set());
  const [pedidos, setPedidos] = useState([]);
  const [pedidoItens, setPedidoItens] = useState([]);
  const [disponibilidadePorMaquina, setDisponibilidadePorMaquina] = useState({});
  const [inicioSimulacao, setInicioSimulacao] = useState(() => dataLocalInput());
  const [busca, setBusca] = useState("");
  const [somenteComNecessidade, setSomenteComNecessidade] = useState(true);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const carregarDados = useCallback(async () => {
    setCarregando(true);
    setErro("");

    try {
      const [
        resultadoNecessidades,
        resultadoCapacidades,
        resultadoPedidos,
        resultadoProgramacoes,
      ] = await Promise.all([
        supabase.from("vw_necessidades_producao").select("*"),
        supabase.from("vw_capacidade_produto_injetora").select("*"),
        supabase.from("pedidos").select("*").in("status", ["aberto", "parcial"]),
        supabase
          .from("programacoes")
          .select("id,status")
          .in("status", ["aprovada", "em_execucao"]),
      ]);

      for (const resultado of [
        resultadoNecessidades,
        resultadoCapacidades,
        resultadoPedidos,
        resultadoProgramacoes,
      ]) {
        if (resultado.error) throw resultado.error;
      }

      const listaNecessidades = resultadoNecessidades.data || [];
      const idsProdutos = listaNecessidades.map((item) => item.produto_id).filter(Boolean);

      let pendentes = [];
      if (idsProdutos.length > 0) {
        const resultadoProdutos = await supabase
          .from("produtos")
          .select("id,configuracao_producao_pendente")
          .in("id", idsProdutos);
        if (resultadoProdutos.error) throw resultadoProdutos.error;
        pendentes = (resultadoProdutos.data || [])
          .filter((item) => Boolean(item.configuracao_producao_pendente))
          .map((item) => item.id);
      }

      const listaPedidos = resultadoPedidos.data || [];
      let listaItens = [];
      if (listaPedidos.length > 0) {
        const resultadoItens = await supabase
          .from("pedido_itens")
          .select("*")
          .in("pedido_id", listaPedidos.map((pedido) => pedido.id));
        if (resultadoItens.error) throw resultadoItens.error;
        listaItens = resultadoItens.data || [];
      }

      const programacoesAtivas = resultadoProgramacoes.data || [];
      let itensProgramados = [];
      if (programacoesAtivas.length > 0) {
        const resultadoItensProgramados = await supabase
          .from("programacao_itens")
          .select("*")
          .in("programacao_id", programacoesAtivas.map((item) => item.id));
        if (resultadoItensProgramados.error) throw resultadoItensProgramados.error;
        itensProgramados = resultadoItensProgramados.data || [];
      }

      const disponibilidade = {};
      itensProgramados.forEach((item) => {
        const maquinaId = item.injetora_id || item.injetoraId;
        const fim = item.fim_previsto || item.fim;
        if (!maquinaId || !fim) return;
        if (!disponibilidade[maquinaId] || new Date(fim) > new Date(disponibilidade[maquinaId])) {
          disponibilidade[maquinaId] = fim;
        }
      });

      setNecessidades(listaNecessidades);
      setCapacidades(resultadoCapacidades.data || []);
      setProdutosPendentes(new Set(pendentes));
      setPedidos(listaPedidos);
      setPedidoItens(listaItens);
      setDisponibilidadePorMaquina(disponibilidade);
    } catch (error) {
      console.error("Erro ao carregar decisão de produção:", error);
      setErro(error?.message || "Não foi possível carregar os dados para tomada de decisão.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const capacidadesPorProduto = useMemo(() => {
    const mapa = new Map();
    capacidades.forEach((capacidade) => {
      if (!capacidade.produto_id) return;
      if (!mapa.has(capacidade.produto_id)) mapa.set(capacidade.produto_id, []);
      mapa.get(capacidade.produto_id).push(capacidade);
    });
    return mapa;
  }, [capacidades]);

  const dadosPedidosPorProduto = useMemo(() => {
    const mapaPedidos = new Map(pedidos.map((pedido) => [pedido.id, pedido]));
    const mapa = new Map();

    pedidoItens.forEach((item) => {
      const pedido = mapaPedidos.get(item.pedido_id);
      if (!item.produto_id || !pedido) return;

      if (!mapa.has(item.produto_id)) {
        mapa.set(item.produto_id, {
          dataEntrega: null,
          prioridade: 3,
          pedidos: new Set(),
        });
      }

      const atual = mapa.get(item.produto_id);
      if (
        pedido.data_entrega &&
        (!atual.dataEntrega || pedido.data_entrega < atual.dataEntrega)
      ) {
        atual.dataEntrega = pedido.data_entrega;
      }

      const prioridade = Number(pedido.prioridade || 3);
      if (prioridade < atual.prioridade) atual.prioridade = prioridade;
      atual.pedidos.add(pedido.id);
    });

    return mapa;
  }, [pedidos, pedidoItens]);

  const itensBase = useMemo(() => {
    return necessidades
      .map((necessidade) => {
        const necessidadeProducao = Number(necessidade.necessidade_producao || 0);
        const maquinas = capacidadesPorProduto.get(necessidade.produto_id) || [];
        const maquina = obterMaquinaPrincipal(maquinas);
        const capacidadeHora = Number(maquina?.capacidade_un_hora || 0);
        const setupMinutos = Number(
          maquina?.setup_minutos || maquina?.setup_minutos_planejado || 0,
        );
        const horasProducao =
          capacidadeHora > 0 && necessidadeProducao > 0
            ? necessidadeProducao / capacidadeHora
            : 0;
        const horasTotais = horasProducao + setupMinutos / 60;
        const dadosPedido = dadosPedidosPorProduto.get(necessidade.produto_id) || {
          dataEntrega: null,
          prioridade: 3,
          pedidos: new Set(),
        };

        return {
          ...necessidade,
          necessidadeProducao,
          maquinas,
          maquina,
          capacidadeHora,
          setupMinutos,
          horasProducao,
          horasTotais,
          dataEntrega: dadosPedido.dataEntrega,
          prioridade: dadosPedido.prioridade,
          quantidadePedidos: dadosPedido.pedidos.size,
          configuracaoPendente: produtosPendentes.has(necessidade.produto_id),
        };
      })
      .sort((a, b) => {
        if (a.configuracaoPendente !== b.configuracaoPendente) {
          return a.configuracaoPendente ? 1 : -1;
        }
        if (a.dataEntrega && b.dataEntrega && a.dataEntrega !== b.dataEntrega) {
          return a.dataEntrega.localeCompare(b.dataEntrega);
        }
        if (a.dataEntrega && !b.dataEntrega) return -1;
        if (!a.dataEntrega && b.dataEntrega) return 1;
        if (a.prioridade !== b.prioridade) return a.prioridade - b.prioridade;
        return b.necessidadeProducao - a.necessidadeProducao;
      });
  }, [necessidades, capacidadesPorProduto, dadosPedidosPorProduto, produtosPendentes]);

  const simulacoes = useMemo(() => {
    const resultado = {};
    const itensValidos = itensBase.filter(
      (item) =>
        item.necessidadeProducao > 0 &&
        !item.configuracaoPendente &&
        item.maquina &&
        item.capacidadeHora > 0,
    );

    CENARIOS_PRODUCAO.forEach((cenario) => {
      resultado[cenario.id] = simularFilaCenario({
        itens: itensValidos,
        horasDia: cenario.horasDia,
        inicioSimulacao,
        disponibilidadePorMaquina,
      });
    });

    return resultado;
  }, [itensBase, inicioSimulacao, disponibilidadePorMaquina]);

  const itensComCenarios = useMemo(() => {
    return itensBase.map((item) => {
      const cenarios = {};
      CENARIOS_PRODUCAO.forEach((cenario) => {
        cenarios[cenario.id] = simulacoes[cenario.id]?.get(item.produto_id) || null;
      });

      let recomendacao;
      if (item.configuracaoPendente) {
        recomendacao = { tipo: "risco", texto: "Configuração pendente" };
      } else if (!item.maquina) {
        recomendacao = { tipo: "risco", texto: "Sem máquina" };
      } else {
        recomendacao = obterRecomendacao(cenarios, item.dataEntrega);
      }

      return { ...item, cenarios, recomendacao };
    });
  }, [itensBase, simulacoes]);

  const itensFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return itensComCenarios.filter((item) => {
      if (somenteComNecessidade && item.necessidadeProducao <= 0) return false;
      if (!termo) return true;
      return `${item.codigo || ""} ${item.descricao || ""} ${
        item.maquina?.injetora_codigo || ""
      }`
        .toLowerCase()
        .includes(termo);
    });
  }, [itensComCenarios, busca, somenteComNecessidade]);

  const resumo = useMemo(() => {
    const produzir = itensComCenarios.filter((item) => item.necessidadeProducao > 0);
    return {
      produtos: produzir.length,
      quantidade: produzir.reduce((soma, item) => soma + item.necessidadeProducao, 0),
      horas: produzir.reduce((soma, item) => soma + item.horasTotais, 0),
      riscos24: produzir.filter((item) => item.recomendacao.tipo === "risco").length,
    };
  }, [itensComCenarios]);

  if (carregando) {
    return (
      <div className="decisao-loading">
        <LoaderCircle size={30} className="app-spinner" />
        <span>Calculando cenários de produção...</span>
      </div>
    );
  }

  return (
    <div className="decisao-page">
      <section className="decisao-header">
        <div>
          <span className="decisao-eyebrow">Planejamento gerencial</span>
          <h1>Decisão de Produção</h1>
          <p>
            Prioriza o que precisa ser produzido e compara início e término nos
            cenários de 17h, 22h e 24h por dia.
          </p>
        </div>

        <button type="button" className="decisao-refresh" onClick={carregarDados}>
          <RefreshCw size={17} />
          Recalcular
        </button>
      </section>

      {erro && (
        <div className="decisao-alert">
          <AlertCircle size={18} />
          {erro}
        </div>
      )}

      <section className="decisao-resumo">
        <div>
          <span>Produtos a produzir</span>
          <strong>{resumo.produtos}</strong>
        </div>
        <div>
          <span>Quantidade total</span>
          <strong>{formatarNumero(resumo.quantidade)}</strong>
        </div>
        <div>
          <span>Horas líquidas + setup</span>
          <strong>{formatarHoras(resumo.horas)}</strong>
        </div>
        <div className={resumo.riscos24 > 0 ? "critico" : ""}>
          <span>Riscos em 24h</span>
          <strong>{resumo.riscos24}</strong>
        </div>
      </section>

      <section className="decisao-toolbar">
        <div className="decisao-inicio">
          <CalendarClock size={18} />
          <label>Início da simulação</label>
          <input
            type="datetime-local"
            value={inicioSimulacao}
            onChange={(event) => setInicioSimulacao(event.target.value)}
          />
        </div>

        <div className="decisao-search">
          <Search size={18} />
          <input
            type="search"
            placeholder="Produto ou máquina..."
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
          />
        </div>

        <label className="decisao-checkbox">
          <input
            type="checkbox"
            checked={somenteComNecessidade}
            onChange={(event) => setSomenteComNecessidade(event.target.checked)}
          />
          Somente com necessidade
        </label>
      </section>

      <section className="decisao-nota">
        <TriangleAlert size={18} />
        <span>
          A fila é ordenada por data de entrega, prioridade e necessidade. Cada
          produto usa sua máquina principal configurada. Programações aprovadas
          ou em execução já ocupam a máquina antes desta projeção.
        </span>
      </section>

      <section className="decisao-table-wrapper">
        <table className="decisao-table">
          <thead>
            <tr>
              <th>Ordem</th>
              <th>Produto</th>
              <th>Entrega</th>
              <th>Produzir</th>
              <th>Máquina</th>
              <th>Cap./h</th>
              <th>Tempo</th>
              <th>17h/dia</th>
              <th>22h/dia</th>
              <th>24h/dia</th>
              <th>Decisão</th>
            </tr>
          </thead>
          <tbody>
            {itensFiltrados.map((item, indice) => (
              <tr key={item.produto_id}>
                <td>
                  <span className="decisao-ordem">{indice + 1}</span>
                </td>
                <td className="decisao-produto">
                  <strong>{item.codigo}</strong>
                  <span>{item.descricao}</span>
                  <small>{item.quantidadePedidos} pedido(s) aberto(s)</small>
                </td>
                <td>{formatarData(item.dataEntrega)}</td>
                <td>
                  <strong>{formatarNumero(item.necessidadeProducao)}</strong>
                  <small>{item.unidade || "UN"}</small>
                </td>
                <td>
                  {item.maquina ? (
                    <div className="decisao-maquina">
                      <Factory size={16} />
                      <strong>{item.maquina.injetora_codigo || "-"}</strong>
                    </div>
                  ) : (
                    <span className="decisao-sem-maquina">Sem máquina</span>
                  )}
                </td>
                <td>
                  {item.capacidadeHora > 0
                    ? formatarNumero(item.capacidadeHora, 1)
                    : "-"}
                </td>
                <td>
                  <strong>{formatarHoras(item.horasTotais)}</strong>
                  {item.setupMinutos > 0 && <small>Setup {item.setupMinutos} min</small>}
                </td>

                {CENARIOS_PRODUCAO.map((cenario) => {
                  const dados = item.cenarios[cenario.id];
                  return (
                    <td key={cenario.id} className="decisao-cenario">
                      {dados ? (
                        <>
                          <span>Início</span>
                          <strong>{formatarDataHora(dados.inicio)}</strong>
                          <span>Fim</span>
                          <strong>{formatarDataHora(dados.fim)}</strong>
                        </>
                      ) : (
                        "-"
                      )}
                    </td>
                  );
                })}

                <td>
                  <span className={`decisao-recomendacao ${item.recomendacao.tipo}`}>
                    {item.recomendacao.texto}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {itensFiltrados.length === 0 && (
        <section className="decisao-vazio">
          <Gauge size={34} />
          <strong>Nenhum produto encontrado</strong>
          <span>Não há itens para os filtros atuais.</span>
        </section>
      )}
    </div>
  );
}

export default DecisaoProducaoPage;