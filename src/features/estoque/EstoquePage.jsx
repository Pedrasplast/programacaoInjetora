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
  Database,
  LoaderCircle,
  PackageSearch,
  RefreshCw,
  Search,
} from "lucide-react";

import {
  supabase,
} from "../../lib/supabaseClient";

import PaginacaoPadrao
  from "../../components/paginacao/PaginacaoPadrao";

import "./EstoquePage.css";


/* =========================================================
   FORMATAR NÚMERO
========================================================= */

function formatarNumero(
  valor,
  casas = 0,
) {
  return Number(
    valor || 0,
  ).toLocaleString(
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
   FORMATAR DATA / HORA
========================================================= */

function formatarDataHora(
  valor,
) {
  if (!valor) {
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
   PAGINAÇÃO
========================================================= */

const PRODUTOS_POR_PAGINA =
  15;


/* =========================================================
   COMPONENTE
========================================================= */

function EstoquePage() {
  const [
    produtos,
    setProdutos,
  ] =
    useState([]);

  const [
    estoques,
    setEstoques,
  ] =
    useState({});

  const [
    busca,
    setBusca,
  ] =
    useState("");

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

  const [
    ultimaSincronizacao,
    setUltimaSincronizacao,
  ] =
    useState(null);


  /* =====================================================
     CARREGAR PRODUTOS + ESTOQUE

     Esta tela é somente leitura.

     O estoque operacional vem do Omie e é gravado
     automaticamente em estoque_produto.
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
            resultadoEstoque,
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
                    codigo_omie,
                    omie_produto_id,
                    descricao,
                    unidade,
                    estoque_minimo,
                    ativo,
                    configuracao_producao_pendente
                  `,
                )
                .eq(
                  "ativo",
                  true,
                )
                .order(
                  "codigo",
                  {
                    ascending:
                      true,
                  },
                ),

              supabase
                .from(
                  "estoque_produto",
                )
                .select(
                  `
                    produto_id,
                    quantidade_disponivel,
                    quantidade_reservada,
                    origem,
                    sincronizado_em,
                    updated_at
                  `,
                ),

              supabase
                .from(
                  "integracao_execucoes",
                )
                .select(
                  `
                    finalizado_em
                  `,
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
            resultadoEstoque.error
          ) {
            throw resultadoEstoque.error;
          }


          if (
            resultadoUltimaSync.error
          ) {
            throw resultadoUltimaSync.error;
          }


          const listaProdutos =
            resultadoProdutos.data ||
            [];


          const listaEstoque =
            resultadoEstoque.data ||
            [];


          const mapaEstoque =
            {};


          listaEstoque.forEach(
            (
              item,
            ) => {
              mapaEstoque[
                item.produto_id
              ] = {
                quantidade_disponivel:
                  Number(
                    item.quantidade_disponivel ??
                    0,
                  ),

                quantidade_reservada:
                  Number(
                    item.quantidade_reservada ??
                    0,
                  ),

                origem:
                  item.origem ||
                  "omie",

                sincronizado_em:
                  item.updated_at ||
                  item.sincronizado_em ||
                  null,
              };
            },
          );


          const estadoEstoque =
            {};


          listaProdutos.forEach(
            (
              produto,
            ) => {
              const existente =
                mapaEstoque[
                  produto.id
                ];


              estadoEstoque[
                produto.id
              ] = {
                quantidade_disponivel:
                  existente
                    ?.quantidade_disponivel ??
                  0,

                quantidade_reservada:
                  existente
                    ?.quantidade_reservada ??
                  0,

                origem:
                  existente
                    ?.origem ||
                  "omie",

                sincronizado_em:
                  existente
                    ?.sincronizado_em ||
                  null,
              };
            },
          );


          setProdutos(
            listaProdutos,
          );


          setEstoques(
            estadoEstoque,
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
            "Erro ao carregar estoque:",
            error,
          );

          setErro(
            error?.message ||
            "Não foi possível carregar o estoque.",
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
     PRODUTOS FILTRADOS
  ===================================================== */

  const produtosFiltrados =
    useMemo(
      () => {
        const termo =
          busca
            .trim()
            .toLowerCase();


        if (
          !termo
        ) {
          return produtos;
        }


        return produtos.filter(
          (
            produto,
          ) => {
            const texto =
              [
                produto.codigo,
                produto.codigo_omie,
                produto.descricao,
                produto.unidade,
              ]
                .filter(
                  Boolean,
                )
                .join(
                  " ",
                )
                .toLowerCase();


            return texto.includes(
              termo,
            );
          },
        );
      },
      [
        produtos,
        busca,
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
            produtosFiltrados.length /
            PRODUTOS_POR_PAGINA,
          ),
        ),
      [
        produtosFiltrados.length,
      ],
    );


  const produtosPaginados =
    useMemo(
      () => {
        const inicio =
          (
            paginaAtual -
            1
          ) *
          PRODUTOS_POR_PAGINA;


        return produtosFiltrados.slice(
          inicio,
          inicio +
          PRODUTOS_POR_PAGINA,
        );
      },
      [
        produtosFiltrados,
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
        let abaixoMinimo =
          0;

        let semEstoque =
          0;

        let saldoNegativo =
          0;

        let configuracaoPendente =
          0;


        produtos.forEach(
          (
            produto,
          ) => {
            const item =
              estoques[
                produto.id
              ] ||
              {};


            const disponivel =
              Number(
                item.quantidade_disponivel ||
                0,
              );


            const minimo =
              Number(
                produto.estoque_minimo ||
                0,
              );


            if (
              disponivel <
              0
            ) {
              saldoNegativo +=
                1;
            }


            if (
              disponivel ===
              0
            ) {
              semEstoque +=
                1;
            }


            if (
              disponivel <
              minimo
            ) {
              abaixoMinimo +=
                1;
            }


            if (
              produto
                .configuracao_producao_pendente ===
              true
            ) {
              configuracaoPendente +=
                1;
            }
          },
        );


        return {
          abaixoMinimo,
          semEstoque,
          saldoNegativo,
          configuracaoPendente,
        };
      },
      [
        produtos,
        estoques,
      ],
    );


  /* =====================================================
     SITUAÇÃO DO ESTOQUE
  ===================================================== */

  const obterSituacao =
    useCallback(
      (
        produto,
      ) => {
        const item =
          estoques[
            produto.id
          ] ||
          {};


        const disponivel =
          Number(
            item.quantidade_disponivel ||
            0,
          );


        const minimo =
          Number(
            produto.estoque_minimo ||
            0,
          );


        if (
          disponivel <
          0
        ) {
          return {
            texto:
              "Saldo negativo",

            classe:
              "critico",
          };
        }


        if (
          disponivel ===
          0
        ) {
          return {
            texto:
              "Sem estoque",

            classe:
              "critico",
          };
        }


        if (
          disponivel <
          minimo
        ) {
          return {
            texto:
              "Abaixo do mínimo",

            classe:
              "baixo",
          };
        }


        return {
          texto:
            "OK",

          classe:
            "ok",
        };
      },
      [
        estoques,
      ],
    );


  /* =====================================================
     LOADING
  ===================================================== */

  if (
    carregando
  ) {
    return (
      <div className="estoque-loading">

        <LoaderCircle
          size={30}
          className="estoque-spinner"
        />

        <span>
          Carregando estoque do Omie...
        </span>

      </div>
    );
  }


  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <div className="estoque-page">

      {/* =================================================
          CABEÇALHO
      ================================================= */}

      <section className="estoque-header">

        <div>

          <span className="estoque-eyebrow">
            Integração Omie
          </span>

          <h1>
            Estoque Atual
          </h1>

          <p>
            O estoque físico e o reservado são
            sincronizados automaticamente com o Omie.
            Esta tela é somente para consulta.
          </p>

        </div>


        <button
          type="button"
          className="estoque-refresh"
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

      <section className="estoque-resumo">

        <div className="estoque-resumo-card">

          <span>
            Produtos
          </span>

          <strong>
            {
              produtos.length
            }
          </strong>

          <small>
            Produtos ativos sincronizados
          </small>

        </div>


        <div className="estoque-resumo-card">

          <span>
            Abaixo do mínimo
          </span>

          <strong>
            {
              resumo.abaixoMinimo
            }
          </strong>

          <small>
            Necessitam atenção
          </small>

        </div>


        <div className="estoque-resumo-card">

          <span>
            Sem estoque
          </span>

          <strong>
            {
              resumo.semEstoque
            }
          </strong>

          <small>
            Saldo físico igual a zero
          </small>

        </div>


        <div className="estoque-resumo-card">

          <span>
            Saldo negativo
          </span>

          <strong>
            {
              resumo.saldoNegativo
            }
          </strong>

          <small>
            Saldo físico abaixo de zero
          </small>

        </div>

      </section>


      {/* =================================================
          INFORMAÇÃO DA SINCRONIZAÇÃO
      ================================================= */}

      <div className="estoque-alert estoque-alert-success">

        <Database
          size={18}
        />

        <div>
          <strong>
            Estoque controlado pelo Omie
          </strong>

          <span>
            Não é necessário informar ou salvar estoque manualmente.
            A sincronização automática atualiza os saldos utilizados
            pela Programação.
          </span>
        </div>

      </div>


      <div className="estoque-alert estoque-alert-success">

        <Clock3
          size={18}
        />

        <div>
          <strong>
            Última sincronização completa
          </strong>

          <span>
            {
              formatarDataHora(
                ultimaSincronizacao,
              )
            }
          </span>
        </div>

      </div>


      {/* =================================================
          ALERTAS
      ================================================= */}

      {erro && (
        <div className="estoque-alert estoque-alert-error">

          <AlertCircle
            size={18}
          />

          <span>
            {erro}
          </span>

        </div>
      )}


      {/* =================================================
          LISTAGEM
      ================================================= */}

      <section className="estoque-list-card">

        <div className="estoque-list-header">

          <div>

            <h2>
              Produtos em estoque
            </h2>

            <p>
              {
                produtosFiltrados.length
              } produto(s)
              encontrado(s).
            </p>

          </div>


          <div className="estoque-search">

            <Search
              size={18}
            />

            <input
              type="search"

              placeholder="Buscar código ou descrição..."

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

        </div>


        {produtosFiltrados.length ===
          0 ? (
          <div className="estoque-empty">

            <PackageSearch
              size={38}
            />

            <strong>
              Nenhum produto encontrado
            </strong>

            <span>
              Os produtos aparecerão automaticamente
              após a sincronização dos pedidos e estoques
              do Omie.
            </span>

          </div>
        ) : (
          <>

            <div className="estoque-table-wrapper">

              <table className="estoque-table">

                <thead>

                  <tr>

                    <th>
                      Código
                    </th>

                    <th>
                      Produto
                    </th>

                    <th>
                      Estoque físico
                    </th>

                    <th>
                      Reservado
                    </th>

                    <th>
                      Estoque mínimo
                    </th>

                    <th>
                      Situação
                    </th>

                  </tr>

                </thead>


                <tbody>

                  {produtosPaginados.map(
                    (
                      produto,
                    ) => {
                      const item =
                        estoques[
                          produto.id
                        ] ||
                        {};


                      const situacao =
                        obterSituacao(
                          produto,
                        );


                      return (
                        <tr
                          key={
                            produto.id
                          }
                        >

                          <td>

                            <strong className="estoque-codigo">
                              {
                                produto.codigo
                              }
                            </strong>

                            <span className="estoque-unidade">
                              {
                                produto.unidade
                              }
                            </span>

                          </td>


                          <td>
                            {
                              produto.descricao
                            }
                          </td>


                          <td>
                            <strong>
                              {
                                formatarNumero(
                                  item.quantidade_disponivel,
                                  3,
                                )
                              }
                            </strong>
                          </td>


                          <td>
                            {
                              formatarNumero(
                                item.quantidade_reservada,
                                3,
                              )
                            }
                          </td>


                          <td>

                            <strong>
                              {
                                formatarNumero(
                                  produto.estoque_minimo,
                                  3,
                                )
                              }
                            </strong>

                          </td>


                          <td>

                            <span
                              className={
                                `estoque-status ${situacao.classe}`
                              }
                            >
                              {
                                situacao.texto
                              }
                            </span>

                          </td>

                        </tr>
                      );
                    },
                  )}

                </tbody>

              </table>

            </div>


            <PaginacaoPadrao
              paginaAtual={
                paginaAtual
              }
              totalPaginas={
                totalPaginas
              }
              totalItens={
                produtosFiltrados.length
              }
              itensPorPagina={
                PRODUTOS_POR_PAGINA
              }
              onPaginaChange={
                setPaginaAtual
              }
              textoItem="produto"
            />

          </>
        )}

      </section>

   

    </div>
  );
}


export default EstoquePage;