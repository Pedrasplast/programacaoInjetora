import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Edit3,
  LoaderCircle,
  RefreshCw,
  Save,
  Search,
  ShoppingCart,
  TriangleAlert,
  X,
} from "lucide-react";

import {
  supabase,
} from "../../lib/supabaseClient";

import PaginacaoPadrao
  from "../../components/paginacao/PaginacaoPadrao";

import "./PedidosPage.css";


const PEDIDOS_POR_PAGINA = 10;


/* =========================================================
   DATA LOCAL
========================================================= */

function obterHojeLocal() {
  const agora =
    new Date();

  const ano =
    agora.getFullYear();

  const mes =
    String(
      agora.getMonth() + 1,
    ).padStart(
      2,
      "0",
    );

  const dia =
    String(
      agora.getDate(),
    ).padStart(
      2,
      "0",
    );

  return `${ano}-${mes}-${dia}`;
}


/* =========================================================
   ENTREGA ATRASADA
========================================================= */

function pedidoEstaAtrasado(
  pedido,
) {
  const ativo =
    pedido?.status ===
      "aberto" ||
    pedido?.status ===
      "parcial";


  if (
    !ativo ||
    !pedido?.data_entrega
  ) {
    return false;
  }


  return (
    String(
      pedido.data_entrega,
    ).slice(
      0,
      10,
    ) <
    obterHojeLocal()
  );
}


function calcularDiasAtraso(
  dataEntrega,
) {
  if (
    !dataEntrega
  ) {
    return 0;
  }


  const [
    anoEntrega,
    mesEntrega,
    diaEntrega,
  ] =
    String(
      dataEntrega,
    )
      .slice(
        0,
        10,
      )
      .split(
        "-",
      )
      .map(
        Number,
      );


  const [
    anoHoje,
    mesHoje,
    diaHoje,
  ] =
    obterHojeLocal()
      .split(
        "-",
      )
      .map(
        Number,
      );


  if (
    !anoEntrega ||
    !mesEntrega ||
    !diaEntrega
  ) {
    return 0;
  }


  const entregaUtc =
    Date.UTC(
      anoEntrega,
      mesEntrega - 1,
      diaEntrega,
    );


  const hojeUtc =
    Date.UTC(
      anoHoje,
      mesHoje - 1,
      diaHoje,
    );


  return Math.max(
    Math.floor(
      (
        hojeUtc -
        entregaUtc
      ) /
      86400000,
    ),
    0,
  );
}


/* =========================================================
   FORMATAÇÃO
========================================================= */

function formatarNumero(
  valor,
) {
  return Number(
    valor || 0,
  ).toLocaleString(
    "pt-BR",
    {
      maximumFractionDigits:
        3,
    },
  );
}


function formatarData(
  valor,
) {
  if (
    !valor
  ) {
    return "-";
  }

  const [
    ano,
    mes,
    dia,
  ] =
    String(
      valor,
    )
      .split("-")
      .map(
        Number,
      );

  if (
    !ano ||
    !mes ||
    !dia
  ) {
    return valor;
  }

  return new Intl.DateTimeFormat(
    "pt-BR",
  ).format(
    new Date(
      ano,
      mes - 1,
      dia,
    ),
  );
}


function formatarDataHora(
  valor,
) {
  if (
    !valor
  ) {
    return "-";
  }

  const data =
    new Date(
      valor,
    );

  if (
    Number.isNaN(
      data.getTime(),
    )
  ) {
    return "-";
  }

  return new Intl.DateTimeFormat(
    "pt-BR",
    {
      day:
        "2-digit",

      month:
        "2-digit",

      year:
        "numeric",

      hour:
        "2-digit",

      minute:
        "2-digit",

      second:
        "2-digit",
    },
  ).format(
    data,
  );
}


/* =========================================================
   PÁGINA
========================================================= */

