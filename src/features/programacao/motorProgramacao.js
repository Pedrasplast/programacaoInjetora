/* =========================================================
   MOTOR DE PROGRAMAÇÃO DE PRODUÇÃO
========================================================= */

/*
 * REGRA PRINCIPAL:
 *
 * Cada produto utiliza apenas UMA injetora por padrão.
 *
 * Escolha da máquina principal:
 *
 * 1. Menor prioridade_maquina
 * 2. Maior capacidade por hora
 * 3. Menor código da injetora
 *
 * Exemplo:
 *
 * Produto 10469
 *
 * INJ-08 | prioridade 1 | 53 UN/h
 * INJ-10 | prioridade 1 | 53 UN/h
 *
 * Resultado padrão:
 *
 * INJ-08 recebe toda a necessidade.
 *
 * A INJ-10 só poderá participar quando futuramente
 * o usuário selecionar "Adicionar outra injetora".
 *
 * O motor já possui suporte para receber essas máquinas
 * extras através de:
 *
 * injetorasExtrasPorProduto
 */


/* =========================================================
   CONSTANTES
========================================================= */

const MINUTO_MS =
  60 * 1000;

const EPSILON =
  0.000001;


/* =========================================================
   NÚMEROS
========================================================= */

function numero(
  valor,
  padrao = 0,
) {
  const convertido =
    Number(
      valor,
    );

  return Number.isFinite(
    convertido,
  )
    ? convertido
    : padrao;
}


/* =========================================================
   DATA LOCAL
========================================================= */

export function criarDataLocal(
  data,
  horario = "00:00",
  adicionarDias = 0,
) {
  if (
    !data
  ) {
    return null;
  }

  const [
    ano,
    mes,
    dia,
  ] =
    String(
      data,
    )
      .split("-")
      .map(
        Number,
      );

  const [
    hora,
    minuto,
  ] =
    String(
      horario ||
      "00:00",
    )
      .slice(
        0,
        5,
      )
      .split(":")
      .map(
        Number,
      );

  return new Date(
    ano,
    mes - 1,
    dia + adicionarDias,
    hora || 0,
    minuto || 0,
    0,
    0,
  );
}


/* =========================================================
   DATA → YYYY-MM-DD
========================================================= */

export function formatarDataIsoLocal(
  data,
) {
  const ano =
    data.getFullYear();

  const mes =
    String(
      data.getMonth() + 1,
    ).padStart(
      2,
      "0",
    );

  const dia =
    String(
      data.getDate(),
    ).padStart(
      2,
      "0",
    );

  return `${ano}-${mes}-${dia}`;
}


/* =========================================================
   ADICIONAR DIAS
========================================================= */

function adicionarDias(
  data,
  quantidade,
) {
  const novaData =
    new Date(
      data,
    );

  novaData.setDate(
    novaData.getDate() +
    quantidade,
  );

  return novaData;
}


/* =========================================================
   DIFERENÇA EM MINUTOS
========================================================= */

function diferencaMinutos(
  inicio,
  fim,
) {
  return Math.max(
    (
      fim.getTime() -
      inicio.getTime()
    ) /
      MINUTO_MS,
    0,
  );
}


/* =========================================================
   NORMALIZAR CAPACIDADE
========================================================= */

function normalizarCapacidade(
  registro,
) {
  return {
    produto_id:
      registro.produto_id,

    injetora_id:
      registro.injetora_id,

    injetora_codigo:
      registro.injetora_codigo ||
      registro.codigo_injetora ||
      registro.codigo ||
      "",

    injetora_nome:
      registro.injetora_nome ||
      registro.nome_injetora ||
      "",

    ciclo_segundos:
      numero(
        registro.ciclo_segundos,
      ),

    cavidades:
      numero(
        registro.cavidades,
        1,
      ),

    eficiencia_percentual:
      numero(
        registro.eficiencia_percentual,
        100,
      ),

    setup_minutos:
      Math.max(
        numero(
          registro.setup_minutos,
        ),
        0,
      ),

    prioridade_maquina:
      Math.max(
        numero(
          registro.prioridade_maquina,
          999,
        ),
        1,
      ),

    capacidade_un_hora:
      Math.max(
        numero(
          registro.capacidade_un_hora,
        ),
        0,
      ),
  };
}


