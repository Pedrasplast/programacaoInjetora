import React, {
  useState,
} from "react";

import {
  CheckCircle2,
  Cloud,
  Database,
  FileText,
  LoaderCircle,
  RefreshCw,
  Search,
  ShoppingCart,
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
    // fallback abaixo
  }

  return (
    error?.message ||
    "Erro ao chamar a Edge Function."
  );
}


/* =========================================================
   ESTILO PADRÃO DE BOTÃO
========================================================= */

function estiloBotao(
  background,
  desabilitado,
) {
  return {
    minHeight:
      "36px",

    display:
      "inline-flex",

    alignItems:
      "center",

    justifyContent:
      "center",

    gap:
      "6px",

    padding:
      "0 14px",

    background,

    color:
      "#ffffff",

    border:
      "none",

    borderRadius:
      "7px",

    cursor:
      desabilitado
        ? "not-allowed"
        : "pointer",

    fontSize:
      "0.62rem",

    fontWeight:
      "700",

    opacity:
      desabilitado
        ? 0.65
        : 1,
  };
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
    sincronizandoEstoque,
    setSincronizandoEstoque,
  ] =
    useState(false);

  const [
    carregandoPedidos,
    setCarregandoPedidos,
  ] =
    useState(false);

  const [
    sincronizandoPedidos,
    setSincronizandoPedidos,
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

  const [
    resultadoSincronizacaoEstoque,
    setResultadoSincronizacaoEstoque,
  ] =
    useState(null);

  const [
    resultadoPedidos,
    setResultadoPedidos,
  ] =
    useState(null);

  const [
    resultadoSincronizacaoPedidos,
    setResultadoSincronizacaoPedidos,
  ] =
    useState(null);


  const ocupado =
    carregando ||
    sincronizandoEstoque ||
    carregandoPedidos ||
    sincronizandoPedidos;


  /* =====================================================
     CONSULTAR PRODUTO + ESTOQUE
  ===================================================== */

  async function consultarOmie() {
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
    setMensagem("");

    setResultadoProduto(
      null,
    );

    setResultadoEstoque(
      null,
    );

    setResultadoPedidos(
      null,
    );

    setResultadoSincronizacaoEstoque(
      null,
    );

    setResultadoSincronizacaoPedidos(
      null,
    );


    try {

      /* =================================================
         PRODUTO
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
        const mensagemErro =
          await obterMensagemErro(
            erroProduto,
          );

        throw new Error(
          `Produto: ${mensagemErro}`,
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
          "O Omie não retornou um ID interno válido para o produto.",
        );
      }


      setResultadoProduto(
        dadosProduto,
      );


      /* =================================================
         ESTOQUE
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
        const mensagemErro =
          await obterMensagemErro(
            erroEstoque,
          );

        throw new Error(
          `Estoque: ${mensagemErro}`,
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
        "Erro ao consultar Omie:",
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
     SINCRONIZAR ESTOQUE
  ===================================================== */

  async function sincronizarEstoque() {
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


    const confirmou =
      window.confirm(
        `Sincronizar o estoque do produto ${codigoLimpo}?\n\n` +
        `O estoque físico atual do Omie será gravado no sistema de Programação.`,
      );


    if (!confirmou) {
      return;
    }


    setSincronizandoEstoque(
      true,
    );

    setErro("");
    setMensagem("");

    setResultadoSincronizacaoEstoque(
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
            "omie-sincronizar-estoque",
            {
              body: {
                codigo:
                  codigoLimpo,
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


      if (
        !data?.ok
      ) {
        throw new Error(
          data?.erro ||
            "O estoque não foi sincronizado.",
        );
      }


      setResultadoSincronizacaoEstoque(
        data,
      );


      setMensagem(
        `Estoque do produto ${codigoLimpo} sincronizado com sucesso.`,
      );


      setResultadoEstoque(
        (
          anterior,
        ) => ({
          ...(anterior || {}),

          ok:
            true,

          data_posicao:
            data?.omie
              ?.data_posicao ||
            anterior
              ?.data_posicao ||
            null,

          estoque: {
            saldo:
              Number(
                data?.omie
                  ?.saldo ||
                0,
              ),

            fisico:
              Number(
                data?.omie
                  ?.fisico ||
                0,
              ),

            reservado:
              Number(
                data?.omie
                  ?.reservado ||
                0,
              ),

            pendente:
              Number(
                data?.omie
                  ?.pendente ||
                0,
              ),

            estoque_minimo:
              Number(
                data?.omie
                  ?.estoque_minimo ||
                0,
              ),

            cmc:
              Number(
                anterior
                  ?.estoque
                  ?.cmc ||
                0,
              ),
          },
        }),
      );
    } catch (
      error
    ) {
      console.error(
        "Erro ao sincronizar estoque:",
        error,
      );


      setErro(
        error?.message ||
          "Não foi possível sincronizar o estoque.",
      );
    } finally {
      setSincronizandoEstoque(
        false,
      );
    }
  }


  /* =====================================================
     CONSULTAR PEDIDOS
  ===================================================== */

  async function consultarPedidos() {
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


    setCarregandoPedidos(
      true,
    );

    setErro("");
    setMensagem("");

    setResultadoPedidos(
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
            "omie-consultar-pedidos-produto",
            {
              body: {
                codigo:
                  codigoLimpo,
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


      if (
        !data?.ok
      ) {
        throw new Error(
          data?.erro ||
            "O Omie não confirmou a consulta dos pedidos.",
        );
      }


      setResultadoPedidos(
        data,
      );
    } catch (
      error
    ) {
      console.error(
        "Erro ao consultar pedidos:",
        error,
      );


      setErro(
        error?.message ||
          "Não foi possível consultar os pedidos.",
      );
    } finally {
      setCarregandoPedidos(
        false,
      );
    }
  }


  /* =====================================================
     SINCRONIZAR PEDIDOS
  ===================================================== */

  async function sincronizarPedidos() {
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


    const confirmou =
      window.confirm(
        `Sincronizar os pedidos reais do Omie para o produto ${codigoLimpo}?\n\n` +
        `Pedidos existentes com o mesmo código Omie serão atualizados, e não duplicados.\n\n` +
        `O pedido manual de teste ainda NÃO será alterado.`,
      );


    if (!confirmou) {
      return;
    }


    setSincronizandoPedidos(
      true,
    );

    setErro("");
    setMensagem("");

    setResultadoSincronizacaoPedidos(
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
            "omie-sincronizar-pedidos",
            {
              body: {
                codigo:
                  codigoLimpo,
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


      if (
        !data?.ok
      ) {
        throw new Error(
          data?.erro ||
            "Os pedidos não foram sincronizados.",
        );
      }


      setResultadoSincronizacaoPedidos(
        data,
      );


      setMensagem(
        `Pedidos do produto ${codigoLimpo} sincronizados com sucesso.`,
      );


      /*
       * Atualizamos também a consulta visual
       * depois da sincronização.
       */

      await consultarPedidos();
    } catch (
      error
    ) {
      console.error(
        "Erro ao sincronizar pedidos:",
        error,
      );


      setErro(
        error?.message ||
          "Não foi possível sincronizar os pedidos.",
      );
    } finally {
      setSincronizandoPedidos(
        false,
      );
    }
  }


  /* =====================================================
     PEDIDOS ATIVOS
  ===================================================== */

  const pedidosAtivos =
    Array.isArray(
      resultadoPedidos?.pedidos,
    )
      ? resultadoPedidos
          .pedidos
          .filter(
            (
              pedido,
            ) =>
              pedido?.ativo ===
              true,
          )
      : [];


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
            Integração com o Omie
          </h2>

          <p>
            Consulta e sincronização
            de estoque e pedidos reais.
          </p>

        </div>

      </div>


      {/* =================================================
          PESQUISA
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

            disabled={
              ocupado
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
                  consultarOmie();
                }
              }
            }

            placeholder="Ex.: 10469"
          />

        </div>


        <button
          type="button"

          disabled={
            ocupado
          }

          onClick={
            consultarOmie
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
              Erro
            </strong>

            <span>
              {erro}
            </span>

          </div>

        </div>
      )}


      {/* =================================================
          MENSAGEM
      ================================================= */}

      {mensagem && (
        <div className="teste-omie-sucesso-titulo">

          <CheckCircle2
            size={20}
          />

          <div>

            <strong>
              Operação concluída
            </strong>

            <span>
              {mensagem}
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
              ESTOQUE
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


              {/* =========================================
                  AÇÕES
              ========================================= */}

              <div
                style={{
                  display:
                    "flex",

                  justifyContent:
                    "flex-end",

                  flexWrap:
                    "wrap",

                  gap:
                    "8px",

                  padding:
                    "12px",

                  background:
                    "#ffffff",

                  borderTop:
                    "1px solid #dcfce7",
                }}
              >

                <button
                  type="button"

                  disabled={
                    ocupado
                  }

                  onClick={
                    consultarPedidos
                  }

                  style={
                    estiloBotao(
                      "#2563eb",
                      ocupado,
                    )
                  }
                >

                  {carregandoPedidos
                    ? (
                      <LoaderCircle
                        size={17}
                        className="teste-omie-spinner"
                      />
                    )
                    : (
                      <ShoppingCart
                        size={17}
                      />
                    )}


                  {carregandoPedidos
                    ? "Buscando..."
                    : "Consultar pedidos"}

                </button>


                <button
                  type="button"

                  disabled={
                    ocupado
                  }

                  onClick={
                    sincronizarPedidos
                  }

                  style={
                    estiloBotao(
                      "#7c3aed",
                      ocupado,
                    )
                  }
                >

                  {sincronizandoPedidos
                    ? (
                      <LoaderCircle
                        size={17}
                        className="teste-omie-spinner"
                      />
                    )
                    : (
                      <FileText
                        size={17}
                      />
                    )}


                  {sincronizandoPedidos
                    ? "Sincronizando pedidos..."
                    : "Sincronizar pedidos"}

                </button>


                <button
                  type="button"

                  disabled={
                    ocupado
                  }

                  onClick={
                    sincronizarEstoque
                  }

                  style={
                    estiloBotao(
                      "#15803d",
                      ocupado,
                    )
                  }
                >

                  {sincronizandoEstoque
                    ? (
                      <LoaderCircle
                        size={17}
                        className="teste-omie-spinner"
                      />
                    )
                    : (
                      <RefreshCw
                        size={17}
                      />
                    )}


                  {sincronizandoEstoque
                    ? "Sincronizando estoque..."
                    : "Sincronizar estoque"}

                </button>

              </div>

            </>
          )}


          {/* =============================================
              RESULTADO SINCRONIZAÇÃO ESTOQUE
          ============================================= */}

          {resultadoSincronizacaoEstoque?.ok && (
            <div className="teste-omie-produto">

              <div>

                <span>
                  Estoque gravado
                </span>

                <strong>
                  {
                    formatarNumero(
                      resultadoSincronizacaoEstoque
                        ?.programacao
                        ?.quantidade_disponivel,
                    )
                  }
                  {" UN"}
                </strong>

              </div>


              <div>

                <span>
                  Reservado gravado
                </span>

                <strong>
                  {
                    formatarNumero(
                      resultadoSincronizacaoEstoque
                        ?.programacao
                        ?.quantidade_reservada,
                    )
                  }
                  {" UN"}
                </strong>

              </div>


              <div>

                <span>
                  Origem
                </span>

                <strong>
                  {
                    resultadoSincronizacaoEstoque
                      ?.programacao
                      ?.origem ||
                    "-"
                  }
                </strong>

              </div>

            </div>
          )}


          {/* =============================================
              PEDIDOS CONSULTADOS
          ============================================= */}

          {resultadoPedidos?.ok && (
            <>

              <div className="teste-omie-sucesso-titulo">

                <FileText
                  size={20}
                />

                <div>

                  <strong>
                    Pedidos do produto no Omie
                  </strong>

                  <span>
                    Pedidos ativos encontrados
                    na consulta.
                  </span>

                </div>

              </div>


              <div className="teste-omie-produto">

                <div>

                  <span>
                    Ocorrências ativas
                  </span>

                  <strong>
                    {
                      resultadoPedidos
                        ?.consulta
                        ?.ocorrencias_ativas ??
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
                        resultadoPedidos
                          ?.consulta
                          ?.quantidade_ativa,
                      )
                    }
                    {" UN"}
                  </strong>

                </div>


                <div>

                  <span>
                    Pendente no estoque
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

              </div>


              <div
                style={{
                  padding:
                    "12px",

                  background:
                    "#ffffff",
                }}
              >

                {pedidosAtivos.length ===
                  0 ? (
                  <span
                    style={{
                      color:
                        "#94a3b8",

                      fontSize:
                        "0.58rem",
                    }}
                  >
                    Nenhum pedido ativo.
                  </span>
                ) : (
                  pedidosAtivos.map(
                    (
                      pedido,
                      index,
                    ) => (
                      <div
                        key={
                          `${pedido.codigo_pedido}-${pedido.item}-${index}`
                        }

                        style={{
                          display:
                            "grid",

                          gridTemplateColumns:
                            "100px 120px 1fr 130px",

                          gap:
                            "10px",

                          padding:
                            "8px 0",

                          borderBottom:
                            "1px solid #e2e8f0",

                          fontSize:
                            "0.58rem",
                        }}
                      >

                        <div>
                          <span>
                            Pedido
                          </span>

                          <strong
                            style={{
                              display:
                                "block",
                            }}
                          >
                            {
                              pedido.numero_pedido ||
                              "-"
                            }
                          </strong>
                        </div>


                        <div>
                          <span>
                            Quantidade
                          </span>

                          <strong
                            style={{
                              display:
                                "block",
                            }}
                          >
                            {
                              formatarNumero(
                                pedido.quantidade,
                              )
                            }
                            {" UN"}
                          </strong>
                        </div>


                        <div>
                          <span>
                            Cliente Omie
                          </span>

                          <strong
                            style={{
                              display:
                                "block",
                            }}
                          >
                            {
                              pedido.codigo_cliente ||
                              "-"
                            }
                          </strong>
                        </div>


                        <div>
                          <span>
                            Previsão
                          </span>

                          <strong
                            style={{
                              display:
                                "block",
                            }}
                          >
                            {
                              pedido.data_previsao ||
                              "-"
                            }
                          </strong>
                        </div>

                      </div>
                    ),
                  )
                )}

              </div>

            </>
          )}


          {/* =============================================
              RESULTADO DA SINCRONIZAÇÃO DOS PEDIDOS
          ============================================= */}

          {resultadoSincronizacaoPedidos?.ok && (
            <>

              <div className="teste-omie-sucesso-titulo">

                <CheckCircle2
                  size={20}
                />

                <div>

                  <strong>
                    Pedidos gravados no sistema
                  </strong>

                  <span>
                    Sincronização Omie →
                    Supabase concluída.
                  </span>

                </div>

              </div>


              <div className="teste-omie-produto">

                <div>

                  <span>
                    Pedidos sincronizados
                  </span>

                  <strong>
                    {
                      resultadoSincronizacaoPedidos
                        ?.consulta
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
                      resultadoSincronizacaoPedidos
                        ?.consulta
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
                        resultadoSincronizacaoPedidos
                          ?.consulta
                          ?.quantidade_ativa,
                      )
                    }
                    {" UN"}
                  </strong>

                </div>

              </div>


              {Array.isArray(
                resultadoSincronizacaoPedidos
                  ?.pedidos,
              ) &&
                resultadoSincronizacaoPedidos
                  .pedidos
                  .map(
                    (
                      pedido,
                    ) => (
                      <div
                        key={
                          pedido.codigo_omie
                        }

                        style={{
                          display:
                            "grid",

                          gridTemplateColumns:
                            "100px 1fr 120px 130px",

                          gap:
                            "10px",

                          padding:
                            "9px 12px",

                          background:
                            "#ffffff",

                          borderTop:
                            "1px solid #dcfce7",

                          fontSize:
                            "0.58rem",
                        }}
                      >

                        <div>
                          <span>
                            Pedido
                          </span>

                          <strong
                            style={{
                              display:
                                "block",
                            }}
                          >
                            {
                              pedido.numero_pedido
                            }
                          </strong>
                        </div>


                        <div>
                          <span>
                            Cliente
                          </span>

                          <strong
                            style={{
                              display:
                                "block",
                            }}
                          >
                            {
                              pedido.cliente ||
                              "-"
                            }
                          </strong>
                        </div>


                        <div>
                          <span>
                            Quantidade
                          </span>

                          <strong
                            style={{
                              display:
                                "block",
                            }}
                          >
                            {
                              formatarNumero(
                                pedido.quantidade,
                              )
                            }
                            {" UN"}
                          </strong>
                        </div>


                        <div>
                          <span>
                            Entrega
                          </span>

                          <strong
                            style={{
                              display:
                                "block",
                            }}
                          >
                            {
                              pedido.data_entrega ||
                              "-"
                            }
                          </strong>
                        </div>

                      </div>
                    ),
                  )}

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

                    sincronizacaoEstoque:
                      resultadoSincronizacaoEstoque,

                    pedidos:
                      resultadoPedidos,

                    sincronizacaoPedidos:
                      resultadoSincronizacaoPedidos,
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