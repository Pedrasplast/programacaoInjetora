import React, {
  useState,
} from "react";

import {
  CheckCircle2,
  DatabaseZap,
  LoaderCircle,
  RefreshCw,
  TriangleAlert,
} from "lucide-react";

import {
  supabase,
} from "../../lib/supabaseClient";

import "./SincronizarEstoquesOmie.css";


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
        "Erro ao sincronizar estoques."
      );
    }
  } catch {
    // fallback
  }

  return (
    error?.message ||
    "Erro ao sincronizar estoques."
  );
}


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


function SincronizarEstoquesOmie() {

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


  async function sincronizar() {

    const confirmou =
      window.confirm(
        "Sincronizar agora o estoque real do Omie para todos os produtos importados?\n\n" +
        "O estoque mínimo e o lote mínimo da Programação não serão alterados.",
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
            "omie-sincronizar-estoques",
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
          "A sincronização não foi concluída.",
        );
      }


      setResultado(
        data,
      );

    } catch (
      error
    ) {
      console.error(
        "Erro ao sincronizar estoques:",
        error,
      );


      setErro(
        error?.message ||
        "Não foi possível sincronizar os estoques.",
      );

    } finally {
      setCarregando(false);
    }
  }


  return (
    <section className="sync-estoque-omie">

      <div className="sync-estoque-omie-header">

        <div className="sync-estoque-omie-icon">

          <DatabaseZap
            size={20}
          />

        </div>


        <div className="sync-estoque-omie-titulo">

          <span>
            INTEGRAÇÃO OMIE
          </span>

          <h2>
            Sincronizar estoques
          </h2>

          <p>
            Atualiza o estoque físico e reservado
            dos produtos importados.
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
                className="sync-estoque-spinner"
              />
            )
            : (
              <RefreshCw
                size={17}
              />
            )}


          {carregando
            ? "Sincronizando..."
            : "Sincronizar estoques"}

        </button>

      </div>


      {erro && (
        <div className="sync-estoque-alerta sync-estoque-erro">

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


      {resultado?.ok && (
        <>

          <div className="sync-estoque-alerta sync-estoque-sucesso">

            <CheckCircle2
              size={18}
            />

            <div>

              <strong>
                Estoques sincronizados
              </strong>

              <span>
                {resultado.mensagem}
              </span>

            </div>

          </div>


          <div className="sync-estoque-resumo">

            <div>
              <span>
                Produtos
              </span>

              <strong>
                {
                  resultado
                    ?.resumo
                    ?.produtos ??
                  0
                }
              </strong>
            </div>


            <div>
              <span>
                Sincronizados
              </span>

              <strong>
                {
                  resultado
                    ?.resumo
                    ?.sincronizados ??
                  0
                }
              </strong>
            </div>


            <div>
              <span>
                Criados
              </span>

              <strong>
                {
                  resultado
                    ?.resumo
                    ?.criados ??
                  0
                }
              </strong>
            </div>


            <div>
              <span>
                Atualizados
              </span>

              <strong>
                {
                  resultado
                    ?.resumo
                    ?.atualizados ??
                  0
                }
              </strong>
            </div>


            <div>
              <span>
                Não retornados
              </span>

              <strong>
                {
                  resultado
                    ?.resumo
                    ?.nao_retornados ??
                  0
                }
              </strong>
            </div>

          </div>


          {Array.isArray(
            resultado?.estoques,
          ) &&
            resultado.estoques.length >
              0 && (

            <div className="sync-estoque-lista">

              <div className="sync-estoque-lista-header">

                <span>
                  Código
                </span>

                <span>
                  Produto
                </span>

                <span>
                  Físico
                </span>

                <span>
                  Reservado
                </span>

                <span>
                  Pendente Omie
                </span>

              </div>


              {resultado.estoques.map(
                (
                  item,
                ) => (
                  <div
                    className="sync-estoque-item"

                    key={
                      item.codigo
                    }
                  >

                    <strong>
                      {item.codigo}
                    </strong>


                    <span
                      title={
                        item.descricao
                      }
                    >
                      {item.descricao}
                    </span>


                    <strong>
                      {
                        formatarNumero(
                          item.estoque_fisico,
                        )
                      }
                    </strong>


                    <strong>
                      {
                        formatarNumero(
                          item.estoque_reservado,
                        )
                      }
                    </strong>


                    <strong>
                      {
                        formatarNumero(
                          item.pedidos_pendentes_omie,
                        )
                      }
                    </strong>

                  </div>
                ),
              )}

            </div>
          )}


          <details className="sync-estoque-tecnico">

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


export default SincronizarEstoquesOmie;