/* =========================================================
   NORMALIZAR NECESSIDADE
========================================================= */

function normalizarNecessidade(
  item,
) {
  return {
    ...item,

    produto_id:
      item.produto_id,

    codigo:
      item.codigo ||
      "",

    descricao:
      item.descricao ||
      "",

    unidade:
      item.unidade ||
      "UN",

    quantidade:
      Math.max(
        numero(
          item.necessidade_producao ??
          item.quantidade ??
          0,
        ),
        0,
      ),

    prioridade:
      Math.max(
        numero(
          item.prioridade ??
          item.prioridade_pedido ??
          3,
        ),
        1,
      ),

    data_entrega:
      item.data_entrega ||
      item.data_entrega_mais_proxima ||
      null,
  };
}


/* =========================================================
   ORDENAR NECESSIDADES
========================================================= */

function ordenarNecessidades(
  necessidades,
) {
  return [
    ...necessidades,
  ].sort(
    (
      a,
      b,
    ) => {
      /*
       * 1 = maior prioridade.
       */

      if (
        a.prioridade !==
        b.prioridade
      ) {
        return (
          a.prioridade -
          b.prioridade
        );
      }


      /*
       * Depois, data de entrega mais próxima.
       */

      if (
        a.data_entrega &&
        b.data_entrega
      ) {
        const comparacao =
          String(
            a.data_entrega,
          ).localeCompare(
            String(
              b.data_entrega,
            ),
          );

        if (
          comparacao !==
          0
        ) {
          return comparacao;
        }
      }


      if (
        a.data_entrega &&
        !b.data_entrega
      ) {
        return -1;
      }


      if (
        !a.data_entrega &&
        b.data_entrega
      ) {
        return 1;
      }


      /*
       * Por fim, maior quantidade.
       */

      return (
        b.quantidade -
        a.quantidade
      );
    },
  );
}


/* =========================================================
   ESCOLHER MÁQUINA PRINCIPAL
========================================================= */

/*
 * REGRA:
 *
 * 1 - menor prioridade_maquina
 * 2 - maior capacidade
 * 3 - menor código
 */

export function escolherMaquinaPrincipal(
  capacidadesProduto,
) {
  const validas =
    (
      capacidadesProduto ||
      []
    )
      .filter(
        (
          capacidade,
        ) =>
          capacidade
            .capacidade_un_hora >
          EPSILON,
      )
      .sort(
        (
          a,
          b,
        ) => {
          if (
            a.prioridade_maquina !==
            b.prioridade_maquina
          ) {
            return (
              a.prioridade_maquina -
              b.prioridade_maquina
            );
          }


          if (
            Math.abs(
              a.capacidade_un_hora -
              b.capacidade_un_hora,
            ) >
            EPSILON
          ) {
            return (
              b.capacidade_un_hora -
              a.capacidade_un_hora
            );
          }


          return String(
            a.injetora_codigo ||
            "",
          ).localeCompare(
            String(
              b.injetora_codigo ||
              "",
            ),
            "pt-BR",
            {
              numeric:
                true,
            },
          );
        },
      );


  return validas[0] ||
    null;
}


/* =========================================================
   MÁQUINAS SELECIONADAS PARA O PRODUTO
========================================================= */

/*
 * Por padrão:
 *
 * [ máquina principal ]
 *
 * Futuramente a tela poderá enviar:
 *
 * {
 *   "produto-uuid": [
 *      "injetora-uuid-extra"
 *   ]
 * }
 *
 * Então teremos:
 *
 * [ principal, extra ]
 */

function selecionarCapacidadesProduto(
  {
    produtoId,
    capacidadesProduto,
    injetorasExtrasPorProduto,
  },
) {
  const principal =
    escolherMaquinaPrincipal(
      capacidadesProduto,
    );


  if (
    !principal
  ) {
    return [];
  }


  const selecionadas =
    [
      principal,
    ];


  const extras =
    injetorasExtrasPorProduto?.[
      produtoId
    ] ||
    [];


  extras.forEach(
    (
      injetoraId,
    ) => {
      if (
        injetoraId ===
        principal.injetora_id
      ) {
        return;
      }


      const capacidadeExtra =
        capacidadesProduto.find(
          (
            capacidade,
          ) =>
            capacidade.injetora_id ===
            injetoraId,
        );


      if (
        capacidadeExtra
      ) {
        selecionadas.push(
          capacidadeExtra,
        );
      }
    },
  );


  return selecionadas;
}


