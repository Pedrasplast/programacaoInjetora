import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  CalendarClock,
  Factory,
  LoaderCircle,
  Package,
  RefreshCw,
} from "lucide-react";

import {
  supabase,
} from "../../lib/supabaseClient";

import "./InjetorasPage.css";


/* =========================================================
   FORMATAR DATA/HORA
========================================================= */

function formatarDataHora(
  valor,
) {
  if (
    !valor
  ) {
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
    },
  ).format(
    data,
  );
}


/* =========================================================
   PÁGINA
========================================================= */

function InjetorasPage() {

  const [
    injetoras,
    setInjetoras,
  ] =
    useState(
      [],
    );


  const [
    produtos,
    setProdutos,
  ] =
    useState(
      [],
    );


  const [
    blocosProgramados,
    setBlocosProgramados,
  ] =
    useState(
      [],
    );


  const [
    carregando,
    setCarregando,
  ] =
    useState(
      true,
    );


  const [
    erro,
    setErro,
  ] =
    useState(
      "",
    );


  /* =====================================================
     CARREGAR DADOS
  ===================================================== */

  const carregarInjetoras =
    useCallback(
      async () => {

        setCarregando(
          true,
        );


        setErro(
          "",
        );


        try {

          /* ===============================================
             INJETORAS
          =============================================== */

          const {
            data:
              dadosInjetoras,

            error:
              erroInjetoras,
          } =
            await supabase
              .from(
                "injetoras",
              )
              .select(
                `
                  id,
                  codigo,
                  nome,
                  ativa
                `,
              )
              .order(
                "codigo",
                {
                  ascending:
                    true,
                },
              );


          if (
            erroInjetoras
          ) {
            throw erroInjetoras;
          }


          /* ===============================================
             PRODUTOS
          =============================================== */

          const {
            data:
              dadosProdutos,

            error:
              erroProdutos,
          } =
            await supabase
              .from(
                "produtos",
              )
              .select(
                `
                  id,
                  codigo,
                  descricao
                `,
              );


          if (
            erroProdutos
          ) {
            throw erroProdutos;
          }


          /* ===============================================
             PROGRAMAÇÕES ATIVAS
          =============================================== */

          const {
            data:
              dadosProgramacoes,

            error:
              erroProgramacoes,
          } =
            await supabase
              .from(
                "programacoes",
              )
              .select(
                `
                  id,
                  nome,
                  status
                `,
              )
              .in(
                "status",
                [
                  "aprovado",
                  "em_execucao",
                ],
              );


          if (
            erroProgramacoes
          ) {
            throw erroProgramacoes;
          }


          const idsProgramacoes =
            (
              dadosProgramacoes ||
              []
            ).map(
              (
                item,
              ) =>
                item.id,
            );


          let dadosItens =
            [];


          /* ===============================================
             ITENS DAS PROGRAMAÇÕES
          =============================================== */

          if (
            idsProgramacoes.length >
            0
          ) {

            const {
              data:
                itens,

              error:
                erroItens,
            } =
              await supabase
                .from(
                  "programacao_itens",
                )
                .select(
                  `
                    id,
                    programacao_id,
                    injetora_id,
                    produto_id,
                    quantidade_programada,
                    inicio_previsto,
                    fim_previsto
                  `,
                )
                .in(
                  "programacao_id",
                  idsProgramacoes,
                )
                .order(
                  "inicio_previsto",
                  {
                    ascending:
                      true,
                  },
                );


            if (
              erroItens
            ) {
              throw erroItens;
            }


            dadosItens =
              itens ||
              [];
          }


          setInjetoras(
            dadosInjetoras ||
            [],
          );


          setProdutos(
            dadosProdutos ||
            [],
          );


          setBlocosProgramados(
            dadosItens,
          );

        } catch (
          error
        ) {

          console.error(
            "Erro ao buscar injetoras e programação:",
            error,
          );


          setErro(
            error?.message ||
            "Não foi possível carregar as injetoras e a programação.",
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
      carregarInjetoras();
    },
    [
      carregarInjetoras,
    ],
  );


  /* =====================================================
     MAPA DOS PRODUTOS
  ===================================================== */

  const mapaProdutos =
    useMemo(
      () => {
        return new Map(
          produtos.map(
            (
              produto,
            ) => [
              produto.id,
              produto,
            ],
          ),
        );
      },
      [
        produtos,
      ],
    );


  /* =====================================================
     PROGRAMAÇÃO POR INJETORA

     Regra:
     1. Se existe bloco acontecendo agora → mostrar ele.
     2. Caso contrário → mostrar próximo bloco futuro.
     3. Blocos já finalizados não aparecem.
  ===================================================== */

  const programacaoPorInjetora =
    useMemo(
      () => {

        const mapa =
          new Map();


        const agora =
          new Date();


        injetoras.forEach(
          (
            injetora,
          ) => {

            const blocos =
              blocosProgramados
                .filter(
                  (
                    bloco,
                  ) =>
                    bloco.injetora_id ===
                    injetora.id,
                )
                .filter(
                  (
                    bloco,
                  ) => {

                    if (
                      !bloco.fim_previsto
                    ) {
                      return true;
                    }


                    const fim =
                      new Date(
                        bloco.fim_previsto,
                      );


                    return (
                      fim.getTime() >=
                      agora.getTime()
                    );
                  },
                )
                .sort(
                  (
                    a,
                    b,
                  ) =>
                    new Date(
                      a.inicio_previsto,
                    ).getTime() -
                    new Date(
                      b.inicio_previsto,
                    ).getTime(),
                );


            if (
              blocos.length ===
              0
            ) {

              mapa.set(
                injetora.id,
                null,
              );


              return;
            }


            /* =============================================
               BLOCO EM EXECUÇÃO AGORA
            ============================================= */

            const blocoAtual =
              blocos.find(
                (
                  bloco,
                ) => {

                  if (
                    !bloco.inicio_previsto ||
                    !bloco.fim_previsto
                  ) {
                    return false;
                  }


                  const inicio =
                    new Date(
                      bloco.inicio_previsto,
                    );


                  const fim =
                    new Date(
                      bloco.fim_previsto,
                    );


                  return (
                    agora.getTime() >=
                      inicio.getTime() &&
                    agora.getTime() <=
                      fim.getTime()
                  );
                },
              );


            const blocoEscolhido =
              blocoAtual ||
              blocos[0];


            mapa.set(
              injetora.id,
              {
                ...blocoEscolhido,

                emExecucao:
                  Boolean(
                    blocoAtual,
                  ),
              },
            );
          },
        );


        return mapa;
      },
      [
        injetoras,
        blocosProgramados,
      ],
    );


  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <main className="system-content">

      {/* =================================================
          CABEÇALHO
      ================================================= */}

      <section className="system-title injetoras-title">

        <div>

          <span>
            Estrutura produtiva
          </span>


          <h1>
            Injetoras
          </h1>


          <p>
            Máquinas disponíveis para a programação de produção.
          </p>

        </div>


        <button
          type="button"
          className="injetoras-refresh"
          onClick={
            carregarInjetoras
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
          LOADING
      ================================================= */}

      {carregando && (
        <div className="status-card">

          <LoaderCircle
            size={24}
            className="app-spinner"
          />

          Carregando injetoras...

        </div>
      )}


      {/* =================================================
          ERRO
      ================================================= */}

      {erro && (
        <div className="status-card status-error">
          {erro}
        </div>
      )}


      {/* =================================================
          CARDS
      ================================================= */}

      {!carregando &&
        !erro && (
        <div className="machines-grid">

          {injetoras.map(
            (
              injetora,
            ) => {

              const bloco =
                programacaoPorInjetora.get(
                  injetora.id,
                );


              const produto =
                bloco
                  ? mapaProdutos.get(
                      bloco.produto_id,
                    )
                  : null;


              return (
                <article
                  key={
                    injetora.id
                  }
                  className="machine-card"
                >

                  {/* =======================================
                      TOPO
                  ======================================= */}

                  <div className="machine-card-top">

                    <div className="machine-icon">

                      <Factory
                        size={22}
                      />

                    </div>


                    <span
                      className={
                        injetora.ativa
                          ? "machine-status active"
                          : "machine-status inactive"
                      }
                    >
                      {
                        injetora.ativa
                          ? "Ativa"
                          : "Inativa"
                      }
                    </span>

                  </div>


                  {/* =======================================
                      MÁQUINA
                  ======================================= */}

                  <span className="machine-code">
                    {
                      injetora.codigo
                    }
                  </span>


                  <h2>
                    {
                      injetora.nome
                    }
                  </h2>


                  {/* =======================================
                      PROGRAMAÇÃO
                  ======================================= */}

                  {bloco ? (
                    <div className="machine-programacao">

                      <div className="machine-programacao-header">

                        <Package
                          size={16}
                        />


                        <span>
                          {
                            bloco.emExecucao
                              ? "Produção atual"
                              : "Próxima produção"
                          }
                        </span>

                      </div>


                      <div className="machine-programacao-produto">

                        <strong>
                          {
                            produto?.codigo ||
                            "Produto"
                          }
                        </strong>


                        <span>
                          {
                            produto?.descricao ||
                            "Descrição não encontrada"
                          }
                        </span>

                      </div>


                      <div className="machine-programacao-datas">

                        <div>

                          <CalendarClock
                            size={15}
                          />


                          <span>
                            Início previsto
                          </span>


                          <strong>
                            {
                              formatarDataHora(
                                bloco.inicio_previsto,
                              )
                            }
                          </strong>

                        </div>


                        <div>

                          <CalendarClock
                            size={15}
                          />


                          <span>
                            Fim previsto
                          </span>


                          <strong>
                            {
                              formatarDataHora(
                                bloco.fim_previsto,
                              )
                            }
                          </strong>

                        </div>

                      </div>

                    </div>
                  ) : (
                    <div className="machine-sem-programacao">

                      <CalendarClock
                        size={16}
                      />


                      <span>
                        Sem programação prevista
                      </span>

                    </div>
                  )}

                </article>
              );
            },
          )}

        </div>
      )}


    </main>
  );
}


export default InjetorasPage;