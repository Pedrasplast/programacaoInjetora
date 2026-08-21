import React, {
  useState,
} from "react";

import {
  CheckCircle2,
  Link2,
  LoaderCircle,
  RefreshCw,
  TriangleAlert,
} from "lucide-react";

import {
  supabase,
} from "../../lib/supabaseClient";

import "./VinculoProdutosOmie.css";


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
        "Erro ao executar a Edge Function."
      );
    }
  } catch {
    // fallback abaixo
  }

  return (
    error?.message ||
    "Erro ao executar a Edge Function."
  );
}


/* =========================================================
   COMPONENTE
========================================================= */

function VinculoProdutosOmie() {
  const [
    carregando,
    setCarregando,
  ] =
    useState(false);

  const [
    erro,
    setErro,
  ] =
    useState("");

  const [
    resultado,
    setResultado,
  ] =
    useState(null);


  /* =====================================================
     VINCULAR PRODUTOS
  ===================================================== */

  async function vincularProdutos() {
    const confirmou =
      window.confirm(
        "Vincular automaticamente os produtos ativos da Programação com os produtos do Omie?\n\n" +
        "A comparação será feita pelo código do produto.\n\n" +
        "Esta operação somente atualizará o ID interno do Omie nos produtos locais.",
      );


    if (!confirmou) {
      return;
    }


    setCarregando(true);
    setErro("");
    setResultado(null);


    try {
      const {
        data,
        error,
      } =
        await supabase
          .functions
          .invoke(
            "omie-vincular-produtos",
            {
              body: {},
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
            "O vínculo dos produtos não foi concluído.",
        );
      }


      setResultado(
        data,
      );
    } catch (
      error
    ) {
      console.error(
        "Erro ao vincular produtos Omie:",
        error,
      );


      setErro(
        error?.message ||
          "Não foi possível vincular os produtos ao Omie.",
      );
    } finally {
      setCarregando(false);
    }
  }


  /* =====================================================
     PRODUTOS NÃO ENCONTRADOS
  ===================================================== */

  const naoEncontrados =
    Array.isArray(
      resultado?.produtos,
    )
      ? resultado.produtos.filter(
          (
            produto,
          ) =>
            produto.status ===
            "nao_encontrado_no_omie",
        )
      : [];


  /* =====================================================
     PRODUTOS VINCULADOS / ATUALIZADOS
  ===================================================== */

  const vinculados =
    Array.isArray(
      resultado?.produtos,
    )
      ? resultado.produtos.filter(
          (
            produto,
          ) =>
            produto.status ===
              "vinculado" ||
            produto.status ===
              "id_atualizado" ||
            produto.status ===
              "ja_vinculado",
        )
      : [];


  return (
    <section className="vinculo-omie">

      {/* =================================================
          CABEÇALHO
      ================================================= */}

      <div className="vinculo-omie-header">

        <div className="vinculo-omie-icon">
          <Link2
            size={20}
          />
        </div>


        <div>

          <span>
            CADASTRO OMIE
          </span>

          <h2>
            Vincular produtos ao Omie
          </h2>

          <p>
            Localiza automaticamente o
            ID interno Omie dos produtos
            ativos cadastrados na Programação.
          </p>

        </div>


        <button
          type="button"

          disabled={
            carregando
          }

          onClick={
            vincularProdutos
          }
        >

          {carregando
            ? (
              <LoaderCircle
                size={17}
                className="vinculo-omie-spinner"
              />
            )
            : (
              <RefreshCw
                size={17}
              />
            )}


          {carregando
            ? "Vinculando..."
            : "Vincular produtos"}

        </button>

      </div>


      {/* =================================================
          ERRO
      ================================================= */}

      {erro && (
        <div className="vinculo-omie-erro">

          <TriangleAlert
            size={18}
          />

          <div>

            <strong>
              Erro no vínculo
            </strong>

            <span>
              {erro}
            </span>

          </div>

        </div>
      )}


      {/* =================================================
          RESULTADO
      ================================================= */}

      {resultado?.ok && (
        <>

          <div className="vinculo-omie-sucesso">

            <CheckCircle2
              size={19}
            />

            <div>

              <strong>
                Vínculo concluído
              </strong>

              <span>
                {
                  resultado.mensagem
                }
              </span>

            </div>

          </div>


          <div className="vinculo-omie-resumo">

            <div>
              <span>
                Produtos locais
              </span>

              <strong>
                {
                  resultado
                    ?.resumo
                    ?.produtos_locais ??
                  0
                }
              </strong>
            </div>


            <div>
              <span>
                Produtos Omie lidos
              </span>

              <strong>
                {
                  resultado
                    ?.resumo
                    ?.produtos_omie_lidos ??
                  0
                }
              </strong>
            </div>


            <div>
              <span>
                Novos vínculos
              </span>

              <strong>
                {
                  resultado
                    ?.resumo
                    ?.vinculados ??
                  0
                }
              </strong>
            </div>


            <div>
              <span>
                Já vinculados
              </span>

              <strong>
                {
                  resultado
                    ?.resumo
                    ?.ja_vinculados ??
                  0
                }
              </strong>
            </div>


            <div>
              <span>
                Não encontrados
              </span>

              <strong>
                {
                  resultado
                    ?.resumo
                    ?.nao_encontrados ??
                  0
                }
              </strong>
            </div>


            <div>
              <span>
                IDs corrigidos
              </span>

              <strong>
                {
                  resultado
                    ?.resumo
                    ?.ids_divergentes_atualizados ??
                  0
                }
              </strong>
            </div>

          </div>


          {/* =============================================
              PRODUTOS VINCULADOS
          ============================================= */}

          {vinculados.length >
            0 && (
            <div className="vinculo-omie-lista">

              <h3>
                Produtos localizados
              </h3>


              {vinculados.map(
                (
                  produto,
                ) => (
                  <div
                    key={
                      produto.codigo
                    }
                    className="vinculo-omie-item"
                  >

                    <div>

                      <strong>
                        {
                          produto.codigo
                        }
                      </strong>

                      <span>
                        {
                          produto.descricao
                        }
                      </span>

                    </div>


                    <div>

                      <span>
                        ID Omie
                      </span>

                      <strong>
                        {
                          produto
                            .omie_produto_id ||
                          "-"
                        }
                      </strong>

                    </div>


                    <div>

                      <span>
                        Status
                      </span>

                      <strong>
                        {
                          produto.status ===
                          "ja_vinculado"
                            ? "Já vinculado"
                            : produto.status ===
                              "id_atualizado"
                              ? "ID atualizado"
                              : "Vinculado"
                        }
                      </strong>

                    </div>

                  </div>
                ),
              )}

            </div>
          )}


          {/* =============================================
              NÃO ENCONTRADOS
          ============================================= */}

          {naoEncontrados.length >
            0 && (
            <div className="vinculo-omie-nao-encontrados">

              <TriangleAlert
                size={17}
              />

              <div>

                <strong>
                  Produtos não encontrados no Omie
                </strong>


                {naoEncontrados.map(
                  (
                    produto,
                  ) => (
                    <span
                      key={
                        produto.codigo
                      }
                    >
                      {
                        produto.codigo
                      }
                      {" — "}
                      {
                        produto.descricao
                      }
                    </span>
                  ),
                )}

              </div>

            </div>
          )}


          <details className="vinculo-omie-json">

            <summary>
              Ver resposta técnica
            </summary>

            <pre>
              {
                JSON.stringify(
                  resultado,
                  null,
                  2,
                )
              }
            </pre>

          </details>

        </>
      )}

    </section>
  );
}


export default VinculoProdutosOmie;