/* =========================================================
   PERÍODOS PADRÃO POR TURNO
========================================================= */

function agruparPeriodosPorTurno(
  periodos,
) {
  const mapa =
    new Map();


  (
    periodos ||
    []
  ).forEach(
    (
      periodo,
    ) => {
      if (
        !mapa.has(
          periodo.turno_id,
        )
      ) {
        mapa.set(
          periodo.turno_id,
          [],
        );
      }


      mapa
        .get(
          periodo.turno_id,
        )
        .push(
          periodo,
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
          numero(
            a.ordem,
          ) -
          numero(
            b.ordem,
          ),
      );
    },
  );


  return mapa;
}


/* =========================================================
   CALENDÁRIO POR MÁQUINA + TURNO + DATA
========================================================= */

function criarMapaCalendario(
  calendarioTurnos,
) {
  const mapa =
    new Map();


  (
    calendarioTurnos ||
    []
  ).forEach(
    (
      item,
    ) => {
      const chave =
        [
          item.data_operacao,
          item.injetora_id,
          item.turno_id,
        ].join("|");


      mapa.set(
        chave,
        item,
      );
    },
  );


  return mapa;
}


/* =========================================================
   LIMITAR INTERVALOS POR MINUTOS
========================================================= */

function limitarIntervalosPorMinutos(
  intervalos,
  limiteMinutos,
) {
  let restante =
    Math.max(
      numero(
        limiteMinutos,
      ),
      0,
    );

  const resultado =
    [];


  for (
    const intervalo
    of intervalos
  ) {
    if (
      restante <=
      EPSILON
    ) {
      break;
    }


    const duracao =
      diferencaMinutos(
        intervalo.inicio,
        intervalo.fim,
      );


    if (
      duracao <=
      EPSILON
    ) {
      continue;
    }


    if (
      restante >=
      duracao
    ) {
      resultado.push({
        ...intervalo,

        inicio:
          new Date(
            intervalo.inicio,
          ),

        fim:
          new Date(
            intervalo.fim,
          ),
      });


      restante -=
        duracao;

      continue;
    }


    resultado.push({
      ...intervalo,

      inicio:
        new Date(
          intervalo.inicio,
        ),

      fim:
        new Date(
          intervalo.inicio.getTime() +
          restante *
            MINUTO_MS,
        ),
    });


    restante =
      0;
  }


  return resultado;
}


/* =========================================================
   INTERVALOS DE UM TURNO
========================================================= */

function montarIntervalosTurno(
  {
    dataOperacao,
    turno,
    periodos,
    injetoraId,
    registroCalendario,
  },
) {
  if (
    registroCalendario &&
    registroCalendario.ativo ===
    false
  ) {
    return [];
  }


  const intervalos =
    [];


  (
    periodos ||
    []
  ).forEach(
    (
      periodo,
    ) => {
      const inicio =
        criarDataLocal(
          dataOperacao,
          periodo.hora_inicio,
          0,
        );


      const fim =
        criarDataLocal(
          dataOperacao,
          periodo.hora_fim,
          periodo.dia_seguinte
            ? 1
            : 0,
        );


      if (
        !inicio ||
        !fim ||
        fim <=
          inicio
      ) {
        return;
      }


      intervalos.push({
        injetora_id:
          injetoraId,

        turno_id:
          turno.id,

        turno_codigo:
          turno.codigo,

        turno_nome:
          turno.nome,

        inicio,

        fim,

        data_operacao:
          dataOperacao,
      });
    },
  );


  if (
    !registroCalendario ||
    registroCalendario
      .minutos_disponiveis ===
      null ||
    registroCalendario
      .minutos_disponiveis ===
      undefined
  ) {
    return intervalos;
  }


  return limitarIntervalosPorMinutos(
    intervalos,
    registroCalendario
      .minutos_disponiveis,
  );
}


