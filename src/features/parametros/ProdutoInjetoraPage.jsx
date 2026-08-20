import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  AlertCircle,
  CheckCircle2,
  Factory,
  Gauge,
  LoaderCircle,
  RefreshCw,
  Save,
  Settings2,
} from "lucide-react";

import {
  supabase,
} from "../../lib/supabaseClient";

import "./ProdutoInjetoraPage.css";


/* =========================================================
   CONFIGURAÇÃO PADRÃO DE UMA INJETORA
========================================================= */

function criarConfiguracaoPadrao(
  injetora,
) {
  return {
    id:
      null,

    injetora_id:
      injetora.id,

    codigo:
      injetora.codigo,

    nome:
      injetora.nome,

    permitido:
      false,

    ciclo_segundos:
      "",

    cavidades:
      1,

    eficiencia_percentual:
      100,

    setup_minutos:
      0,

    prioridade_maquina:
      1,

    observacao:
      "",
  };
}


/* =========================================================
   PÁGINA
========================================================= */

function ProdutoInjetoraPage() {
  const [
    produtos,
    setProdutos,
  ] =
    useState([]);

  const [
    injetoras,
    setInjetoras,
  ] =
    useState([]);

  const [
    produtoSelecionadoId,
    setProdutoSelecionadoId,
  ] =
    useState("");

  const [
    configuracoes,
    setConfiguracoes,
  ] =
    useState([]);

  const [
    carregandoBase,
    setCarregandoBase,
  ] =
    useState(true);

  const [
    carregandoConfiguracao,
    setCarregandoConfiguracao,
  ] =
    useState(false);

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
     CARREGAR PRODUTOS E INJETORAS
  ===================================================== */

  const carregarBase =
    useCallback(
      async () => {
        setCarregandoBase(
          true,
        );

        setErro(
          "",
        );

        try {
          const [
            resultadoProdutos,
            resultadoInjetoras,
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
                .eq(
                  "ativa",
                  true,
                )
                .order(
                  "codigo",
                  {
                    ascending:
                      true,
                  },
                ),
            ]);


          if (
            resultadoProdutos.error
          ) {
            throw resultadoProdutos.error;
          }


          if (
            resultadoInjetoras.error
          ) {
            throw resultadoInjetoras.error;
          }


          setProdutos(
            resultadoProdutos.data ||
              [],
          );


          setInjetoras(
            resultadoInjetoras.data ||
              [],
          );
        } catch (
          error
        ) {
          console.error(
            "Erro ao carregar produtos e injetoras:",
            error,
          );

          setErro(
            "Não foi possível carregar os dados necessários.",
          );
        } finally {
          setCarregandoBase(
            false,
          );
        }
      },
      [],
    );


  useEffect(() => {
    carregarBase();
  }, [
    carregarBase,
  ]);


  /* =====================================================
     PRODUTO SELECIONADO
  ===================================================== */

  const produtoSelecionado =
    useMemo(
      () =>
        produtos.find(
          (
            produto,
          ) =>
            produto.id ===
            produtoSelecionadoId,
        ) ||
        null,
      [
        produtos,
        produtoSelecionadoId,
      ],
    );


  /* =====================================================
     CARREGAR CONFIGURAÇÕES DO PRODUTO
  ===================================================== */

  const carregarConfiguracoes =
    useCallback(
      async (
        produtoId,
      ) => {
        if (
          !produtoId
        ) {
          setConfiguracoes(
            [],
          );

          return;
        }


        setCarregandoConfiguracao(
          true,
        );

        setErro(
          "",
        );

        setMensagem(
          "",
        );


        try {
          const {
            data,
            error,
          } =
            await supabase
              .from(
                "produto_injetora",
              )
              .select(
                `
                  id,
                  produto_id,
                  injetora_id,
                  permitido,
                  ciclo_segundos,
                  cavidades,
                  eficiencia_percentual,
                  setup_minutos,
                  prioridade_maquina,
                  observacao
                `,
              )
              .eq(
                "produto_id",
                produtoId,
              );


          if (
            error
          ) {
            throw error;
          }


          const existentes =
            new Map(
              (
                data ||
                []
              ).map(
                (
                  item,
                ) => [
                  item
                    .injetora_id,
                  item,
                ],
              ),
            );


          const configuracoesMontadas =
            injetoras.map(
              (
                injetora,
              ) => {
                const existente =
                  existentes.get(
                    injetora.id,
                  );


                if (
                  !existente
                ) {
                  return criarConfiguracaoPadrao(
                    injetora,
                  );
                }


                return {
                  id:
                    existente.id,

                  injetora_id:
                    injetora.id,

                  codigo:
                    injetora.codigo,

                  nome:
                    injetora.nome,

                  permitido:
                    existente.permitido ??
                    false,

                  ciclo_segundos:
                    existente.ciclo_segundos ??
                    "",

                  cavidades:
                    existente.cavidades ??
                    1,

                  eficiencia_percentual:
                    existente.eficiencia_percentual ??
                    100,

                  setup_minutos:
                    existente.setup_minutos ??
                    0,

                  prioridade_maquina:
                    existente.prioridade_maquina ??
                    1,

                  observacao:
                    existente.observacao ??
                    "",
                };
              },
            );


          setConfiguracoes(
            configuracoesMontadas,
          );
        } catch (
          error
        ) {
          console.error(
            "Erro ao carregar parâmetros do produto:",
            error,
          );

          setErro(
            "Não foi possível carregar os parâmetros deste produto.",
          );
        } finally {
          setCarregandoConfiguracao(
            false,
          );
        }
      },
      [
        injetoras,
      ],
    );


  useEffect(() => {
    if (
      produtoSelecionadoId &&
      injetoras.length >
        0
    ) {
      carregarConfiguracoes(
        produtoSelecionadoId,
      );
    } else {
      setConfiguracoes(
        [],
      );
    }
  }, [
    produtoSelecionadoId,
    injetoras,
    carregarConfiguracoes,
  ]);


  /* =====================================================
     ALTERAR CONFIGURAÇÃO
  ===================================================== */

  const alterarConfiguracao =
    useCallback(
      (
        injetoraId,
        campo,
        valor,
      ) => {
        setConfiguracoes(
          (
            atuais,
          ) =>
            atuais.map(
              (
                configuracao,
              ) =>
                configuracao.injetora_id ===
                injetoraId
                  ? {
                      ...configuracao,

                      [campo]:
                        valor,
                    }
                  : configuracao,
            ),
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
     ATIVAR / DESATIVAR INJETORA
  ===================================================== */

  const alterarPermitido =
    useCallback(
      (
        configuracao,
        permitido,
      ) => {
        setConfiguracoes(
          (
            atuais,
          ) =>
            atuais.map(
              (
                item,
              ) => {
                if (
                  item.injetora_id !==
                  configuracao.injetora_id
                ) {
                  return item;
                }


                return {
                  ...item,

                  permitido,

                  /*
                    Ciclo e cavidades NÃO são alterados aqui.
                    Esses dois campos pertencem à tela Processo.
                  */

                  eficiencia_percentual:
                    permitido
                      ? item.eficiencia_percentual ||
                        100
                      : item.eficiencia_percentual,

                  setup_minutos:
                    permitido
                      ? item.setup_minutos ||
                        0
                      : item.setup_minutos,

                  prioridade_maquina:
                    permitido
                      ? item.prioridade_maquina ||
                        1
                      : item.prioridade_maquina,
                };
              },
            ),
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
     CAPACIDADE POR HORA
  ===================================================== */

  const calcularCapacidade =
    useCallback(
      (
        configuracao,
      ) => {
        if (
          !configuracao.permitido
        ) {
          return null;
        }


        const ciclo =
          Number(
            configuracao.ciclo_segundos,
          );

        const cavidades =
          Number(
            configuracao.cavidades,
          );

        const eficiencia =
          Number(
            configuracao.eficiencia_percentual,
          );


        if (
          !ciclo ||
          ciclo <=
            0 ||
          !cavidades ||
          cavidades <=
            0 ||
          !eficiencia ||
          eficiencia <=
            0
        ) {
          return null;
        }


        return (
          (
            3600 /
            ciclo
          ) *
          cavidades *
          (
            eficiencia /
            100
          )
        );
      },
      [],
    );


  /* =====================================================
     SALVAR CONFIGURAÇÕES
  ===================================================== */

  const salvarConfiguracoes =
    useCallback(
      async () => {
        if (
          !produtoSelecionadoId
        ) {
          setErro(
            "Selecione um produto.",
          );

          return;
        }


        const permitidas =
          configuracoes.filter(
            (
              configuracao,
            ) =>
              configuracao.permitido,
          );


        for (
          const configuracao
          of permitidas
        ) {
          const eficiencia =
            Number(
              configuracao.eficiencia_percentual,
            );

          const setup =
            Number(
              configuracao.setup_minutos,
            );

          const prioridade =
            Number(
              configuracao.prioridade_maquina,
            );


          if (
            eficiencia <=
              0 ||
            eficiencia >
              100
          ) {
            setErro(
              `A eficiência de ${configuracao.nome} deve estar entre 0 e 100%.`,
            );

            return;
          }


          if (
            setup <
            0
          ) {
            setErro(
              `O tempo de setup de ${configuracao.nome} não pode ser negativo.`,
            );

            return;
          }


          if (
            !Number.isInteger(
              prioridade,
            ) ||
            prioridade <
              1
          ) {
            setErro(
              `A prioridade da ${configuracao.nome} deve ser um número inteiro maior ou igual a 1.`,
            );

            return;
          }
        }


        setSalvando(
          true,
        );

        setErro(
          "",
        );

        setMensagem(
          "",
        );


        try {
          /*
            IMPORTANTE:
            Ciclo e cavidades não são gravados por esta tela.

            Relações já existentes:
            - atualizam somente permissão, eficiência, setup,
              prioridade e observação.

            Relações novas:
            - são criadas somente quando a máquina é habilitada;
            - ciclo inicia como NULL;
            - cavidades recebe 1 apenas como valor técnico inicial
              exigido pelo banco;
            - a primeira medição em Processo substitui os valores
              de ciclo e cavidades automaticamente.
          */

          for (
            const configuracao
            of configuracoes
          ) {
            const dadosEditaveis = {
              permitido:
                Boolean(
                  configuracao.permitido,
                ),

              eficiencia_percentual:
                configuracao.permitido
                  ? Number(
                      configuracao.eficiencia_percentual,
                    )
                  : Number(
                      configuracao.eficiencia_percentual ||
                      100,
                    ),

              setup_minutos:
                configuracao.permitido
                  ? Number(
                      configuracao.setup_minutos,
                    )
                  : Number(
                      configuracao.setup_minutos ||
                      0,
                    ),

              prioridade_maquina:
                configuracao.permitido
                  ? Number(
                      configuracao.prioridade_maquina,
                    )
                  : Number(
                      configuracao.prioridade_maquina ||
                      1,
                    ),

              observacao:
                configuracao.observacao
                  ?.trim() ||
                null,
            };


            /*
              Relação já existente:
              nunca envia ciclo_segundos ou cavidades.
            */

            if (
              configuracao.id
            ) {
              const {
                error,
              } =
                await supabase
                  .from(
                    "produto_injetora",
                  )
                  .update(
                    dadosEditaveis,
                  )
                  .eq(
                    "id",
                    configuracao.id,
                  );


              if (
                error
              ) {
                throw error;
              }


              continue;
            }


            /*
              Se nunca existiu relação e continua desabilitada,
              não há necessidade de criar registro no banco.
            */

            if (
              !configuracao.permitido
            ) {
              continue;
            }


            /*
              Nova relação habilitada.

              O valor 1 em cavidades é apenas bootstrap técnico,
              pois a coluna é obrigatória no schema atual.
              A medição feita em Processo passa a ser a fonte
              definitiva deste campo.
            */

            const {
              error,
            } =
              await supabase
                .from(
                  "produto_injetora",
                )
                .insert({
                  produto_id:
                    produtoSelecionadoId,

                  injetora_id:
                    configuracao.injetora_id,

                  ...dadosEditaveis,

                  ciclo_segundos:
                    null,

                  cavidades:
                    1,
                });


            if (
              error
            ) {
              throw error;
            }
          }


          setMensagem(
            "Configurações salvas. Ciclo e cavidades permanecem controlados pela tela Processo.",
          );


          await carregarConfiguracoes(
            produtoSelecionadoId,
          );
        } catch (
          error
        ) {
          console.error(
            "Erro ao salvar parâmetros:",
            error,
          );

          setErro(
            "Não foi possível salvar os parâmetros do produto.",
          );
        } finally {
          setSalvando(
            false,
          );
        }
      },
      [
        configuracoes,
        produtoSelecionadoId,
        carregarConfiguracoes,
      ],
    );


  /* =====================================================
     INDICADORES
  ===================================================== */

  const quantidadePermitidas =
    useMemo(
      () =>
        configuracoes.filter(
          (
            configuracao,
          ) =>
            configuracao.permitido,
        ).length,
      [
        configuracoes,
      ],
    );


  const melhorCapacidade =
    useMemo(
      () => {
        let melhor =
          null;


        configuracoes.forEach(
          (
            configuracao,
          ) => {
            const capacidade =
              calcularCapacidade(
                configuracao,
              );


            if (
              capacidade ===
              null
            ) {
              return;
            }


            if (
              !melhor ||
              capacidade >
                melhor.capacidade
            ) {
              melhor = {
                nome:
                  configuracao.nome,

                capacidade,
              };
            }
          },
        );


        return melhor;
      },
      [
        configuracoes,
        calcularCapacidade,
      ],
    );


  /* =====================================================
     CARREGANDO
  ===================================================== */

  if (
    carregandoBase
  ) {
    return (
      <div className="parametros-loading">

        <LoaderCircle
          size={30}
          className="parametros-spinner"
        />

        <span>
          Carregando parâmetros...
        </span>

      </div>
    );
  }


  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <div className="produto-injetora-page">

      {/* =================================================
          CABEÇALHO
      ================================================= */}

      <section className="parametros-header">

        <div>

          <span className="parametros-eyebrow">
            Parâmetros de produção
          </span>

          <h1>
            Produto × Injetora
          </h1>

          <p>
            Defina em quais injetoras
            cada produto pode ser
            produzido. Ciclo e cavidades
            são alimentados automaticamente
            pelas medições da tela Processo.
          </p>

        </div>


        <button
          type="button"
          className="parametros-refresh"
          onClick={
            carregarBase
          }
        >
          <RefreshCw
            size={17}
          />

          Atualizar
        </button>

      </section>


      {/* =================================================
          PRODUTO
      ================================================= */}

      <section className="parametros-produto-card">

        <div className="parametros-produto-icon">
          <Settings2
            size={24}
          />
        </div>


        <div className="parametros-produto-content">

          <label
            htmlFor="produto-parametros"
          >
            Produto
          </label>

          <select
            id="produto-parametros"

            value={
              produtoSelecionadoId
            }

            onChange={(
              event,
            ) => {
              setProdutoSelecionadoId(
                event.target.value,
              );

              setMensagem(
                "",
              );

              setErro(
                "",
              );
            }}
          >
            <option value="">
              Selecione um produto
            </option>


            {produtos.map(
              (
                produto,
              ) => (
                <option
                  key={
                    produto.id
                  }

                  value={
                    produto.id
                  }
                >
                  {produto.codigo}
                  {" - "}
                  {produto.descricao}
                </option>
              ),
            )}

          </select>

        </div>

      </section>


      {/* =================================================
          SEM PRODUTO
      ================================================= */}

      {!produtoSelecionadoId && (
        <section className="parametros-empty">

          <Factory
            size={42}
          />

          <strong>
            Selecione um produto
          </strong>

          <span>
            Depois de selecionar um
            produto, as 11 injetoras
            serão exibidas para
            configuração.
          </span>

        </section>
      )}


      {/* =================================================
          PRODUTO SELECIONADO
      ================================================= */}

      {produtoSelecionadoId && (
        <>

          {/* ===============================================
              INDICADORES
          =============================================== */}

          <section className="parametros-resumo">

            <div className="parametros-resumo-card">

              <span>
                Produto
              </span>

              <strong>
                {
                  produtoSelecionado
                    ?.codigo
                }
              </strong>

              <small>
                {
                  produtoSelecionado
                    ?.descricao
                }
              </small>

            </div>


            <div className="parametros-resumo-card">

              <span>
                Máquinas permitidas
              </span>

              <strong>
                {
                  quantidadePermitidas
                }
                /11
              </strong>

              <small>
                Injetoras habilitadas
              </small>

            </div>


            <div className="parametros-resumo-card">

              <span>
                Maior capacidade
              </span>

              <strong>
                {
                  melhorCapacidade
                    ? Math.round(
                        melhorCapacidade.capacidade,
                      ).toLocaleString(
                        "pt-BR",
                      )
                    : "-"
                }
              </strong>

              <small>
                {melhorCapacidade
                  ? `${melhorCapacidade.nome} • UN/h`
                  : "Sem capacidade calculada"}
              </small>

            </div>

          </section>


          {/* ===============================================
              ALERTAS
          =============================================== */}

          {erro && (
            <div className="parametros-alert parametros-alert-error">

              <AlertCircle
                size={18}
              />

              <span>
                {erro}
              </span>

            </div>
          )}


          {mensagem && (
            <div className="parametros-alert parametros-alert-success">

              <CheckCircle2
                size={18}
              />

              <span>
                {mensagem}
              </span>

            </div>
          )}


          {/* ===============================================
              CARREGANDO CONFIGURAÇÕES
          =============================================== */}

          {carregandoConfiguracao ? (
            <section className="parametros-loading-card">

              <LoaderCircle
                size={26}
                className="parametros-spinner"
              />

              <span>
                Carregando configuração
                das injetoras...
              </span>

            </section>
          ) : (
            <>

              {/* ===========================================
                  GRID DAS INJETORAS
              =========================================== */}

              <section className="parametros-grid">

                {configuracoes.map(
                  (
                    configuracao,
                  ) => {
                    const capacidade =
                      calcularCapacidade(
                        configuracao,
                      );


                    return (
                      <article
                        key={
                          configuracao.injetora_id
                        }

                        className={
                          configuracao.permitido
                            ? "parametro-machine-card permitido"
                            : "parametro-machine-card"
                        }
                      >

                        {/* =================================
                            CABEÇALHO DA MÁQUINA
                        ================================= */}

                        <div className="parametro-machine-header">

                          <div className="parametro-machine-identificacao">

                            <div className="parametro-machine-icon">
                              <Factory
                                size={21}
                              />
                            </div>


                            <div>

                              <span>
                                {
                                  configuracao.codigo
                                }
                              </span>

                              <strong>
                                {
                                  configuracao.nome
                                }
                              </strong>

                            </div>

                          </div>


                          <label className="parametro-switch">

                            <input
                              type="checkbox"

                              checked={
                                configuracao.permitido
                              }

                              onChange={(
                                event,
                              ) =>
                                alterarPermitido(
                                  configuracao,
                                  event.target.checked,
                                )
                              }
                            />

                            <span className="parametro-switch-slider" />

                          </label>

                        </div>


                        {/* =================================
                            STATUS
                        ================================= */}

                        <div
                          className={
                            configuracao.permitido
                              ? "parametro-status permitido"
                              : "parametro-status bloqueado"
                          }
                        >
                          {configuracao.permitido
                            ? "Produto permitido nesta máquina"
                            : "Produto não permitido"}
                        </div>


                        {/* =================================
                            CAMPOS
                        ================================= */}

                        <div className="parametro-fields">

                          <div className="parametro-field">

                            <label>
                              Ciclo
                              <span>
                                segundos
                              </span>
                            </label>

                            <input
                              type="number"

                              min="0.001"

                              step="0.001"

                              disabled

                              value={
                                configuracao.ciclo_segundos
                              }

                              placeholder="Aguardando Processo"

                              title="Campo atualizado automaticamente pela tela Processo."
                            />

                          </div>


                          <div className="parametro-field">

                            <label>
                              Cavidades
                              <span>
                                peças/ciclo
                              </span>
                            </label>

                            <input
                              type="number"

                              min="1"

                              step="1"

                              disabled

                              value={
                                configuracao.cavidades
                              }

                              title="Campo atualizado automaticamente pela tela Processo."
                            />

                          </div>


                          <div className="parametro-field">

                            <label>
                              Eficiência
                              <span>
                                %
                              </span>
                            </label>

                            <input
                              type="number"

                              min="1"

                              max="100"

                              step="0.01"

                              disabled={
                                !configuracao.permitido
                              }

                              value={
                                configuracao.eficiencia_percentual
                              }

                              onChange={(
                                event,
                              ) =>
                                alterarConfiguracao(
                                  configuracao.injetora_id,
                                  "eficiencia_percentual",
                                  event.target.value,
                                )
                              }
                            />

                          </div>


                          <div className="parametro-field">

                            <label>
                              Setup
                              <span>
                                minutos
                              </span>
                            </label>

                            <input
                              type="number"

                              min="0"

                              step="1"

                              disabled={
                                !configuracao.permitido
                              }

                              value={
                                configuracao.setup_minutos
                              }

                              onChange={(
                                event,
                              ) =>
                                alterarConfiguracao(
                                  configuracao.injetora_id,
                                  "setup_minutos",
                                  event.target.value,
                                )
                              }
                            />

                          </div>


                          <div className="parametro-field">

                            <label>
                              Prioridade
                              <span>
                                1 = preferencial
                              </span>
                            </label>

                            <input
                              type="number"

                              min="1"

                              step="1"

                              disabled={
                                !configuracao.permitido
                              }

                              value={
                                configuracao.prioridade_maquina
                              }

                              onChange={(
                                event,
                              ) =>
                                alterarConfiguracao(
                                  configuracao.injetora_id,
                                  "prioridade_maquina",
                                  event.target.value,
                                )
                              }
                            />

                          </div>

                        </div>


                        {/* =================================
                            CAPACIDADE
                        ================================= */}

                        <div className="parametro-capacidade">

                          <div className="parametro-capacidade-icon">
                            <Gauge
                              size={18}
                            />
                          </div>


                          <div>

                            <span>
                              Capacidade planejada
                            </span>

                            <strong>
                              {capacidade
                                ? `${Math.round(
                                    capacidade,
                                  ).toLocaleString(
                                    "pt-BR",
                                  )} UN/h`
                                : "-"}
                            </strong>

                          </div>

                        </div>


                        {/* =================================
                            OBSERVAÇÃO
                        ================================= */}

                        <div className="parametro-observacao">

                          <label>
                            Observação
                          </label>

                          <textarea
                            rows="2"

                            disabled={
                              !configuracao.permitido
                            }

                            value={
                              configuracao.observacao
                            }

                            onChange={(
                              event,
                            ) =>
                              alterarConfiguracao(
                                configuracao.injetora_id,
                                "observacao",
                                event.target.value,
                              )
                            }

                            placeholder="Informação opcional..."
                          />

                        </div>

                      </article>
                    );
                  },
                )}

              </section>


              {/* ===========================================
                  SALVAR
              =========================================== */}

              <section className="parametros-footer">

                <div>

                  <strong>
                    {
                      quantidadePermitidas
                    } injetora(s)
                    habilitada(s)
                  </strong>

                  <span>
                    O motor de programação
                    utilizará somente estas
                    máquinas para este
                    produto.
                  </span>

                </div>


                <button
                  type="button"

                  className="parametros-save"

                  disabled={
                    salvando
                  }

                  onClick={
                    salvarConfiguracoes
                  }
                >
                  {salvando
                    ? (
                      <LoaderCircle
                        size={18}
                        className="parametros-spinner"
                      />
                    )
                    : (
                      <Save
                        size={18}
                      />
                    )}


                  {salvando
                    ? "Salvando..."
                    : "Salvar parâmetros"}
                </button>

              </section>

            </>
          )}

        </>
      )}

    </div>
  );
}


export default ProdutoInjetoraPage;