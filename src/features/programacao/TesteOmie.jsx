import React, {
  useState,
} from "react";

import {
  CheckCircle2,
  Cloud,
  Database,
  LoaderCircle,
  Search,
  TriangleAlert,
} from "lucide-react";

import {
  supabase,
} from "../../lib/supabaseClient";

import "./TesteOmie.css";


/* =========================================================
   FORMATAR NÚMERO
========================================================= */

function formatarNumero(
  valor,
  casas = 2,
) {
  const numero =
    Number(valor || 0);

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
        "Erro ao chamar a Edge Function."
      );
    }
  } catch {
    // segue para o fallback
  }

  return (
    error?.message ||
    "Erro ao chamar a Edge Function."
  );
}


/* =========================================================
   COMPONENTE
========================================================= */

function TesteOmie() {
  const [
    codigo,
    setCodigo,
  ] =
    useState("10469");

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
    resultadoProduto,
    setResultadoProduto,
  ] =
    useState(null);

  const [
    resultadoEstoque,
    setResultadoEstoque,
  ] =
    useState(null);


  /* =====================================================
     CONSULTAR OMIE
  ===================================================== */

  async function testarConexao() {
    const codigoLimpo =
      String(
        codigo || "",
      ).trim();


    if (!codigoLimpo) {
      setErro(
        "Informe o código do produto.",
      );

      return;
    }


    setCarregando(true);
    setErro("");
    setResultadoProduto(null);
    setResultadoEstoque(null);


    try {

      /* =================================================
         1. CONSULTAR PRODUTO
      ================================================= */

      const {
        data:
          dadosProduto,

        error:
          erroProduto,
      } =
        await supabase
          .functions
          .invoke(
            "omie-testar-conexao",
            {
              body: {
                codigo:
                  codigoLimpo,
              },
            },
          );


      if (
        erroProduto
      ) {
        const mensagem =
          await obterMensagemErro(
            erroProduto,
          );

        throw new Error(
          `Produto: ${mensagem}`,
        );
      }


      if (
        !dadosProduto?.ok
      ) {
        throw new Error(
          dadosProduto?.erro ||
            "O Omie não confirmou a consulta do produto.",
        );
      }


      const idProdutoOmie =
        Number(
          dadosProduto
            ?.produto
            ?.codigo_produto ||
          0,
        );


      if (
        !Number.isFinite(
          idProdutoOmie,
        ) ||
        idProdutoOmie <=
          0
      ) {
        throw new Error(
          "O produto foi encontrado, mas o Omie não retornou um ID interno válido.",
        );
      }


      setResultadoProduto(
        dadosProduto,
      );


      /* =================================================
         2. CONSULTAR ESTOQUE

         Usa o ID interno retornado pelo Omie.
      ================================================= */

      const {
        data:
          dadosEstoque,

        error:
          erroEstoque,
      } =
        await supabase
          .functions
          .invoke(
            "omie-consultar-estoque",
            {
              body: {
                id_produto:
                  idProdutoOmie,
              },
            },
          );


      if (
        erroEstoque
      ) {
        const mensagem =
          await obterMensagemErro(
            erroEstoque,
          );

        throw new Error(
          `Estoque: ${mensagem}`,
        );
      }


      if (
        !dadosEstoque?.ok
      ) {
        throw new Error(
          dadosEstoque?.erro ||
            "O Omie não confirmou a consulta do estoque.",
        );
      }


      setResultadoEstoque(
        dadosEstoque,
      );
    } catch (
      error
    ) {
      console.error(
        "Erro no teste Omie:",
        error,
      );


      setErro(
        error?.message ||
          "Não foi possível consultar o Omie.",
      );
    } finally {
      setCarregando(false);
    }
  }


  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <section className="teste-omie">

      {/* =================================================
          CABEÇALHO
      ================================================= */}

      <div className="teste-omie-header">

        <div className="teste-omie-icon">

          <Cloud
            size={20}
          />

        </div>


        <div>

          <span>
            INTEGRAÇÃO
          </span>

          <h2>
            Teste de conexão com o Omie
          </h2>

          <p>
            Consulta produto e posição
            de estoque em tempo real.
            Nenhum dado será alterado.
          </p>

        </div>

      </div>


      {/* =================================================
          FORMULÁRIO
      ================================================= */}

      <div className="teste-omie-form">

        <div className="teste-omie-campo">

          <label>
            Código do produto
          </label>

          <input
            type="text"

            value={
              codigo
            }

            onChange={
              (
                event,
              ) =>
                setCodigo(
                  event.target.value,
                )
            }

            onKeyDown={
              (
                event,
              ) => {
                if (
                  event.key ===
                  "Enter"
                ) {
                  testarConexao();
                }
              }
            }

            placeholder="Ex.: 10469"
          />

        </div>


        <button
          type="button"

          disabled={
            carregando
          }

          onClick={
            testarConexao
          }
        >

          {carregando
            ? (
              <LoaderCircle
                size={17}
                className="teste-omie-spinner"
              />
            )
            : (
              <Search
                size={17}
              />
            )}


          {carregando
            ? "Consultando..."
            : "Consultar Omie"}

        </button>

      </div>


      {/* =================================================
          ERRO
      ================================================= */}

      {erro && (
        <div className="teste-omie-erro">

          <TriangleAlert
            size={18}
          />

          <div>

            <strong>
              Erro na consulta
            </strong>

            <span>
              {erro}
            </span>

          </div>

        </div>
      )}


      {/* =================================================
          PRODUTO
      ================================================= */}

      {resultadoProduto?.ok && (
        <div className="teste-omie-sucesso">

          <div className="teste-omie-sucesso-titulo">

            <CheckCircle2
              size={20}
            />

            <div>

              <strong>
                Produto localizado no Omie
              </strong>

              <span>
                Cadastro retornado
                diretamente pelo Omie.
              </span>

            </div>

          </div>


          <div className="teste-omie-produto">

            <div>

              <span>
                Código
              </span>

              <strong>
                {
                  resultadoProduto
                    ?.produto
                    ?.codigo ||
                  "-"
                }
              </strong>

            </div>


            <div>

              <span>
                Descrição
              </span>

              <strong>
                {
                  resultadoProduto
                    ?.produto
                    ?.descricao ||
                  "-"
                }
              </strong>

            </div>


            <div>

              <span>
                Unidade
              </span>

              <strong>
                {
                  resultadoProduto
                    ?.produto
                    ?.unidade ||
                  "-"
                }
              </strong>

            </div>


            <div>

              <span>
                ID interno Omie
              </span>

              <strong>
                {
                  resultadoProduto
                    ?.produto
                    ?.codigo_produto ??
                  "-"
                }
              </strong>

            </div>


            <div>

              <span>
                NCM
              </span>

              <strong>
                {
                  resultadoProduto
                    ?.produto
                    ?.ncm ||
                  "-"
                }
              </strong>

            </div>


            <div>

              <span>
                Família Omie
              </span>

              <strong>
                {
                  resultadoProduto
                    ?.produto
                    ?.codigo_familia ??
                  "-"
                }
              </strong>

            </div>

          </div>


          {/* =============================================
              ESTOQUE REAL
          ============================================= */}

          {resultadoEstoque?.ok && (
            <>

              <div className="teste-omie-sucesso-titulo">

                <Database
                  size={20}
                />

                <div>

                  <strong>
                    Estoque real do Omie
                  </strong>

                  <span>
                    Posição em{" "}
                    {
                      resultadoEstoque
                        ?.data_posicao ||
                      "-"
                    }
                  </span>

                </div>

              </div>


              <div className="teste-omie-produto">

                <div>

                  <span>
                    Saldo
                  </span>

                  <strong>
                    {
                      formatarNumero(
                        resultadoEstoque
                          ?.estoque
                          ?.saldo,
                      )
                    }
                    {" UN"}
                  </strong>

                </div>


                <div>

                  <span>
                    Estoque físico
                  </span>

                  <strong>
                    {
                      formatarNumero(
                        resultadoEstoque
                          ?.estoque
                          ?.fisico,
                      )
                    }
                    {" UN"}
                  </strong>

                </div>


                <div>

                  <span>
                    Reservado
                  </span>

                  <strong>
                    {
                      formatarNumero(
                        resultadoEstoque
                          ?.estoque
                          ?.reservado,
                      )
                    }
                    {" UN"}
                  </strong>

                </div>


                <div>

                  <span>
                    Pendente
                  </span>

                  <strong>
                    {
                      formatarNumero(
                        resultadoEstoque
                          ?.estoque
                          ?.pendente,
                      )
                    }
                    {" UN"}
                  </strong>

                </div>


                <div>

                  <span>
                    Estoque mínimo Omie
                  </span>

                  <strong>
                    {
                      formatarNumero(
                        resultadoEstoque
                          ?.estoque
                          ?.estoque_minimo,
                      )
                    }
                    {" UN"}
                  </strong>

                </div>


                <div>

                  <span>
                    CMC
                  </span>

                  <strong>
                    {
                      formatarNumero(
                        resultadoEstoque
                          ?.estoque
                          ?.cmc,
                        4,
                      )
                    }
                  </strong>

                </div>

              </div>

            </>
          )}


          {/* =============================================
              RESPOSTA TÉCNICA
          ============================================= */}

          <details className="teste-omie-json">

            <summary>
              Ver resposta técnica
            </summary>

            <pre>
              {
                JSON.stringify(
                  {
                    produto:
                      resultadoProduto,

                    estoque:
                      resultadoEstoque,
                  },
                  null,
                  2,
                )
              }
            </pre>

          </details>

        </div>
      )}

    </section>
  );
}


export default TesteOmie;