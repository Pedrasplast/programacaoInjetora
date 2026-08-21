import React, { useCallback, useEffect, useMemo, useState } from "react";

import {
  CalendarDays,
  Clock3,
  Factory,
  Gauge,
  Layers3,
  LoaderCircle,
  Plus,
  RefreshCw,
  Route,
  Settings2,
  Trash2,
  TriangleAlert,
} from "lucide-react";

import { supabase } from "../../lib/supabaseClient";

import { simularProgramacao } from "./motorProgramacao";

import AprovacaoProgramacao from "./AprovacaoProgramacao";

import ProgramacoesSalvas from "./ProgramacoesSalvas";

import GanttProgramacao from "./GanttProgramacao";

import PaginacaoPadrao
  from "../../components/paginacao/PaginacaoPadrao";

import "./ProgramacaoPage.css";

const BLOCOS_POR_PAGINA =
  10;


/* =========================================================
   DATA LOCAL
========================================================= */

function obterDataHojeLocal() {
  const agora = new Date();

  const ano = agora.getFullYear();

  const mes = String(agora.getMonth() + 1).padStart(2, "0");

  const dia = String(agora.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

/* =========================================================
   SOMAR DIAS
========================================================= */

function somarDias(dataIso, quantidade) {
  if (!dataIso) {
    return "";
  }

  const [ano, mes, dia] = dataIso.split("-").map(Number);

  const data = new Date(ano, mes - 1, dia, 12, 0, 0, 0);

  data.setDate(data.getDate() + Number(quantidade || 0));

  const novoAno = data.getFullYear();

  const novoMes = String(data.getMonth() + 1).padStart(2, "0");

  const novoDia = String(data.getDate()).padStart(2, "0");

  return `${novoAno}-${novoMes}-${novoDia}`;
}

/* =========================================================
   FORMATAÇÃO DE NÚMERO
========================================================= */

function formatarNumero(valor, casas = 0) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    minimumFractionDigits: casas,

    maximumFractionDigits: casas,
  });
}

/* =========================================================
   FORMATAÇÃO DE DATA
========================================================= */

function formatarData(valor) {
  if (!valor) {
    return "-";
  }

  const texto = String(valor);

  const correspondencia = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (!correspondencia) {
    return texto;
  }

  return (
    `${correspondencia[3]}/` +
    `${correspondencia[2]}/` +
    `${correspondencia[1]}`
  );
}

/* =========================================================
   DATA E HORA
========================================================= */

function formatarDataHora(valor) {
  if (!valor) {
    return "-";
  }

  const data = new Date(valor);

  if (Number.isNaN(data.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",

    month: "2-digit",

    year: "numeric",

    hour: "2-digit",

    minute: "2-digit",
  }).format(data);
}

/* =========================================================
   MINUTOS
========================================================= */

function formatarMinutos(valor) {
  const total = Math.max(Math.round(Number(valor || 0)), 0);

  const horas = Math.floor(total / 60);

  const minutos = total % 60;

  return `${horas}h ` + `${String(minutos).padStart(2, "0")}min`;
}

/* =========================================================
   NORMALIZAR BLOCO
========================================================= */

function normalizarBloco(bloco) {
  return {
    ...bloco,

    injetoraId: bloco.injetora_id || bloco.injetoraId || null,

    produtoId: bloco.produto_id || bloco.produtoId || null,

    inicio: bloco.inicio_previsto || bloco.inicio || null,

    fim: bloco.fim_previsto || bloco.fim || null,

    quantidade: Number(bloco.quantidade_programada ?? bloco.quantidade ?? 0),

    minutos: Number(bloco.minutos_previstos ?? bloco.minutos ?? 0),

    setup: Number(
      bloco.setup_minutos_planejado ?? bloco.setup_minutos ?? bloco.setup ?? 0,
    ),
  };
}

/* =========================================================
   AGRUPAR BLOCOS POR INJETORA
========================================================= */

function agruparBlocos(blocos) {
  const mapa = new Map();

  (blocos || []).forEach((blocoOriginal) => {
    const bloco = normalizarBloco(blocoOriginal);

    if (!bloco.injetoraId) {
      return;
    }

    if (!mapa.has(bloco.injetoraId)) {
      mapa.set(bloco.injetoraId, []);
    }

    mapa.get(bloco.injetoraId).push(bloco);
  });

  mapa.forEach((lista) => {
    lista.sort((a, b) => new Date(a.inicio) - new Date(b.inicio));
  });

  return mapa;
}

/* =========================================================
   COMPONENTE
========================================================= */

