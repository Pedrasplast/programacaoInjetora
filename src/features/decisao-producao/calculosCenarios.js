export const CENARIOS_PRODUCAO = [
  { id: "17h", nome: "17 h/dia", horasDia: 17 },
  { id: "22h", nome: "22 h/dia", horasDia: 22 },
  { id: "24h", nome: "24 h/dia", horasDia: 24 },
];

export function dataValida(valor) {
  const data =
    valor instanceof Date
      ? new Date(valor.getTime())
      : new Date(valor);

  return Number.isNaN(data.getTime())
    ? null
    : data;
}

export function maiorData(a, b) {
  const dataA =
    dataValida(a);

  const dataB =
    dataValida(b);

  if (!dataA) {
    return dataB;
  }

  if (!dataB) {
    return dataA;
  }

  return dataA > dataB
    ? dataA
    : dataB;
}

function inicioJanelaDoCiclo(
  instante,
  ancora,
) {
  const data =
    dataValida(instante);

  const base =
    dataValida(ancora);

  if (!data || !base) {
    return null;
  }

  const cicloMs =
    24 * 60 * 60 * 1000;

  const diferencaMs =
    data.getTime() -
    base.getTime();

  const ciclos =
    Math.floor(
      diferencaMs /
        cicloMs,
    );

  return new Date(
    base.getTime() +
      ciclos *
        cicloMs,
  );
}

export function normalizarInicioCenario(
  instante,
  ancora,
  horasDia,
) {
  const data =
    dataValida(instante);

  const base =
    dataValida(ancora);

  if (!data || !base) {
    return null;
  }

  if (
    Number(horasDia) >=
    24
  ) {
    return data < base
      ? base
      : data;
  }

  const atual =
    data < base
      ? new Date(base)
      : new Date(data);

  let inicioJanela =
    inicioJanelaDoCiclo(
      atual,
      base,
    );

  if (!inicioJanela) {
    return atual;
  }

  const fimJanela =
    new Date(
      inicioJanela.getTime() +
        Number(horasDia) *
          60 *
          60 *
          1000,
    );

  if (
    atual <=
    fimJanela
  ) {
    return atual;
  }

  inicioJanela =
    new Date(
      inicioJanela.getTime() +
        24 *
          60 *
          60 *
          1000,
    );

  return inicioJanela;
}

export function somarHorasProdutivas(
  inicio,
  horasNecessarias,
  horasDia,
  ancora,
) {
  let restante =
    Math.max(
      Number(
        horasNecessarias ||
          0,
      ),
      0,
    );

  let atual =
    normalizarInicioCenario(
      inicio,
      ancora,
      horasDia,
    );

  const base =
    dataValida(ancora);

  if (!atual || !base) {
    return null;
  }

  if (restante <= 0) {
    return atual;
  }

  if (
    Number(horasDia) >=
    24
  ) {
    return new Date(
      atual.getTime() +
        restante *
          60 *
          60 *
          1000,
    );
  }

  while (
    restante >
    0
  ) {
    const inicioJanela =
      inicioJanelaDoCiclo(
        atual,
        base,
      );

    const fimJanela =
      new Date(
        inicioJanela.getTime() +
          Number(horasDia) *
            60 *
            60 *
            1000,
      );

    const disponivel =
      Math.max(
        (
          fimJanela.getTime() -
          atual.getTime()
        ) /
          (
            60 *
            60 *
            1000
          ),
        0,
      );

    if (
      restante <=
      disponivel
    ) {
      return new Date(
        atual.getTime() +
          restante *
            60 *
            60 *
            1000,
      );
    }

    restante -=
      disponivel;

    atual =
      new Date(
        inicioJanela.getTime() +
          24 *
            60 *
            60 *
            1000,
      );
  }

  return atual;
}

