import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Factory,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  Save,
} from "lucide-react";

import {
  supabase,
} from "../../lib/supabaseClient";

import "./CalendarioPage.css";


/* =========================================================
   DATA LOCAL DE HOJE
========================================================= */

function obterHojeLocal() {
  const agora =
    new Date();

  const ano =
    agora.getFullYear();

  const mes =
    String(
      agora.getMonth() + 1,
    ).padStart(
      2,
      "0",
    );

  const dia =
    String(
      agora.getDate(),
    ).padStart(
      2,
      "0",
    );

  return `${ano}-${mes}-${dia}`;
}


/* =========================================================
   HORÁRIO PARA MINUTOS
========================================================= */

function horarioParaMinutos(
  horario,
) {
  if (
    !horario ||
    !String(
      horario,
    ).includes(
      ":",
    )
  ) {
    return 0;
  }

  const [
    horas,
    minutos,
  ] =
    String(
      horario,
    )
      .slice(
        0,
        5,
      )
      .split(
        ":",
      )
      .map(
        Number,
      );

  return (
    horas * 60 +
    minutos
  );
}


/* =========================================================
   MINUTOS DE UM PERÍODO
========================================================= */

function calcularMinutosPeriodo(
  periodo,
) {
  const inicio =
    horarioParaMinutos(
      periodo.hora_inicio,
    );

  let fim =
    horarioParaMinutos(
      periodo.hora_fim,
    );

  if (
    periodo.dia_seguinte
  ) {
    fim +=
      24 * 60;
  }

  return Math.max(
    fim - inicio,
    0,
  );
}


/* =========================================================
   FORMATAÇÃO DE DURAÇÃO
========================================================= */

function formatarDuracao(
  minutosTotais,
) {
  const minutosNumericos =
    Math.max(
      Number(
        minutosTotais,
      ) || 0,
      0,
    );

  const horas =
    Math.floor(
      minutosNumericos /
        60,
    );

  const minutos =
    Math.round(
      minutosNumericos %
        60,
    );

  return `${horas}h ${String(
    minutos,
  ).padStart(
    2,
    "0",
  )}min`;
}


/* =========================================================
   FORMATA DATA
========================================================= */

function formatarData(
  data,
) {
  if (
    !data
  ) {
    return "-";
  }

  const [
    ano,
    mes,
    dia,
  ] =
    data
      .split(
        "-",
      )
      .map(
        Number,
      );

  return new Intl.DateTimeFormat(
    "pt-BR",
    {
      weekday:
        "long",

      day:
        "2-digit",

      month:
        "2-digit",

      year:
        "numeric",
    },
  ).format(
    new Date(
      ano,
      mes - 1,
      dia,
    ),
  );
}


/* =========================================================
   PÁGINA
========================================================= */