/* =========================================================
   MESCLAR INTERVALOS SOBREPOSTOS
========================================================= */

export function mesclarIntervalos(
  intervalos,
) {
  if (
    !intervalos ||
    intervalos.length ===
      0
  ) {
    return [];
  }


  const ordenados =
    intervalos
      .map(
        (
          intervalo,
        ) => ({
          ...intervalo,

          inicio:
            new Date(
              intervalo.inicio,
            ),

          fim:
            new Date(
              intervalo.fim,
            ),
        }),
      )
      .sort(
        (
          a,
          b,
        ) =>
          a.inicio -
          b.inicio,
      );


  const resultado =
    [];


  for (
    const atual
    of ordenados
  ) {
    const ultimo =
      resultado[
        resultado.length -
        1
      ];


    if (
      !ultimo
    ) {
      resultado.push(
        atual,
      );

      continue;
    }


    if (
      atual.inicio <=
      ultimo.fim
    ) {
      if (
        atual.fim >
        ultimo.fim
      ) {
        ultimo.fim =
          new Date(
            atual.fim,
          );
      }


      ultimo.turno_id =
        null;

      ultimo.turno_codigo =
        "COMBINADO";

      ultimo.turno_nome =
        "Período operacional";

      continue;
    }


    resultado.push(
      atual,
    );
  }


  return resultado;
}


/* =========================================================
   SUBTRAIR OCUPAÇÃO
========================================================= */

function subtrairIntervalo(
  disponibilidade,
  ocupacaoInicio,
  ocupacaoFim,
) {
  const resultado =
    [];


  for (
    const intervalo
    of disponibilidade
  ) {
    if (
      ocupacaoFim <=
        intervalo.inicio ||
      ocupacaoInicio >=
        intervalo.fim
    ) {
      resultado.push(
        intervalo,
      );

      continue;
    }


    if (
      ocupacaoInicio >
      intervalo.inicio
    ) {
      resultado.push({
        ...intervalo,

        fim:
          new Date(
            ocupacaoInicio,
          ),
      });
    }


    if (
      ocupacaoFim <
      intervalo.fim
    ) {
      resultado.push({
        ...intervalo,

        inicio:
          new Date(
            ocupacaoFim,
          ),
      });
    }
  }


  return resultado;
}


/* =========================================================
   DISPONIBILIDADE DAS MÁQUINAS
========================================================= */

export function montarDisponibilidadeMaquinas(
  {
    injetoras,
    turnos,
    periodosPadrao,
    calendarioTurnos,
    dataInicio,
    diasHorizonte = 30,
    ocupacoesExistentes = [],
  },
) {
  const mapaPeriodos =
    agruparPeriodosPorTurno(
      periodosPadrao,
    );

  const mapaCalendario =
    criarMapaCalendario(
      calendarioTurnos,
    );

  const dataBase =
    criarDataLocal(
      dataInicio,
      "00:00",
    );

  const disponibilidade =
    new Map();


  (
    injetoras ||
    []
  ).forEach(
    (
      injetora,
    ) => {
      const intervalosMaquina =
        [];


      for (
        let indiceDia = 0;
        indiceDia <
        diasHorizonte;
        indiceDia += 1
      ) {
        const dataAtual =
          adicionarDias(
            dataBase,
            indiceDia,
          );

        const dataOperacao =
          formatarDataIsoLocal(
            dataAtual,
          );


        (
          turnos ||
          []
        ).forEach(
          (
            turno,
          ) => {
            const chaveCalendario =
              [
                dataOperacao,
                injetora.id,
                turno.id,
              ].join("|");


            const registroCalendario =
              mapaCalendario.get(
                chaveCalendario,
              ) ||
              null;


            const intervalosTurno =
              montarIntervalosTurno({
                dataOperacao,

                turno,

                periodos:
                  mapaPeriodos.get(
                    turno.id,
                  ) ||
                  [],

                injetoraId:
                  injetora.id,

                registroCalendario,
              });


            intervalosMaquina.push(
              ...intervalosTurno,
            );
          },
        );
      }


      let intervalosLivres =
        mesclarIntervalos(
          intervalosMaquina,
        );


      const ocupacoesMaquina =
        (
          ocupacoesExistentes ||
          []
        )
          .filter(
            (
              ocupacao,
            ) =>
              ocupacao.injetora_id ===
              injetora.id,
          )
          .map(
            (
              ocupacao,
            ) => ({
              inicio:
                new Date(
                  ocupacao.inicio_previsto ||
                  ocupacao.inicio,
                ),

              fim:
                new Date(
                  ocupacao.fim_previsto ||
                  ocupacao.fim,
                ),
            }),
          )
          .filter(
            (
              ocupacao,
            ) =>
              !Number.isNaN(
                ocupacao.inicio
                  .getTime(),
              ) &&
              !Number.isNaN(
                ocupacao.fim
                  .getTime(),
              ) &&
              ocupacao.fim >
                ocupacao.inicio,
          )
          .sort(
            (
              a,
              b,
            ) =>
              a.inicio -
              b.inicio,
          );


      ocupacoesMaquina.forEach(
        (
          ocupacao,
        ) => {
          intervalosLivres =
            subtrairIntervalo(
              intervalosLivres,
              ocupacao.inicio,
              ocupacao.fim,
            );
        },
      );


      disponibilidade.set(
        injetora.id,
        intervalosLivres,
      );
    },
  );


  return disponibilidade;
}


