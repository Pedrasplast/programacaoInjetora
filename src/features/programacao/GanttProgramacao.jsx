import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  CalendarDays,
  Factory,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  ScanLine,
} from "lucide-react";

import "./GanttProgramacao.css";


/* =========================================================
   CONFIGURAÇÃO VISUAL
========================================================= */

const LARGURA_MAQUINA =
  125;

const LARGURA_DIA_INICIAL =
  170;

const LARGURA_DIA_MINIMA =
  90;

const LARGURA_DIA_MAXIMA =
  320;

const PASSO_ZOOM =
  20;


/* =========================================================
   DATA VÁLIDA
========================================================= */

function dataValida(
  valor,
) {
  if (!valor) {
    return null;
  }

  const data =
    new Date(valor);

  if (
    Number.isNaN(
      data.getTime(),
    )
  ) {
    return null;
  }

  return data;
}


/* =========================================================
   FORMATAR DIA
========================================================= */

function formatarDia(
  valor,
) {
  const data =
    dataValida(valor);

  if (!data) {
    return "-";
  }

  return new Intl.DateTimeFormat(
    "pt-BR",
    {
      day: "2-digit",
      month: "2-digit",
    },
  ).format(data);
}


/* =========================================================
   FORMATAR DATA E HORA
========================================================= */

function formatarDataHora(
  valor,
) {
  const data =
    dataValida(valor);

  if (!data) {
    return "-";
  }

  return new Intl.DateTimeFormat(
    "pt-BR",
    {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    },
  ).format(data);
}


/* =========================================================
   FORMATAR NÚMERO
========================================================= */

function formatarNumero(
  valor,
) {
  return Number(
    valor || 0,
  ).toLocaleString(
    "pt-BR",
    {
      maximumFractionDigits: 0,
    },
  );
}


/* =========================================================
   NORMALIZAR HORA
========================================================= */

function normalizarHora(
  valor,
) {
  if (
    valor === null ||
    valor === undefined ||
    valor === ""
  ) {
    return null;
  }

  const texto =
    String(valor);

  const partes =
    texto.split(":");

  if (
    partes.length <
    2
  ) {
    return null;
  }

  const hora =
    Number(partes[0]);

  const minuto =
    Number(partes[1]);

  const segundo =
    Number(
      partes[2] ||
      0,
    );

  if (
    !Number.isFinite(hora) ||
    !Number.isFinite(minuto) ||
    !Number.isFinite(segundo)
  ) {
    return null;
  }

  return {
    hora,
    minuto,
    segundo,
  };
}


/* =========================================================
   CRIAR DATA COM HORÁRIO
========================================================= */

function criarDataHorario(
  dia,
  horaTexto,
) {
  const hora =
    normalizarHora(
      horaTexto,
    );

  if (!hora) {
    return null;
  }

  const data =
    new Date(dia);

  data.setHours(
    hora.hora,
    hora.minuto,
    hora.segundo,
    0,
  );

  return data;
}


/* =========================================================
   INÍCIO DO DIA
========================================================= */

function inicioDoDia(
  valor,
) {
  const data =
    dataValida(valor);

  if (!data) {
    return null;
  }

  const resultado =
    new Date(data);

  resultado.setHours(
    0,
    0,
    0,
    0,
  );

  return resultado;
}


/* =========================================================
   SOMAR DIAS
========================================================= */

function somarDias(
  valor,
  quantidade,
) {
  const data =
    inicioDoDia(valor);

  if (!data) {
    return null;
  }

  data.setDate(
    data.getDate() +
    quantidade,
  );

  return data;
}


/* =========================================================
   PRÓXIMO DIA
========================================================= */

function proximoDia(
  valor,
) {
  return somarDias(
    valor,
    1,
  );
}


/* =========================================================
   NORMALIZAR BLOCO
========================================================= */

