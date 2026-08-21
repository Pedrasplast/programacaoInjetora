import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Package,
  RefreshCw,
  Save,
  Search,
  X,
} from "lucide-react";

import {
  supabase,
} from "../../lib/supabaseClient";

import PaginacaoPadrao
  from "../../components/paginacao/PaginacaoPadrao";

  

import "./ProdutosPage.css";


const FORMULARIO_INICIAL = {
  estoque_minimo: "",
  lote_minimo: "",
};


const PRODUTOS_POR_PAGINA =
  10;


function ProdutosPage() {
  const [
    produtos,
    setProdutos,
  ] = useState([]);

  const [
    formulario,
    setFormulario,
  ] = useState(
    FORMULARIO_INICIAL,
  );

  const [
    produtoEditando,
    setProdutoEditando,
  ] = useState(null);

  const [
    busca,
    setBusca,
  ] = useState("");

  const [
    paginaAtual,
    setPaginaAtual,
  ] = useState(1);

  const [
    carregando,
    setCarregando,
  ] = useState(true);

  const [
    salvando,
    setSalvando,
  ] = useState(false);

  const [
    mensagem,
    setMensagem,
  ] = useState("");

  const [
    erro,
    setErro,
  ] = useState("");


  /* =====================================================
     CARREGAR PRODUTOS

     Os produtos são criados/vinculados automaticamente
     pela integração com o Omie.

     Nesta tela editamos somente parâmetros internos
     do planejamento.
  ===================================================== */

  const carregarProdutos =
    useCallback(
      async () => {
        setCarregando(
          true,
        );

        setErro(
          "",
        );

        try {
          const {
            data,
            error,
          } =
            await supabase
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
                  lote_minimo,
                  ativo,
                  configuracao_producao_pendente,
                  created_at,
                  updated_at
                `,
              )
              .order(
                "codigo",
                {
                  ascending:
                    true,
                },
              );

          if (error) {
            throw error;
          }

          setProdutos(
            data || [],
          );
        } catch (
          error
        ) {
          console.error(
            "Erro ao carregar produtos:",
            error,
          );

          setErro(
            "Não foi possível carregar os produtos.",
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
    carregarProdutos();
  }, [
    carregarProdutos,
  ]);


  /* =====================================================
     ALTERAÇÃO DO FORMULÁRIO
  ===================================================== */

  const handleChange =
    useCallback(
      (
        event,
      ) => {
        const {
          name,
          value,
        } =
          event.target;

        setFormulario(
          (
            atual,
          ) => ({
            ...atual,

            [name]:
              value,
          }),
        );
      },
      [],
    );


  /* =====================================================
     CANCELAR EDIÇÃO
  ===================================================== */

  const cancelarEdicao =
    useCallback(
      () => {
        setFormulario(
          FORMULARIO_INICIAL,
        );

        setProdutoEditando(
          null,
        );

        setErro(
          "",
        );
      },
      [],
    );


  /* =====================================================
     EDITAR PARÂMETROS

     Código, descrição, unidade e vínculo Omie NÃO são
     alterados manualmente nesta tela.
  ===================================================== */

  const editarProduto =
    useCallback(
      (
        produto,
      ) => {
        setProdutoEditando(
          produto,
        );

        setFormulario({
          estoque_minimo:
            produto.estoque_minimo ??
            "",

          lote_minimo:
            produto.lote_minimo ??
            "",
        });

        setMensagem(
          "",
        );

        setErro(
          "",
        );

        window.scrollTo({
          top: 0,
          behavior:
            "smooth",
        });
      },
      [],
    );


  /* =====================================================
     SALVAR PARÂMETROS INTERNOS
  ===================================================== */

  const handleSalvar =
    useCallback(
      async (
        event,
      ) => {
        event.preventDefault();

        if (
          !produtoEditando?.id
        ) {
          return;
        }

        setErro(
          "",
        );

        setMensagem(
          "",
        );


        const estoqueMinimo =
          Number(
            formulario
              .estoque_minimo ||
              0,
          );

        const loteMinimo =
          Number(
            formulario
              .lote_minimo ||
              0,
          );


        if (
          !Number.isFinite(
            estoqueMinimo,
          ) ||
          estoqueMinimo <
            0
        ) {
          setErro(
            "O estoque mínimo deve ser um número maior ou igual a zero.",
          );

          return;
        }


        if (
          !Number.isFinite(
            loteMinimo,
          ) ||
          loteMinimo <
            0
        ) {
          setErro(
            "O lote mínimo deve ser um número maior ou igual a zero.",
          );

          return;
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
                "produtos",
              )
              .update({
                estoque_minimo:
                  estoqueMinimo,

                lote_minimo:
                  loteMinimo,

                updated_at:
                  new Date()
                    .toISOString(),
              })
              .eq(
                "id",
                produtoEditando.id,
              );

          if (error) {
            throw error;
          }


          setMensagem(
            `Parâmetros do produto ${produtoEditando.codigo} atualizados com sucesso.`,
          );

          setFormulario(
            FORMULARIO_INICIAL,
          );

          setProdutoEditando(
            null,
          );

          await carregarProdutos();

        } catch (
          error
        ) {
          console.error(
            "Erro ao atualizar parâmetros do produto:",
            error,
          );

          setErro(
            "Não foi possível atualizar os parâmetros do produto.",
          );

        } finally {
          setSalvando(
            false,
          );
        }
      },
      [
        formulario,
        produtoEditando,
        carregarProdutos,
      ],
    );


  /* =====================================================
     FILTRO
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
            const texto = [
              produto.codigo,
              produto.codigo_omie,
              produto.omie_produto_id,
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
     INDICADORES
  ===================================================== */

  const totalPendentes =
    useMemo(
      () =>
        produtos.filter(
          (
            produto,
          ) =>
            produto
              .configuracao_producao_pendente ===
            true,
        ).length,
      [
        produtos,
      ],
    );


  const totalConfigurados =
    produtos.length -
    totalPendentes;


  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <div className="produtos-page">

      {/* =================================================
          CABEÇALHO
      ================================================= */}

      <section className="produtos-header">

        <div>
          <span className="produtos-eyebrow">
            Integração Omie
          </span>

          <h1>
            Produtos
          </h1>

          <p>
            Os produtos são cadastrados automaticamente
            a partir dos pedidos abertos do Omie.
            Nesta tela você mantém somente os parâmetros
            internos utilizados no planejamento.
          </p>
        </div>


        <button
          type="button"
          className="produtos-refresh"
          onClick={
            carregarProdutos
          }
          disabled={
            carregando
          }
        >
          <RefreshCw
            size={17}
          />

          Atualizar
        </button>

      </section>


      {/* =================================================
          INDICADORES
      ================================================= */}

      <section className="produtos-resumo">

        <div className="produto-resumo-card">
          <span>
            Produtos sincronizados
          </span>

          <strong>
            {
              produtos.length
            }
          </strong>
        </div>


        <div className="produto-resumo-card">
          <span>
            Configuração pendente
          </span>

          <strong>
            {
              totalPendentes
            }
          </strong>
        </div>


        <div className="produto-resumo-card">
          <span>
            Configurados
          </span>

          <strong>
            {
              totalConfigurados
            }
          </strong>
        </div>

      </section>


      {/* =================================================
          AVISO DE ORIGEM
      ================================================= */}

      <div className="produto-alert produto-alert-success">

        <CheckCircle2
          size={18}
        />

        <span>
          Código, descrição, unidade e vínculo com o Omie
          são controlados automaticamente pela integração.
          Não é necessário cadastrar produtos manualmente.
        </span>

      </div>


      {/* =================================================
          ERRO / MENSAGEM
      ================================================= */}

      {erro && (
        <div className="produto-alert produto-alert-error">

          <AlertCircle
            size={18}
          />

          <span>
            {erro}
          </span>

        </div>
      )}


      {mensagem && (
        <div className="produto-alert produto-alert-success">

          <CheckCircle2
            size={18}
          />

          <span>
            {mensagem}
          </span>

        </div>
      )}


      {/* =================================================
          EDIÇÃO DE PARÂMETROS
      ================================================= */}

      {produtoEditando && (
        <section className="produto-form-card">

          <div className="produto-form-header">

            <div className="produto-form-icon">
              <Edit3
                size={22}
              />
            </div>


            <div>
              <h2>
                Parâmetros do produto
              </h2>

              <p>
                {produtoEditando.codigo}
                {" - "}
                {produtoEditando.descricao}
              </p>
            </div>

          </div>


          <form
            className="produto-form"
            onSubmit={
              handleSalvar
            }
          >

            <div className="produto-form-grid">

              <div className="produto-field">
                <label>
                  Código
                </label>

                <input
                  type="text"
                  value={
                    produtoEditando.codigo ||
                    ""
                  }
                  disabled
                  readOnly
                />
              </div>


              <div className="produto-field produto-field-description">
                <label>
                  Descrição
                </label>

                <input
                  type="text"
                  value={
                    produtoEditando.descricao ||
                    ""
                  }
                  disabled
                  readOnly
                />
              </div>


              <div className="produto-field">
                <label>
                  Unidade
                </label>

                <input
                  type="text"
                  value={
                    produtoEditando.unidade ||
                    "UN"
                  }
                  disabled
                  readOnly
                />
              </div>


              <div className="produto-field">
                <label
                  htmlFor="estoque_minimo"
                >
                  Estoque mínimo
                </label>

                <input
                  id="estoque_minimo"
                  name="estoque_minimo"
                  type="number"
                  min="0"
                  step="0.001"
                  value={
                    formulario.estoque_minimo
                  }
                  onChange={
                    handleChange
                  }
                  placeholder="0"
                />
              </div>


              <div className="produto-field">
                <label
                  htmlFor="lote_minimo"
                >
                  Lote mínimo
                </label>

                <input
                  id="lote_minimo"
                  name="lote_minimo"
                  type="number"
                  min="0"
                  step="0.001"
                  value={
                    formulario.lote_minimo
                  }
                  onChange={
                    handleChange
                  }
                  placeholder="0"
                />
              </div>

            </div>


            <div className="produto-form-actions">

              <button
                type="button"
                className="produto-button-secondary"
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
                className="produto-button-primary"
                disabled={
                  salvando
                }
              >
                <Save
                  size={17}
                />

                {
                  salvando
                    ? "Salvando..."
                    : "Salvar parâmetros"
                }
              </button>

            </div>

          </form>

        </section>
      )}


      {/* =================================================
          LISTAGEM
      ================================================= */}

      <section className="produtos-list-card">

        <div className="produtos-list-header">

          <div>
            <h2>
              Produtos sincronizados
            </h2>

            <p>
              {
                produtosFiltrados
                  .length
              } produto(s)
              encontrado(s).
            </p>
          </div>


          <div className="produto-search">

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
                  event
                    .target
                    .value,
                )
              }
            />

          </div>

        </div>


        {carregando ? (
          <div className="produtos-empty">

            <RefreshCw
              size={25}
              className="produto-loading-icon"
            />

            <span>
              Carregando produtos...
            </span>

          </div>
        ) : produtosFiltrados.length ===
          0 ? (
          <div className="produtos-empty">

            <Package
              size={35}
            />

            <strong>
              Nenhum produto sincronizado
            </strong>

            <span>
              Os produtos aparecerão automaticamente
              quando forem encontrados em pedidos
              abertos do Omie.
            </span>

          </div>
        ) : (
          <>

            <div className="produtos-table-wrapper">

              <table className="produtos-table">

                <thead>
                  <tr>
                    <th>
                      Código
                    </th>

                    <th>
                      Descrição
                    </th>

                    <th>
                      Unidade
                    </th>

                    <th>
                      Estoque mínimo
                    </th>

                    <th>
                      Lote mínimo
                    </th>

                    <th>
                      Configuração
                    </th>

                    <th>
                      Ações
                    </th>
                  </tr>
                </thead>


                <tbody>

                  {produtosPaginados.map(
                    (
                      produto,
                    ) => (
                      <tr
                        key={
                          produto.id
                        }
                      >

                        <td>
                          <strong className="produto-codigo">
                            {
                              produto.codigo
                            }
                          </strong>

                          {produto.codigo_omie && (
                            <span className="produto-omie">
                              Omie: {
                                produto.codigo_omie
                              }
                            </span>
                          )}
                        </td>


                        <td>
                          {
                            produto.descricao
                          }
                        </td>


                        <td>
                          {
                            produto.unidade
                          }
                        </td>


                        <td>
                          {Number(
                            produto.estoque_minimo ||
                              0,
                          ).toLocaleString(
                            "pt-BR",
                          )}
                        </td>


                        <td>
                          {Number(
                            produto.lote_minimo ||
                              0,
                          ).toLocaleString(
                            "pt-BR",
                          )}
                        </td>


                        <td>
                          <span
                            className={
                              produto
                                .configuracao_producao_pendente
                                ? "produto-status inativo"
                                : "produto-status ativo"
                            }
                          >
                            {
                              produto
                                .configuracao_producao_pendente
                                ? "Pendente"
                                : "Configurado"
                            }
                          </span>
                        </td>


                        <td>
                          <div className="produto-table-actions">

                            <button
                              type="button"
                              className="produto-action-edit"
                              title="Editar parâmetros de planejamento"
                              onClick={
                                () =>
                                  editarProduto(
                                    produto,
                                  )
                              }
                            >
                              <Edit3
                                size={16}
                              />
                            </button>

                          </div>
                        </td>

                      </tr>
                    ),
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


export default ProdutosPage;