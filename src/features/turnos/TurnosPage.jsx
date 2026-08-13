import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  AlertCircle,
  CheckCircle2,
  Clock,
  LoaderCircle,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";

import {
  supabase,
} from "../../lib/supabaseClient";

import "./TurnosPage.css";


/* =========================================================
   HORÁRIOS PADRÃO DA OPERAÇÃO
========================================================= */

const PERIODOS_PADRAO = {
  TURNO_I: [
    {
      ordem: 1,
      hora_inicio: "05:00",
      hora_fim: "11:00",
      dia_seguinte: false,
    },
    {
      ordem: 2,
      hora_inicio: "12:00",
      hora_fim: "14:48",
      dia_seguinte: false,
    },
  ],

  TURNO_II: [
    {
      ordem: 1,
      hora_inicio: "14:30",
      hora_fim: "19:00",
      dia_seguinte: false,
    },
    {
      ordem: 2,
      hora_inicio: "20:00",
      hora_fim: "23:55",
      dia_seguinte: false,
    },
  ],

  TURNO_III: [
    {
      ordem: 1,
      hora_inicio: "23:45",
      hora_fim: "05:10",
      dia_seguinte: true,
    },
  ],
};


/* =========================================================
   CONVERTE HH:MM PARA MINUTOS
========================================================= */

function horarioParaMinutos(
  horario,
) {
  if (
    !horario ||
    !horario.includes(":")
  ) {
    return 0;
  }

  const [
    horas,
    minutos,
  ] =
    horario
      .split(":")
      .map(
        Number,
      );

  return (
    horas * 60 +
    minutos
  );
}


/* =========================================================
   CALCULA DURAÇÃO DE UM PERÍODO
========================================================= */

function calcularMinutosPeriodo(
  periodo,
) {
  if (
    !periodo.hora_inicio ||
    !periodo.hora_fim
  ) {
    return 0;
  }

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
    fim += 24 * 60;
  }

  return Math.max(
    fim - inicio,
    0,
  );
}


/* =========================================================
   FORMATA MINUTOS
========================================================= */

function formatarDuracao(
  minutosTotais,
) {
  const horas =
    Math.floor(
      minutosTotais / 60,
    );

  const minutos =
    minutosTotais % 60;

  return `${horas}h ${String(
    minutos,
  ).padStart(
    2,
    "0",
  )}min`;
}


/* =========================================================
   NORMALIZA HORÁRIO DO SUPABASE
========================================================= */

function normalizarHorario(
  valor,
) {
  if (
    !valor
  ) {
    return "";
  }

  return String(
    valor,
  ).slice(
    0,
    5,
  );
}


/* =========================================================
   PÁGINA
========================================================= */