function normalizarBloco(
  bloco,
) {
  return {
    ...bloco,

    inicio:
      bloco.inicio_previsto ||
      bloco.inicio ||
      bloco.data_inicio ||
      null,

    fim:
      bloco.fim_previsto ||
      bloco.fim ||
      bloco.data_fim ||
      null,

    injetoraId:
      bloco.injetora_id ||
      bloco.injetoraId ||
      null,

    produtoId:
      bloco.produto_id ||
      bloco.produtoId ||
      null,

    quantidade:
      Number(
        bloco.quantidade_programada ??
        bloco.quantidade ??
        0,
      ),

    setupMinutos:
      Number(
        bloco.setup_minutos_planejado ??
        bloco.setup_minutos ??
        bloco.setup ??
        0,
      ),
  };
}


/* =========================================================
   NORMALIZAR PERÍODO DE TURNO
========================================================= */

function normalizarPeriodoTurno(
  periodo,
) {
  const inicio =
    periodo.hora_inicio ||
    periodo.inicio ||
    periodo.inicio_periodo ||
    periodo.horario_inicio ||
    periodo.start_time ||
    null;


  const fim =
    periodo.hora_fim ||
    periodo.fim ||
    periodo.fim_periodo ||
    periodo.horario_fim ||
    periodo.end_time ||
    null;


  return {
    ...periodo,

    turnoId:
      periodo.turno_id ||
      periodo.turnoId ||
      null,

    inicio,

    fim,
  };
}


/* =========================================================
   MESCLAR INTERVALOS
========================================================= */

function mesclarFaixas(
  faixas,
) {
  if (
    !Array.isArray(faixas) ||
    faixas.length === 0
  ) {
    return [];
  }


  const ordenadas =
    [...faixas].sort(
      (
        a,
        b,
      ) =>
        a.inicio.getTime() -
        b.inicio.getTime(),
    );


  const resultado =
    [];


  ordenadas.forEach(
    (
      faixa,
    ) => {
      if (
        resultado.length ===
        0
      ) {
        resultado.push({
          ...faixa,

          turnos:
            new Set(
              faixa.turnos ||
              [],
            ),
        });

        return;
      }


      const ultima =
        resultado[
          resultado.length -
          1
        ];


      if (
        faixa.inicio.getTime() <=
        ultima.fim.getTime()
      ) {
        if (
          faixa.fim.getTime() >
          ultima.fim.getTime()
        ) {
          ultima.fim =
            new Date(
              faixa.fim,
            );
        }


        (
          faixa.turnos ||
          []
        ).forEach(
          (
            turno,
          ) => {
            if (turno) {
              ultima.turnos.add(
                turno,
              );
            }
          },
        );


        return;
      }


      resultado.push({
        ...faixa,

        turnos:
          new Set(
            faixa.turnos ||
            [],
          ),
      });
    },
  );


  return resultado.map(
    (
      faixa,
    ) => ({
      ...faixa,

      turnos:
        Array.from(
          faixa.turnos,
        ),
    }),
  );
}


/* =========================================================
   COMPONENTE
========================================================= */

