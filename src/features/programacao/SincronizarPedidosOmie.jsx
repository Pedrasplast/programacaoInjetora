import React, {
  useState,
} from "react";

import {
  CheckCircle2,
  ClipboardList,
  LoaderCircle,
  RefreshCw,
  TriangleAlert,
} from "lucide-react";

import {
  supabase,
} from "../../lib/supabaseClient";

import "./SincronizarPedidosOmie.css";


/* =========================================================
   ERRO DA EDGE FUNCTION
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
        "Erro ao sincronizar pedidos."
      );
    }
  } catch {
    // fallback abaixo
  }


  return (
    error?.message ||
    "Erro ao sincronizar pedidos."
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
      minimumFractionDigits:
        0,

      maximumFractionDigits:
        3,
    },
  );
}


/* =========================================================
   COMPONENTE
========================================================= */

function SincronizarPedidosOmie() {

  const [
    carregando,
    setCarregando,
  ] =
    useState(false);


  const [
    resultado,
    setResultado,
  ] =
    useState(null);


  const [
    erro,
    setErro,
  ] =
    useState("");


  /* =====================================================
     SINCRONIZAR
  ===================================================== */

  async function sincronizar() {

    const confirmou =
      window.confirm(
        "Sincronizar agora os pedidos do Omie para todos os produtos importados?\n\n" +
        "Os pedidos abertos serão incluídos e os pedidos já existentes poderão ter o status atualizado.",
      );


    if (!confirmou) {
      return;
    }


    setCarregando(
      true,
    );


    setErro(
      "",
    );


    setResultado(
      null,
    );


    try {
      const {
        data,
        error,
      } =
        await supabase
          .functions
          .invoke(
            "omie-sincronizar-pedidos-todos",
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
          "A sincronização dos pedidos não foi concluída.",
        );
      }


      setResultado(
        data,
      );

    } catch (
      error
    ) {
      console.error(
        "Erro ao sincronizar pedidos Omie:",
        error,
      );


      setErro(
        error?.message ||
        "Não foi possível sincronizar os pedidos do Omie.",
      );

    } finally {
      setCarregando(
        false,
      );
    }
  }


  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <section className="sync-pedidos-omie">

      {/* =================================================
          CABEÇALHO
      ================================================= */}

      <div className="sync-pedidos-omie-header">

        <div className="sync-pedidos-omie-icon">

          <ClipboardList
            size={20}
          />

        </div>


        <div className="sync-pedidos-omie-titulo">

          <span>
            INTEGRAÇÃO OMIE
          </span>

          <h2>
            Sincronizar pedidos
          </h2>

          <p>
            Atualiza os pedidos dos produtos
            importados e as quantidades pendentes
            utilizadas no cálculo da necessidade.
          </p>

        </div>


        <button
          type="button"

          onClick={
            sincronizar
          }

          disabled={
            carregando
          }
        >

          {carregando
            ? (
              <LoaderCircle
                size={17}
                className="sync-pedidos-spinner"
              />
            )
            : (
              <RefreshCw
                size={17}
              />
            )}


          {carregando
            ? "Sincronizando..."
            : "Sincronizar pedidos"}

        </button>

      </div>


      {/* =================================================
          ERRO
      ================================================= */}

      {erro && (
        <div className="sync-pedidos-alerta sync-pedidos-erro">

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

      {resultado?.ok && (
        <>

          <div className="sync-pedidos-alerta sync-pedidos-sucesso">

            <CheckCircle2
              size={18}
            />


            <div>

              <strong>
                Pedidos sincronizados
              </strong>

              <span>
                {
                  resultado.mensagem
                }
              </span>

            </div>

          </div>


          {/* =============================================
              RESUMO
          ============================================= */}

          <div className="sync-pedidos-resumo">

            <div>

              <span>
                Produtos monitorados
              </span>

              <strong>
                {
                  resultado
                    ?.resumo
                    ?.produtos_monitorados ??
                  0
                }
              </strong>

            </div>


            <div>

              <span>
                Pedidos lidos
              </span>

              <strong>
                {
                  resultado
                    ?.resumo
                    ?.pedidos_lidos ??
                  0
                }
              </strong>

            </div>


            <div>

              <span>
                Pedidos sincronizados
              </span>

              <strong>
                {
                  resultado
                    ?.resumo
                    ?.pedidos_sincronizados ??
                  0
                }
              </strong>

            </div>


            <div>

              <span>
                Itens sincronizados
              </span>

              <strong>
                {
                  resultado
                    ?.resumo
                    ?.itens_sincronizados ??
                  0
                }
              </strong>

            </div>


            <div>

              <span>
                Quantidade ativa
              </span>

              <strong>
                {
                  formatarNumero(
                    resultado
                      ?.resumo
                      ?.quantidade_ativa,
                  )
                }
                {" UN"}
              </strong>

            </div>


            <div>

              <span>
                Itens inválidos
              </span>

              <strong>
                {
                  resultado
                    ?.resumo
                    ?.itens_invalidos_ignorados ??
                  0
                }
              </strong>

            </div>

          </div>


          {/* =============================================
              RESUMO POR PRODUTO
          ============================================= */}

          {Array.isArray(
            resultado?.produtos,
          ) &&
            resultado.produtos.length >
              0 && (

            <div className="sync-pedidos-lista">

              <div className="sync-pedidos-lista-header">

                <span>
                  Código
                </span>

                <span>
                  Produto
                </span>

                <span>
                  Pedidos ativos
                </span>

                <span>
                  Itens sincronizados
                </span>

                <span>
                  Quantidade ativa
                </span>

              </div>


              {resultado.produtos.map(
                (
                  produto,
                ) => (

                  <div
                    className="sync-pedidos-item"

                    key={
                      produto.codigo
                    }
                  >

                    <strong>
                      {
                        produto.codigo
                      }
                    </strong>


                    <span
                      title={
                        produto.descricao
                      }
                    >
                      {
                        produto.descricao
                      }
                    </span>


                    <strong>
                      {
                        produto
                          .pedidos_ativos ??
                        0
                      }
                    </strong>


                    <strong>
                      {
                        produto
                          .itens_sincronizados ??
                        0
                      }
                    </strong>


                    <strong>
                      {
                        formatarNumero(
                          produto
                            .quantidade_ativa,
                        )
                      }
                      {" UN"}
                    </strong>

                  </div>
                ),
              )}

            </div>
          )}


          {/* =============================================
              INFORMAÇÕES ADICIONAIS
          ============================================= */}

          <div className="sync-pedidos-rodape">

            <span>
              Históricos fechados ignorados:
            </span>

            <strong>
              {
                resultado
                  ?.resumo
                  ?.historicos_fechados_ignorados ??
                0
              }
            </strong>

          </div>


          {/* =============================================
              RESPOSTA TÉCNICA
          ============================================= */}

          <details className="sync-pedidos-tecnico">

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


export default SincronizarPedidosOmie;