export function obterMaquinaPrincipal(
  capacidades,
) {
  return (
    [...(capacidades || [])]
      .filter(
        (item) =>
          Number(
            item.capacidade_un_hora ||
              0,
          ) >
          0,
      )
      .sort(
        (a, b) => {
          const prioridadeA =
            Number(
              a.prioridade_maquina ??
                999,
            );

          const prioridadeB =
            Number(
              b.prioridade_maquina ??
                999,
            );

          if (
            prioridadeA !==
            prioridadeB
          ) {
            return (
              prioridadeA -
              prioridadeB
            );
          }

          const capacidadeA =
            Number(
              a.capacidade_un_hora ||
                0,
            );

          const capacidadeB =
            Number(
              b.capacidade_un_hora ||
                0,
            );

          if (
            capacidadeA !==
            capacidadeB
          ) {
            return (
              capacidadeB -
              capacidadeA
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
              numeric: true,
            },
          );
        },
      )[0] ||
    null
  );
}

export function compararComEntrega(
  fim,
  dataEntrega,
) {
  const fimData =
    dataValida(fim);

  let entrega =
    null;

  const textoEntrega =
    String(
      dataEntrega ||
        "",
    );

  const match =
    textoEntrega.match(
      /^(\d{4})-(\d{2})-(\d{2})/,
    );

  if (match) {
    entrega =
      new Date(
        Number(match[1]),
        Number(match[2]) - 1,
        Number(match[3]),
        23,
        59,
        59,
        999,
      );
  } else {
    entrega =
      dataValida(
        dataEntrega,
      );

    if (entrega) {
      entrega.setHours(
        23,
        59,
        59,
        999,
      );
    }
  }

  if (
    !fimData ||
    !entrega
  ) {
    return null;
  }

  return fimData <=
    entrega;
}

export function obterRecomendacao(
  cenarios,
  dataEntrega,
) {
  if (!dataEntrega) {
    return {
      tipo:
        "sem-data",

      texto:
        "Sem data de entrega",
    };
  }

  if (
    compararComEntrega(
      cenarios?.["17h"]?.fim,
      dataEntrega,
    )
  ) {
    return {
      tipo:
        "ok",

      texto:
        "17h/dia atende",
    };
  }

  if (
    compararComEntrega(
      cenarios?.["22h"]?.fim,
      dataEntrega,
    )
  ) {
    return {
      tipo:
        "atencao",

      texto:
        "Recomenda 22h/dia",
    };
  }

  if (
    compararComEntrega(
      cenarios?.["24h"]?.fim,
      dataEntrega,
    )
  ) {
    return {
      tipo:
        "critico",

      texto:
        "Recomenda 24h/dia",
    };
  }

  return {
    tipo:
      "risco",

    texto:
      "Risco mesmo em 24h",
  };
}

export function simularFilaCenario({
  itens,
  horasDia,
  inicioSimulacao,
  disponibilidadePorMaquina,
}) {
  const disponibilidade =
    new Map();

  Object.entries(
    disponibilidadePorMaquina ||
      {},
  ).forEach(
    ([
      maquinaId,
      data,
    ]) => {
      disponibilidade.set(
        maquinaId,
        maiorData(
          data,
          inicioSimulacao,
        ),
      );
    },
  );

  const resultado =
    new Map();

  (itens || []).forEach(
    (item) => {
      const maquinaId =
        item.maquina?.injetora_id;

      if (!maquinaId) {
        return;
      }

      const inicioBase =
        disponibilidade.get(
          maquinaId,
        ) ||
        dataValida(
          inicioSimulacao,
        );

      const inicio =
        normalizarInicioCenario(
          inicioBase,
          inicioSimulacao,
          horasDia,
        );

      const fim =
        somarHorasProdutivas(
          inicio,
          item.horasTotais,
          horasDia,
          inicioSimulacao,
        );

      resultado.set(
        item.produto_id,
        {
          inicio,
          fim,
          horasDia,
        },
      );

      disponibilidade.set(
        maquinaId,
        fim,
      );
    },
  );

  return resultado;
}