/* =========================================================
   CONSUMIR INTERVALO
========================================================= */

function consumirIntervalo(
  intervalos,
  indice,
  fimUtilizado,
) {
  const intervalo =
    intervalos[
      indice
    ];


  if (
    !intervalo
  ) {
    return;
  }


  if (
    fimUtilizado >=
    intervalo.fim
  ) {
    intervalos.splice(
      indice,
      1,
    );

    return;
  }


  intervalo.inicio =
    new Date(
      fimUtilizado,
    );
}


/* =========================================================
   LOCALIZAR INTERVALO DA MÁQUINA
========================================================= */

function localizarCandidatoMaquina(
  {
    capacidade,
    disponibilidade,
    ultimoProdutoMaquina,
    produtoId,
  },
) {
  const intervalos =
    disponibilidade.get(
      capacidade.injetora_id,
    ) ||
    [];


  if (
    intervalos.length ===
      0
  ) {
    return null;
  }


  const precisaSetup =
    ultimoProdutoMaquina.get(
      capacidade.injetora_id,
    ) !==
    produtoId;


  const setupMinutos =
    precisaSetup
      ? capacidade.setup_minutos
      : 0;


  for (
    let indice = 0;
    indice <
    intervalos.length;
    indice += 1
  ) {
    const intervalo =
      intervalos[
        indice
      ];

    const minutosLivres =
      diferencaMinutos(
        intervalo.inicio,
        intervalo.fim,
      );


    if (
      minutosLivres <=
      setupMinutos +
      EPSILON
    ) {
      continue;
    }


    return {
      capacidade,

      indiceIntervalo:
        indice,

      intervalo,

      precisaSetup,

      setupMinutos,

      inicio:
        new Date(
          intervalo.inicio,
        ),

      inicioProducao:
        new Date(
          intervalo.inicio.getTime() +
          setupMinutos *
            MINUTO_MS,
        ),

      minutosLivresProducao:
        minutosLivres -
        setupMinutos,
    };
  }


  return null;
}


/* =========================================================
   ESCOLHER CANDIDATO
========================================================= */

/*
 * Normalmente existe apenas UMA máquina aqui.
 *
 * Se futuramente o usuário adicionar uma máquina extra,
 * o motor volta a escolher entre as máquinas selecionadas.
 */

function escolherMelhorCandidato(
  candidatos,
) {
  if (
    candidatos.length ===
      0
  ) {
    return null;
  }


  return [
    ...candidatos,
  ].sort(
    (
      a,
      b,
    ) => {
      if (
        a.inicio.getTime() !==
        b.inicio.getTime()
      ) {
        return (
          a.inicio -
          b.inicio
        );
      }


      if (
        a.capacidade
          .prioridade_maquina !==
        b.capacidade
          .prioridade_maquina
      ) {
        return (
          a.capacidade
            .prioridade_maquina -
          b.capacidade
            .prioridade_maquina
        );
      }


      if (
        Math.abs(
          a.capacidade
            .capacidade_un_hora -
          b.capacidade
            .capacidade_un_hora,
        ) >
        EPSILON
      ) {
        return (
          b.capacidade
            .capacidade_un_hora -
          a.capacidade
            .capacidade_un_hora
        );
      }


      return String(
        a.capacidade
          .injetora_codigo ||
        "",
      ).localeCompare(
        String(
          b.capacidade
            .injetora_codigo ||
          "",
        ),
        "pt-BR",
        {
          numeric:
            true,
        },
      );
    },
  )[0];
}