function PedidosPage() {
  const [
    pedidos,
    setPedidos,
  ] =
    useState([]);

  const [
    busca,
    setBusca,
  ] =
    useState("");

  const [
    filtroStatus,
    setFiltroStatus,
  ] =
    useState("aberto");

  const [
    paginaAtual,
    setPaginaAtual,
  ] =
    useState(1);

  const [
    carregando,
    setCarregando,
  ] =
    useState(true);

  const [
    salvando,
    setSalvando,
  ] =
    useState(false);

  const [
    erro,
    setErro,
  ] =
    useState("");

  const [
    mensagem,
    setMensagem,
  ] =
    useState("");

  const [
    ultimaSincronizacao,
    setUltimaSincronizacao,
  ] =
    useState(null);

  const [
    pedidoEditando,
    setPedidoEditando,
  ] =
    useState(null);

  const [
    prioridadeEdicao,
    setPrioridadeEdicao,
  ] =
    useState(3);

  const [
    observacaoEdicao,
    setObservacaoEdicao,
  ] =
    useState("");


  /* =====================================================
     CARREGAR PEDIDOS DO OMIE
  ===================================================== */

  const carregarDados =
    useCallback(
      async () => {
        setCarregando(
          true,
        );

        setErro(
          "",
        );

        try {
          const [
            resultadoProdutos,
            resultadoPedidos,
            resultadoItens,
            resultadoUltimaSync,
          ] =
            await Promise.all([
              supabase
                .from(
                  "produtos",
                )
                .select(
                  `
                    id,
                    codigo,
                    descricao,
                    unidade
                  `,
                ),

              supabase
                .from(
                  "pedidos",
                )
                .select(
                  `
                    id,
                    codigo_omie,
                    numero_pedido,
                    cliente_codigo_omie,
                    cliente_nome,
                    data_pedido,
                    data_entrega,
                    status,
                    prioridade,
                    origem,
                    observacao,
                    created_at,
                    updated_at
                  `,
                )
                .eq(
                  "origem",
                  "omie",
                )
                .order(
                  "data_entrega",
                  {
                    ascending:
                      true,

                    nullsFirst:
                      false,
                  },
                )
                .order(
                  "created_at",
                  {
                    ascending:
                      false,
                  },
                ),

              supabase
                .from(
                  "pedido_itens",
                )
                .select(
                  `
                    id,
                    pedido_id,
                    produto_id,
                    sequencia,
                    quantidade,
                    quantidade_atendida,
                    codigo_item_omie,
                    observacao
                  `,
                )
                .order(
                  "sequencia",
                  {
                    ascending:
                      true,
                  },
                ),

              supabase
                .from(
                  "integracao_execucoes",
                )
                .select(
                  "finalizado_em",
                )
                .eq(
                  "integracao",
                  "omie",
                )
                .eq(
                  "tipo",
                  "sincronizacao_completa",
                )
                .eq(
                  "status",
                  "concluido",
                )
                .not(
                  "finalizado_em",
                  "is",
                  null,
                )
                .order(
                  "finalizado_em",
                  {
                    ascending:
                      false,
                  },
                )
                .limit(
                  1,
                ),
            ]);


          if (
            resultadoProdutos.error
          ) {
            throw resultadoProdutos.error;
          }


          if (
            resultadoPedidos.error
          ) {
            throw resultadoPedidos.error;
          }


          if (
            resultadoItens.error
          ) {
            throw resultadoItens.error;
          }


          if (
            resultadoUltimaSync.error
          ) {
            throw resultadoUltimaSync.error;
          }


          const listaProdutos =
            resultadoProdutos.data ||
            [];


          const listaPedidos =
            resultadoPedidos.data ||
            [];


          const listaItens =
            resultadoItens.data ||
            [];


          const mapaProdutos =
            new Map(
              listaProdutos.map(
                (
                  produto,
                ) => [
                  produto.id,
                  produto,
                ],
              ),
            );


          const pedidosMontados =
            listaPedidos.map(
              (
                pedido,
              ) => {
                const pedidoAtivo =
                  pedido.status ===
                    "aberto" ||
                  pedido.status ===
                    "parcial";


                const itensPedido =
                  listaItens
                    .filter(
                      (
                        item,
                      ) =>
                        item.pedido_id ===
                        pedido.id,
                    )
                    .map(
                      (
                        item,
                      ) => {
                        const quantidade =
                          Number(
                            item.quantidade ||
                            0,
                          );


                        const atendida =
                          Number(
                            item.quantidade_atendida ||
                            0,
                          );


                        return {
                          ...item,

                          produto:
                            mapaProdutos.get(
                              item.produto_id,
                            ) ||
                            null,

                          quantidade_pendente:
                            pedidoAtivo
                              ? Math.max(
                                  quantidade -
                                  atendida,
                                  0,
                                )
                              : 0,
                        };
                      },
                    );


                const quantidadeTotal =
                  itensPedido.reduce(
                    (
                      total,
                      item,
                    ) =>
                      total +
                      Number(
                        item.quantidade ||
                        0,
                      ),
                    0,
                  );


                const quantidadePendente =
                  itensPedido.reduce(
                    (
                      total,
                      item,
                    ) =>
                      total +
                      Number(
                        item.quantidade_pendente ||
                        0,
                      ),
                    0,
                  );


                return {
                  ...pedido,

                  itens:
                    itensPedido,

                  quantidade_total:
                    quantidadeTotal,

                  quantidade_pendente:
                    quantidadePendente,
                };
              },
            );


          setPedidos(
            pedidosMontados,
          );


          setUltimaSincronizacao(
            resultadoUltimaSync
              .data?.[0]
              ?.finalizado_em ||
            null,
          );

        } catch (
          error
        ) {
          console.error(
            "Erro ao carregar pedidos:",
            error,
          );

          setErro(
            error?.message ||
            "Não foi possível carregar os pedidos.",
          );

        } finally {
          setCarregando(
            false,
          );
        }
      },
      [],
    );


  useEffect(
    () => {
      carregarDados();
    },
    [
      carregarDados,
    ],
  );


  /* =====================================================
     AJUSTAR PRIORIDADE / OBSERVAÇÃO

     Estes campos são internos da Programação.

     A sincronização do Omie preserva a prioridade
     já existente no pedido local.
  ===================================================== */

  const editarPlanejamento =
    useCallback(
      (
        pedido,
      ) => {
        setPedidoEditando(
          pedido,
        );

        setPrioridadeEdicao(
          Number(
            pedido.prioridade ||
            3,
          ),
        );

        setObservacaoEdicao(
          pedido.observacao ||
          "",
        );

        setErro(
          "",
        );

        setMensagem(
          "",
        );

        window.scrollTo({
          top:
            0,

          behavior:
            "smooth",
        });
      },
      [],
    );


  const cancelarEdicao =
    useCallback(
      () => {
        setPedidoEditando(
          null,
        );

        setPrioridadeEdicao(
          3,
        );

        setObservacaoEdicao(
          "",
        );

        setErro(
          "",
        );
      },
      [],
    );


  const salvarPlanejamento =
    useCallback(
      async (
        event,
      ) => {
        event.preventDefault();

        if (
          !pedidoEditando?.id
        ) {
          return;
        }


        setErro(
          "",
        );

        setMensagem(
          "",
        );

        setSalvando(
          true,
        );


        try {
          const {
            error,
          } =
            await supabase
              .from(
                "pedidos",
              )
              .update({
                prioridade:
                  Number(
                    prioridadeEdicao ||
                    3,
                  ),

                observacao:
                  observacaoEdicao
                    .trim() ||
                  null,

                updated_at:
                  new Date()
                    .toISOString(),
              })
              .eq(
                "id",
                pedidoEditando.id,
              );


          if (
            error
          ) {
            throw error;
          }


          setMensagem(
            `Planejamento do pedido ${pedidoEditando.numero_pedido} atualizado com sucesso.`,
          );


          setPedidoEditando(
            null,
          );


          setPrioridadeEdicao(
            3,
          );


          setObservacaoEdicao(
            "",
          );


          await carregarDados();

        } catch (
          error
        ) {
          console.error(
            "Erro ao atualizar planejamento do pedido:",
            error,
          );

          setErro(
            "Não foi possível atualizar a prioridade do pedido.",
          );

        } finally {
          setSalvando(
            false,
          );
        }
      },
      [
        pedidoEditando,
        prioridadeEdicao,
        observacaoEdicao,
        carregarDados,
      ],
    );


  /* =====================================================
     PEDIDOS FILTRADOS
  ===================================================== */

  const pedidosFiltrados =
    useMemo(
      () => {
        const termo =
          busca
            .trim()
            .toLowerCase();


        return pedidos.filter(
          (
            pedido,
          ) => {
            if (
              filtroStatus ===
              "atrasados"
            ) {
              if (
                !pedidoEstaAtrasado(
                  pedido,
                )
              ) {
                return false;
              }

            } else if (
              filtroStatus !==
                "todos" &&
              pedido.status !==
                filtroStatus
            ) {
              return false;
            }


            if (
              !termo
            ) {
              return true;
            }


            const produtosTexto =
              pedido.itens
                .map(
                  (
                    item,
                  ) =>
                    `${item.produto?.codigo || ""} ${item.produto?.descricao || ""}`,
                )
                .join(
                  " ",
                );


            const texto =
              `
                ${pedido.numero_pedido || ""}
                ${pedido.codigo_omie || ""}
                ${pedido.cliente_nome || ""}
                ${pedido.cliente_codigo_omie || ""}
                ${produtosTexto}
              `
                .toLowerCase();


            return texto.includes(
              termo,
            );
          },
        );
      },
      [
        pedidos,
        busca,
        filtroStatus,
      ],
    );


  /* =====================================================
     PAGINAÇÃO
  ===================================================== */

  const totalPaginas =
    useMemo(
      () =>
        Math.max(
          1,
          Math.ceil(
            pedidosFiltrados.length /
            PEDIDOS_POR_PAGINA,
          ),
        ),
      [
        pedidosFiltrados.length,
      ],
    );


  const pedidosPaginados =
    useMemo(
      () => {
        const inicio =
          (
            paginaAtual -
            1
          ) *
          PEDIDOS_POR_PAGINA;


        return pedidosFiltrados.slice(
          inicio,
          inicio +
          PEDIDOS_POR_PAGINA,
        );
      },
      [
        pedidosFiltrados,
        paginaAtual,
      ],
    );


  useEffect(
    () => {
      setPaginaAtual(
        1,
      );
    },
    [
      busca,
      filtroStatus,
    ],
  );


  useEffect(
    () => {
      if (
        paginaAtual >
        totalPaginas
      ) {
        setPaginaAtual(
          totalPaginas,
        );
      }
    },
    [
      paginaAtual,
      totalPaginas,
    ],
  );


  /* =====================================================
     RESUMO
  ===================================================== */

  const resumo =
    useMemo(
      () => {
        let abertos =
          0;

        let atrasados =
          0;

        let quantidadePendente =
          0;


        const produtosAtivos =
          new Set();


        pedidos.forEach(
          (
            pedido,
          ) => {
            const ativo =
              pedido.status ===
                "aberto" ||
              pedido.status ===
                "parcial";


            if (
              ativo
            ) {
              abertos +=
                1;


              quantidadePendente +=
                Number(
                  pedido.quantidade_pendente ||
                  0,
                );


              pedido.itens.forEach(
                (
                  item,
                ) => {
                  if (
                    item.produto_id
                  ) {
                    produtosAtivos.add(
                      item.produto_id,
                    );
                  }
                },
              );
            }


            if (
              pedidoEstaAtrasado(
                pedido,
              )
            ) {
              atrasados +=
                1;
            }
          },
        );


        return {
          abertos,
          atrasados,
          produtosAtivos:
            produtosAtivos.size,
          quantidadePendente,
        };
      },
      [
        pedidos,
      ],
    );


  /* =====================================================
     PRIORIDADE
  ===================================================== */

  const obterPrioridade =
    useCallback(
      (
        prioridade,
      ) => {
        switch (
          Number(
            prioridade,
          )
        ) {
          case 1:
            return {
              texto:
                "Urgente",
              classe:
                "urgente",
            };

          case 2:
            return {
              texto:
                "Alta",
              classe:
                "alta",
            };

          case 3:
            return {
              texto:
                "Normal",
              classe:
                "normal",
            };

          case 4:
            return {
              texto:
                "Baixa",
              classe:
                "baixa",
            };

          default:
            return {
              texto:
                "Muito baixa",
              classe:
                "muito-baixa",
            };
        }
      },
      [],
    );


  /* =====================================================
     LOADING
  ===================================================== */

  if (
    carregando
  ) {
    return (
      <div className="pedidos-loading">

        <LoaderCircle
          size={30}
          className="pedidos-spinner"
        />

        <span>
          Carregando pedidos do Omie...
        </span>

      </div>
    );
  }


  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <div className="pedidos-page">

      {/* =================================================
          CABEÇALHO
      ================================================= */}

      <section className="pedidos-header">

        <div>

          <span className="pedidos-eyebrow">
            Integração Omie
          </span>

          <h1>
            Pedidos de Venda
          </h1>

          <p>
            Os pedidos são sincronizados automaticamente
            com o Omie e alimentam a demanda utilizada
            pela Programação. Não é necessário cadastrar
            pedidos manualmente nesta tela.
          </p>

        </div>


        <button
          type="button"
          className="pedidos-refresh"
          onClick={
            carregarDados
          }
          disabled={
            carregando
          }
        >
          <RefreshCw
            size={17}
          />

          Atualizar tela
        </button>

      </section>


      {/* =================================================
          RESUMO
      ================================================= */}

      <section className="pedidos-resumo">

        <div className="pedidos-resumo-card">

          <span>
            Pedidos em aberto
          </span>

          <strong>
            {
              resumo.abertos
            }
          </strong>

          <small>
            Aguardando atendimento
          </small>

        </div>


        <div className="pedidos-resumo-card">

          <span>
            Produtos em demanda
          </span>

          <strong>
            {
              resumo.produtosAtivos
            }
          </strong>

          <small>
            Produtos nos pedidos ativos
          </small>

        </div>


        <div
          className={
            resumo.atrasados >
            0
              ? "pedidos-resumo-card pedidos-resumo-card-atrasados"
              : "pedidos-resumo-card"
          }
        >

          <span>
            Pedidos atrasados
          </span>

          <strong>
            {
              resumo.atrasados
            }
          </strong>

          <small>
            Data de entrega vencida
          </small>

        </div>


        <div className="pedidos-resumo-card">

          <span>
            Quantidade pendente
          </span>

          <strong>
            {
              formatarNumero(
                resumo.quantidadePendente,
              )
            }
          </strong>

          <small>
            Demanda ainda não atendida
          </small>

        </div>

      </section>


      {/* =================================================
          INFORMAÇÃO DA SINCRONIZAÇÃO
      ================================================= */}

      <div className="pedidos-alert pedidos-alert-success">

        <CheckCircle2
          size={18}
        />

        <span>
          Pedidos, clientes, produtos, quantidades, datas e status
          são controlados pelo Omie. Nesta tela somente prioridade
          e observação interna de planejamento podem ser ajustadas.
        </span>

      </div>


      <div className="pedidos-alert pedidos-alert-success">

        <Clock3
          size={18}
        />

        <span>
          Última sincronização completa:{" "}
          <strong>
            {
              formatarDataHora(
                ultimaSincronizacao,
              )
            }
          </strong>
        </span>

      </div>


      {/* =================================================
          ALERTAS
      ================================================= */}

      {erro && (
        <div className="pedidos-alert pedidos-alert-error">

          <AlertCircle
            size={18}
          />

          <span>
            {erro}
          </span>

        </div>
      )}


      {mensagem && (
        <div className="pedidos-alert pedidos-alert-success">

          <CheckCircle2
            size={18}
          />

          <span>
            {mensagem}
          </span>

        </div>
      )}


      {/* =================================================
          PARÂMETROS INTERNOS DO PEDIDO
      ================================================= */}

      {pedidoEditando && (
        <form
          className="pedido-form-card"
          onSubmit={
            salvarPlanejamento
          }
        >

          <div className="pedido-form-header">

            <div>

              <Edit3
                size={21}
              />

              <div>

                <h2>
                  Planejamento do pedido
                </h2>

                <span>
                  {pedidoEditando.numero_pedido}
                  {" - "}
                  {pedidoEditando.cliente_nome || "Cliente"}
                </span>

              </div>

            </div>


            <button
              type="button"
              className="pedido-cancel-edit"
              onClick={
                cancelarEdicao
              }
            >
              <X
                size={16}
              />

              Cancelar
            </button>

          </div>


          <div className="pedido-form-grid">

            <div className="pedido-field">

              <label>
                Pedido Omie
              </label>

              <input
                type="text"
                value={
                  pedidoEditando.numero_pedido ||
                  ""
                }
                readOnly
                disabled
              />

            </div>


            <div className="pedido-field">

              <label>
                Cliente
              </label>

              <input
                type="text"
                value={
                  pedidoEditando.cliente_nome ||
                  ""
                }
                readOnly
                disabled
              />

            </div>


            <div className="pedido-field">

              <label>
                Prioridade de produção
              </label>

              <select
                value={
                  prioridadeEdicao
                }
                onChange={(
                  event,
                ) =>
                  setPrioridadeEdicao(
                    Number(
                      event.target.value,
                    ),
                  )
                }
              >
                <option value="1">
                  1 - Urgente
                </option>

                <option value="2">
                  2 - Alta
                </option>

                <option value="3">
                  3 - Normal
                </option>

                <option value="4">
                  4 - Baixa
                </option>

                <option value="5">
                  5 - Muito baixa
                </option>

              </select>

            </div>


            <div className="pedido-field pedido-field-wide">

              <label>
                Observação interna de planejamento
              </label>

              <input
                type="text"
                value={
                  observacaoEdicao
                }
                onChange={(
                  event,
                ) =>
                  setObservacaoEdicao(
                    event.target.value,
                  )
                }
                placeholder="Opcional"
              />

            </div>

          </div>


          <div className="pedido-form-actions">

            <button
              type="button"
              className="pedido-clear-button"
              onClick={
                cancelarEdicao
              }
            >
              <X
                size={17}
              />

              Cancelar
            </button>


            <button
              type="submit"
              className="pedido-save-button"
              disabled={
                salvando
              }
            >
              {salvando
                ? (
                  <LoaderCircle
                    size={18}
                    className="pedidos-spinner"
                  />
                )
                : (
                  <Save
                    size={18}
                  />
                )}


              {salvando
                ? "Salvando..."
                : "Salvar planejamento"}

            </button>

          </div>

        </form>
      )}


      {/* =================================================
          PEDIDOS SINCRONIZADOS
      ================================================= */}

      <section className="pedidos-list-card">

        <div className="pedidos-list-header">

          <div>

            <h2>
              Pedidos sincronizados
            </h2>

            <p>
              {
                pedidosFiltrados.length === 0
                  ? "Nenhum pedido encontrado."
                  : `${pedidosFiltrados.length} pedido(s) encontrado(s).`
              }
            </p>

          </div>


          <div className="pedidos-filtros">

            <div className="pedidos-search">

              <Search
                size={17}
              />

              <input
                type="search"

                placeholder="Pedido, cliente ou produto..."

                value={
                  busca
                }

                onChange={(
                  event,
                ) =>
                  setBusca(
                    event.target.value,
                  )
                }
              />

            </div>


            <select
              className="pedidos-status-filter"

              value={
                filtroStatus
              }

              onChange={(
                event,
              ) =>
                setFiltroStatus(
                  event.target.value,
                )
              }
            >
              <option value="aberto">
                Somente abertos
              </option>

              <option value="atrasados">
                Entregas atrasadas
              </option>

              <option value="parcial">
                Parciais
              </option>

              <option value="atendido">
                Atendidos
              </option>

              <option value="cancelado">
                Cancelados
              </option>

              <option value="todos">
                Todos os status
              </option>

            </select>

          </div>

        </div>


        {pedidosFiltrados.length ===
          0 ? (
          <div className="pedidos-empty">

            <ShoppingCart
              size={38}
            />

            <strong>
              Nenhum pedido encontrado
            </strong>

            <span>
              Os pedidos aparecerão automaticamente
              após a sincronização com o Omie.
            </span>

          </div>
        ) : (
          <div className="pedidos-list">

            {pedidosPaginados.map(
              (
                pedido,
              ) => {
                const prioridade =
                  obterPrioridade(
                    pedido.prioridade,
                  );


                const atrasado =
                  pedidoEstaAtrasado(
                    pedido,
                  );


                const diasAtraso =
                  atrasado
                    ? calcularDiasAtraso(
                        pedido.data_entrega,
                      )
                    : 0;


                return (
                  <article
                    key={
                      pedido.id
                    }
                    className={
                      atrasado
                        ? "pedido-card pedido-card-atrasado"
                        : "pedido-card"
                    }
                  >

                    <div className="pedido-card-top">

                      <div>

                        <span className="pedido-card-label">
                          Pedido Omie
                        </span>

                        <h3>
                          {
                            pedido.numero_pedido
                          }
                        </h3>

                        <p>
                          {
                            pedido.cliente_nome ||
                            "Cliente não informado"
                          }
                        </p>

                      </div>


                      <div className="pedido-card-badges">

                        {atrasado && (
                          <span className="pedido-atrasado-badge">

                            <TriangleAlert
                              size={13}
                            />

                            Entrega atrasada
                            {" • "}
                            {diasAtraso}
                            {
                              diasAtraso ===
                                1
                                ? " dia"
                                : " dias"
                            }

                          </span>
                        )}


                        <span
                          className={
                            `pedido-prioridade ${prioridade.classe}`
                          }
                        >
                          {
                            prioridade.texto
                          }
                        </span>


                        <span
                          className={
                            `pedido-status status-${pedido.status}`
                          }
                        >
                          {
                            pedido.status
                          }
                        </span>

                      </div>

                    </div>


                    <div className="pedido-card-info">

                      <div>

                        <span>
                          Pedido em
                        </span>

                        <strong>
                          {
                            formatarData(
                              pedido.data_pedido,
                            )
                          }
                        </strong>

                      </div>


                      <div
                        className={
                          atrasado
                            ? "pedido-entrega pedido-entrega-atrasada"
                            : "pedido-entrega"
                        }
                      >

                        <span>
                          Entrega
                        </span>

                        <strong>
                          {
                            formatarData(
                              pedido.data_entrega,
                            )
                          }
                        </strong>


                        {atrasado && (
                          <small>
                            Vencida há {
                              diasAtraso
                            } {
                              diasAtraso ===
                                1
                                ? "dia"
                                : "dias"
                            }
                          </small>
                        )}

                      </div>


                      <div>

                        <span>
                          Itens
                        </span>

                        <strong>
                          {
                            pedido.itens.length
                          }
                        </strong>

                      </div>


                      <div>

                        <span>
                          Qtd. pendente
                        </span>

                        <strong>
                          {
                            formatarNumero(
                              pedido.quantidade_pendente,
                            )
                          }
                        </strong>

                      </div>

                    </div>


                    <div className="pedido-card-itens">

                      {pedido.itens.map(
                        (
                          item,
                        ) => (
                          <div
                            key={
                              item.id
                            }
                            className="pedido-card-item"
                          >

                            <div>

                              <strong>
                                {
                                  item.produto
                                    ?.codigo ||
                                  "-"
                                }
                              </strong>

                              <span>
                                {
                                  item.produto
                                    ?.descricao ||
                                  "Produto"
                                }
                              </span>

                            </div>


                            <div>

                              <span>
                                Pedido
                              </span>

                              <strong>
                                {
                                  formatarNumero(
                                    item.quantidade,
                                  )
                                }
                              </strong>

                            </div>


                            <div>

                              <span>
                                Atendido
                              </span>

                              <strong>
                                {
                                  formatarNumero(
                                    item.quantidade_atendida,
                                  )
                                }
                              </strong>

                            </div>


                            <div>

                              <span>
                                Pendente
                              </span>

                              <strong className="pedido-pendente-value">
                                {
                                  formatarNumero(
                                    item.quantidade_pendente,
                                  )
                                }
                              </strong>

                            </div>

                          </div>
                        ),
                      )}

                    </div>


                    {pedido.observacao && (
                      <div className="pedido-card-observacao">
                        {
                          pedido.observacao
                        }
                      </div>
                    )}


                    <div className="pedido-card-actions">

                      <button
                        type="button"
                        className="pedido-edit-button"

                        onClick={
                          () =>
                            editarPlanejamento(
                              pedido,
                            )
                        }
                      >
                        <Edit3
                          size={16}
                        />

                        Planejamento
                      </button>

                    </div>

                  </article>
                );
              },
            )}

          </div>
        )}


        <PaginacaoPadrao
          paginaAtual={
            paginaAtual
          }
          totalPaginas={
            totalPaginas
          }
          totalItens={
            pedidosFiltrados.length
          }
          itensPorPagina={
            PEDIDOS_POR_PAGINA
          }
          onPaginaChange={
            setPaginaAtual
          }
          textoItem="pedido"
        />


      </section>

    </div>
  );
}


export default PedidosPage;