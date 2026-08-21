import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Ban,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Clock3,
  Factory,
  Layers3,
  LoaderCircle,
  Package,
  Play,
  RefreshCw,
  Save,
  TriangleAlert,
} from "lucide-react";

import {
  supabase,
} from "../../lib/supabaseClient";

import GanttProgramacao
  from "./GanttProgramacao";

import "./ProgramacoesSalvas.css";


/* =========================================================
   FORMATAÇÃO DE NÚMEROS
========================================================= */

function formatarNumero(
  valor,
  casas = 0,
) {
  return Number(
    valor || 0,
  ).toLocaleString(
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
   FORMATAÇÃO DE DATA
========================================================= */

function formatarData(
  valor,
) {
  if (!valor) {
    return "-";
  }

  const partes =
    String(valor)
      .slice(0, 10)
      .split("-");

  if (
    partes.length !== 3
  ) {
    return valor;
  }

  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}


/* =========================================================
   FORMATA DATA E HORA
========================================================= */

function formatarDataHora(
  valor,
) {
  if (!valor) {
    return "-";
  }

  const data =
    new Date(valor);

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
  ).format(data);
}


/* =========================================================
   FORMATA MINUTOS
========================================================= */

function formatarMinutos(
  valor,
) {
  const total =
    Math.max(
      Math.round(
        Number(
          valor || 0,
        ),
      ),
      0,
    );

  const horas =
    Math.floor(
      total / 60,
    );

  const minutos =
    total % 60;

  return `${horas}h ${String(
    minutos,
  ).padStart(
    2,
    "0",
  )}min`;
}


/* =========================================================
   STATUS
========================================================= */

function obterStatus(
  status,
) {
  const mapa = {
    rascunho: {
      titulo:
        "Rascunho",

      classe:
        "rascunho",
    },

    aprovada: {
      titulo:
        "Aprovada",

      classe:
        "aprovada",
    },

    em_execucao: {
      titulo:
        "Em execução",

      classe:
        "em-execucao",
    },

    finalizada: {
      titulo:
        "Finalizada",

      classe:
        "finalizada",
    },

    cancelada: {
      titulo:
        "Cancelada",

      classe:
        "cancelada",
    },
  };

  return (
    mapa[status] || {
      titulo:
        status ||
        "Sem status",

      classe:
        "desconhecido",
    }
  );
}


/* =========================================================
   COMPONENTE
========================================================= */

function ProgramacoesSalvas({
  perfilUsuario = "consulta",
  podeIniciar = false,
  podeCancelar = false,
  somenteConsulta = false,
}) {
  const [
    programacoes,
    setProgramacoes,
  ] =
    useState([]);

  const [
    itens,
    setItens,
  ] =
    useState([]);

  const [
    injetoras,
    setInjetoras,
  ] =
    useState([]);

  const [
    produtos,
    setProdutos,
  ] =
    useState([]);

  const [
    turnos,
    setTurnos,
  ] =
    useState([]);

  const [
    periodosPadrao,
    setPeriodosPadrao,
  ] =
    useState([]);

  const [
    carregando,
    setCarregando,
  ] =
    useState(true);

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
    abertas,
    setAbertas,
  ] =
    useState(
      new Set(),
    );

  const [
    alterandoId,
    setAlterandoId,
  ] =
    useState(null);

  const [
    acaoEmAndamento,
    setAcaoEmAndamento,
  ] =
    useState(null);


  /* =====================================================
     CARREGAR DADOS
  ===================================================== */

  const carregarDados =
    useCallback(
      async (
        silencioso = false,
      ) => {
        if (!silencioso) {
          setCarregando(true);
        }

        setErro("");

        try {
          const [
            resultadoProgramacoes,
            resultadoInjetoras,
            resultadoProdutos,
            resultadoTurnos,
            resultadoPeriodos,
          ] =
            await Promise.all([
              supabase
                .from(
                  "programacoes",
                )
                .select(
                  `
                    id,
                    nome,
                    data_inicio,
                    data_fim,
                    status,
                    versao,
                    created_by,
                    observacao,
                    created_at,
                    updated_at
                  `,
                )
                .order(
                  "created_at",
                  {
                    ascending:
                      false,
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
                    nome
                  `,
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
                  "produtos",
                )
                .select(
                  `
                    id,
                    codigo,
                    descricao,
                    unidade
                  `,
                ),

              supabase
                .from(
                  "turnos",
                )
                .select("*"),

              supabase
                .from(
                  "turno_periodos_padrao",
                )
                .select("*"),
            ]);


          if (
            resultadoProgramacoes.error
          ) {
            throw resultadoProgramacoes.error;
          }

          if (
            resultadoInjetoras.error
          ) {
            throw resultadoInjetoras.error;
          }

          if (
            resultadoProdutos.error
          ) {
            throw resultadoProdutos.error;
          }

          if (
            resultadoTurnos.error
          ) {
            throw resultadoTurnos.error;
          }

          if (
            resultadoPeriodos.error
          ) {
            throw resultadoPeriodos.error;
          }


          const listaProgramacoes =
            resultadoProgramacoes.data ||
            [];

          let listaItens =
            [];


          /* =============================================
             ITENS DAS PROGRAMAÇÕES
          ============================================= */

          if (
            listaProgramacoes.length >
            0
          ) {
            const ids =
              listaProgramacoes.map(
                (
                  item,
                ) =>
                  item.id,
              );


            const {
              data,
              error,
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
                    pedido_item_id,
                    quantidade_programada,
                    inicio_previsto,
                    fim_previsto,
                    minutos_previstos,
                    ciclo_segundos_planejado,
                    cavidades_planejadas,
                    eficiencia_percentual_planejada,
                    setup_minutos_planejado,
                    ordem,
                    prioridade,
                    bloqueado,
                    status,
                    observacao,
                    created_at,
                    updated_at
                  `,
                )
                .in(
                  "programacao_id",
                  ids,
                )
                .order(
                  "inicio_previsto",
                  {
                    ascending:
                      true,
                  },
                );


            if (error) {
              throw error;
            }


            listaItens =
              data ||
              [];
          }


          /* =============================================
             ATUALIZAR ESTADOS
          ============================================= */

          setProgramacoes(
            listaProgramacoes,
          );

          setItens(
            listaItens,
          );

          setInjetoras(
            resultadoInjetoras.data ||
            [],
          );

          setProdutos(
            resultadoProdutos.data ||
            [],
          );

          setTurnos(
            resultadoTurnos.data ||
            [],
          );

          setPeriodosPadrao(
            resultadoPeriodos.data ||
            [],
          );
        } catch (error) {
          console.error(
            "Erro ao carregar programações:",
            error,
          );

          setErro(
            error?.message ||
              "Não foi possível carregar as programações salvas.",
          );
        } finally {
          if (!silencioso) {
            setCarregando(false);
          }
        }
      },
      [],
    );


  useEffect(() => {
    carregarDados(false);
  }, [
    carregarDados,
  ]);


  /* =====================================================
     ALTERAR STATUS
  ===================================================== */

  const alterarStatus =
    useCallback(
      async (
        programacao,
        novoStatus,
      ) => {

        if (
          novoStatus ===
            "em_execucao" &&
          !podeIniciar
        ) {
          setErro(
            "Seu perfil não possui permissão para iniciar uma programação.",
          );

          return;
        }


        if (
          novoStatus ===
            "cancelada" &&
          !podeCancelar
        ) {
          setErro(
            "Seu perfil não possui permissão para cancelar uma programação.",
          );

          return;
        }


        setErro("");
        setMensagem("");


        /* -------------------------------------------------
           INICIAR PRODUÇÃO
        ------------------------------------------------- */

        if (
          novoStatus ===
          "em_execucao"
        ) {
          const confirmou =
            window.confirm(
              `Deseja iniciar esta programação?\n\n` +
              `${programacao.nome}\n\n` +
              `A programação passará para "Em execução".\n\n` +
              `A produção realizada continuará sendo apontada no Omie.`,
            );


          if (!confirmou) {
            return;
          }
        }


        /* -------------------------------------------------
           CANCELAR
        ------------------------------------------------- */

        if (
          novoStatus ===
          "cancelada"
        ) {
          const confirmou =
            window.confirm(
              `Deseja CANCELAR esta programação?\n\n` +
              `${programacao.nome}\n\n` +
              `A quantidade deixará de ser considerada como já programada e poderá voltar para a necessidade de produção.`,
            );


          if (!confirmou) {
            return;
          }
        }


        setAlterandoId(
          programacao.id,
        );

        setAcaoEmAndamento(
          novoStatus,
        );


        try {
          const {
            data,
            error,
          } =
            await supabase.rpc(
              "alterar_status_programacao",
              {
                p_programacao_id:
                  programacao.id,

                p_novo_status:
                  novoStatus,
              },
            );


          if (error) {
            throw error;
          }


          if (
            data !==
            novoStatus
          ) {
            throw new Error(
              "O banco não confirmou a alteração de status esperada.",
            );
          }


          if (
            novoStatus ===
            "em_execucao"
          ) {
            setMensagem(
              `${programacao.nome} foi iniciada com sucesso.`,
            );
          }


          if (
            novoStatus ===
            "cancelada"
          ) {
            setMensagem(
              `${programacao.nome} foi cancelada com sucesso.`,
            );
          }


          await carregarDados(
            true,
          );
        } catch (error) {
          console.error(
            "Erro ao alterar status da programação:",
            error,
          );

          setErro(
            error?.message ||
              "Não foi possível alterar o status da programação.",
          );
        } finally {
          setAlterandoId(
            null,
          );

          setAcaoEmAndamento(
            null,
          );
        }
      },
      [
        carregarDados,
        podeIniciar,
        podeCancelar,
      ],
    );


  /* =====================================================
     MAPA DAS INJETORAS
  ===================================================== */

  const mapaInjetoras =
    useMemo(
      () => {
        const mapa =
          new Map();

        injetoras.forEach(
          (
            item,
          ) => {
            mapa.set(
              item.id,
              item,
            );
          },
        );

        return mapa;
      },
      [
        injetoras,
      ],
    );


  /* =====================================================
     MAPA DOS PRODUTOS
  ===================================================== */

  const mapaProdutos =
    useMemo(
      () => {
        const mapa =
          new Map();

        produtos.forEach(
          (
            item,
          ) => {
            mapa.set(
              item.id,
              item,
            );
          },
        );

        return mapa;
      },
      [
        produtos,
      ],
    );


  /* =====================================================
     ITENS POR PROGRAMAÇÃO
  ===================================================== */

  const itensPorProgramacao =
    useMemo(
      () => {
        const mapa =
          new Map();


        itens.forEach(
          (
            item,
          ) => {
            if (
              !mapa.has(
                item.programacao_id,
              )
            ) {
              mapa.set(
                item.programacao_id,
                [],
              );
            }


            mapa
              .get(
                item.programacao_id,
              )
              .push(
                item,
              );
          },
        );


        return mapa;
      },
      [
        itens,
      ],
    );


  /* =====================================================
     PROGRAMAÇÕES ENRIQUECIDAS
  ===================================================== */

  const programacoesEnriquecidas =
    useMemo(
      () =>
        programacoes.map(
          (
            programacao,
          ) => {
            const blocos =
              itensPorProgramacao.get(
                programacao.id,
              ) ||
              [];


            const quantidade =
              blocos.reduce(
                (
                  total,
                  bloco,
                ) =>
                  total +
                  Number(
                    bloco.quantidade_programada ||
                    0,
                  ),
                0,
              );


            const minutos =
              blocos.reduce(
                (
                  total,
                  bloco,
                ) =>
                  total +
                  Number(
                    bloco.minutos_previstos ||
                    0,
                  ),
                0,
              );


            const maquinas =
              new Set(
                blocos.map(
                  (
                    bloco,
                  ) =>
                    bloco.injetora_id,
                ),
              );


            const produtosUnicos =
              new Set(
                blocos.map(
                  (
                    bloco,
                  ) =>
                    bloco.produto_id,
                ),
              );


            return {
              ...programacao,

              blocos,

              quantidade,

              minutos,

              quantidadeMaquinas:
                maquinas.size,

              quantidadeProdutos:
                produtosUnicos.size,
            };
          },
        ),
      [
        programacoes,
        itensPorProgramacao,
      ],
    );


  /* =====================================================
     RESUMO
  ===================================================== */

  const resumo =
    useMemo(
      () => {
        let aprovadas =
          0;

        let emExecucao =
          0;

        let totalBlocos =
          0;


        programacoesEnriquecidas.forEach(
          (
            item,
          ) => {
            if (
              item.status ===
              "aprovada"
            ) {
              aprovadas += 1;
            }


            if (
              item.status ===
              "em_execucao"
            ) {
              emExecucao += 1;
            }


            totalBlocos +=
              item.blocos.length;
          },
        );


        return {
          total:
            programacoesEnriquecidas.length,

          aprovadas,

          emExecucao,

          totalBlocos,
        };
      },
      [
        programacoesEnriquecidas,
      ],
    );


  /* =====================================================
     ABRIR / FECHAR DETALHES
  ===================================================== */

  function alternarDetalhes(
    id,
  ) {
    setAbertas(
      (
        anterior,
      ) => {
        const novo =
          new Set(
            anterior,
          );


        if (
          novo.has(id)
        ) {
          novo.delete(id);
        } else {
          novo.add(id);
        }


        return novo;
      },
    );
  }


  /* =====================================================
     LOADING
  ===================================================== */

  if (carregando) {
    return (
      <div className="programacoes-salvas-loading">

        <LoaderCircle
          size={28}
          className="programacoes-salvas-spinner"
        />

        <span>
          Carregando programações...
        </span>

      </div>
    );
  }


  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <section className="programacoes-salvas">

      {/* =================================================
          CABEÇALHO
      ================================================= */}

      <div className="programacoes-salvas-header">

        <div>

          <span className="programacoes-salvas-eyebrow">
            Histórico e acompanhamento
          </span>

          <h2>
            Programações salvas
          </h2>

          <p>
            Consulte as programações
            planejadas para as injetoras.
            Pedidos, estoque e produção
            realizada permanecem
            controlados pelo Omie.
            {somenteConsulta
              ? " Seu perfil está em modo somente consulta."
              : ""}
          </p>

        </div>


        <button
          type="button"

          disabled={
            Boolean(
              alterandoId,
            )
          }

          onClick={
            () =>
              carregarDados(
                false,
              )
          }
        >
          <RefreshCw
            size={16}
          />

          Atualizar
        </button>

      </div>


      {/* =================================================
          MENSAGENS
      ================================================= */}

      {erro && (
        <div className="programacoes-salvas-erro">

          <TriangleAlert
            size={17}
          />

          <span>
            {erro}
          </span>

        </div>
      )}


      {mensagem && (
        <div className="programacoes-salvas-sucesso">

          <Save
            size={17}
          />

          <span>
            {mensagem}
          </span>

        </div>
      )}


      {/* =================================================
          RESUMO
      ================================================= */}

      <div className="programacoes-salvas-resumo">

        <div>

          <Save
            size={18}
          />

          <span>
            Total
          </span>

          <strong>
            {resumo.total}
          </strong>

        </div>


        <div>

          <CalendarDays
            size={18}
          />

          <span>
            Aprovadas
          </span>

          <strong>
            {resumo.aprovadas}
          </strong>

        </div>


        <div>

          <Factory
            size={18}
          />

          <span>
            Em execução
          </span>

          <strong>
            {resumo.emExecucao}
          </strong>

        </div>


        <div>

          <Layers3
            size={18}
          />

          <span>
            Blocos gravados
          </span>

          <strong>
            {resumo.totalBlocos}
          </strong>

        </div>

      </div>


      {/* =================================================
          SEM PROGRAMAÇÕES
      ================================================= */}

      {programacoesEnriquecidas.length ===
        0 ? (
        <div className="programacoes-salvas-vazio">

          <Save
            size={38}
          />

          <strong>
            Nenhuma programação salva
          </strong>

          <span>
            As programações aprovadas
            aparecerão aqui.
          </span>

        </div>
      ) : (
        <div className="programacoes-salvas-lista">

          {programacoesEnriquecidas.map(
            (
              programacao,
            ) => {
              const status =
                obterStatus(
                  programacao.status,
                );

              const aberta =
                abertas.has(
                  programacao.id,
                );

              const alterandoEsta =
                alterandoId ===
                programacao.id;


              return (
                <article
                  key={
                    programacao.id
                  }
                  className="programacao-salva-card"
                >

                  {/* =======================================
                      CABEÇALHO
                  ======================================= */}

                  <div className="programacao-salva-topo">

                    <div className="programacao-salva-identificacao">

                      <div className="programacao-salva-icon">

                        <CalendarDays
                          size={20}
                        />

                      </div>


                      <div>

                        <span>
                          Versão{" "}
                          {
                            programacao.versao
                          }
                        </span>

                        <h3>
                          {
                            programacao.nome
                          }
                        </h3>

                        <small>
                          Criada em{" "}
                          {
                            formatarDataHora(
                              programacao.created_at,
                            )
                          }
                        </small>

                      </div>

                    </div>


                    <span
                      className={
                        `programacao-salva-status ${status.classe}`
                      }
                    >
                      {status.titulo}
                    </span>

                  </div>


                  {/* =======================================
                      INDICADORES
                  ======================================= */}

                  <div className="programacao-salva-indicadores">

                    <div>

                      <CalendarDays
                        size={16}
                      />

                      <span>
                        Período
                      </span>

                      <strong>
                        {
                          formatarData(
                            programacao.data_inicio,
                          )
                        }
                        {" → "}
                        {
                          formatarData(
                            programacao.data_fim,
                          )
                        }
                      </strong>

                    </div>


                    <div>

                      <Package
                        size={16}
                      />

                      <span>
                        Quantidade
                      </span>

                      <strong>
                        {
                          formatarNumero(
                            programacao.quantidade,
                          )
                        }
                      </strong>

                    </div>


                    <div>

                      <Factory
                        size={16}
                      />

                      <span>
                        Injetoras
                      </span>

                      <strong>
                        {
                          programacao.quantidadeMaquinas
                        }
                      </strong>

                    </div>


                    <div>

                      <Layers3
                        size={16}
                      />

                      <span>
                        Blocos
                      </span>

                      <strong>
                        {
                          programacao.blocos.length
                        }
                      </strong>

                    </div>


                    <div>

                      <Clock3
                        size={16}
                      />

                      <span>
                        Tempo programado
                      </span>

                      <strong>
                        {
                          formatarMinutos(
                            programacao.minutos,
                          )
                        }
                      </strong>

                    </div>

                  </div>


                  {/* =======================================
                      OBSERVAÇÃO
                  ======================================= */}

                  {programacao.observacao && (
                    <div className="programacao-salva-observacao">

                      <span>
                        Observação:
                      </span>

                      <strong>
                        {
                          programacao.observacao
                        }
                      </strong>

                    </div>
                  )}


                  {/* =======================================
                      APROVADA
                  ======================================= */}

                  {programacao.status ===
                    "aprovada" && (
                    <div className="programacao-salva-acoes">

                      <div>

                        <strong>
                          Programação aprovada
                        </strong>

                        <span>
                          {podeIniciar ||
                          podeCancelar
                            ? "Ações disponíveis conforme seu perfil."
                            : `Perfil ${perfilUsuario}: acesso somente para consulta.`}
                        </span>

                      </div>


                      {(podeIniciar ||
                        podeCancelar) && (
                        <div>

                          {podeIniciar && (
                            <button
                              type="button"

                              className="programacao-acao-iniciar"

                              disabled={
                                Boolean(
                                  alterandoId,
                                )
                              }

                              onClick={
                                () =>
                                  alterarStatus(
                                    programacao,
                                    "em_execucao",
                                  )
                              }
                            >
                              {alterandoEsta &&
                              acaoEmAndamento ===
                                "em_execucao"
                                ? (
                                  <LoaderCircle
                                    size={16}
                                    className="programacoes-salvas-spinner"
                                  />
                                )
                                : (
                                  <Play
                                    size={16}
                                  />
                                )}


                              {alterandoEsta &&
                              acaoEmAndamento ===
                                "em_execucao"
                                ? "Iniciando..."
                                : "Iniciar produção"}
                            </button>
                          )}


                          {podeCancelar && (
                            <button
                              type="button"

                              className="programacao-acao-cancelar"

                              disabled={
                                Boolean(
                                  alterandoId,
                                )
                              }

                              onClick={
                                () =>
                                  alterarStatus(
                                    programacao,
                                    "cancelada",
                                  )
                              }
                            >
                              {alterandoEsta &&
                              acaoEmAndamento ===
                                "cancelada"
                                ? (
                                  <LoaderCircle
                                    size={16}
                                    className="programacoes-salvas-spinner"
                                  />
                                )
                                : (
                                  <Ban
                                    size={16}
                                  />
                                )}


                              {alterandoEsta &&
                              acaoEmAndamento ===
                                "cancelada"
                                ? "Cancelando..."
                                : "Cancelar programação"}
                            </button>
                          )}

                        </div>
                      )}

                    </div>
                  )}


                  {/* =======================================
                      EM EXECUÇÃO
                  ======================================= */}

                  {programacao.status ===
                    "em_execucao" && (
                    <div className="programacao-salva-em-execucao">

                      <Play
                        size={17}
                      />

                      <div>

                        <strong>
                          Programação em execução
                        </strong>

                        <span>
                          A produção realizada,
                          entrada de estoque e
                          movimentações permanecem
                          controladas pelo Omie.
                        </span>

                      </div>

                    </div>
                  )}


                  {/* =======================================
                      CANCELADA
                  ======================================= */}

                  {programacao.status ===
                    "cancelada" && (
                    <div className="programacao-salva-cancelada-aviso">

                      <Ban
                        size={17}
                      />

                      <div>

                        <strong>
                          Programação cancelada
                        </strong>

                        <span>
                          Esses blocos não contam
                          mais como produção
                          programada.
                        </span>

                      </div>

                    </div>
                  )}


                  {/* =======================================
                      DETALHES
                  ======================================= */}

                  <button
                    type="button"

                    className="programacao-salva-detalhes-button"

                    onClick={
                      () =>
                        alternarDetalhes(
                          programacao.id,
                        )
                    }
                  >
                    {aberta
                      ? (
                        <ChevronUp
                          size={17}
                        />
                      )
                      : (
                        <ChevronDown
                          size={17}
                        />
                      )}


                    {aberta
                      ? "Ocultar blocos"
                      : "Ver blocos da programação"}
                  </button>


                  {/* =======================================
                      GANTT
                  ======================================= */}

                  {aberta && (
                    <GanttProgramacao
                      blocos={
                        programacao.blocos
                      }

                      injetoras={
                        injetoras
                      }

                      produtos={
                        produtos
                      }

                      turnos={
                        turnos
                      }

                      periodosPadrao={
                        periodosPadrao
                      }

                      titulo={
                        `Cronograma - ${programacao.nome}`
                      }
                    />
                  )}


                  {/* =======================================
                      BLOCOS
                  ======================================= */}

                  {aberta && (
                    <div className="programacao-salva-blocos">

                      <div className="programacao-salva-blocos-header">

                        <span>
                          Produto
                        </span>

                        <span>
                          Injetora
                        </span>

                        <span>
                          Quantidade
                        </span>

                        <span>
                          Início
                        </span>

                        <span>
                          Término
                        </span>

                        <span>
                          Tempo
                        </span>

                      </div>


                      {programacao.blocos.map(
                        (
                          bloco,
                        ) => {
                          const produto =
                            mapaProdutos.get(
                              bloco.produto_id,
                            );

                          const injetora =
                            mapaInjetoras.get(
                              bloco.injetora_id,
                            );


                          return (
                            <div
                              key={
                                bloco.id
                              }

                              className="programacao-salva-bloco"
                            >

                              <div>

                                <strong>
                                  {
                                    produto?.codigo ||
                                    "Produto"
                                  }
                                </strong>

                                <span>
                                  {
                                    produto?.descricao ||
                                    "-"
                                  }
                                </span>

                              </div>


                              <div>

                                <strong>
                                  {
                                    injetora?.codigo ||
                                    "Injetora"
                                  }
                                </strong>

                                <span>
                                  {
                                    injetora?.nome ||
                                    "-"
                                  }
                                </span>

                              </div>


                              <div>

                                <strong>
                                  {
                                    formatarNumero(
                                      bloco.quantidade_programada,
                                    )
                                  }
                                </strong>

                                <span>
                                  {
                                    produto?.unidade ||
                                    "UN"
                                  }
                                </span>

                              </div>


                              <div>

                                <strong>
                                  {
                                    formatarDataHora(
                                      bloco.inicio_previsto,
                                    )
                                  }
                                </strong>

                              </div>


                              <div>

                                <strong>
                                  {
                                    formatarDataHora(
                                      bloco.fim_previsto,
                                    )
                                  }
                                </strong>

                              </div>


                              <div>

                                <strong>
                                  {
                                    formatarMinutos(
                                      bloco.minutos_previstos,
                                    )
                                  }
                                </strong>

                                <span>
                                  Setup:{" "}
                                  {
                                    formatarMinutos(
                                      bloco.setup_minutos_planejado,
                                    )
                                  }
                                </span>

                              </div>

                            </div>
                          );
                        },
                      )}

                    </div>
                  )}

                </article>
              );
            },
          )}

        </div>
      )}

    </section>
  );
}


export default ProgramacoesSalvas;