function CalendarioPage() {
  const [
    dataSelecionada,
    setDataSelecionada,
  ] =
    useState(
      obterHojeLocal(),
    );

  const [
    injetoras,
    setInjetoras,
  ] =
    useState([]);

  const [
    turnos,
    setTurnos,
  ] =
    useState([]);

  const [
    minutosPadrao,
    setMinutosPadrao,
  ] =
    useState({});

  const [
    configuracoes,
    setConfiguracoes,
  ] =
    useState([]);

  const [
    carregando,
    setCarregando,
  ] =
    useState(true);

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
     MONTA CONFIGURAÇÃO PADRÃO
  ===================================================== */

  const montarConfiguracao =
    useCallback(
      (
        injetora,
        turno,
        registroExistente,
        minutosTurno,
      ) => {
        let tipo =
          "padrao";

        if (
          registroExistente
        ) {
          if (
            registroExistente.ativo ===
            false
          ) {
            tipo =
              "indisponivel";
          } else if (
            registroExistente
              .minutos_disponiveis !==
              null &&
            registroExistente
              .minutos_disponiveis !==
              undefined
          ) {
            tipo =
              "personalizado";
          }
        }


        return {
          injetora_id:
            injetora.id,

          injetora_codigo:
            injetora.codigo,

          injetora_nome:
            injetora.nome,

          turno_id:
            turno.id,

          turno_codigo:
            turno.codigo,

          turno_nome:
            turno.nome,

          turno_ordem:
            turno.ordem,

          minutos_padrao:
            minutosTurno,

          tipo,

          minutos_disponiveis:
            tipo ===
            "personalizado"
              ? String(
                  registroExistente
                    ?.minutos_disponiveis ??
                    minutosTurno,
                )
              : String(
                  minutosTurno,
                ),

          observacao:
            registroExistente
              ?.observacao ||
            "",
        };
      },
      [],
    );


  /* =====================================================
     CARREGAR CALENDÁRIO
  ===================================================== */

  const carregarDados =
    useCallback(
      async () => {
        if (
          !dataSelecionada
        ) {
          return;
        }


        setCarregando(
          true,
        );

        setErro(
          "",
        );

        setMensagem(
          "",
        );


        try {
          const [
            resultadoInjetoras,
            resultadoTurnos,
            resultadoPeriodos,
            resultadoCalendario,
          ] =
            await Promise.all([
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

              supabase
                .from(
                  "turnos",
                )
                .select(
                  `
                    id,
                    codigo,
                    nome,
                    ordem,
                    ativo
                  `,
                )
                .eq(
                  "ativo",
                  true,
                )
                .order(
                  "ordem",
                  {
                    ascending:
                      true,
                  },
                ),

              supabase
                .from(
                  "turno_periodos_padrao",
                )
                .select(
                  `
                    id,
                    turno_id,
                    ordem,
                    hora_inicio,
                    hora_fim,
                    dia_seguinte
                  `,
                )
                .order(
                  "ordem",
                  {
                    ascending:
                      true,
                  },
                ),

              supabase
                .from(
                  "calendario_turnos",
                )
                .select(
                  `
                    id,
                    data_operacao,
                    injetora_id,
                    turno_id,
                    ativo,
                    minutos_disponiveis,
                    observacao
                  `,
                )
                .eq(
                  "data_operacao",
                  dataSelecionada,
                ),
            ]);


          if (
            resultadoInjetoras.error
          ) {
            throw resultadoInjetoras.error;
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


          if (
            resultadoCalendario.error
          ) {
            throw resultadoCalendario.error;
          }


          const listaInjetoras =
            resultadoInjetoras.data ||
            [];

          const listaTurnos =
            resultadoTurnos.data ||
            [];

          const listaPeriodos =
            resultadoPeriodos.data ||
            [];

          const calendarioBanco =
            resultadoCalendario.data ||
            [];


          /* ===============================================
             CALCULA MINUTOS PADRÃO DE CADA TURNO
          =============================================== */

          const mapaMinutosPadrao =
            {};


          listaTurnos.forEach(
            (
              turno,
            ) => {
              mapaMinutosPadrao[
                turno.id
              ] =
                listaPeriodos
                  .filter(
                    (
                      periodo,
                    ) =>
                      periodo.turno_id ===
                      turno.id,
                  )
                  .reduce(
                    (
                      total,
                      periodo,
                    ) =>
                      total +
                      calcularMinutosPeriodo(
                        periodo,
                      ),
                    0,
                  );
            },
          );


          /* ===============================================
             LOCALIZA REGISTROS JÁ SALVOS
          =============================================== */

          const mapaCalendario =
            new Map();


          calendarioBanco.forEach(
            (
              registro,
            ) => {
              const chave =
                `${registro.injetora_id}-${registro.turno_id}`;

              mapaCalendario.set(
                chave,
                registro,
              );
            },
          );


          /* ===============================================
             MONTA 11 INJETORAS × TURNOS
          =============================================== */

          const configuracoesMontadas =
            [];


          listaInjetoras.forEach(
            (
              injetora,
            ) => {
              listaTurnos.forEach(
                (
                  turno,
                ) => {
                  const chave =
                    `${injetora.id}-${turno.id}`;

                  const registroExistente =
                    mapaCalendario.get(
                      chave,
                    );

                  configuracoesMontadas.push(
                    montarConfiguracao(
                      injetora,
                      turno,
                      registroExistente,
                      mapaMinutosPadrao[
                        turno.id
                      ] ||
                        0,
                    ),
                  );
                },
              );
            },
          );


          setInjetoras(
            listaInjetoras,
          );

          setTurnos(
            listaTurnos,
          );

          setMinutosPadrao(
            mapaMinutosPadrao,
          );

          setConfiguracoes(
            configuracoesMontadas,
          );
        } catch (
          error
        ) {
          console.error(
            "Erro ao carregar calendário operacional:",
            error,
          );

          setErro(
            "Não foi possível carregar o calendário operacional.",
          );
        } finally {
          setCarregando(
            false,
          );
        }
      },
      [
        dataSelecionada,
        montarConfiguracao,
      ],
    );


  useEffect(() => {
    carregarDados();
  }, [
    carregarDados,
  ]);


  /* =====================================================
     ALTERAR CONFIGURAÇÃO
  ===================================================== */

  const alterarConfiguracao =
    useCallback(
      (
        injetoraId,
        turnoId,
        campo,
        valor,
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
                    injetoraId ||
                  item.turno_id !==
                    turnoId
                ) {
                  return item;
                }


                if (
                  campo ===
                  "tipo"
                ) {
                  if (
                    valor ===
                    "padrao"
                  ) {
                    return {
                      ...item,

                      tipo:
                        valor,

                      minutos_disponiveis:
                        String(
                          item.minutos_padrao,
                        ),
                    };
                  }


                  if (
                    valor ===
                    "indisponivel"
                  ) {
                    return {
                      ...item,

                      tipo:
                        valor,

                      minutos_disponiveis:
                        "0",
                    };
                  }


                  return {
                    ...item,

                    tipo:
                      valor,

                    minutos_disponiveis:
                      String(
                        item.minutos_padrao,
                      ),
                  };
                }


                return {
                  ...item,

                  [campo]:
                    valor,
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
     RESTAURAR TODAS COMO PADRÃO
  ===================================================== */

  const restaurarPadrao =
    useCallback(
      () => {
        setConfiguracoes(
          (
            atuais,
          ) =>
            atuais.map(
              (
                item,
              ) => ({
                ...item,

                tipo:
                  "padrao",

                minutos_disponiveis:
                  String(
                    item.minutos_padrao,
                  ),

                observacao:
                  "",
              }),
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
     MINUTOS EFETIVOS
  ===================================================== */

  const obterMinutosEfetivos =
    useCallback(
      (
        item,
      ) => {
        if (
          item.tipo ===
          "indisponivel"
        ) {
          return 0;
        }


        if (
          item.tipo ===
          "personalizado"
        ) {
          return Math.max(
            Number(
              item.minutos_disponiveis,
            ) || 0,
            0,
          );
        }


        return Math.max(
          Number(
            item.minutos_padrao,
          ) || 0,
          0,
        );
      },
      [],
    );


  /* =====================================================
     INDICADORES
  ===================================================== */

  const resumo =
    useMemo(
      () => {
        let minutosDisponiveis =
          0;

        let indisponiveis =
          0;

        let personalizados =
          0;


        configuracoes.forEach(
          (
            item,
          ) => {
            minutosDisponiveis +=
              obterMinutosEfetivos(
                item,
              );


            if (
              item.tipo ===
              "indisponivel"
            ) {
              indisponiveis +=
                1;
            }


            if (
              item.tipo ===
              "personalizado"
            ) {
              personalizados +=
                1;
            }
          },
        );


        return {
          minutosDisponiveis,
          indisponiveis,
          personalizados,
        };
      },
      [
        configuracoes,
        obterMinutosEfetivos,
      ],
    );


  const minutosDiaPadraoPorInjetora =
    useMemo(
      () =>
        turnos.reduce(
          (
            total,
            turno,
          ) =>
            total +
            (
              minutosPadrao[
                turno.id
              ] ||
              0
            ),
          0,
        ),
      [
        turnos,
        minutosPadrao,
      ],
    );


  /* =====================================================
     VALIDAR
  ===================================================== */

  const validar =
    useCallback(
      () => {
        for (
          const item
          of configuracoes
        ) {
          if (
            item.tipo !==
            "personalizado"
          ) {
            continue;
          }


          const minutos =
            Number(
              item.minutos_disponiveis,
            );


          if (
            !Number.isFinite(
              minutos,
            ) ||
            minutos <
              0
          ) {
            setErro(
              `Informe uma quantidade válida de minutos para ${item.injetora_nome} - ${item.turno_nome}.`,
            );

            return false;
          }


          if (
            minutos >
            1440
          ) {
            setErro(
              `A disponibilidade personalizada de ${item.injetora_nome} - ${item.turno_nome} não pode ultrapassar 1.440 minutos.`,
            );

            return false;
          }
        }


        return true;
      },
      [
        configuracoes,
      ],
    );


  /* =====================================================
     SALVAR
  ===================================================== */

  const salvarCalendario =
    useCallback(
      async () => {
        setErro(
          "",
        );

        setMensagem(
          "",
        );


        if (
          !dataSelecionada
        ) {
          setErro(
            "Selecione uma data.",
          );

          return;
        }


        if (
          !validar()
        ) {
          return;
        }


        setSalvando(
          true,
        );


        try {
          /*
           * Salvamos todas as combinações do dia.
           *
           * PADRÃO:
           * ativo = true
           * minutos_disponiveis = null
           *
           * INDISPONÍVEL:
           * ativo = false
           * minutos_disponiveis = 0
           *
           * PERSONALIZADO:
           * ativo = true
           * minutos_disponiveis = valor informado
           */

          const registros =
            configuracoes.map(
              (
                item,
              ) => ({
                data_operacao:
                  dataSelecionada,

                injetora_id:
                  item.injetora_id,

                turno_id:
                  item.turno_id,

                ativo:
                  item.tipo !==
                  "indisponivel",

                minutos_disponiveis:
                  item.tipo ===
                  "padrao"
                    ? null
                    : item.tipo ===
                        "indisponivel"
                      ? 0
                      : Number(
                          item.minutos_disponiveis,
                        ),

                observacao:
                  item.observacao
                    ?.trim() ||
                  null,
              }),
            );


          const {
            error,
          } =
            await supabase
              .from(
                "calendario_turnos",
              )
              .upsert(
                registros,
                {
                  onConflict:
                    "data_operacao,injetora_id,turno_id",
                },
              );


          if (
            error
          ) {
            throw error;
          }


          setMensagem(
            "Calendário operacional salvo com sucesso.",
          );


          await carregarDados();
        } catch (
          error
        ) {
          console.error(
            "Erro ao salvar calendário operacional:",
            error,
          );

          setErro(
            "Não foi possível salvar o calendário operacional.",
          );
        } finally {
          setSalvando(
            false,
          );
        }
      },
      [
        dataSelecionada,
        configuracoes,
        validar,
        carregarDados,
      ],
    );


  /* =====================================================
     LOADING
  ===================================================== */

  if (
    carregando
  ) {
    return (
      <div className="calendario-loading">

        <LoaderCircle
          size={30}
          className="calendario-spinner"
        />

        <span>
          Carregando calendário...
        </span>

      </div>
    );
  }


  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <div className="calendario-page">

      {/* =================================================
          CABEÇALHO
      ================================================= */}

      <section className="calendario-header">

        <div>

          <span className="calendario-eyebrow">
            Capacidade produtiva
          </span>

          <h1>
            Calendário Operacional
          </h1>

          <p>
            Ajuste a disponibilidade das
            injetoras por data e turno,
            mantendo os horários padrão
            cadastrados como referência.
          </p>

        </div>


        <button
          type="button"
          className="calendario-refresh"
          onClick={
            carregarDados
          }
        >
          <RefreshCw
            size={17}
          />

          Atualizar
        </button>

      </section>


      {/* =================================================
          DATA
      ================================================= */}

      <section className="calendario-data-card">

        <div className="calendario-data-icon">

          <CalendarDays
            size={25}
          />

        </div>


        <div className="calendario-data-content">

          <label
            htmlFor="data-operacao"
          >
            Data de operação
          </label>

          <input
            id="data-operacao"
            type="date"

            value={
              dataSelecionada
            }

            onChange={(
              event,
            ) => {
              setDataSelecionada(
                event.target.value,
              );

              setErro(
                "",
              );

              setMensagem(
                "",
              );
            }}
          />

          <span>
            {
              formatarData(
                dataSelecionada,
              )
            }
          </span>

        </div>


        <button
          type="button"
          className="calendario-reset"
          onClick={
            restaurarPadrao
          }
        >
          <RotateCcw
            size={17}
          />

          Restaurar padrão
        </button>

      </section>


      {/* =================================================
          RESUMO
      ================================================= */}

      <section className="calendario-resumo">

        <div className="calendario-resumo-card">

          <span>
            Injetoras ativas
          </span>

          <strong>
            {
              injetoras.length
            }
          </strong>

          <small>
            Estrutura considerada
          </small>

        </div>


        <div className="calendario-resumo-card">

          <span>
            Jornada padrão / máquina
          </span>

          <strong>
            {
              formatarDuracao(
                minutosDiaPadraoPorInjetora,
              )
            }
          </strong>

          <small>
            Soma dos turnos padrão
          </small>

        </div>


        <div className="calendario-resumo-card">

          <span>
            Capacidade disponível no dia
          </span>

          <strong>
            {
              formatarDuracao(
                resumo.minutosDisponiveis,
              )
            }
          </strong>

          <small>
            Soma das 11 injetoras
          </small>

        </div>


        <div className="calendario-resumo-card">

          <span>
            Turnos indisponíveis
          </span>

          <strong>
            {
              resumo.indisponiveis
            }
          </strong>

          <small>
            Máquina × turno
          </small>

        </div>

      </section>


      {/* =================================================
          ALERTAS
      ================================================= */}

      {erro && (
        <div className="calendario-alert calendario-alert-error">

          <AlertCircle
            size={18}
          />

          <span>
            {erro}
          </span>

        </div>
      )}


      {mensagem && (
        <div className="calendario-alert calendario-alert-success">

          <CheckCircle2
            size={18}
          />

          <span>
            {mensagem}
          </span>

        </div>
      )}


      {/* =================================================
          INJETORAS
      ================================================= */}

      <section className="calendario-machines">

        {injetoras.map(
          (
            injetora,
          ) => {
            const configuracoesMaquina =
              configuracoes
                .filter(
                  (
                    item,
                  ) =>
                    item.injetora_id ===
                    injetora.id,
                )
                .sort(
                  (
                    a,
                    b,
                  ) =>
                    a.turno_ordem -
                    b.turno_ordem,
                );


            const minutosMaquina =
              configuracoesMaquina.reduce(
                (
                  total,
                  item,
                ) =>
                  total +
                  obterMinutosEfetivos(
                    item,
                  ),
                0,
              );


            return (
              <article
                key={
                  injetora.id
                }
                className="calendario-machine-card"
              >

                {/* =========================================
                    CABEÇALHO
                ========================================= */}

                <div className="calendario-machine-header">

                  <div className="calendario-machine-identificacao">

                    <div className="calendario-machine-icon">

                      <Factory
                        size={22}
                      />

                    </div>


                    <div>

                      <span>
                        {
                          injetora.codigo
                        }
                      </span>

                      <h2>
                        {
                          injetora.nome
                        }
                      </h2>

                    </div>

                  </div>


                  <div className="calendario-machine-total">

                    <span>
                      Disponível
                    </span>

                    <strong>
                      {
                        formatarDuracao(
                          minutosMaquina,
                        )
                      }
                    </strong>

                  </div>

                </div>


                {/* =========================================
                    TURNOS DA MÁQUINA
                ========================================= */}

                <div className="calendario-turnos">

                  {configuracoesMaquina.map(
                    (
                      item,
                    ) => {
                      const minutosEfetivos =
                        obterMinutosEfetivos(
                          item,
                        );


                      return (
                        <div
                          key={
                            `${item.injetora_id}-${item.turno_id}`
                          }
                          className={
                            item.tipo ===
                            "indisponivel"
                              ? "calendario-turno indisponivel"
                              : item.tipo ===
                                  "personalizado"
                                ? "calendario-turno personalizado"
                                : "calendario-turno"
                          }
                        >

                          <div className="calendario-turno-header">

                            <div>

                              <Clock3
                                size={17}
                              />

                              <strong>
                                {
                                  item.turno_nome
                                }
                              </strong>

                            </div>


                            <span>
                              {
                                formatarDuracao(
                                  minutosEfetivos,
                                )
                              }
                            </span>

                          </div>


                          {/* ===============================
                              SITUAÇÃO
                          =============================== */}

                          <div className="calendario-field">

                            <label>
                              Disponibilidade
                            </label>

                            <select
                              value={
                                item.tipo
                              }

                              onChange={(
                                event,
                              ) =>
                                alterarConfiguracao(
                                  item.injetora_id,
                                  item.turno_id,
                                  "tipo",
                                  event.target.value,
                                )
                              }
                            >
                              <option value="padrao">
                                Horário padrão
                              </option>

                              <option value="personalizado">
                                Horas reduzidas / personalizadas
                              </option>

                              <option value="indisponivel">
                                Não trabalha
                              </option>

                            </select>

                          </div>


                          {/* ===============================
                              MINUTOS PERSONALIZADOS
                          =============================== */}

                          {item.tipo ===
                            "personalizado" && (
                            <div className="calendario-field">

                              <label>
                                Minutos disponíveis
                              </label>

                              <input
                                type="number"

                                min="0"

                                max="1440"

                                step="1"

                                value={
                                  item.minutos_disponiveis
                                }

                                onChange={(
                                  event,
                                ) =>
                                  alterarConfiguracao(
                                    item.injetora_id,
                                    item.turno_id,
                                    "minutos_disponiveis",
                                    event.target.value,
                                  )
                                }
                              />

                              <small>
                                Padrão deste turno:
                                {" "}
                                {
                                  formatarDuracao(
                                    item.minutos_padrao,
                                  )
                                }
                              </small>

                            </div>
                          )}


                          {/* ===============================
                              OBSERVAÇÃO
                          =============================== */}

                          <div className="calendario-field">

                            <label>
                              Observação
                            </label>

                            <input
                              type="text"

                              placeholder={
                                item.tipo ===
                                "indisponivel"
                                  ? "Ex.: manutenção"
                                  : "Opcional"
                              }

                              value={
                                item.observacao
                              }

                              onChange={(
                                event,
                              ) =>
                                alterarConfiguracao(
                                  item.injetora_id,
                                  item.turno_id,
                                  "observacao",
                                  event.target.value,
                                )
                              }
                            />

                          </div>

                        </div>
                      );
                    },
                  )}

                </div>

              </article>
            );
          },
        )}

      </section>


      {/* =================================================
          SALVAR
      ================================================= */}

      <section className="calendario-footer">

        <div>

          <strong>
            {
              formatarData(
                dataSelecionada,
              )
            }
          </strong>

          <span>
            {
              resumo.indisponiveis
            } turno(s) indisponível(is)
            {" • "}
            {
              resumo.personalizados
            } personalizado(s)
          </span>

        </div>


        <button
          type="button"
          className="calendario-save"

          disabled={
            salvando
          }

          onClick={
            salvarCalendario
          }
        >
          {salvando
            ? (
              <LoaderCircle
                size={18}
                className="calendario-spinner"
              />
            )
            : (
              <Save
                size={18}
              />
            )}


          {salvando
            ? "Salvando..."
            : "Salvar calendário"}
        </button>

      </section>

    </div>
  );
}


export default CalendarioPage;