function ProgramacaoPage({
  perfilUsuario = "consulta",
}) {

  const podePlanejar =
    [
      "administrador",
      "programador",
    ].includes(
      perfilUsuario,
    );


  const podeAlterarMaquinas =
    podePlanejar;


  const podeAprovar =
    podePlanejar;


  const podeCancelar =
    [
      "administrador",
      "programador",
    ].includes(
      perfilUsuario,
    );


  const podeIniciar =
    [
      "administrador",
      "producao",
    ].includes(
      perfilUsuario,
    );


  const somenteConsulta =
    perfilUsuario ===
    "consulta";

  const [dataInicio, setDataInicio] = useState(obterDataHojeLocal());

  const [horizonteDias, setHorizonteDias] = useState(30);

  const [simulando, setSimulando] = useState(false);

  const [erro, setErro] = useState("");

  const [simulacao, setSimulacao] = useState(null);

  const [
    paginaBlocos,
    setPaginaBlocos,
  ] =
    useState(1);

  const [dadosBase, setDadosBase] = useState(null);

  const [injetoras, setInjetoras] = useState([]);

  const [necessidades, setNecessidades] = useState([]);

  const [necessidadesPendentesConfiguracao, setNecessidadesPendentesConfiguracao] =
    useState([]);

  const [capacidades, setCapacidades] = useState([]);

  /*
   * Estrutura:
   *
   * {
   *   produto_id: [
   *     injetora_id,
   *     injetora_id
   *   ]
   * }
   */

  const [injetorasExtrasPorProduto, setInjetorasExtrasPorProduto] = useState(
    {},
  );

  /*
   * Controla o select de máquina
   * extra de cada produto.
   */

  const [selecaoExtraPorProduto, setSelecaoExtraPorProduto] = useState({});

  /* =====================================================
     MAPA DAS INJETORAS
  ===================================================== */

  const mapaInjetoras = useMemo(() => {
    const mapa = new Map();

    injetoras.forEach((item) => {
      mapa.set(item.id, item);
    });

    return mapa;
  }, [injetoras]);

  /* =====================================================
     MAPA DAS NECESSIDADES / PRODUTOS
  ===================================================== */

  const mapaProdutos = useMemo(() => {
    const mapa = new Map();

    necessidades.forEach((item) => {
      mapa.set(item.produto_id, item);
    });

    return mapa;
  }, [necessidades]);

  /* =====================================================
     PRODUTOS PARA O GANTT
  ===================================================== */

  const produtosGantt = useMemo(
    () =>
      necessidades.map((item) => ({
        id: item.produto_id,

        codigo: item.codigo,

        descricao: item.descricao,

        unidade: item.unidade,
      })),
    [necessidades],
  );

  /* =====================================================
     RESUMO DAS CONFIGURAÇÕES PENDENTES
  ===================================================== */

  const resumoPendentesConfiguracao = useMemo(() => {
    const quantidade = necessidadesPendentesConfiguracao.reduce(
      (total, item) => total + Number(item.necessidade_producao || 0),
      0,
    );

    return {
      produtos: necessidadesPendentesConfiguracao.length,

      quantidade,
    };
  }, [necessidadesPendentesConfiguracao]);

  /* =====================================================
     DATA FINAL
  ===================================================== */

  const dataFim = useMemo(
    () => somarDias(dataInicio, Math.max(Number(horizonteDias) - 1, 0)),
    [dataInicio, horizonteDias],
  );

  /* =====================================================
     ENRIQUECER NECESSIDADES COM PEDIDOS
  ===================================================== */

  const enriquecerNecessidades = useCallback(
    (listaNecessidades, listaPedidos, listaPedidoItens) => {
      const mapaPedidos = new Map();

      listaPedidos.forEach((pedido) => {
        mapaPedidos.set(pedido.id, pedido);
      });

      return listaNecessidades.map((necessidade) => {
        const itensProduto = listaPedidoItens.filter(
          (item) => item.produto_id === necessidade.produto_id,
        );

        let prioridade = 3;

        let dataEntrega = null;

        itensProduto.forEach((item) => {
          const pedido = mapaPedidos.get(item.pedido_id);

          if (!pedido) {
            return;
          }

          const prioridadePedido = Number(pedido.prioridade || 3);

          if (prioridadePedido < prioridade) {
            prioridade = prioridadePedido;
          }

          if (pedido.data_entrega) {
            if (!dataEntrega || pedido.data_entrega < dataEntrega) {
              dataEntrega = pedido.data_entrega;
            }
          }
        });

        return {
          ...necessidade,

          prioridade,

          data_entrega: dataEntrega,
        };
      });
    },
    [],
  );

  /* =====================================================
     EXECUTAR MOTOR
  ===================================================== */

  const executarMotor = useCallback(
    (base, extras) => {
      if (!base) {
        return null;
      }

      /*
       * Enviamos também alguns aliases.
       *
       * Assim mantemos compatibilidade
       * com a estrutura atual do motor
       * sem alterar sua lógica.
       */

      const resultado = simularProgramacao({
        necessidades: base.necessidades,

        capacidades: base.capacidades,

        injetoras: base.injetoras,

        turnos: base.turnos,

        periodosPadrao: base.periodosPadrao,

        turnoPeriodosPadrao: base.periodosPadrao,

        calendario: base.calendario,

        calendarioTurnos: base.calendario,

        blocosOcupados: base.blocosOcupados,

        programacoesExistentes: base.blocosOcupados,

        itensProgramados: base.blocosOcupados,

        dataInicio,

        dataFim,

        horizonteDias: Number(horizonteDias),

        injetorasExtrasPorProduto: extras || {},
      });

      return resultado;
    },
    [dataInicio, dataFim, horizonteDias],
  );

  /* =====================================================
     CARREGAR DADOS E SIMULAR
  ===================================================== */

  const gerarProgramacao = useCallback(async () => {

    if (
      !podePlanejar
    ) {
      setErro(
        "Seu perfil não possui permissão para gerar uma nova programação.",
      );

      return;
    }


    setErro("");
    setSimulacao(null);
    setNecessidadesPendentesConfiguracao([]);

    if (!dataInicio) {
      setErro("Informe a data inicial da programação.");

      return;
    }


    const hoje =
      obterDataHojeLocal();


    if (
      dataInicio <
      hoje
    ) {
      setErro(
        "Não é permitido gerar uma programação com data inicial anterior à data de hoje.",
      );

      return;
    }


    const horizonte = Number(horizonteDias);

    if (!Number.isFinite(horizonte) || horizonte <= 0) {
      setErro("Informe um horizonte válido.");

      return;
    }

    setSimulando(true);

    try {
      /* =============================================
             NECESSIDADES
          ============================================= */

      const resultadoNecessidades = await supabase
        .from("vw_necessidades_producao")
        .select("*")
        .gt("necessidade_producao", 0)
        .order("necessidade_producao", {
          ascending: false,
        });

      if (resultadoNecessidades.error) {
        throw resultadoNecessidades.error;
      }

      const listaNecessidades = (resultadoNecessidades.data || []).map(
        (item) => ({
          ...item,

          necessidade_producao: Number(item.necessidade_producao || 0),

          estoque_atual: Number(item.estoque_atual || 0),

          estoque_minimo: Number(item.estoque_minimo || 0),

          pedidos_pendentes: Number(item.pedidos_pendentes || 0),

          quantidade_programada: Number(item.quantidade_programada || 0),
        }),
      );

      /* =============================================
             CONFIGURAÇÃO INDUSTRIAL DOS PRODUTOS

             Produto com configuração pendente pode
             aparecer como necessidade, mas NÃO entra
             no motor de programação.
          ============================================= */

      let mapaConfiguracaoPendente = new Map();

      if (listaNecessidades.length > 0) {
        const idsProdutos = listaNecessidades
          .map((item) => item.produto_id)
          .filter(Boolean);

        const resultadoConfiguracao = await supabase
          .from("produtos")
          .select("id, configuracao_producao_pendente")
          .in("id", idsProdutos);

        if (resultadoConfiguracao.error) {
          throw resultadoConfiguracao.error;
        }

        mapaConfiguracaoPendente = new Map(
          (resultadoConfiguracao.data || []).map((produto) => [
            produto.id,
            Boolean(produto.configuracao_producao_pendente),
          ]),
        );
      }

      const necessidadesComConfiguracao = listaNecessidades.map((item) => ({
        ...item,

        configuracao_producao_pendente: Boolean(
          mapaConfiguracaoPendente.get(item.produto_id),
        ),
      }));

      const necessidadesPendentes = necessidadesComConfiguracao.filter(
        (item) => item.configuracao_producao_pendente,
      );

      const listaNecessidadesProgramaveis = necessidadesComConfiguracao.filter(
        (item) => !item.configuracao_producao_pendente,
      );

      /* =============================================
             CAPACIDADES
          ============================================= */

      const resultadoCapacidades = await supabase
        .from("vw_capacidade_produto_injetora")
        .select("*");

      if (resultadoCapacidades.error) {
        throw resultadoCapacidades.error;
      }

      const listaCapacidades = resultadoCapacidades.data || [];

      /* =============================================
             INJETORAS
          ============================================= */

      const resultadoInjetoras = await supabase
        .from("injetoras")
        .select("*")
        .eq("ativa", true)
        .order("codigo", {
          ascending: true,
        });

      if (resultadoInjetoras.error) {
        throw resultadoInjetoras.error;
      }

      const listaInjetoras = resultadoInjetoras.data || [];

      /* =============================================
             TURNOS
          ============================================= */

      const resultadoTurnos = await supabase.from("turnos").select("*");

      if (resultadoTurnos.error) {
        throw resultadoTurnos.error;
      }

      /* =============================================
             PERÍODOS PADRÃO
          ============================================= */

      const resultadoPeriodos = await supabase
        .from("turno_periodos_padrao")
        .select("*");

      if (resultadoPeriodos.error) {
        throw resultadoPeriodos.error;
      }

      /* =============================================
             CALENDÁRIO
          ============================================= */

      const resultadoCalendario = await supabase
        .from("calendario_turnos")
        .select("*")
        .gte("data_operacao", dataInicio)
        .lte("data_operacao", dataFim);

      if (resultadoCalendario.error) {
        throw resultadoCalendario.error;
      }

      /* =============================================
             PEDIDOS ABERTOS / PARCIAIS
          ============================================= */

      const resultadoPedidos = await supabase
        .from("pedidos")
        .select("*")
        .in("status", ["aberto", "parcial"]);

      if (resultadoPedidos.error) {
        throw resultadoPedidos.error;
      }

      const listaPedidos = resultadoPedidos.data || [];

      /* =============================================
             ITENS DOS PEDIDOS
          ============================================= */

      let listaPedidoItens = [];

      if (listaPedidos.length > 0) {
        const idsPedidos = listaPedidos.map((pedido) => pedido.id);

        const resultadoItens = await supabase
          .from("pedido_itens")
          .select("*")
          .in("pedido_id", idsPedidos);

        if (resultadoItens.error) {
          throw resultadoItens.error;
        }

        listaPedidoItens = resultadoItens.data || [];
      }

      /* =============================================
             PROGRAMAÇÕES QUE OCUPAM CAPACIDADE
          ============================================= */

      const resultadoProgramacoes = await supabase
        .from("programacoes")
        .select("id,status")
        .in("status", ["aprovada", "em_execucao"]);

      if (resultadoProgramacoes.error) {
        throw resultadoProgramacoes.error;
      }

      const programacoesAtivas = resultadoProgramacoes.data || [];

      let blocosOcupados = [];

      if (programacoesAtivas.length > 0) {
        const idsProgramacoes = programacoesAtivas.map((item) => item.id);

        const resultadoBlocos = await supabase
          .from("programacao_itens")
          .select("*")
          .in("programacao_id", idsProgramacoes);

        if (resultadoBlocos.error) {
          throw resultadoBlocos.error;
        }

        blocosOcupados = resultadoBlocos.data || [];
      }

      /* =============================================
             PRIORIDADE E DATA DE ENTREGA
          ============================================= */

      const necessidadesEnriquecidas = enriquecerNecessidades(
        listaNecessidadesProgramaveis,
        listaPedidos,
        listaPedidoItens,
      );

      /* =============================================
             BASE DA SIMULAÇÃO
          ============================================= */

      const base = {
        necessidades: necessidadesEnriquecidas,

        capacidades: listaCapacidades,

        injetoras: listaInjetoras,

        turnos: resultadoTurnos.data || [],

        periodosPadrao: resultadoPeriodos.data || [],

        calendario: resultadoCalendario.data || [],

        blocosOcupados,
      };

      setDadosBase(base);

      setNecessidades(necessidadesEnriquecidas);

      setNecessidadesPendentesConfiguracao(necessidadesPendentes);

      setCapacidades(listaCapacidades);

      setInjetoras(listaInjetoras);

      /*
       * Ao gerar do zero,
       * mantemos somente máquinas
       * extras ainda válidas.
       */

      const extrasValidos = {};

      Object.entries(injetorasExtrasPorProduto).forEach(([produtoId, ids]) => {
        const produtoExiste = necessidadesEnriquecidas.some(
          (item) => item.produto_id === produtoId,
        );

        if (produtoExiste) {
          extrasValidos[produtoId] = ids;
        }
      });

      setInjetorasExtrasPorProduto(extrasValidos);

      /* =============================================
             SIMULAÇÃO
          ============================================= */

      const resultado = executarMotor(base, extrasValidos);

      setSimulacao(resultado);
    } catch (error) {
      console.error("Erro ao gerar programação:", error);

      setErro(error?.message || "Não foi possível gerar a programação.");
    } finally {
      setSimulando(false);
    }
  }, [
    dataInicio,
    dataFim,
    horizonteDias,
    enriquecerNecessidades,
    executarMotor,
    injetorasExtrasPorProduto,
    podePlanejar,
  ]);

  /* =====================================================
     RECALCULAR QUANDO MÁQUINA EXTRA MUDAR
  ===================================================== */

  useEffect(() => {
    if (!dadosBase) {
      return;
    }

    try {
      const resultado = executarMotor(dadosBase, injetorasExtrasPorProduto);

      setSimulacao(resultado);
    } catch (error) {
      console.error("Erro ao recalcular programação:", error);

      setErro(error?.message || "Não foi possível recalcular a programação.");
    }
  }, [dadosBase, injetorasExtrasPorProduto, executarMotor]);

  /* =====================================================
     CAPACIDADES POR PRODUTO
  ===================================================== */

  const capacidadesPorProduto = useMemo(() => {
    const mapa = new Map();

    capacidades.forEach((capacidade) => {
      const produtoId = capacidade.produto_id;

      if (!produtoId) {
        return;
      }

      if (!mapa.has(produtoId)) {
        mapa.set(produtoId, []);
      }

      mapa.get(produtoId).push(capacidade);
    });

    mapa.forEach((lista) => {
      lista.sort((a, b) => {
        const prioridadeA = Number(a.prioridade_maquina ?? 999);

        const prioridadeB = Number(b.prioridade_maquina ?? 999);

        if (prioridadeA !== prioridadeB) {
          return prioridadeA - prioridadeB;
        }

        const capacidadeA = Number(a.capacidade_un_hora || 0);

        const capacidadeB = Number(b.capacidade_un_hora || 0);

        if (capacidadeA !== capacidadeB) {
          return capacidadeB - capacidadeA;
        }

        return String(a.injetora_codigo || "").localeCompare(
          String(b.injetora_codigo || ""),
          "pt-BR",
          {
            numeric: true,
          },
        );
      });
    });

    return mapa;
  }, [capacidades]);

  /* =====================================================
     MÁQUINA PRINCIPAL
  ===================================================== */

  function obterMaquinaPrincipal(produtoId) {
    /*
     * Primeiro tenta utilizar
     * a resposta do próprio motor.
     */

    const principais = simulacao?.maquinasPrincipais;

    if (principais instanceof Map) {
      const valor = principais.get(produtoId);

      if (typeof valor === "string") {
        return valor;
      }

      return valor?.injetora_id || valor?.injetoraId || valor?.id || null;
    }

    if (principais && typeof principais === "object") {
      const valor = principais[produtoId];

      if (typeof valor === "string") {
        return valor;
      }

      if (valor) {
        return valor.injetora_id || valor.injetoraId || valor.id || null;
      }
    }

    /*
     * Fallback:
     * capacidade já está ordenada
     * por prioridade.
     */

    const lista = capacidadesPorProduto.get(produtoId) || [];

    return lista[0]?.injetora_id || null;
  }

  /* =====================================================
     ADICIONAR MÁQUINA EXTRA
  ===================================================== */

  function adicionarInjetoraExtra(produtoId) {

    if (
      !podeAlterarMaquinas
    ) {
      return;
    }


    const injetoraId = selecaoExtraPorProduto[produtoId];

    if (!injetoraId) {
      return;
    }

    const principal = obterMaquinaPrincipal(produtoId);

    if (injetoraId === principal) {
      return;
    }

    setInjetorasExtrasPorProduto((anterior) => {
      const atuais = anterior[produtoId] || [];

      if (atuais.includes(injetoraId)) {
        return anterior;
      }

      return {
        ...anterior,

        [produtoId]: [...atuais, injetoraId],
      };
    });

    setSelecaoExtraPorProduto((anterior) => ({
      ...anterior,

      [produtoId]: "",
    }));
  }

  /* =====================================================
     REMOVER MÁQUINA EXTRA
  ===================================================== */

  function removerInjetoraExtra(produtoId, injetoraId) {

    if (
      !podeAlterarMaquinas
    ) {
      return;
    }


    setInjetorasExtrasPorProduto((anterior) => {
      const restantes = (anterior[produtoId] || []).filter(
        (id) => id !== injetoraId,
      );

      return {
        ...anterior,

        [produtoId]: restantes,
      };
    });
  }

  /* =====================================================
     BLOCOS
  ===================================================== */

  const blocos = useMemo(
    () => (simulacao?.blocos || []).map(normalizarBloco),
    [simulacao],
  );


  const blocosPorMaquina =
    useMemo(
      () =>
        agruparBlocos(
          blocos,
        ),
      [
        blocos,
      ],
    );


  /* =====================================================
     PAGINAÇÃO DOS BLOCOS CALCULADOS
  ===================================================== */

  const totalPaginasBlocos =
    useMemo(
      () =>
        Math.max(
          Math.ceil(
            blocos.length /
            BLOCOS_POR_PAGINA,
          ),
          1,
        ),
      [
        blocos.length,
      ],
    );


  const blocosPaginados =
    useMemo(
      () => {
        const inicio =
          (
            paginaBlocos -
            1
          ) *
          BLOCOS_POR_PAGINA;


        return blocos.slice(
          inicio,
          inicio +
          BLOCOS_POR_PAGINA,
        );
      },
      [
        blocos,
        paginaBlocos,
      ],
    );


  const blocosPorMaquinaPaginados =
    useMemo(
      () =>
        agruparBlocos(
          blocosPaginados,
        ),
      [
        blocosPaginados,
      ],
    );


  useEffect(
    () => {
      setPaginaBlocos(
        1,
      );
    },
    [
      simulacao,
    ],
  );


  useEffect(
    () => {
      if (
        paginaBlocos >
        totalPaginasBlocos
      ) {
        setPaginaBlocos(
          totalPaginasBlocos,
        );
      }
    },
    [
      paginaBlocos,
      totalPaginasBlocos,
    ],
  );


  /* =====================================================
     RESUMO DA SIMULAÇÃO
  ===================================================== */

  const resumoSimulacao = useMemo(() => {
    const quantidade = blocos.reduce(
      (total, bloco) => total + Number(bloco.quantidade || 0),
      0,
    );

    const maquinas = new Set(
      blocos.map((bloco) => bloco.injetoraId).filter(Boolean),
    );

    const produtos = new Set(
      blocos.map((bloco) => bloco.produtoId).filter(Boolean),
    );

    const inicios = blocos
      .map((bloco) => (bloco.inicio ? new Date(bloco.inicio).getTime() : null))
      .filter((valor) => Number.isFinite(valor));

    const fins = blocos
      .map((bloco) => (bloco.fim ? new Date(bloco.fim).getTime() : null))
      .filter((valor) => Number.isFinite(valor));

    return {
      quantidade,

      maquinas: maquinas.size,

      produtos: produtos.size,

      blocos: blocos.length,

      inicio: inicios.length
        ? new Date(Math.min(...inicios)).toISOString()
        : null,

      fim: fins.length ? new Date(Math.max(...fins)).toISOString() : null,
    };
  }, [blocos]);

  /* =====================================================
     NÃO PROGRAMADOS
  ===================================================== */

  const naoProgramados = useMemo(
    () => simulacao?.naoProgramados || simulacao?.nao_programados || [],
    [simulacao],
  );

  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <div className="programacao-page">
      {/* =================================================
          CABEÇALHO
      ================================================= */}

      <div className="programacao-header">
        <div>
          <span className="programacao-eyebrow">Planejamento de produção</span>

          <h1>Programação das injetoras</h1>

          <p>
            Gere o cronograma de produção considerando necessidade, capacidade,
            turnos, calendário, setups e programações já aprovadas.
          </p>
        </div>

        <div className="programacao-header-icon">
          <Route size={24} />
        </div>
      </div>

      {/* =================================================
          CONFIGURAÇÃO
      ================================================= */}

      {podePlanejar ? (
        <section className="programacao-config-card">
        <div className="programacao-config-header">
          <div>
            <Settings2 size={18} />

            <div>
              <strong>Parâmetros da simulação</strong>

              <span>Defina o início e o horizonte do planejamento.</span>
            </div>
          </div>
        </div>

        <div className="programacao-config-grid">
          <div className="programacao-campo">
            <label>Data inicial</label>

            <input
              type="date"
              min={
                obterDataHojeLocal()
              }
              value={
                dataInicio
              }
              disabled={
                simulando
              }
              onChange={(
                event,
              ) => {
                const novaData =
                  event.target.value;

                const hoje =
                  obterDataHojeLocal();


                if (
                  novaData &&
                  novaData <
                  hoje
                ) {
                  setDataInicio(
                    hoje,
                  );

                  setErro(
                    "A data inicial não pode ser anterior à data de hoje.",
                  );

                  setSimulacao(
                    null,
                  );

                  setDadosBase(
                    null,
                  );

                  return;
                }


                setDataInicio(
                  novaData,
                );

                setErro(
                  "",
                );

                setSimulacao(
                  null,
                );

                setDadosBase(
                  null,
                );
              }}
            />
          </div>

          <div className="programacao-campo">
            <label>Horizonte</label>

            <div className="programacao-input-sufixo">
              <input
                type="number"
                min="1"
                max="180"
                value={horizonteDias}
                disabled={simulando}
                onChange={(event) => {
                  setHorizonteDias(event.target.value);

                  setSimulacao(null);

                  setDadosBase(null);
                }}
              />

              <span>dias</span>
            </div>
          </div>

          <div className="programacao-campo">
            <label>Período calculado</label>

            <div className="programacao-periodo">
              <CalendarDays size={15} />

              <span>
                {formatarData(dataInicio)}
                {" → "}
                {formatarData(dataFim)}
              </span>
            </div>
          </div>

          <div className="programacao-gerar-area">
            <button
              type="button"
              className="programacao-gerar-button"
              disabled={simulando}
              onClick={gerarProgramacao}
            >
              {simulando ? (
                <LoaderCircle size={17} className="programacao-spinner" />
              ) : (
                <RefreshCw size={17} />
              )}

              {simulando ? "Gerando..." : "Gerar programação"}
            </button>
          </div>
        </div>
        </section>
      ) : (
        <section className="programacao-config-card">

          <div className="programacao-config-header">

            <div>

              <Settings2 size={18} />

              <div>

                <strong>
                  Programação em modo de consulta
                </strong>

                <span>
                  Seu perfil pode acompanhar as programações salvas,
                  mas não pode gerar uma nova simulação nem alterar
                  a distribuição de máquinas.
                </span>

              </div>

            </div>

          </div>

        </section>
      )}

      {/* =================================================
          ERRO
      ================================================= */}

      {erro && (
        <div className="programacao-erro">
          <TriangleAlert size={18} />

          <span>{erro}</span>
        </div>
      )}

      {/* =================================================
          CONFIGURAÇÕES DE PRODUÇÃO PENDENTES

          Esses produtos continuam visíveis como demanda,
          mas são bloqueados antes de chegar ao motor.
      ================================================= */}

      {necessidadesPendentesConfiguracao.length > 0 && (
        <section className="programacao-nao-programados">
          <div className="programacao-section-header">
            <div>
              <TriangleAlert size={18} />

              <div>
                <strong>Configuração de produção pendente</strong>

                <span>
                  {resumoPendentesConfiguracao.produtos} produto(s) com
                  necessidade, totalizando {" "}
                  {formatarNumero(resumoPendentesConfiguracao.quantidade)} UN,
                  não entraram no motor porque ainda precisam de parâmetros
                  industriais.
                </span>
              </div>
            </div>
          </div>

          <div className="programacao-nao-programados-lista">
            {necessidadesPendentesConfiguracao.map((item) => (
              <div key={item.produto_id}>
                <div>
                  <strong>{item.codigo || "Produto"}</strong>

                  <span>{item.descricao || "-"}</span>
                </div>

                <strong>
                  {formatarNumero(item.necessidade_producao)}{" "}
                  {item.unidade || "UN"}
                </strong>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* =================================================
          SIMULAÇÃO
      ================================================= */}

      {simulacao && (
        <>
          {/* =============================================
              RESUMO
          ============================================= */}

          <section className="programacao-resumo">
            <div>
              <Layers3 size={18} />

              <span>Blocos</span>

              <strong>{resumoSimulacao.blocos}</strong>
            </div>

            <div>
              <Factory size={18} />

              <span>Injetoras</span>

              <strong>{resumoSimulacao.maquinas}</strong>
            </div>

            <div>
              <Gauge size={18} />

              <span>Quantidade</span>

              <strong>{formatarNumero(resumoSimulacao.quantidade)}</strong>
            </div>

            <div>
              <Clock3 size={18} />

              <span>Término previsto</span>

              <strong>{formatarDataHora(resumoSimulacao.fim)}</strong>
            </div>
          </section>

          {/* =============================================
              MÁQUINAS POR PRODUTO
          ============================================= */}

          {necessidades.length > 0 && (
            <section className="programacao-maquinas-card">
              <div className="programacao-section-header">
                <div>
                  <Factory size={18} />

                  <div>
                    <strong>Máquinas por produto</strong>

                    <span>
                      O motor utiliza uma injetora principal por padrão.
                      Adicione outra somente quando desejar dividir a produção.
                    </span>
                  </div>
                </div>
              </div>

              <div className="programacao-produtos-maquinas">
                {necessidades.map((necessidade) => {
                  const produtoId = necessidade.produto_id;

                  const principalId = obterMaquinaPrincipal(produtoId);

                  const principal = mapaInjetoras.get(principalId);

                  const configuracoes =
                    capacidadesPorProduto.get(produtoId) || [];

                  const extras = injetorasExtrasPorProduto[produtoId] || [];

                  const disponiveis = configuracoes.filter((capacidade) => {
                    const id = capacidade.injetora_id;

                    return id && id !== principalId && !extras.includes(id);
                  });

                  const configPrincipal = configuracoes.find(
                    (capacidade) => capacidade.injetora_id === principalId,
                  );

                  return (
                    <article
                      key={produtoId}
                      className="programacao-produto-maquina"
                    >
                      <div className="programacao-produto-info">
                        <span>Produto</span>

                        <strong>
                          {necessidade.codigo}
                          {" - "}
                          {necessidade.descricao}
                        </strong>

                        <small>
                          Necessidade:{" "}
                          {formatarNumero(necessidade.necessidade_producao)}{" "}
                          {necessidade.unidade || "UN"}
                        </small>
                      </div>

                      <div className="programacao-maquina-principal">
                        <span>Injetora principal</span>

                        <strong>
                          {principal?.codigo ||
                            configPrincipal?.injetora_codigo ||
                            "Não definida"}
                        </strong>

                        <small>
                          {configPrincipal
                            ? `${formatarNumero(
                                configPrincipal.capacidade_un_hora,
                                1,
                              )} UN/h`
                            : "Sem capacidade cadastrada"}
                        </small>
                      </div>

                      {/* =================================
                            EXTRAS JÁ ADICIONADAS
                        ================================= */}

                      {extras.length > 0 && (
                        <div className="programacao-extras-lista">
                          {extras.map((injetoraId) => {
                            const maquina = mapaInjetoras.get(injetoraId);

                            return (
                              <div
                                key={injetoraId}
                                className="programacao-extra-chip"
                              >
                                <span>{maquina?.codigo || "Injetora"}</span>

                                {podeAlterarMaquinas && (
                                  <button
                                    type="button"
                                    title="Remover injetora extra"
                                    onClick={() =>
                                      removerInjetoraExtra(
                                        produtoId,
                                        injetoraId,
                                      )
                                    }
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* =================================
                            ADICIONAR OUTRA
                        ================================= */}

                      {podeAlterarMaquinas && (
                        <div className="programacao-adicionar-maquina">

                          <select
                            value={
                              selecaoExtraPorProduto[
                                produtoId
                              ] ||
                              ""
                            }
                            onChange={(
                              event,
                            ) =>
                              setSelecaoExtraPorProduto(
                                (
                                  anterior,
                                ) => ({
                                  ...anterior,

                                  [produtoId]:
                                    event.target.value,
                                }),
                              )
                            }
                          >

                            <option value="">
                              Adicionar outra injetora...
                            </option>

                            {disponiveis.map(
                              (
                                capacidade,
                              ) => {
                                const maquina =
                                  mapaInjetoras.get(
                                    capacidade.injetora_id,
                                  );


                                return (
                                  <option
                                    key={
                                      capacidade.injetora_id
                                    }
                                    value={
                                      capacidade.injetora_id
                                    }
                                  >
                                    {
                                      maquina?.codigo ||
                                      capacidade.injetora_codigo ||
                                      "Injetora"
                                    }
                                    {" • "}
                                    {
                                      formatarNumero(
                                        capacidade.capacidade_un_hora,
                                        1,
                                      )
                                    }
                                    {" UN/h"}
                                  </option>
                                );
                              },
                            )}

                          </select>


                          <button
                            type="button"
                            disabled={
                              !selecaoExtraPorProduto[
                                produtoId
                              ]
                            }
                            onClick={
                              () =>
                                adicionarInjetoraExtra(
                                  produtoId,
                                )
                            }
                          >
                            <Plus size={15} />
                            Adicionar
                          </button>

                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* =============================================
              NÃO PROGRAMADOS
          ============================================= */}

          {naoProgramados.length > 0 && (
            <section className="programacao-nao-programados">
              <div className="programacao-section-header">
                <div>
                  <TriangleAlert size={18} />

                  <div>
                    <strong>Quantidades não programadas</strong>

                    <span>
                      O horizonte ou a capacidade disponível não foram
                      suficientes.
                    </span>
                  </div>
                </div>
              </div>

              <div className="programacao-nao-programados-lista">
                {naoProgramados.map((item, index) => {
                  const produtoId = item.produto_id || item.produtoId;

                  const produto = mapaProdutos.get(produtoId);

                  const quantidade = Number(
                    item.quantidade ??
                      item.quantidade_restante ??
                      item.nao_programado ??
                      item.saldo ??
                      0,
                  );

                  return (
                    <div key={`${produtoId || "produto"}-${index}`}>
                      <div>
                        <strong>
                          {produto?.codigo || item.codigo || "Produto"}
                        </strong>

                        <span>
                          {produto?.descricao || item.descricao || "-"}
                        </span>
                      </div>

                      <strong>
                        {formatarNumero(quantidade)}{" "}
                        {produto?.unidade || item.unidade || "UN"}
                      </strong>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* =============================================
              BLOCOS POR INJETORA
          ============================================= */}

          {blocos.length > 0 && (
            <section className="programacao-blocos-card">
              <div className="programacao-section-header">
                <div>
                  <Layers3 size={18} />

                  <div>
                    <strong>Blocos calculados</strong>

                    <span>
                      Distribuição calculada pelo motor considerando os períodos
                      operacionais.
                    </span>
                  </div>
                </div>
              </div>

              <div className="programacao-maquinas-lista">
                {injetoras
                  .filter(
                    (injetora) =>
                      (
                        blocosPorMaquinaPaginados.get(
                          injetora.id,
                        ) ||
                        []
                      ).length >
                      0,
                  )
                  .map((injetora) => {
                    const lista =
                      blocosPorMaquinaPaginados.get(
                        injetora.id,
                      ) ||
                      [];


                    const listaCompleta =
                      blocosPorMaquina.get(
                        injetora.id,
                      ) ||
                      [];


                    const totalMaquina =
                      listaCompleta.reduce(
                        (
                          total,
                          bloco,
                        ) =>
                          total +
                          Number(
                            bloco.quantidade ||
                            0,
                          ),
                        0,
                      );

                    return (
                      <article
                        key={injetora.id}
                        className="programacao-maquina-card"
                      >
                        <div className="programacao-maquina-card-header">
                          <div>
                            <Factory size={18} />

                            <div>
                              <strong>{injetora.codigo}</strong>

                              <span>{injetora.nome || "Injetora"}</span>
                            </div>
                          </div>

                          <div>
                            <span>Total</span>

                            <strong>
                              {formatarNumero(totalMaquina)}
                              {" UN"}
                            </strong>
                          </div>
                        </div>

                        <div className="programacao-blocos-lista">
                          {lista.map((bloco, index) => {
                            const produto = mapaProdutos.get(bloco.produtoId);

                            return (
                              <div
                                key={
                                  bloco.id ||
                                  `${bloco.injetoraId}-${bloco.produtoId}-${bloco.inicio}-${index}`
                                }
                                className="programacao-bloco"
                              >
                                <div>
                                  <span>Produto</span>

                                  <strong>
                                    {produto?.codigo || "Produto"}
                                  </strong>

                                  <small>{produto?.descricao || "-"}</small>
                                </div>

                                <div>
                                  <span>Quantidade</span>

                                  <strong>
                                    {formatarNumero(bloco.quantidade)}
                                  </strong>
                                </div>

                                <div>
                                  <span>Início</span>

                                  <strong>
                                    {formatarDataHora(bloco.inicio)}
                                  </strong>
                                </div>

                                <div>
                                  <span>Término</span>

                                  <strong>{formatarDataHora(bloco.fim)}</strong>
                                </div>

                                <div>
                                  <span>Tempo</span>

                                  <strong>
                                    {formatarMinutos(bloco.minutos)}
                                  </strong>

                                  {bloco.setup > 0 && (
                                    <small>
                                      Setup: {formatarMinutos(bloco.setup)}
                                    </small>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </article>
                    );
                  })}
              </div>


              <PaginacaoPadrao
                paginaAtual={
                  paginaBlocos
                }
                totalPaginas={
                  totalPaginasBlocos
                }
                totalItens={
                  blocos.length
                }
                itensPorPagina={
                  BLOCOS_POR_PAGINA
                }
                onPaginaChange={
                  setPaginaBlocos
                }
                textoItem="bloco"
                className="programacao-blocos-paginacao"
              />

            </section>
          )}

          {/* =================================================
              GANTT DA SIMULAÇÃO
          ================================================= */}

          <GanttProgramacao
            blocos={simulacao.blocos || []}
            injetoras={injetoras}
            produtos={produtosGantt}
            turnos={dadosBase?.turnos || []}
            periodosPadrao={dadosBase?.periodosPadrao || []}
            titulo="Simulação da programação"
          />

          {/* =================================================
              APROVAÇÃO
          ================================================= */}

          <AprovacaoProgramacao
            simulacao={
              simulacao
            }
            simulando={
              simulando
            }
            perfilUsuario={
              perfilUsuario
            }
            podeAprovar={
              podeAprovar
            }
            dataInicio={
              dataInicio
            }
          />
        </>
      )}

      {/* =================================================
          PROGRAMAÇÕES SALVAS

          Fica fora da simulação para
          aparecer sempre.
      ================================================= */}

      <ProgramacoesSalvas
        perfilUsuario={
          perfilUsuario
        }
        podeIniciar={
          podeIniciar
        }
        podeCancelar={
          podeCancelar
        }
        somenteConsulta={
          somenteConsulta
        }
      />
    </div>
  );
}

export default ProgramacaoPage;