/* =========================================================
   PROGRAMAR PRODUTO
========================================================= */

function programarProduto(
  {
    necessidade,
    capacidadesProduto,
    disponibilidade,
    ultimoProdutoMaquina,
    contadorInicial,
  },
) {
  let restante =
    necessidade.quantidade;

  let contador =
    contadorInicial;

  const blocos =
    [];


  while (
    restante >
    EPSILON
  ) {
    const candidatos =
      capacidadesProduto
        .filter(
          (
            capacidade,
          ) =>
            capacidade
              .capacidade_un_hora >
            EPSILON,
        )
        .map(
          (
            capacidade,
          ) =>
            localizarCandidatoMaquina({
              capacidade,

              disponibilidade,

              ultimoProdutoMaquina,

              produtoId:
                necessidade.produto_id,
            }),
        )
        .filter(
          Boolean,
        );


    const candidato =
      escolherMelhorCandidato(
        candidatos,
      );


    if (
      !candidato
    ) {
      break;
    }


    const {
      capacidade,
      intervalo,
      indiceIntervalo,
      setupMinutos,
      minutosLivresProducao,
    } =
      candidato;


    const capacidadeIntervalo =
      capacidade
        .capacidade_un_hora *
      (
        minutosLivresProducao /
        60
      );


    if (
      capacidadeIntervalo <=
      EPSILON
    ) {
      consumirIntervalo(
        disponibilidade.get(
          capacidade.injetora_id,
        ),

        indiceIntervalo,

        intervalo.fim,
      );

      continue;
    }


    const quantidadeBloco =
      Math.min(
        restante,
        capacidadeIntervalo,
      );


    const minutosProducao =
      (
        quantidadeBloco /
        capacidade
          .capacidade_un_hora
      ) *
      60;


    const minutosTotais =
      setupMinutos +
      minutosProducao;


    const fim =
      new Date(
        candidato.inicio.getTime() +
        minutosTotais *
          MINUTO_MS,
      );


    contador +=
      1;


    blocos.push({
      id_simulacao:
        `SIM-${contador}`,

      produto_id:
        necessidade.produto_id,

      codigo:
        necessidade.codigo,

      descricao:
        necessidade.descricao,

      unidade:
        necessidade.unidade,

      injetora_id:
        capacidade.injetora_id,

      injetora_codigo:
        capacidade.injetora_codigo,

      injetora_nome:
        capacidade.injetora_nome,

      quantidade_programada:
        quantidadeBloco,

      inicio_previsto:
        new Date(
          candidato.inicio,
        ),

      fim_previsto:
        fim,

      minutos_previstos:
        minutosTotais,

      minutos_producao:
        minutosProducao,

      setup_minutos:
        setupMinutos,

      ciclo_segundos:
        capacidade.ciclo_segundos,

      cavidades:
        capacidade.cavidades,

      eficiencia_percentual:
        capacidade
          .eficiencia_percentual,

      capacidade_un_hora:
        capacidade
          .capacidade_un_hora,

      prioridade_maquina:
        capacidade
          .prioridade_maquina,

      prioridade_produto:
        necessidade.prioridade,

      data_entrega:
        necessidade.data_entrega,

      status:
        "simulado",
    });


    restante -=
      quantidadeBloco;


    if (
      restante <
      EPSILON
    ) {
      restante =
        0;
    }


    ultimoProdutoMaquina.set(
      capacidade.injetora_id,
      necessidade.produto_id,
    );


    consumirIntervalo(
      disponibilidade.get(
        capacidade.injetora_id,
      ),

      indiceIntervalo,

      fim,
    );
  }


  return {
    blocos,

    quantidadeNaoProgramada:
      restante,

    contador,
  };
}


