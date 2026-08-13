import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
  PackageSearch,
  RefreshCw,
  Save,
  Search,
} from "lucide-react";

import {
  supabase,
} from "../../lib/supabaseClient";

import "./EstoquePage.css";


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


  /* =====================================================
     CARREGAR PRODUTOS + ESTOQUE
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

        setMensagem(
          "",
        );

        try {
          const [
            resultadoProdutos,
            resultadoEstoque,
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
                    unidade,
                    estoque_minimo,
                    ativo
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
                    sincronizado_em
                  `,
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
                  item.quantidade_disponivel ??
                  0,

                quantidade_reservada:
                  item.quantidade_reservada ??
                  0,

                origem:
                  item.origem ||
                  "manual",

                sincronizado_em:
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
                  "",

                quantidade_reservada:
                  existente
                    ?.quantidade_reservada ??
                  "",

                origem:
                  existente
                    ?.origem ||
                  "manual",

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
        } catch (
          error
        ) {
          console.error(
            "Erro ao carregar estoque:",
            error,
          );

          setErro(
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


  useEffect(() => {
    carregarDados();
  }, [
    carregarDados,
  ]);


  /* =====================================================
     ALTERAR ESTOQUE
  ===================================================== */

  const alterarEstoque =
    useCallback(
      (
        produtoId,
        campo,
        valor,
      ) => {
        setEstoques(
          (
            atuais,
          ) => ({
            ...atuais,

            [produtoId]: {
              ...(
                atuais[
                  produtoId
                ] ||
                {}
              ),

              [campo]:
                valor,
            },
          }),
        );

        setErro(
          "",
        );

        setMensagem(
          "",
        );
      },
      [],
    );


  /* =====================================================
     SALVAR ESTOQUE
  ===================================================== */

  const salvarEstoque =
    useCallback(
      async () => {
        setErro(
          "",
        );

        setMensagem(
          "",
        );

        const registros =
          [];

        for (
          const produto
          of produtos
        ) {
          const item =
            estoques[
              produto.id
            ] ||
            {};

          const quantidadeDisponivel =
            Number(
              item.quantidade_disponivel ||
              0,
            );

          const quantidadeReservada =
            Number(
              item.quantidade_reservada ||
              0,
            );


          if (
            !Number.isFinite(
              quantidadeDisponivel,
            )
          ) {
            setErro(
              `Estoque disponível inválido para ${produto.codigo}.`,
            );

            return;
          }


          if (
            !Number.isFinite(
              quantidadeReservada,
            )
          ) {
            setErro(
              `Estoque reservado inválido para ${produto.codigo}.`,
            );

            return;
          }


          if (
            quantidadeDisponivel <
            0
          ) {
            setErro(
              `O estoque disponível de ${produto.codigo} não pode ser negativo.`,
            );

            return;
          }


          if (
            quantidadeReservada <
            0
          ) {
            setErro(
              `O estoque reservado de ${produto.codigo} não pode ser negativo.`,
            );

            return;
          }


          registros.push({
            produto_id:
              produto.id,

            quantidade_disponivel:
              quantidadeDisponivel,

            quantidade_reservada:
              quantidadeReservada,

            origem:
              "manual",

            sincronizado_em:
              new Date()
                .toISOString(),
          });
        }


        setSalvando(
          true,
        );


        try {
          const {
            error,
          } =
            await supabase
              .from(
                "estoque_produto",
              )
              .upsert(
                registros,
                {
                  onConflict:
                    "produto_id",
                },
              );


          if (
            error
          ) {
            throw error;
          }


          setMensagem(
            "Estoque salvo com sucesso.",
          );


          await carregarDados();
        } catch (
          error
        ) {
          console.error(
            "Erro ao salvar estoque:",
            error,
          );

          setErro(
            "Não foi possível salvar o estoque.",
          );
        } finally {
          setSalvando(
            false,
          );
        }
      },
      [
        produtos,
        estoques,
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
              `${produto.codigo} ${produto.descricao}`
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
     RESUMO
  ===================================================== */

  const resumo =
    useMemo(
      () => {
        let abaixoMinimo =
          0;

        let semEstoque =
          0;

        let estoqueTotal =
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

            estoqueTotal +=
              disponivel;


            if (
              disponivel <=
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
          },
        );


        return {
          abaixoMinimo,
          semEstoque,
          estoqueTotal,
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
          disponivel <=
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
          Carregando estoque...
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
            Demanda e disponibilidade
          </span>

          <h1>
            Estoque Atual
          </h1>

          <p>
            Informe temporariamente o
            estoque disponível dos
            produtos. Depois estes dados
            serão sincronizados
            automaticamente com o Omie.
          </p>

        </div>


        <button
          type="button"
          className="estoque-refresh"
          onClick={
            carregarDados
          }
        >
          <RefreshCw
            size={17}
          />

          Atualizar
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
            Produtos ativos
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
            Quantidade igual a zero
          </small>

        </div>


        <div className="estoque-resumo-card">

          <span>
            Estoque total
          </span>

          <strong>
            {
              resumo.estoqueTotal
                .toLocaleString(
                  "pt-BR",
                )
            }
          </strong>

          <small>
            Soma das quantidades
          </small>

        </div>

      </section>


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


      {mensagem && (
        <div className="estoque-alert estoque-alert-success">

          <CheckCircle2
            size={18}
          />

          <span>
            {mensagem}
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
              Cadastre produtos antes de
              informar o estoque.
            </span>

          </div>
        ) : (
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
                    Estoque disponível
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

                {produtosFiltrados.map(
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

                          <input
                            className="estoque-quantity-input"

                            type="number"

                            min="0"

                            step="0.001"

                            value={
                              item.quantidade_disponivel ??
                              ""
                            }

                            onChange={(
                              event,
                            ) =>
                              alterarEstoque(
                                produto.id,
                                "quantidade_disponivel",
                                event.target.value,
                              )
                            }
                          />

                        </td>


                        <td>

                          <input
                            className="estoque-quantity-input"

                            type="number"

                            min="0"

                            step="0.001"

                            value={
                              item.quantidade_reservada ??
                              ""
                            }

                            onChange={(
                              event,
                            ) =>
                              alterarEstoque(
                                produto.id,
                                "quantidade_reservada",
                                event.target.value,
                              )
                            }
                          />

                        </td>


                        <td>

                          <strong>
                            {Number(
                              produto.estoque_minimo ||
                                0,
                            ).toLocaleString(
                              "pt-BR",
                            )}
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
        )}

      </section>


      {/* =================================================
          SALVAR
      ================================================= */}

      <section className="estoque-footer">

        <div>

          <strong>
            Estoque manual
          </strong>

          <span>
            Estes dados serão
            substituídos pela integração
            com o Omie posteriormente.
          </span>

        </div>


        <button
          type="button"

          className="estoque-save"

          disabled={
            salvando
          }

          onClick={
            salvarEstoque
          }
        >
          {salvando
            ? (
              <LoaderCircle
                size={18}
                className="estoque-spinner"
              />
            )
            : (
              <Save
                size={18}
              />
            )}


          {salvando
            ? "Salvando..."
            : "Salvar estoque"}
        </button>

      </section>

    </div>
  );
}


export default EstoquePage;