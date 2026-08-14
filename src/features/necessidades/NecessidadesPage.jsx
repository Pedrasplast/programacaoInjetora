import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  AlertCircle,
  Boxes,
  Clock3,
  Factory,
  Gauge,
  LoaderCircle,
  PackageCheck,
  RefreshCw,
  Search,
  TriangleAlert,
  Warehouse,
} from "lucide-react";

import {
  supabase,
} from "../../lib/supabaseClient";

import "./NecessidadesPage.css";


const NECESSIDADES_POR_PAGINA = 8;


/* =========================================================
   FORMATAÇÃO DE NÚMEROS
========================================================= */

function formatarNumero(
  valor,
  casas = 0,
) {
  const numero =
    Number(
      valor || 0,
    );

  return numero.toLocaleString(
    "pt-BR",
    {
      minimumFractionDigits:
        casas,

      maximumFractionDigits:
        casas,
    },
  );
}


/* =========================================================
   FORMATA HORAS DECIMAIS
========================================================= */

function formatarHoras(
  horasDecimais,
) {
  const valor =
    Number(
      horasDecimais,
    );

  if (
    !Number.isFinite(
      valor,
    ) ||
    valor <= 0
  ) {
    return "-";
  }

  const minutosTotais =
    Math.ceil(
      valor * 60,
    );

  const horas =
    Math.floor(
      minutosTotais / 60,
    );

  const minutos =
    minutosTotais % 60;

  return `${horas}h ${String(
    minutos,
  ).padStart(
    2,
    "0",
  )}min`;
}


/* =========================================================
   PÁGINA
========================================================= */