function TurnosPage() {
  const [
    turnos,
    setTurnos,
  ] =
    useState([]);

  const [
    periodos,
    setPeriodos,
  ] =
    useState({});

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
     CARREGAR TURNOS E PERÍODOS
  ===================================================== */

  const carregarDados =
    useCallback(
      async () => {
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
          const {
            data:
              dadosTurnos,
            error:
              erroTurnos,
          } =
            await supabase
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
              );

          if (
            erroTurnos
          ) {
            throw erroTurnos;
          }


          const {
            data:
              dadosPeriodos,
            error:
              erroPeriodos,
          } =
            await supabase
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
              );

          if (
            erroPeriodos
          ) {
            throw erroPeriodos;
          }


          const turnosCarregados =
            dadosTurnos ||
            [];

          const periodosBanco =
            dadosPeriodos ||
            [];

          const periodosPorTurno =
            {};


          turnosCarregados.forEach(
            (
              turno,
            ) => {
              const existentes =
                periodosBanco
                  .filter(
                    (
                      periodo,
                    ) =>
                      periodo.turno_id ===
                      turno.id,
                  )
                  .map(
                    (
                      periodo,
                    ) => ({
                      id:
                        periodo.id,

                      ordem:
                        periodo.ordem,

                      hora_inicio:
                        normalizarHorario(
                          periodo.hora_inicio,
                        ),

                      hora_fim:
                        normalizarHorario(
                          periodo.hora_fim,
                        ),

                      dia_seguinte:
                        Boolean(
                          periodo.dia_seguinte,
                        ),
                    }),
                  );


              if (
                existentes.length >
                0
              ) {
                periodosPorTurno[
                  turno.id
                ] =
                  existentes;

                return;
              }


              const padrao =
                PERIODOS_PADRAO[
                  turno.codigo
                ] ||
                [
                  {
                    ordem: 1,
                    hora_inicio:
                      "08:00",
                    hora_fim:
                      "17:00",
                    dia_seguinte:
                      false,
                  },
                ];


              periodosPorTurno[
                turno.id
              ] =
                padrao.map(
                  (
                    periodo,
                  ) => ({
                    ...periodo,
                  }),
                );
            },
          );


          setTurnos(
            turnosCarregados,
          );

          setPeriodos(
            periodosPorTurno,
          );
        } catch (
          error
        ) {
          console.error(
            "Erro ao carregar turnos:",
            error,
          );

          setErro(
            "Não foi possível carregar os turnos.",
          );
        } finally {
          setCarregando(
            false,
          );
        }
      },
      [],
    );


  useEffect(() => {
    carregarDados();
  }, [
    carregarDados,
  ]);


  /* =====================================================
     ALTERAR CAMPO DO PERÍODO
  ===================================================== */

  const alterarPeriodo =
    useCallback(
      (
        turnoId,
        indice,
        campo,
        valor,
      ) => {
        setPeriodos(
          (
            atuais,
          ) => {
            const lista =
              [
                ...(
                  atuais[
                    turnoId
                  ] ||
                  []
                ),
              ];


            lista[
              indice
            ] = {
              ...lista[
                indice
              ],

              [campo]:
                valor,
            };


            return {
              ...atuais,

              [turnoId]:
                lista,
            };
          },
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
     ADICIONAR PERÍODO
  ===================================================== */

  const adicionarPeriodo =
    useCallback(
      (
        turnoId,
      ) => {
        setPeriodos(
          (
            atuais,
          ) => {
            const lista =
              atuais[
                turnoId
              ] ||
              [];


            return {
              ...atuais,

              [turnoId]:
                [
                  ...lista,

                  {
                    ordem:
                      lista.length +
                      1,

                    hora_inicio:
                      "",

                    hora_fim:
                      "",

                    dia_seguinte:
                      false,
                  },
                ],
            };
          },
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
     REMOVER PERÍODO
  ===================================================== */

  const removerPeriodo =
    useCallback(
      (
        turnoId,
        indice,
      ) => {
        setPeriodos(
          (
            atuais,
          ) => {
            const novaLista =
              (
                atuais[
                  turnoId
                ] ||
                []
              )
                .filter(
                  (
                    _,
                    indiceAtual,
                  ) =>
                    indiceAtual !==
                    indice,
                )
                .map(
                  (
                    periodo,
                    novaOrdem,
                  ) => ({
                    ...periodo,

                    ordem:
                      novaOrdem +
                      1,
                  }),
                );


            return {
              ...atuais,

              [turnoId]:
                novaLista,
            };
          },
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
     TOTAL DE MINUTOS POR TURNO
  ===================================================== */

  const minutosPorTurno =
    useMemo(
      () => {
        const totais =
          {};


        turnos.forEach(
          (
            turno,
          ) => {
            totais[
              turno.id
            ] =
              (
                periodos[
                  turno.id
                ] ||
                []
              ).reduce(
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


        return totais;
      },
      [
        turnos,
        periodos,
      ],
    );


  /* =====================================================
     TOTAL DIÁRIO PADRÃO
  ===================================================== */

  const minutosTotaisDia =
    useMemo(
      () =>
        turnos.reduce(
          (
            total,
            turno,
          ) =>
            total +
            (
              minutosPorTurno[
                turno.id
              ] ||
              0
            ),
          0,
        ),
      [
        turnos,
        minutosPorTurno,
      ],
    );


  /* =====================================================
     VALIDAR
  ===================================================== */

  const validar =
    useCallback(
      () => {
        for (
          const turno
          of turnos
        ) {
          const lista =
            periodos[
              turno.id
            ] ||
            [];


          if (
            lista.length ===
            0
          ) {
            setErro(
              `${turno.nome} precisa ter pelo menos um período.`,
            );

            return false;
          }


          for (
            let indice = 0;
            indice <
            lista.length;
            indice += 1
          ) {
            const periodo =
              lista[
                indice
              ];


            if (
              !periodo.hora_inicio ||
              !periodo.hora_fim
            ) {
              setErro(
                `Preencha o início e o fim do período ${indice + 1} de ${turno.nome}.`,
              );

              return false;
            }


            const inicio =
              horarioParaMinutos(
                periodo.hora_inicio,
              );

            const fim =
              horarioParaMinutos(
                periodo.hora_fim,
              );


            if (
              !periodo.dia_seguinte &&
              fim <= inicio
            ) {
              setErro(
                `${turno.nome}: o horário final precisa ser maior que o horário inicial ou o período deve ser marcado como "dia seguinte".`,
              );

              return false;
            }


            if (
              periodo.dia_seguinte &&
              calcularMinutosPeriodo(
                periodo,
              ) <=
                0
            ) {
              setErro(
                `${turno.nome}: período inválido.`,
              );

              return false;
            }
          }
        }


        return true;
      },
      [
        turnos,
        periodos,
      ],
    );


  /* =====================================================
     SALVAR
  ===================================================== */

  const salvarTurnos =
    useCallback(
      async () => {
        setErro(
          "",
        );

        setMensagem(
          "",
        );


        if (
          !validar()
        ) {
          return;
        }


        setSalvando(
          true,
        );


        try {
          const idsTurnos =
            turnos.map(
              (
                turno,
              ) =>
                turno.id,
            );


          if (
            idsTurnos.length >
            0
          ) {
            const {
              error:
                erroExcluir,
            } =
              await supabase
                .from(
                  "turno_periodos_padrao",
                )
                .delete()
                .in(
                  "turno_id",
                  idsTurnos,
                );


            if (
              erroExcluir
            ) {
              throw erroExcluir;
            }
          }


          const registros =
            [];


          turnos.forEach(
            (
              turno,
            ) => {
              const lista =
                periodos[
                  turno.id
                ] ||
                [];


              lista.forEach(
                (
                  periodo,
                  indice,
                ) => {
                  registros.push({
                    turno_id:
                      turno.id,

                    ordem:
                      indice +
                      1,

                    hora_inicio:
                      periodo.hora_inicio,

                    hora_fim:
                      periodo.hora_fim,

                    dia_seguinte:
                      Boolean(
                        periodo.dia_seguinte,
                      ),
                  });
                },
              );
            },
          );


          if (
            registros.length >
            0
          ) {
            const {
              error:
                erroInserir,
            } =
              await supabase
                .from(
                  "turno_periodos_padrao",
                )
                .insert(
                  registros,
                );


            if (
              erroInserir
            ) {
              throw erroInserir;
            }
          }


          setMensagem(
            "Horários dos turnos salvos com sucesso.",
          );


          await carregarDados();
        } catch (
          error
        ) {
          console.error(
            "Erro ao salvar turnos:",
            error,
          );

          setErro(
            "Não foi possível salvar os horários dos turnos.",
          );
        } finally {
          setSalvando(
            false,
          );
        }
      },
      [
        turnos,
        periodos,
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
      <div className="turnos-loading">

        <LoaderCircle
          size={30}
          className="turnos-spinner"
        />

        <span>
          Carregando turnos...
        </span>

      </div>
    );
  }


  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <div className="turnos-page">

      {/* =================================================
          CABEÇALHO
      ================================================= */}

      <section className="turnos-header">

        <div>

          <span className="turnos-eyebrow">
            Calendário operacional
          </span>

          <h1>
            Turnos e Horários
          </h1>

          <p>
            Defina os horários padrão
            utilizados para calcular a
            capacidade disponível das
            11 injetoras.
          </p>

        </div>


        <button
          type="button"
          className="turnos-refresh"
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
          RESUMO
      ================================================= */}

      <section className="turnos-resumo">

        <div className="turnos-resumo-card">

          <span>
            Turnos ativos
          </span>

          <strong>
            {
              turnos.length
            }
          </strong>

          <small>
            Configuração padrão
          </small>

        </div>


        <div className="turnos-resumo-card">

          <span>
            Jornada diária padrão
          </span>

          <strong>
            {
              formatarDuracao(
                minutosTotaisDia,
              )
            }
          </strong>

          <small>
            Soma dos três turnos
          </small>

        </div>


        <div className="turnos-resumo-card">

          <span>
            Injetoras
          </span>

          <strong>
            11
          </strong>

          <small>
            Usarão este calendário base
          </small>

        </div>

      </section>


      {/* =================================================
          ALERTAS
      ================================================= */}

      {erro && (
        <div className="turnos-alert turnos-alert-error">

          <AlertCircle
            size={18}
          />

          <span>
            {erro}
          </span>

        </div>
      )}


      {mensagem && (
        <div className="turnos-alert turnos-alert-success">

          <CheckCircle2
            size={18}
          />

          <span>
            {mensagem}
          </span>

        </div>
      )}


      {/* =================================================
          TURNOS
      ================================================= */}

      <section className="turnos-grid">

        {turnos.map(
          (
            turno,
          ) => {
            const lista =
              periodos[
                turno.id
              ] ||
              [];


            return (
              <article
                key={
                  turno.id
                }
                className="turno-card"
              >

                {/* =========================================
                    CABEÇALHO DO TURNO
                ========================================= */}

                <div className="turno-card-header">

                  <div className="turno-identificacao">

                    <div className="turno-icon">
                      <Clock
                        size={22}
                      />
                    </div>


                    <div>

                      <span>
                        {
                          turno.codigo
                        }
                      </span>

                      <h2>
                        {
                          turno.nome
                        }
                      </h2>

                    </div>

                  </div>


                  <div className="turno-total">

                    <span>
                      Jornada
                    </span>

                    <strong>
                      {
                        formatarDuracao(
                          minutosPorTurno[
                            turno.id
                          ] ||
                          0,
                        )
                      }
                    </strong>

                  </div>

                </div>


                {/* =========================================
                    PERÍODOS
                ========================================= */}

                <div className="turno-periodos">

                  {lista.map(
                    (
                      periodo,
                      indice,
                    ) => (
                      <div
                        key={
                          `${turno.id}-${indice}`
                        }
                        className="turno-periodo"
                      >

                        <div className="turno-periodo-top">

                          <strong>
                            Período {
                              indice +
                              1
                            }
                          </strong>


                          {lista.length >
                            1 && (
                            <button
                              type="button"
                              className="turno-remove"
                              title="Remover período"
                              onClick={
                                () =>
                                  removerPeriodo(
                                    turno.id,
                                    indice,
                                  )
                              }
                            >
                              <Trash2
                                size={16}
                              />
                            </button>
                          )}

                        </div>


                        <div className="turno-periodo-grid">

                          <div className="turno-field">

                            <label>
                              Início
                            </label>

                            <input
                              type="time"

                              value={
                                periodo.hora_inicio
                              }

                              onChange={(
                                event,
                              ) =>
                                alterarPeriodo(
                                  turno.id,
                                  indice,
                                  "hora_inicio",
                                  event.target.value,
                                )
                              }
                            />

                          </div>


                          <div className="turno-field">

                            <label>
                              Fim
                            </label>

                            <input
                              type="time"

                              value={
                                periodo.hora_fim
                              }

                              onChange={(
                                event,
                              ) =>
                                alterarPeriodo(
                                  turno.id,
                                  indice,
                                  "hora_fim",
                                  event.target.value,
                                )
                              }
                            />

                          </div>

                        </div>


                        <label className="turno-dia-seguinte">

                          <input
                            type="checkbox"

                            checked={
                              periodo.dia_seguinte
                            }

                            onChange={(
                              event,
                            ) =>
                              alterarPeriodo(
                                turno.id,
                                indice,
                                "dia_seguinte",
                                event.target.checked,
                              )
                            }
                          />

                          <span>
                            Horário termina no
                            dia seguinte
                          </span>

                        </label>


                        <div className="turno-periodo-duracao">

                          <span>
                            Duração do período
                          </span>

                          <strong>
                            {
                              formatarDuracao(
                                calcularMinutosPeriodo(
                                  periodo,
                                ),
                              )
                            }
                          </strong>

                        </div>

                      </div>
                    ),
                  )}

                </div>


                {/* =========================================
                    ADICIONAR PERÍODO
                ========================================= */}

                <button
                  type="button"
                  className="turno-add"
                  onClick={
                    () =>
                      adicionarPeriodo(
                        turno.id,
                      )
                  }
                >
                  <Plus
                    size={17}
                  />

                  Adicionar período
                </button>

              </article>
            );
          },
        )}

      </section>


      {/* =================================================
          SALVAR
      ================================================= */}

      <section className="turnos-footer">

        <div>

          <strong>
            Jornada padrão:
            {" "}
            {
              formatarDuracao(
                minutosTotaisDia,
              )
            }
          </strong>

          <span>
            Estes horários serão usados
            como base. Depois criaremos
            exceções por data, turno e
            injetora.
          </span>

        </div>


        <button
          type="button"
          className="turnos-save"
          disabled={
            salvando
          }
          onClick={
            salvarTurnos
          }
        >
          {salvando
            ? (
              <LoaderCircle
                size={18}
                className="turnos-spinner"
              />
            )
            : (
              <Save
                size={18}
              />
            )}


          {salvando
            ? "Salvando..."
            : "Salvar horários"}
        </button>

      </section>

    </div>
  );
}


export default TurnosPage;