/* =========================================================
   SIMULAÇÃO PRINCIPAL
========================================================= */

export function simularProgramacao(
  {
    necessidades = [],

    capacidades = [],

    injetoras = [],

    turnos = [],

    periodosPadrao = [],

    calendarioTurnos = [],

    ocupacoesExistentes = [],

    /*
     * Exemplo futuro:
     *
     * {
     *   "uuid-produto": [
     *     "uuid-injetora-extra"
     *   ]
     * }
     */

    injetorasExtrasPorProduto = {},

    dataInicio,

    diasHorizonte = 30,
  },
) {
  if (
    !dataInicio
  ) {
    throw new Error(
      "A data inicial da programação é obrigatória.",
    );
  }


  const necessidadesNormalizadas =
    ordenarNecessidades(
      necessidades
        .map(
          normalizarNecessidade,
        )
        .filter(
          (
            item,
          ) =>
            item.produto_id &&
            item.quantidade >
            EPSILON,
        ),
    );


  const capacidadesNormalizadas =
    capacidades
      .map(
        normalizarCapacidade,
      )
      .filter(
        (
          item,
        ) =>
          item.produto_id &&
          item.injetora_id &&
          item.capacidade_un_hora >
            EPSILON,
      );


  const mapaCapacidadesProduto =
    new Map();


  capacidadesNormalizadas.forEach(
    (
      capacidade,
    ) => {
      if (
        !mapaCapacidadesProduto.has(
          capacidade.produto_id,
        )
      ) {
        mapaCapacidadesProduto.set(
          capacidade.produto_id,
          [],
        );
      }


      mapaCapacidadesProduto
        .get(
          capacidade.produto_id,
        )
        .push(
          capacidade,
        );
    },
  );


  const disponibilidade =
    montarDisponibilidadeMaquinas({
      injetoras,

      turnos,

      periodosPadrao,

      calendarioTurnos,

      dataInicio,

      diasHorizonte,

      ocupacoesExistentes,
    });


  const ultimoProdutoMaquina =
    new Map();


  (
    ocupacoesExistentes ||
    []
  )
    .filter(
      (
        item,
      ) =>
        item.injetora_id &&
        item.produto_id,
    )
    .sort(
      (
        a,
        b,
      ) =>
        new Date(
          a.fim_previsto ||
          a.fim,
        ) -
        new Date(
          b.fim_previsto ||
          b.fim,
        ),
    )
    .forEach(
      (
        item,
      ) => {
        ultimoProdutoMaquina.set(
          item.injetora_id,
          item.produto_id,
        );
      },
    );


  const blocos =
    [];

  const naoProgramados =
    [];

  const maquinasPrincipais =
    [];

  let contador =
    0;


  necessidadesNormalizadas.forEach(
    (
      necessidade,
    ) => {
      const todasCapacidadesProduto =
        mapaCapacidadesProduto.get(
          necessidade.produto_id,
        ) ||
        [];


      if (
        todasCapacidadesProduto.length ===
        0
      ) {
        naoProgramados.push({
          produto_id:
            necessidade.produto_id,

          codigo:
            necessidade.codigo,

          descricao:
            necessidade.descricao,

          quantidade_nao_programada:
            necessidade.quantidade,

          motivo:
            "SEM_MAQUINA_CONFIGURADA",
        });

        return;
      }


      /*
       * Aqui está a nova regra.
       *
       * Em vez de mandar TODAS as máquinas compatíveis
       * para o programador, enviamos somente:
       *
       * máquina principal
       * +
       * máquinas extras escolhidas manualmente.
       */

      const capacidadesSelecionadas =
        selecionarCapacidadesProduto({
          produtoId:
            necessidade.produto_id,

          capacidadesProduto:
            todasCapacidadesProduto,

          injetorasExtrasPorProduto,
        });


      const principal =
        escolherMaquinaPrincipal(
          todasCapacidadesProduto,
        );


      if (
        principal
      ) {
        maquinasPrincipais.push({
          produto_id:
            necessidade.produto_id,

          codigo:
            necessidade.codigo,

          descricao:
            necessidade.descricao,

          injetora_id:
            principal.injetora_id,

          injetora_codigo:
            principal.injetora_codigo,

          injetora_nome:
            principal.injetora_nome,

          capacidade_un_hora:
            principal.capacidade_un_hora,

          prioridade_maquina:
            principal.prioridade_maquina,
        });
      }


      const resultado =
        programarProduto({
          necessidade,

          capacidadesProduto:
            capacidadesSelecionadas,

          disponibilidade,

          ultimoProdutoMaquina,

          contadorInicial:
            contador,
        });


      contador =
        resultado.contador;


      blocos.push(
        ...resultado.blocos,
      );


      if (
        resultado
          .quantidadeNaoProgramada >
        EPSILON
      ) {
        naoProgramados.push({
          produto_id:
            necessidade.produto_id,

          codigo:
            necessidade.codigo,

          descricao:
            necessidade.descricao,

          quantidade_nao_programada:
            resultado
              .quantidadeNaoProgramada,

          motivo:
            "SEM_CAPACIDADE_NO_HORIZONTE",
        });
      }
    },
  );


  /* =====================================================
     ORDENAR BLOCOS
  ===================================================== */

  blocos.sort(
    (
      a,
      b,
    ) => {
      if (
        a.inicio_previsto
          .getTime() !==
        b.inicio_previsto
          .getTime()
      ) {
        return (
          a.inicio_previsto -
          b.inicio_previsto
        );
      }


      return String(
        a.injetora_codigo,
      ).localeCompare(
        String(
          b.injetora_codigo,
        ),
        "pt-BR",
        {
          numeric:
            true,
        },
      );
    },
  );


  /* =====================================================
     INDICADORES
  ===================================================== */

  const quantidadeProgramada =
    blocos.reduce(
      (
        total,
        item,
      ) =>
        total +
        numero(
          item.quantidade_programada,
        ),
      0,
    );


  const quantidadeNaoProgramada =
    naoProgramados.reduce(
      (
        total,
        item,
      ) =>
        total +
        numero(
          item.quantidade_nao_programada,
        ),
      0,
    );


  const primeiraData =
    blocos.length >
    0
      ? blocos[0]
          .inicio_previsto
      : null;


  const ultimaData =
    blocos.length >
    0
      ? blocos.reduce(
          (
            maior,
            item,
          ) =>
            !maior ||
            item.fim_previsto >
              maior
              ? item.fim_previsto
              : maior,
          null,
        )
      : null;


  return {
    blocos,

    naoProgramados,

    /*
     * Essa informação será utilizada pela próxima
     * evolução da tela para mostrar:
     *
     * Máquina principal: INJ-08
     * [+ Adicionar outra injetora]
     */

    maquinasPrincipais,

    resumo: {
      produtos:
        necessidadesNormalizadas
          .length,

      blocos:
        blocos.length,

      quantidade_programada:
        quantidadeProgramada,

      quantidade_nao_programada:
        quantidadeNaoProgramada,

      inicio:
        primeiraData,

      fim:
        ultimaData,

      horizonte_dias:
        diasHorizonte,
    },

    disponibilidadeRestante:
      disponibilidade,
  };
}


/* =========================================================
   AGRUPAR BLOCOS POR MÁQUINA
========================================================= */

export function agruparBlocosPorMaquina(
  blocos,
) {
  const mapa =
    new Map();


  (
    blocos ||
    []
  ).forEach(
    (
      bloco,
    ) => {
      if (
        !mapa.has(
          bloco.injetora_id,
        )
      ) {
        mapa.set(
          bloco.injetora_id,
          [],
        );
      }


      mapa
        .get(
          bloco.injetora_id,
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
          a.inicio_previsto -
          b.inicio_previsto,
      );
    },
  );


  return mapa;
}


/* =========================================================
   TOTAL POR PRODUTO
========================================================= */

export function agruparQuantidadePorProduto(
  blocos,
) {
  const mapa =
    new Map();


  (
    blocos ||
    []
  ).forEach(
    (
      bloco,
    ) => {
      const atual =
        mapa.get(
          bloco.produto_id,
        ) ||
        0;


      mapa.set(
        bloco.produto_id,
        atual +
          numero(
            bloco.quantidade_programada,
          ),
      );
    },
  );


  return mapa;
}