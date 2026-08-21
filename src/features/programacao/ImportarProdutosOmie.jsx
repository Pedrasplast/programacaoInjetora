import React, {
  useState,
} from "react";

import {
  CheckCircle2,
  Download,
  LoaderCircle,
  PackageSearch,
  Search,
  TriangleAlert,
} from "lucide-react";

import {
  supabase,
} from "../../lib/supabaseClient";

import "./ImportarProdutosOmie.css";


/* =========================================================
   LER ERRO DA EDGE FUNCTION
========================================================= */

async function obterMensagemErro(
  error,
) {
  try {
    if (
      error?.context &&
      typeof error.context.json ===
        "function"
    ) {
      const detalhe =
        await error.context.json();

      return (
        detalhe?.erro ||
        detalhe?.message ||
        error?.message ||
        "Erro ao executar a operação."
      );
    }
  } catch {
    // Usa fallback abaixo.
  }


  return (
    error?.message ||
    "Erro ao executar a operação."
  );
}


/* =========================================================
   COMPONENTE
========================================================= */

function ImportarProdutosOmie() {

  const [
    termo,
    setTermo,
  ] =
    useState("");


  const [
    pesquisando,
    setPesquisando,
  ] =
    useState(false);


  const [
    codigoImportando,
    setCodigoImportando,
  ] =
    useState(null);


  const [
    produtos,
    setProdutos,
  ] =
    useState([]);


  const [
    pesquisou,
    setPesquisou,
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
     PESQUISAR
  ===================================================== */

  async function pesquisarProdutos(
    event,
  ) {
    if (event) {
      event.preventDefault();
    }


    const busca =
      termo.trim();


    if (
      busca.length <
      2
    ) {
      setErro(
        "Digite pelo menos 2 caracteres para pesquisar.",
      );

      return;
    }


    setPesquisando(true);

    setErro("");

    setMensagem("");

    setPesquisou(false);

    setProdutos([]);


    try {
      const {
        data,
        error,
      } =
        await supabase
          .functions
          .invoke(
            "omie-buscar-produtos",
            {
              body: {
                termo:
                  busca,
              },
            },
          );


      if (error) {
        throw new Error(
          await obterMensagemErro(
            error,
          ),
        );
      }


      if (!data?.ok) {
        throw new Error(
          data?.erro ||
          "A pesquisa não foi concluída.",
        );
      }


      setProdutos(
        Array.isArray(
          data?.produtos,
        )
          ? data.produtos
          : [],
      );


      setPesquisou(true);

    } catch (
      error
    ) {
      console.error(
        "Erro ao pesquisar produtos Omie:",
        error,
      );


      setErro(
        error?.message ||
        "Não foi possível pesquisar os produtos.",
      );


      setPesquisou(true);

    } finally {
      setPesquisando(false);
    }
  }


  /* =====================================================
     IMPORTAR
  ===================================================== */

  async function importarProduto(
    produto,
  ) {
    if (
      !produto?.codigo
    ) {
      return;
    }


    const confirmou =
      window.confirm(
        `Importar o produto ${produto.codigo} do Omie?\n\n` +
        `${produto.descricao}\n\n` +
        "O produto será cadastrado na Programação e depois poderá receber os parâmetros de produção.",
      );


    if (!confirmou) {
      return;
    }


    setCodigoImportando(
      produto.codigo,
    );


    setErro("");

    setMensagem("");


    try {
      const {
        data,
        error,
      } =
        await supabase
          .functions
          .invoke(
            "omie-importar-produto",
            {
              body: {
                codigo:
                  produto.codigo,
              },
            },
          );


      if (error) {
        throw new Error(
          await obterMensagemErro(
            error,
          ),
        );
      }


      if (!data?.ok) {
        throw new Error(
          data?.erro ||
          "O produto não foi importado.",
        );
      }


      /* =================================================
         ATUALIZA SOMENTE O ITEM IMPORTADO NA TELA
      ================================================= */

      setProdutos(
        (
          produtosAtuais,
        ) =>
          produtosAtuais.map(
            (
              item,
            ) => {
              if (
                String(
                  item.codigo,
                ) !==
                String(
                  produto.codigo,
                )
              ) {
                return item;
              }


              return {
                ...item,

                ja_importado:
                  true,

                produto_local_id:
                  data
                    ?.produto
                    ?.id ||
                  item
                    .produto_local_id ||
                  null,

                ativo_local:
                  true,
              };
            },
          ),
      );


      setMensagem(
        data?.mensagem ||
        `Produto ${produto.codigo} importado com sucesso.`,
      );

    } catch (
      error
    ) {
      console.error(
        "Erro ao importar produto Omie:",
        error,
      );


      setErro(
        error?.message ||
        "Não foi possível importar o produto.",
      );

    } finally {
      setCodigoImportando(
        null,
      );
    }
  }


  /* =====================================================
     ENTER
  ===================================================== */

  function pressionarTecla(
    event,
  ) {
    if (
      event.key ===
      "Enter"
    ) {
      pesquisarProdutos(
        event,
      );
    }
  }


  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <section className="importar-omie">

      {/* =================================================
          CABEÇALHO
      ================================================= */}

      <div className="importar-omie-header">

        <div className="importar-omie-header-icon">

          <PackageSearch
            size={21}
          />

        </div>


        <div>

          <span className="importar-omie-kicker">
            CADASTRO DE PRODUTOS
          </span>

          <h2>
            Importar produtos do Omie
          </h2>

          <p>
            Pesquise no Omie pelo código ou descrição
            e importe somente os produtos fabricados
            que serão utilizados na Programação.
          </p>

        </div>

      </div>


      {/* =================================================
          PESQUISA
      ================================================= */}

      <form
        className="importar-omie-pesquisa"
        onSubmit={
          pesquisarProdutos
        }
      >

        <div className="importar-omie-campo">

          <Search
            size={17}
          />


          <input
            type="text"

            value={
              termo
            }

            onChange={
              (
                event,
              ) =>
                setTermo(
                  event.target.value,
                )
            }

            onKeyDown={
              pressionarTecla
            }

            placeholder="Digite o código ou a descrição do produto..."

            disabled={
              pesquisando
            }
          />

        </div>


        <button
          type="submit"

          disabled={
            pesquisando ||
            termo.trim().length <
              2
          }
        >

          {pesquisando
            ? (
              <LoaderCircle
                size={17}
                className="importar-omie-spinner"
              />
            )
            : (
              <Search
                size={17}
              />
            )}


          {pesquisando
            ? "Buscando..."
            : "Buscar"}

        </button>

      </form>


      {/* =================================================
          ERRO
      ================================================= */}

      {erro && (
        <div className="importar-omie-alerta importar-omie-alerta-erro">

          <TriangleAlert
            size={18}
          />


          <div>

            <strong>
              Erro
            </strong>

            <span>
              {erro}
            </span>

          </div>

        </div>
      )}


      {/* =================================================
          SUCESSO
      ================================================= */}

      {mensagem && (
        <div className="importar-omie-alerta importar-omie-alerta-sucesso">

          <CheckCircle2
            size={18}
          />


          <div>

            <strong>
              Produto importado
            </strong>

            <span>
              {mensagem}
            </span>

          </div>

        </div>
      )}


      {/* =================================================
          PESQUISANDO
      ================================================= */}

      {pesquisando && (
        <div className="importar-omie-carregando">

          <LoaderCircle
            size={24}
            className="importar-omie-spinner"
          />

          <span>
            Pesquisando produtos no Omie...
          </span>

        </div>
      )}


      {/* =================================================
          SEM RESULTADO
      ================================================= */}

      {!pesquisando &&
        pesquisou &&
        produtos.length ===
          0 && (
          <div className="importar-omie-vazio">

            <PackageSearch
              size={27}
            />

            <strong>
              Nenhum produto encontrado
            </strong>

            <span>
              Tente pesquisar por outro código
              ou por parte da descrição.
            </span>

          </div>
        )}


      {/* =================================================
          RESULTADOS
      ================================================= */}

      {!pesquisando &&
        produtos.length >
          0 && (
          <div className="importar-omie-resultados">

            <div className="importar-omie-resultados-topo">

              <strong>
                Resultados encontrados
              </strong>

              <span>
                {produtos.length}
                {" "}
                produto
                {
                  produtos.length !==
                  1
                    ? "s"
                    : ""
                }
              </span>

            </div>


            <div className="importar-omie-lista">

              {produtos.map(
                (
                  produto,
                ) => {

                  const importando =
                    codigoImportando ===
                    produto.codigo;


                  return (
                    <div
                      key={
                        `${produto.omie_produto_id}-${produto.codigo}`
                      }

                      className={
                        produto.ja_importado
                          ? "importar-omie-produto importar-omie-produto-importado"
                          : "importar-omie-produto"
                      }
                    >

                      {/* =================================
                          CÓDIGO
                      ================================= */}

                      <div className="importar-omie-produto-codigo">

                        <span>
                          Código
                        </span>

                        <strong>
                          {
                            produto.codigo ||
                            "-"
                          }
                        </strong>

                      </div>


                      {/* =================================
                          DESCRIÇÃO
                      ================================= */}

                      <div className="importar-omie-produto-descricao">

                        <span>
                          Descrição
                        </span>

                        <strong>
                          {
                            produto.descricao ||
                            "-"
                          }
                        </strong>


                        <div className="importar-omie-produto-meta">

                          <span>
                            Unidade:
                            {" "}
                            <b>
                              {
                                produto.unidade ||
                                "-"
                              }
                            </b>
                          </span>


                          <span>
                            ID Omie:
                            {" "}
                            <b>
                              {
                                produto.omie_produto_id ||
                                "-"
                              }
                            </b>
                          </span>


                          {produto.ncm && (
                            <span>
                              NCM:
                              {" "}
                              <b>
                                {
                                  produto.ncm
                                }
                              </b>
                            </span>
                          )}

                        </div>

                      </div>


                      {/* =================================
                          STATUS / AÇÃO
                      ================================= */}

                      <div className="importar-omie-produto-acao">

                        {produto.inativo
                          ? (
                            <div className="importar-omie-status importar-omie-status-inativo">

                              <TriangleAlert
                                size={15}
                              />

                              Inativo no Omie

                            </div>
                          )
                          : produto.ja_importado
                            ? (
                              <div className="importar-omie-status importar-omie-status-ok">

                                <CheckCircle2
                                  size={15}
                                />

                                Já importado

                              </div>
                            )
                            : (
                              <button
                                type="button"

                                onClick={
                                  () =>
                                    importarProduto(
                                      produto,
                                    )
                                }

                                disabled={
                                  Boolean(
                                    codigoImportando,
                                  )
                                }
                              >

                                {importando
                                  ? (
                                    <LoaderCircle
                                      size={16}
                                      className="importar-omie-spinner"
                                    />
                                  )
                                  : (
                                    <Download
                                      size={16}
                                    />
                                  )}


                                {importando
                                  ? "Importando..."
                                  : "Importar"}

                              </button>
                            )}

                      </div>

                    </div>
                  );
                },
              )}

            </div>

          </div>
        )}

    </section>
  );
}


export default ImportarProdutosOmie;