function GanttProgramacao({
  blocos = [],
  injetoras = [],
  produtos = [],
  turnos = [],
  periodosPadrao = [],
  titulo = "Cronograma das injetoras",
}) {
  const scrollRef =
    useRef(
      null,
    );


  const [
    larguraDia,
    setLarguraDia,
  ] =
    useState(
      LARGURA_DIA_INICIAL,
    );


  const [
    telaCheia,
    setTelaCheia,
  ] =
    useState(
      false,
    );


  /* =====================================================
     TELA CHEIA / ESC
  ===================================================== */

  useEffect(
    () => {
      if (
        !telaCheia
      ) {
        return undefined;
      }


      const overflowAnterior =
        document.body.style.overflow;


      document.body.style.overflow =
        "hidden";


      function aoPressionarTecla(
        event,
      ) {
        if (
          event.key ===
          "Escape"
        ) {
          setTelaCheia(
            false,
          );
        }
      }


      window.addEventListener(
        "keydown",
        aoPressionarTecla,
      );


      return () => {
        document.body.style.overflow =
          overflowAnterior;


        window.removeEventListener(
          "keydown",
          aoPressionarTecla,
        );
      };
    },
    [
      telaCheia,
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
     MAPA DOS TURNOS
  ===================================================== */

  const mapaTurnos =
    useMemo(
      () => {
        const mapa =
          new Map();


        turnos.forEach(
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
        turnos,
      ],
    );


  /* =====================================================
     NORMALIZAR BLOCOS
  ===================================================== */

  const blocosNormalizados =
    useMemo(
      () =>
        blocos
          .map(
            normalizarBloco,
          )
          .filter(
            (
              bloco,
            ) =>
              bloco.inicio &&
              bloco.fim &&
              bloco.injetoraId,
          ),
      [
        blocos,
      ],
    );


  /* =====================================================
     NORMALIZAR PERÍODOS PADRÃO
  ===================================================== */

  const periodosNormalizados =
    useMemo(
      () =>
        periodosPadrao
          .map(
            normalizarPeriodoTurno,
          )
          .filter(
            (
              periodo,
            ) =>
              periodo.inicio &&
              periodo.fim,
          ),
      [
        periodosPadrao,
      ],
    );


  /* =====================================================
     PERÍODO TOTAL DO GANTT
  ===================================================== */

  const periodo =
    useMemo(
      () => {
        if (
          blocosNormalizados.length ===
          0
        ) {
          return null;
        }


        const datasInicio =
          blocosNormalizados
            .map(
              (
                bloco,
              ) =>
                dataValida(
                  bloco.inicio,
                ),
            )
            .filter(Boolean);


        const datasFim =
          blocosNormalizados
            .map(
              (
                bloco,
              ) =>
                dataValida(
                  bloco.fim,
                ),
            )
            .filter(Boolean);


        if (
          datasInicio.length ===
            0 ||
          datasFim.length ===
            0
        ) {
          return null;
        }


        const menorInicio =
          new Date(
            Math.min(
              ...datasInicio.map(
                (
                  data,
                ) =>
                  data.getTime(),
              ),
            ),
          );


        const maiorFim =
          new Date(
            Math.max(
              ...datasFim.map(
                (
                  data,
                ) =>
                  data.getTime(),
              ),
            ),
          );


        const inicio =
          inicioDoDia(
            menorInicio,
          );


        const fim =
          proximoDia(
            maiorFim,
          );


        return {
          inicio:
            inicio.getTime(),

          fim:
            fim.getTime(),

          duracao:
            fim.getTime() -
            inicio.getTime(),
        };
      },
      [
        blocosNormalizados,
      ],
    );


  /* =====================================================
     DIAS
  ===================================================== */

  const dias =
    useMemo(
      () => {
        if (!periodo) {
          return [];
        }


        const lista =
          [];

        const cursor =
          new Date(
            periodo.inicio,
          );


        while (
          cursor.getTime() <
          periodo.fim
        ) {
          lista.push(
            new Date(cursor),
          );

          cursor.setDate(
            cursor.getDate() +
            1,
          );
        }


        return lista;
      },
      [
        periodo,
      ],
    );


  /* =====================================================
     LARGURA REAL DO GANTT
  ===================================================== */

  const larguraLinhaTempo =
    useMemo(
      () =>
        Math.max(
          dias.length *
            larguraDia,
          720,
        ),
      [
        dias.length,
        larguraDia,
      ],
    );


  const larguraTotal =
    LARGURA_MAQUINA +
    larguraLinhaTempo;


  /* =====================================================
     MARCAÇÕES HORÁRIAS
  ===================================================== */

  const marcacoesHoras =
    useMemo(
      () => {
        if (!periodo) {
          return [];
        }


        const horas =
          [
            0,
            6,
            12,
            18,
          ];


        const lista =
          [];


        dias.forEach(
          (
            dia,
          ) => {
            horas.forEach(
              (
                hora,
              ) => {
                const momento =
                  new Date(dia);


                momento.setHours(
                  hora,
                  0,
                  0,
                  0,
                );


                const percentual =
                  (
                    (
                      momento.getTime() -
                      periodo.inicio
                    ) /
                    periodo.duracao
                  ) *
                  100;


                lista.push({
                  id:
                    `${dia.toISOString()}-${hora}`,

                  hora,

                  percentual,
                });
              },
            );
          },
        );


        return lista;
      },
      [
        dias,
        periodo,
      ],
    );


  /* =====================================================
     FAIXAS BRUTAS DE DISPONIBILIDADE
  ===================================================== */

  const faixasBrutas =
    useMemo(
      () => {
        if (
          !periodo ||
          periodosNormalizados.length ===
            0
        ) {
          return [];
        }


        const lista =
          [];


        const primeiroDia =
          inicioDoDia(
            periodo.inicio,
          );


        const ultimoDia =
          inicioDoDia(
            periodo.fim -
            1,
          );


        const cursor =
          somarDias(
            primeiroDia,
            -1,
          );


        const limite =
          somarDias(
            ultimoDia,
            1,
          );


        while (
          cursor.getTime() <=
          limite.getTime()
        ) {
          periodosNormalizados.forEach(
            (
              periodoTurno,
            ) => {
              const inicio =
                criarDataHorario(
                  cursor,
                  periodoTurno.inicio,
                );


              let fim =
                criarDataHorario(
                  cursor,
                  periodoTurno.fim,
                );


              if (
                !inicio ||
                !fim
              ) {
                return;
              }


              if (
                fim.getTime() <=
                inicio.getTime()
              ) {
                fim =
                  new Date(fim);

                fim.setDate(
                  fim.getDate() +
                  1,
                );
              }


              const turno =
                mapaTurnos.get(
                  periodoTurno.turnoId,
                );


              lista.push({
                inicio,
                fim,

                turnos: [
                  turno?.codigo ||
                  turno?.nome ||
                  "",
                ],
              });
            },
          );


          cursor.setDate(
            cursor.getDate() +
            1,
          );
        }


        return lista;
      },
      [
        mapaTurnos,
        periodo,
        periodosNormalizados,
      ],
    );


  /* =====================================================
     DISPONIBILIDADE EFETIVA
  ===================================================== */

  const faixasDisponibilidade =
    useMemo(
      () => {
        if (
          !periodo
        ) {
          return [];
        }


        const mescladas =
          mesclarFaixas(
            faixasBrutas,
          );


        return mescladas
          .map(
            (
              faixa,
              indice,
            ) => {
              const inicioLimitado =
                Math.max(
                  faixa.inicio.getTime(),
                  periodo.inicio,
                );


              const fimLimitado =
                Math.min(
                  faixa.fim.getTime(),
                  periodo.fim,
                );


              if (
                fimLimitado <=
                inicioLimitado
              ) {
                return null;
              }


              const left =
                (
                  (
                    inicioLimitado -
                    periodo.inicio
                  ) /
                  periodo.duracao
                ) *
                100;


              const width =
                (
                  (
                    fimLimitado -
                    inicioLimitado
                  ) /
                  periodo.duracao
                ) *
                100;


              return {
                id:
                  `faixa-${indice}-${inicioLimitado}`,

                inicio:
                  new Date(
                    inicioLimitado,
                  ),

                fim:
                  new Date(
                    fimLimitado,
                  ),

                left,

                width,

                turnos:
                  faixa.turnos ||
                  [],
              };
            },
          )
          .filter(Boolean);
      },
      [
        faixasBrutas,
        periodo,
      ],
    );


  /* =====================================================
     MÁQUINAS
  ===================================================== */

  const maquinas =
    useMemo(
      () => {
        const lista =
          [
            ...injetoras,
          ];


        return lista.sort(
          (
            a,
            b,
          ) =>
            String(
              a.codigo ||
              "",
            ).localeCompare(
              String(
                b.codigo ||
                "",
              ),
              "pt-BR",
              {
                numeric: true,
              },
            ),
        );
      },
      [
        injetoras,
      ],
    );


  /* =====================================================
     BLOCOS POR MÁQUINA
  ===================================================== */

  const blocosPorMaquina =
    useMemo(
      () => {
        const mapa =
          new Map();


        blocosNormalizados.forEach(
          (
            bloco,
          ) => {
            if (
              !mapa.has(
                bloco.injetoraId,
              )
            ) {
              mapa.set(
                bloco.injetoraId,
                [],
              );
            }


            mapa
              .get(
                bloco.injetoraId,
              )
              .push(
                bloco,
              );
          },
        );


        mapa.forEach(
          (
            lista,
          ) => {
            lista.sort(
              (
                a,
                b,
              ) =>
                new Date(
                  a.inicio,
                ) -
                new Date(
                  b.inicio,
                ),
            );
          },
        );


        return mapa;
      },
      [
        blocosNormalizados,
      ],
    );


  /* =====================================================
     POSICIONAR BLOCO
  ===================================================== */

  function posicionarBloco(
    bloco,
  ) {
    if (!periodo) {
      return {
        left: "0%",
        width: "0%",
      };
    }


    const inicio =
      dataValida(
        bloco.inicio,
      );


    const fim =
      dataValida(
        bloco.fim,
      );


    if (
      !inicio ||
      !fim
    ) {
      return {
        left: "0%",
        width: "0%",
      };
    }


    const left =
      (
        (
          inicio.getTime() -
          periodo.inicio
        ) /
        periodo.duracao
      ) *
      100;


    const width =
      (
        (
          fim.getTime() -
          inicio.getTime()
        ) /
        periodo.duracao
      ) *
      100;


    return {
      left:
        `${Math.max(
          left,
          0,
        )}%`,

      width:
        `${Math.max(
          width,
          0.18,
        )}%`,
    };
  }


  /* =====================================================
     CONTROLES DE VISUALIZAÇÃO
  ===================================================== */

  function diminuirZoom() {
    setLarguraDia(
      (
        atual,
      ) =>
        Math.max(
          atual -
            PASSO_ZOOM,
          LARGURA_DIA_MINIMA,
        ),
    );
  }


  function aumentarZoom() {
    setLarguraDia(
      (
        atual,
      ) =>
        Math.min(
          atual +
            PASSO_ZOOM,
          LARGURA_DIA_MAXIMA,
        ),
    );
  }


  function ajustarNaTela() {
    const larguraDisponivel =
      (
        scrollRef.current
          ?.clientWidth ||
        0
      ) -
      LARGURA_MAQUINA;


    if (
      larguraDisponivel <=
        0 ||
      dias.length ===
        0
    ) {
      return;
    }


    const novaLargura =
      Math.floor(
        larguraDisponivel /
        dias.length,
      );


    setLarguraDia(
      Math.min(
        Math.max(
          novaLargura,
          LARGURA_DIA_MINIMA,
        ),
        LARGURA_DIA_MAXIMA,
      ),
    );


    requestAnimationFrame(
      () => {
        if (
          scrollRef.current
        ) {
          scrollRef.current.scrollLeft =
            0;
        }
      },
    );
  }


  function irParaHoje() {
    if (
      !periodo ||
      !scrollRef.current
    ) {
      return;
    }


    const hoje =
      inicioDoDia(
        new Date(),
      );


    if (
      !hoje
    ) {
      return;
    }


    if (
      hoje.getTime() <
        periodo.inicio ||
      hoje.getTime() >=
        periodo.fim
    ) {
      scrollRef.current.scrollLeft =
        0;

      return;
    }


    const percentual =
      (
        (
          hoje.getTime() -
          periodo.inicio
        ) /
        periodo.duracao
      );


    const posicao =
      percentual *
      larguraLinhaTempo;


    scrollRef.current.scrollTo({
      left:
        Math.max(
          posicao -
            80,
          0,
        ),

      behavior:
        "smooth",
    });
  }


  /* =====================================================
     SEM BLOCOS
  ===================================================== */

  if (
    blocosNormalizados.length ===
    0
  ) {
    return (
      <section className="gantt-programacao">

        <div className="gantt-programacao-header">

          <div className="gantt-programacao-header-principal">

            <div className="gantt-programacao-icon">

              <CalendarDays
                size={20}
              />

            </div>


            <div>

              <span>
                VISUALIZAÇÃO
              </span>

              <h2>
                {titulo}
              </h2>

              <p>
                Gere ou abra uma programação
                para visualizar o cronograma.
              </p>

            </div>

          </div>

        </div>


        <div className="gantt-programacao-vazio">
          Nenhum bloco disponível para o Gantt.
        </div>

      </section>
    );
  }


  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <section
      className={
        telaCheia
          ? "gantt-programacao gantt-programacao-fullscreen"
          : "gantt-programacao"
      }
    >

      {/* =================================================
          CABEÇALHO + CONTROLES
      ================================================= */}

      <div className="gantt-programacao-header">

        <div className="gantt-programacao-header-principal">

          <div className="gantt-programacao-icon">

            <CalendarDays
              size={20}
            />

          </div>


          <div>

            <span>
              VISUALIZAÇÃO
            </span>

            <h2>
              {titulo}
            </h2>

            <p>
              {
                formatarDia(
                  periodo.inicio,
                )
              }
              {" até "}
              {
                formatarDia(
                  periodo.fim -
                  1,
                )
              }
              {" • "}
              {
                blocosNormalizados.length
              }
              {" blocos programados"}
            </p>

          </div>

        </div>


        <div className="gantt-programacao-acoes">

          <button
            type="button"
            onClick={
              diminuirZoom
            }
            disabled={
              larguraDia <=
              LARGURA_DIA_MINIMA
            }
            title="Diminuir zoom"
          >
            <Minus
              size={15}
            />
          </button>


          <button
            type="button"
            className="gantt-acao-texto"
            onClick={
              ajustarNaTela
            }
            title="Ajustar os dias à largura disponível"
          >
            Ajustar
          </button>


          <button
            type="button"
            onClick={
              aumentarZoom
            }
            disabled={
              larguraDia >=
              LARGURA_DIA_MAXIMA
            }
            title="Aumentar zoom"
          >
            <Plus
              size={15}
            />
          </button>


          <button
            type="button"
            className="gantt-acao-texto"
            onClick={
              irParaHoje
            }
            title="Ir para o dia atual"
          >
            <ScanLine
              size={14}
            />

            Hoje
          </button>


          <button
            type="button"
            onClick={
              () =>
                setTelaCheia(
                  (
                    atual,
                  ) =>
                    !atual,
                )
            }
            title={
              telaCheia
                ? "Sair da tela cheia"
                : "Abrir em tela cheia"
            }
          >
            {
              telaCheia
                ? (
                  <Minimize2
                    size={15}
                  />
                )
                : (
                  <Maximize2
                    size={15}
                  />
                )
            }
          </button>

        </div>

      </div>


      {/* =================================================
          SCROLL
      ================================================= */}

      <div
        ref={
          scrollRef
        }
        className="gantt-programacao-scroll"
      >

        <div
          className="gantt-programacao-grid"

          style={{
            width:
              `${larguraTotal}px`,

            gridTemplateColumns:
              `${LARGURA_MAQUINA}px ${larguraLinhaTempo}px`,
          }}
        >

          {/* =============================================
              INJETORA
          ============================================= */}

          <div className="gantt-maquina-cabecalho">

            <Factory
              size={15}
            />

            Injetora

          </div>


          {/* =============================================
              CABEÇALHO DE TEMPO
          ============================================= */}

          <div className="gantt-tempo-cabecalho">

            <div className="gantt-dias">

              {dias.map(
                (
                  dia,
                ) => (
                  <div
                    key={
                      dia.toISOString()
                    }

                    className="gantt-dia"

                    style={{
                      width:
                        `${100 / dias.length}%`,
                    }}
                  >
                    {
                      formatarDia(
                        dia,
                      )
                    }
                  </div>
                ),
              )}

            </div>


            <div className="gantt-horas">

              {marcacoesHoras.map(
                (
                  marcacao,
                ) => (
                  <span
                    key={
                      marcacao.id
                    }

                    className="gantt-hora-label"

                    style={{
                      left:
                        `${marcacao.percentual}%`,
                    }}
                  >
                    {
                      String(
                        marcacao.hora,
                      ).padStart(
                        2,
                        "0",
                      )
                    }
                    h
                  </span>
                ),
              )}

            </div>

          </div>


          {/* =============================================
              LINHAS DAS INJETORAS
          ============================================= */}

          {maquinas.map(
            (
              maquina,
            ) => {
              const lista =
                blocosPorMaquina.get(
                  maquina.id,
                ) ||
                [];


              return (
                <React.Fragment
                  key={
                    maquina.id
                  }
                >

                  <div className="gantt-maquina">

                    <strong>
                      {
                        maquina.codigo
                      }
                    </strong>

                    <span>
                      {
                        maquina.nome ||
                        "Injetora"
                      }
                    </span>

                  </div>


                  <div className="gantt-linha">

                    {faixasDisponibilidade.map(
                      (
                        faixa,
                      ) => (
                        <div
                          key={
                            faixa.id
                          }

                          className="gantt-disponibilidade"

                          style={{
                            left:
                              `${faixa.left}%`,

                            width:
                              `${faixa.width}%`,
                          }}

                          title={
                            `Horário disponível\n` +
                            `${formatarDataHora(
                              faixa.inicio,
                            )} → ${formatarDataHora(
                              faixa.fim,
                            )}` +
                            (
                              faixa.turnos.length >
                              0
                                ? `\nTurnos envolvidos: ${faixa.turnos.join(
                                    ", ",
                                  )}`
                                : ""
                            )
                          }
                        />
                      ),
                    )}


                    {marcacoesHoras.map(
                      (
                        marcacao,
                      ) => (
                        <div
                          key={
                            marcacao.id
                          }

                          className={
                            marcacao.hora ===
                            0
                              ? "gantt-linha-hora gantt-linha-dia-inicio"
                              : "gantt-linha-hora"
                          }

                          style={{
                            left:
                              `${marcacao.percentual}%`,
                          }}
                        />
                      ),
                    )}


                    {lista.map(
                      (
                        bloco,
                        index,
                      ) => {
                        const produto =
                          mapaProdutos.get(
                            bloco.produtoId,
                          );


                        const posicao =
                          posicionarBloco(
                            bloco,
                          );


                        return (
                          <div
                            key={
                              bloco.id ||
                              `${bloco.injetoraId}-${bloco.produtoId}-${bloco.inicio}-${index}`
                            }

                            className="gantt-bloco"

                            style={
                              posicao
                            }

                            title={
                              `${produto?.codigo || "Produto"} - ${produto?.descricao || ""}\n` +
                              `Quantidade: ${formatarNumero(
                                bloco.quantidade,
                              )}\n` +
                              `Início: ${formatarDataHora(
                                bloco.inicio,
                              )}\n` +
                              `Fim: ${formatarDataHora(
                                bloco.fim,
                              )}\n` +
                              (
                                bloco.setupMinutos >
                                0
                                  ? `Setup: ${formatarNumero(
                                      bloco.setupMinutos,
                                    )} min`
                                  : "Setup: 0 min"
                              )
                            }
                          >

                            <strong>
                              {
                                produto?.codigo ||
                                "Produto"
                              }
                            </strong>


                            <span>
                              {
                                formatarNumero(
                                  bloco.quantidade,
                                )
                              }
                            </span>


                            {bloco.setupMinutos >
                              0 && (
                              <small>
                                S:
                                {
                                  formatarNumero(
                                    bloco.setupMinutos,
                                  )
                                }
                                m
                              </small>
                            )}

                          </div>
                        );
                      },
                    )}

                  </div>

                </React.Fragment>
              );
            },
          )}

        </div>

      </div>


      {/* =================================================
          LEGENDA
      ================================================= */}

      <div className="gantt-programacao-legenda">

        <div className="gantt-legenda-item">

          <span className="gantt-legenda-disponivel" />

          Horário disponível

        </div>


        <div className="gantt-legenda-item">

          <span className="gantt-legenda-producao" />

          Produção programada

        </div>


        <div className="gantt-legenda-texto">
          Sobreposições entre turnos são
          automaticamente unificadas.
        </div>

      </div>

    </section>
  );
}


export default GanttProgramacao;