function NecessidadesPage() {
  const [
    necessidades,
    setNecessidades,
  ] =
    useState([]);

  const [
    capacidades,
    setCapacidades,
  ] =
    useState([]);

  const [
    busca,
    setBusca,
  ] =
    useState("");

  const [
    somenteNecessarios,
    setSomenteNecessarios,
  ] =
    useState(true);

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
    erro,
    setErro,
  ] =
    useState("");


  /* =====================================================
     CARREGAR NECESSIDADES + CAPACIDADES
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
          /*
           * A view de necessidades já faz:
           *
           * pedidos pendentes
           * + estoque mínimo
           * - estoque disponível
           * - quantidade programada
           *
           * O estoque reservado NÃO entra novamente
           * nessa fórmula.
           */

          const [
            resultadoNecessidades,
            resultadoCapacidades,
          ] =
            await Promise.all([
              supabase
                .from(
                  "vw_necessidades_producao",
                )
                .select(
                  "*",
                ),

              supabase
                .from(
                  "vw_capacidade_produto_injetora",
                )
                .select(
                  "*",
                ),
            ]);


          if (
            resultadoNecessidades.error
          ) {
            throw resultadoNecessidades.error;
          }


          if (
            resultadoCapacidades.error
          ) {
            throw resultadoCapacidades.error;
          }


          const listaNecessidades =
            resultadoNecessidades.data ||
            [];

          const listaCapacidades =
            resultadoCapacidades.data ||
            [];


          /*
           * Ordena primeiro os produtos
           * com maior necessidade.
           */

          listaNecessidades.sort(
            (
              a,
              b,
            ) =>
              Number(
                b.necessidade_producao ||
                0,
              ) -
              Number(
                a.necessidade_producao ||
                0,
              ),
          );


          setNecessidades(
            listaNecessidades,
          );

          setCapacidades(
            listaCapacidades,
          );
        } catch (
          error
        ) {
          console.error(
            "Erro ao carregar necessidades:",
            error,
          );

          setErro(
            "Não foi possível carregar as necessidades de produção.",
          );
        } finally {
          setCarregando(
            false,
          );
        }
      },
      [],
    );


  useEffect(() => {
    carregarDados();
  }, [
    carregarDados,
  ]);


  /* =====================================================
     CAPACIDADES POR PRODUTO
  ===================================================== */

  const capacidadesPorProduto =
    useMemo(
      () => {
        const mapa =
          new Map();


        capacidades.forEach(
          (
            capacidade,
          ) => {
            const produtoId =
              capacidade.produto_id;


            if (
              !produtoId
            ) {
              return;
            }


            if (
              !mapa.has(
                produtoId,
              )
            ) {
              mapa.set(
                produtoId,
                [],
              );
            }


            mapa
              .get(
                produtoId,
              )
              .push(
                capacidade,
              );
          },
        );


        mapa.forEach(
          (
            lista,
          ) => {
            lista.sort(
              (
                a,
                b,
              ) => {
                const prioridadeA =
                  Number(
                    a.prioridade_maquina ||
                    999,
                  );

                const prioridadeB =
                  Number(
                    b.prioridade_maquina ||
                    999,
                  );


                if (
                  prioridadeA !==
                  prioridadeB
                ) {
                  return (
                    prioridadeA -
                    prioridadeB
                  );
                }


                return (
                  Number(
                    b.capacidade_un_hora ||
                    0,
                  ) -
                  Number(
                    a.capacidade_un_hora ||
                    0,
                  )
                );
              },
            );
          },
        );


        return mapa;
      },
      [
        capacidades,
      ],
    );


  /* =====================================================
     NECESSIDADES ENRIQUECIDAS
  ===================================================== */

  const necessidadesComCapacidade =
    useMemo(
      () =>
        necessidades.map(
          (
            item,
          ) => {
            const maquinas =
              capacidadesPorProduto.get(
                item.produto_id,
              ) ||
              [];


            const melhorMaquina =
              [...maquinas]
                .filter(
                  (
                    maquina,
                  ) =>
                    Number(
                      maquina.capacidade_un_hora ||
                      0,
                    ) >
                    0,
                )
                .sort(
                  (
                    a,
                    b,
                  ) =>
                    Number(
                      b.capacidade_un_hora ||
                      0,
                    ) -
                    Number(
                      a.capacidade_un_hora ||
                      0,
                    ),
                )[0] ||
              null;


            const necessidade =
              Number(
                item.necessidade_producao ||
                0,
              );


            const melhorCapacidade =
              Number(
                melhorMaquina
                  ?.capacidade_un_hora ||
                0,
              );


            const horasTeoricas =
              melhorCapacidade >
                0 &&
              necessidade >
                0
                ? necessidade /
                  melhorCapacidade
                : 0;


            return {
              ...item,

              maquinas,

              melhorMaquina,

              melhorCapacidade,

              horasTeoricas,
            };
          },
        ),
      [
        necessidades,
        capacidadesPorProduto,
      ],
    );


  /* =====================================================
     FILTRO
  ===================================================== */

  const necessidadesFiltradas =
    useMemo(
      () => {
        const termo =
          busca
            .trim()
            .toLowerCase();


        return necessidadesComCapacidade.filter(
          (
            item,
          ) => {
            const necessidade =
              Number(
                item.necessidade_producao ||
                0,
              );


            if (
              somenteNecessarios &&
              necessidade <=
                0
            ) {
              return false;
            }


            if (
              !termo
            ) {
              return true;
            }


            const texto =
              `
                ${item.codigo || ""}
                ${item.descricao || ""}
              `
                .toLowerCase();


            return texto.includes(
              termo,
            );
          },
        );
      },
      [
        necessidadesComCapacidade,
        busca,
        somenteNecessarios,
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
            necessidadesFiltradas.length /
            NECESSIDADES_POR_PAGINA,
          ),
        ),
      [
        necessidadesFiltradas.length,
      ],
    );


  const necessidadesPaginadas =
    useMemo(
      () => {
        const inicio =
          (
            paginaAtual -
            1
          ) *
          NECESSIDADES_POR_PAGINA;


        return necessidadesFiltradas.slice(
          inicio,
          inicio +
          NECESSIDADES_POR_PAGINA,
        );
      },
      [
        necessidadesFiltradas,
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
      somenteNecessarios,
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


  const inicioExibicao =
    necessidadesFiltradas.length ===
      0
      ? 0
      : (
          paginaAtual -
          1
        ) *
          NECESSIDADES_POR_PAGINA +
        1;


  const fimExibicao =
    Math.min(
      paginaAtual *
        NECESSIDADES_POR_PAGINA,
      necessidadesFiltradas.length,
    );


  /* =====================================================
     RESUMO
  ===================================================== */

  const resumo =
    useMemo(
      () => {
        let produtosProduzir =
          0;

        let totalNecessidade =
          0;

        let semMaquina =
          0;

        let abaixoMinimo =
          0;


        necessidadesComCapacidade.forEach(
          (
            item,
          ) => {
            const necessidade =
              Number(
                item.necessidade_producao ||
                0,
              );

            const estoque =
              Number(
                item.estoque_atual ||
                0,
              );

            const minimo =
              Number(
                item.estoque_minimo ||
                0,
              );


            if (
              necessidade >
              0
            ) {
              produtosProduzir +=
                1;

              totalNecessidade +=
                necessidade;


              if (
                item.maquinas.length ===
                0
              ) {
                semMaquina +=
                  1;
              }
            }


            if (
              item.estoque_atual <
              minimo
            ) {
              abaixoMinimo +=
                1;
            }
          },
        );


        return {
          produtosProduzir,
          totalNecessidade,
          semMaquina,
          abaixoMinimo,
        };
      },
      [
        necessidadesComCapacidade,
      ],
    );


  /* =====================================================
     LOADING
  ===================================================== */

  if (
    carregando
  ) {
    return (
      <div className="necessidades-loading">

        <LoaderCircle
          size={30}
          className="necessidades-spinner"
        />

        <span>
          Calculando necessidades...
        </span>

      </div>
    );
  }


  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <div className="necessidades-page">

      {/* =================================================
          CABEÇALHO
      ================================================= */}

      <section className="necessidades-header">

        <div>

          <span className="necessidades-eyebrow">
            Planejamento de produção
          </span>

          <h1>
            Necessidades de Produção
          </h1>

          <p>
            Cruzamento automático entre
            pedidos pendentes, estoque
            mínimo, estoque disponível e
            produção já programada.
          </p>

        </div>


        <button
          type="button"
          className="necessidades-refresh"
          onClick={
            carregarDados
          }
        >
          <RefreshCw
            size={17}
          />

          Recalcular
        </button>

      </section>


      {/* =================================================
          RESUMO
      ================================================= */}

      <section className="necessidades-resumo">

        <div className="necessidades-resumo-card">

          <div className="necessidades-resumo-icon">

            <Boxes
              size={21}
            />

          </div>


          <div>

            <span>
              Produtos a produzir
            </span>

            <strong>
              {
                resumo.produtosProduzir
              }
            </strong>

            <small>
              Necessidade maior que zero
            </small>

          </div>

        </div>


        <div className="necessidades-resumo-card">

          <div className="necessidades-resumo-icon">

            <PackageCheck
              size={21}
            />

          </div>


          <div>

            <span>
              Quantidade necessária
            </span>

            <strong>
              {
                formatarNumero(
                  resumo.totalNecessidade,
                )
              }
            </strong>

            <small>
              Soma das necessidades
            </small>

          </div>

        </div>


        <div className="necessidades-resumo-card">

          <div className="necessidades-resumo-icon">

            <Warehouse
              size={21}
            />

          </div>


          <div>

            <span>
              Abaixo do estoque mínimo
            </span>

            <strong>
              {
                resumo.abaixoMinimo
              }
            </strong>

            <small>
              Produtos abaixo da meta
            </small>

          </div>

        </div>


        <div className="necessidades-resumo-card">

          <div className="necessidades-resumo-icon">

            <TriangleAlert
              size={21}
            />

          </div>


          <div>

            <span>
              Sem máquina configurada
            </span>

            <strong>
              {
                resumo.semMaquina
              }
            </strong>

            <small>
              Precisam de parametrização
            </small>

          </div>

        </div>

      </section>


      {/* =================================================
          ERRO
      ================================================= */}

      {erro && (
        <div className="necessidades-alert necessidades-alert-error">

          <AlertCircle
            size={18}
          />

          <span>
            {erro}
          </span>

        </div>
      )}


      {/* =================================================
          FILTROS
      ================================================= */}

      <section className="necessidades-toolbar">

        <div className="necessidades-search">

          <Search
            size={18}
          />

          <input
            type="search"

            placeholder="Buscar código ou produto..."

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


        <label className="necessidades-checkbox">

          <input
            type="checkbox"

            checked={
              somenteNecessarios
            }

            onChange={(
              event,
            ) =>
              setSomenteNecessarios(
                event.target.checked,
              )
            }
          />

          <span>
            Mostrar somente produtos
            que precisam produzir
          </span>

        </label>

      </section>


      {/* =================================================
          PAGINAÇÃO / CONTAGEM
      ================================================= */}

      {necessidadesFiltradas.length >
        0 && (
        <section className="necessidades-toolbar">

          <div>
            <strong>
              Exibindo {
                inicioExibicao
              } a {
                fimExibicao
              } de {
                necessidadesFiltradas.length
              } produto(s)
            </strong>
          </div>


          {totalPaginas >
            1 && (
            <div
              style={{
                display:
                  "flex",
                alignItems:
                  "center",
                gap:
                  "8px",
                flexWrap:
                  "wrap",
              }}
            >

              <button
                type="button"
                className="necessidades-refresh"
                disabled={
                  paginaAtual ===
                  1
                }
                onClick={
                  () =>
                    setPaginaAtual(
                      (
                        atual,
                      ) =>
                        Math.max(
                          1,
                          atual - 1,
                        ),
                    )
                }
              >
                Anterior
              </button>


              {Array.from(
                {
                  length:
                    totalPaginas,
                },
                (
                  _,
                  indice,
                ) =>
                  indice + 1,
              ).map(
                (
                  pagina,
                ) => (
                  <button
                    key={
                      pagina
                    }
                    type="button"
                    className="necessidades-refresh"
                    onClick={
                      () =>
                        setPaginaAtual(
                          pagina,
                        )
                    }
                    disabled={
                      pagina ===
                      paginaAtual
                    }
                  >
                    {
                      pagina
                    }
                  </button>
                ),
              )}


              <button
                type="button"
                className="necessidades-refresh"
                disabled={
                  paginaAtual ===
                  totalPaginas
                }
                onClick={
                  () =>
                    setPaginaAtual(
                      (
                        atual,
                      ) =>
                        Math.min(
                          totalPaginas,
                          atual + 1,
                        ),
                    )
                }
              >
                Próxima
              </button>

            </div>
          )}

        </section>
      )}


      {/* =================================================
          LISTA
      ================================================= */}

      {necessidadesFiltradas.length ===
        0 ? (
        <section className="necessidades-empty">

          <PackageCheck
            size={42}
          />

          <strong>
            Nenhuma necessidade encontrada
          </strong>

          <span>
            Com os filtros atuais não há
            produtos aguardando produção.
          </span>

        </section>
      ) : (
        <section className="necessidades-list">

          {necessidadesPaginadas.map(
            (
              item,
            ) => {
              const pedidosPendentes =
                Number(
                  item.pedidos_pendentes ||
                  0,
                );

              const estoqueMinimo =
                Number(
                  item.estoque_minimo ||
                  0,
                );

              const estoqueAtual =
                Number(
                  item.estoque_atual ||
                  0,
                );

              const estoqueReservado =
                Number(
                  item.estoque_reservado ||
                  0,
                );

              const jaProgramado =
                Number(
                  item.quantidade_programada ||
                  0,
                );

              const necessidade =
                Number(
                  item.necessidade_producao ||
                  0,
                );


              return (
                <article
                  key={
                    item.produto_id
                  }
                  className="necessidade-card"
                >

                  {/* =======================================
                      CABEÇALHO
                  ======================================= */}

                  <div className="necessidade-card-header">

                    <div className="necessidade-produto">

                      <div className="necessidade-produto-icon">

                        <Boxes
                          size={22}
                        />

                      </div>


                      <div>

                        <span>
                          {
                            item.codigo
                          }
                        </span>

                        <h2>
                          {
                            item.descricao
                          }
                        </h2>

                        <small>
                          Unidade:
                          {" "}
                          {
                            item.unidade ||
                            "UN"
                          }
                        </small>

                      </div>

                    </div>


                    <div className="necessidade-total">

                      <span>
                        Produzir
                      </span>

                      <strong>
                        {
                          formatarNumero(
                            necessidade,
                          )
                        }
                      </strong>

                      <small>
                        {
                          item.unidade ||
                          "UN"
                        }
                      </small>

                    </div>

                  </div>


                  {/* =======================================
                      CÁLCULO
                  ======================================= */}

                  <div className="necessidade-calculo">

                    <div className="necessidade-calculo-item">

                      <span>
                        Pedidos pendentes
                      </span>

                      <strong>
                        +
                        {
                          formatarNumero(
                            pedidosPendentes,
                          )
                        }
                      </strong>

                    </div>


                    <div className="necessidade-calculo-item">

                      <span>
                        Estoque mínimo
                      </span>

                      <strong>
                        +
                        {
                          formatarNumero(
                            estoqueMinimo,
                          )
                        }
                      </strong>

                    </div>


                    <div className="necessidade-calculo-item">

                      <span>
                        Estoque disponível
                      </span>

                      <strong>
                        -
                        {
                          formatarNumero(
                            estoqueAtual,
                          )
                        }
                      </strong>

                    </div>


                    <div className="necessidade-calculo-item">

                      <span>
                        Já programado
                      </span>

                      <strong>
                        -
                        {
                          formatarNumero(
                            jaProgramado,
                          )
                        }
                      </strong>

                    </div>


                    <div className="necessidade-calculo-item resultado">

                      <span>
                        Necessidade
                      </span>

                      <strong>
                        {
                          formatarNumero(
                            necessidade,
                          )
                        }
                      </strong>

                    </div>

                  </div>


                  {/* =======================================
                      RESERVADO
                  ======================================= */}

                  {estoqueReservado >
                    0 && (
                    <div className="necessidade-reservado">

                      <Warehouse
                        size={16}
                      />

                      <span>
                        Estoque reservado:
                        {" "}
                        <strong>
                          {
                            formatarNumero(
                              estoqueReservado,
                            )
                          }
                        </strong>
                        .
                        Este valor é
                        informativo e não
                        é descontado
                        novamente da
                        necessidade.
                      </span>

                    </div>
                  )}


                  {/* =======================================
                      CAPACIDADE
                  ======================================= */}

                  <div className="necessidade-capacidade">

                    <div className="necessidade-capacidade-header">

                      <div>

                        <Factory
                          size={18}
                        />

                        <div>

                          <h3>
                            Injetoras disponíveis
                          </h3>

                          <span>
                            {
                              item.maquinas.length
                            } máquina(s)
                            configurada(s)
                          </span>

                        </div>

                      </div>


                      {item.melhorMaquina && (
                        <div className="necessidade-melhor">

                          <Gauge
                            size={17}
                          />

                          <div>

                            <span>
                              Melhor capacidade
                            </span>

                            <strong>
                              {
                                formatarNumero(
                                  item.melhorCapacidade,
                                )
                              }
                              {" "}
                              {item.unidade || "UN"}/h
                            </strong>

                          </div>

                        </div>
                      )}

                    </div>


                    {item.maquinas.length ===
                      0 ? (
                      <div className="necessidade-sem-maquina">

                        <TriangleAlert
                          size={17}
                        />

                        <span>
                          Nenhuma injetora foi
                          habilitada para este
                          produto em Produto ×
                          Injetora.
                        </span>

                      </div>
                    ) : (
                      <div className="necessidade-maquinas">

                        {item.maquinas.map(
                          (
                            maquina,
                          ) => (
                            <div
                              key={
                                maquina.injetora_id
                              }
                              className="necessidade-maquina"
                            >

                              <div>

                                <strong>
                                  {
                                    maquina.injetora_codigo ||
                                    maquina.codigo_injetora ||
                                    maquina.injetora_nome ||
                                    "Injetora"
                                  }
                                </strong>

                                <span>
                                  Prioridade
                                  {" "}
                                  {
                                    maquina.prioridade_maquina
                                  }
                                </span>

                              </div>


                              <div>

                                <span>
                                  Capacidade
                                </span>

                                <strong>
                                  {
                                    formatarNumero(
                                      maquina.capacidade_un_hora,
                                    )
                                  }
                                  {" "}
                                  {item.unidade || "UN"}/h
                                </strong>

                              </div>


                              <div>

                                <span>
                                  Ciclo
                                </span>

                                <strong>
                                  {
                                    formatarNumero(
                                      maquina.ciclo_segundos,
                                      1,
                                    )
                                  }
                                  {" s"}
                                </strong>

                              </div>


                              <div>

                                <span>
                                  Cavidades
                                </span>

                                <strong>
                                  {
                                    maquina.cavidades
                                  }
                                </strong>

                              </div>

                            </div>
                          ),
                        )}

                      </div>
                    )}

                  </div>


                  {/* =======================================
                      TEMPO TEÓRICO
                  ======================================= */}

                  {necessidade >
                    0 &&
                    item.melhorMaquina && (
                    <div className="necessidade-tempo">

                      <Clock3
                        size={19}
                      />


                      <div>

                        <span>
                          Tempo teórico na máquina
                          de maior capacidade
                        </span>

                        <strong>
                          {
                            formatarHoras(
                              item.horasTeoricas,
                            )
                          }
                        </strong>

                      </div>


                      <small>
                        Ainda não considera
                        calendário operacional,
                        paradas entre turnos nem
                        posicionamento real na
                        programação.
                      </small>

                    </div>
                  )}

                </article>
              );
            },
          )}

        </section>
      )}

    </div>
  );
}


export default NecessidadesPage;