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
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";

import {
  supabase,
} from "../../lib/supabaseClient";

import "./ProdutosPage.css";


const FORMULARIO_INICIAL = {
  codigo: "",
  codigo_omie: "",
  descricao: "",
  unidade: "UN",
  estoque_minimo: "",
  lote_minimo: "",
  ativo: true,
};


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
    produtoEditandoId,
    setProdutoEditandoId,
  ] = useState(null);

  const [
    busca,
    setBusca,
  ] = useState("");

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
                  descricao,
                  unidade,
                  estoque_minimo,
                  lote_minimo,
                  ativo,
                  created_at,
                  updated_at
                `,
              )
              .order(
                "codigo",
                {
                  ascending: true,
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
          type,
          checked,
        } =
          event.target;

        setFormulario(
          (
            atual,
          ) => ({
            ...atual,

            [name]:
              type ===
              "checkbox"
                ? checked
                : value,
          }),
        );
      },
      [],
    );


  /* =====================================================
     LIMPAR FORMULÁRIO
  ===================================================== */

  const limparFormulario =
    useCallback(
      () => {
        setFormulario(
          FORMULARIO_INICIAL,
        );

        setProdutoEditandoId(
          null,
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
     SALVAR PRODUTO
  ===================================================== */

  const handleSalvar =
    useCallback(
      async (
        event,
      ) => {
        event.preventDefault();

        setErro(
          "",
        );

        setMensagem(
          "",
        );


        const codigo =
          formulario.codigo
            .trim();

        const descricao =
          formulario.descricao
            .trim();


        if (
          !codigo
        ) {
          setErro(
            "Informe o código do produto.",
          );

          return;
        }


        if (
          !descricao
        ) {
          setErro(
            "Informe a descrição do produto.",
          );

          return;
        }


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
          estoqueMinimo <
          0
        ) {
          setErro(
            "O estoque mínimo não pode ser negativo.",
          );

          return;
        }


        if (
          loteMinimo <
          0
        ) {
          setErro(
            "O lote mínimo não pode ser negativo.",
          );

          return;
        }


        setSalvando(
          true,
        );


        try {
          const dadosProduto = {
            codigo,

            codigo_omie:
              formulario
                .codigo_omie
                .trim() ||
              null,

            descricao,

            unidade:
              formulario
                .unidade
                .trim()
                .toUpperCase() ||
              "UN",

            estoque_minimo:
              estoqueMinimo,

            lote_minimo:
              loteMinimo,

            ativo:
              formulario
                .ativo,
          };


          if (
            produtoEditandoId
          ) {
            const {
              error,
            } =
              await supabase
                .from(
                  "produtos",
                )
                .update(
                  dadosProduto,
                )
                .eq(
                  "id",
                  produtoEditandoId,
                );

            if (error) {
              throw error;
            }

            setMensagem(
              "Produto atualizado com sucesso.",
            );
          } else {
            const {
              error,
            } =
              await supabase
                .from(
                  "produtos",
                )
                .insert(
                  dadosProduto,
                );

            if (error) {
              throw error;
            }

            setMensagem(
              "Produto cadastrado com sucesso.",
            );
          }


          setFormulario(
            FORMULARIO_INICIAL,
          );

          setProdutoEditandoId(
            null,
          );

          await carregarProdutos();
        } catch (
          error
        ) {
          console.error(
            "Erro ao salvar produto:",
            error,
          );


          if (
            error?.code ===
            "23505"
          ) {
            setErro(
              "Já existe um produto com este código ou código Omie.",
            );
          } else {
            setErro(
              "Não foi possível salvar o produto.",
            );
          }
        } finally {
          setSalvando(
            false,
          );
        }
      },
      [
        formulario,
        produtoEditandoId,
        carregarProdutos,
      ],
    );


  /* =====================================================
     EDITAR
  ===================================================== */

  const editarProduto =
    useCallback(
      (
        produto,
      ) => {
        setProdutoEditandoId(
          produto.id,
        );

        setFormulario({
          codigo:
            produto.codigo ||
            "",

          codigo_omie:
            produto.codigo_omie ||
            "",

          descricao:
            produto.descricao ||
            "",

          unidade:
            produto.unidade ||
            "UN",

          estoque_minimo:
            produto.estoque_minimo ??
            "",

          lote_minimo:
            produto.lote_minimo ??
            "",

          ativo:
            produto.ativo ??
            true,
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
     EXCLUIR
  ===================================================== */

  const excluirProduto =
    useCallback(
      async (
        produto,
      ) => {
        const confirmar =
          window.confirm(
            `Deseja realmente excluir o produto ${produto.codigo} - ${produto.descricao}?`,
          );


        if (
          !confirmar
        ) {
          return;
        }


        setErro(
          "",
        );

        setMensagem(
          "",
        );


        try {
          const {
            error,
          } =
            await supabase
              .from(
                "produtos",
              )
              .delete()
              .eq(
                "id",
                produto.id,
              );

          if (error) {
            throw error;
          }

          setMensagem(
            "Produto excluído com sucesso.",
          );

          await carregarProdutos();
        } catch (
          error
        ) {
          console.error(
            "Erro ao excluir produto:",
            error,
          );

          setErro(
            "Não foi possível excluir o produto. Ele pode estar sendo utilizado em outra parte do sistema.",
          );
        }
      },
      [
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
     INDICADORES
  ===================================================== */

  const totalAtivos =
    useMemo(
      () =>
        produtos.filter(
          (
            produto,
          ) =>
            produto.ativo,
        ).length,
      [
        produtos,
      ],
    );


  const totalInativos =
    produtos.length -
    totalAtivos;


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
            Parâmetros de produção
          </span>

          <h1>
            Cadastro de Produtos
          </h1>

          <p>
            Cadastre os produtos que
            poderão ser utilizados na
            programação das injetoras.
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
            Produtos cadastrados
          </span>

          <strong>
            {
              produtos.length
            }
          </strong>
        </div>


        <div className="produto-resumo-card">
          <span>
            Produtos ativos
          </span>

          <strong>
            {
              totalAtivos
            }
          </strong>
        </div>


        <div className="produto-resumo-card">
          <span>
            Produtos inativos
          </span>

          <strong>
            {
              totalInativos
            }
          </strong>
        </div>

      </section>


      {/* =================================================
          FORMULÁRIO
      ================================================= */}

      <section className="produto-form-card">

        <div className="produto-form-header">

          <div className="produto-form-icon">
            {
              produtoEditandoId
                ? (
                  <Edit3
                    size={22}
                  />
                )
                : (
                  <Plus
                    size={22}
                  />
                )
            }
          </div>


          <div>
            <h2>
              {
                produtoEditandoId
                  ? "Editar produto"
                  : "Novo produto"
              }
            </h2>

            <p>
              Informe os dados básicos
              utilizados no planejamento
              de produção.
            </p>
          </div>

        </div>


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


        <form
          className="produto-form"
          onSubmit={
            handleSalvar
          }
        >

          <div className="produto-form-grid">

            <div className="produto-field">
              <label
                htmlFor="codigo"
              >
                Código do produto *
              </label>

              <input
                id="codigo"
                name="codigo"
                type="text"
                value={
                  formulario.codigo
                }
                onChange={
                  handleChange
                }
                placeholder="Ex.: 8456"
                autoComplete="off"
              />
            </div>


            <div className="produto-field">
              <label
                htmlFor="codigo_omie"
              >
                Código Omie
              </label>

              <input
                id="codigo_omie"
                name="codigo_omie"
                type="text"
                value={
                  formulario.codigo_omie
                }
                onChange={
                  handleChange
                }
                placeholder="Integração futura"
                autoComplete="off"
              />
            </div>


            <div className="produto-field produto-field-description">
              <label
                htmlFor="descricao"
              >
                Descrição *
              </label>

              <input
                id="descricao"
                name="descricao"
                type="text"
                value={
                  formulario.descricao
                }
                onChange={
                  handleChange
                }
                placeholder="Descrição completa do produto"
                autoComplete="off"
              />
            </div>


            <div className="produto-field">
              <label
                htmlFor="unidade"
              >
                Unidade
              </label>

              <select
                id="unidade"
                name="unidade"
                value={
                  formulario.unidade
                }
                onChange={
                  handleChange
                }
              >
                <option value="UN">
                  UN
                </option>

                <option value="KG">
                  KG
                </option>

                <option value="M">
                  M
                </option>

                <option value="PC">
                  PC
                </option>
              </select>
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


            <div className="produto-field produto-field-status">

              <label className="produto-checkbox">

                <input
                  name="ativo"
                  type="checkbox"
                  checked={
                    formulario.ativo
                  }
                  onChange={
                    handleChange
                  }
                />

                <span>
                  Produto ativo
                </span>

              </label>

            </div>

          </div>


          <div className="produto-form-actions">

            {produtoEditandoId && (
              <button
                type="button"
                className="produto-button-secondary"
                onClick={
                  limparFormulario
                }
              >
                <X
                  size={17}
                />

                Cancelar edição
              </button>
            )}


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
                  : produtoEditandoId
                    ? "Salvar alterações"
                    : "Cadastrar produto"
              }
            </button>

          </div>

        </form>

      </section>


      {/* =================================================
          LISTAGEM
      ================================================= */}

      <section className="produtos-list-card">

        <div className="produtos-list-header">

          <div>
            <h2>
              Produtos cadastrados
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
              Nenhum produto encontrado
            </strong>

            <span>
              Cadastre o primeiro produto
              para começar.
            </span>

          </div>
        ) : (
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
                    Status
                  </th>

                  <th>
                    Ações
                  </th>
                </tr>
              </thead>


              <tbody>

                {produtosFiltrados.map(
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
                            produto.ativo
                              ? "produto-status ativo"
                              : "produto-status inativo"
                          }
                        >
                          {
                            produto.ativo
                              ? "Ativo"
                              : "Inativo"
                          }
                        </span>
                      </td>


                      <td>
                        <div className="produto-table-actions">

                          <button
                            type="button"
                            className="produto-action-edit"
                            title="Editar produto"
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


                          <button
                            type="button"
                            className="produto-action-delete"
                            title="Excluir produto"
                            onClick={
                              () =>
                                excluirProduto(
                                  produto,
                                )
                            }
                          >
                            <Trash2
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
        )}

      </section>

    </div>
  );
}


export default ProdutosPage;