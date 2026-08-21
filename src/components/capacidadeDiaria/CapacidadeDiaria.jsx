import React, {
  useMemo,
} from "react";

import {
  Clock3,
  Gauge,
} from "lucide-react";

import "./CapacidadeDiaria.css";


function formatarQuantidade(
  valor,
) {
  if (
    valor === null ||
    valor === undefined ||
    !Number.isFinite(
      Number(
        valor,
      ),
    )
  ) {
    return "-";
  }


  return Math.round(
    Number(
      valor,
    ),
  ).toLocaleString(
    "pt-BR",
    {
      maximumFractionDigits:
        0,
    },
  );
}


function formatarNumero(
  valor,
  casas = 2,
) {
  if (
    valor === null ||
    valor === undefined ||
    !Number.isFinite(
      Number(
        valor,
      ),
    )
  ) {
    return "-";
  }


  return Number(
    valor,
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


function CapacidadeDiaria({
  cicloSegundos,
  cavidades,
  eficienciaPercentual,
}) {
  const capacidade =
    useMemo(
      () => {
        const ciclo =
          Number(
            cicloSegundos,
          );

        const cavidadesNumero =
          Number(
            cavidades,
          );

        const eficiencia =
          Number(
            eficienciaPercentual,
          );


        if (
          !Number.isFinite(
            ciclo,
          ) ||
          ciclo <=
            0 ||
          !Number.isFinite(
            cavidadesNumero,
          ) ||
          cavidadesNumero <=
            0 ||
          !Number.isFinite(
            eficiencia,
          ) ||
          eficiencia <=
            0
        ) {
          return null;
        }


        const pecasHora =
          (
            3600 /
            ciclo
          ) *
          cavidadesNumero *
          (
            eficiencia /
            100
          );


        return {
          pecasHora,

          horas17:
            pecasHora *
            17,

          horas22:
            pecasHora *
            22,

          horas24:
            pecasHora *
            24,
        };
      },
      [
        cicloSegundos,
        cavidades,
        eficienciaPercentual,
      ],
    );


  if (
    !capacidade
  ) {
    return (
      <section className="capacidade-diaria-card capacidade-diaria-card-vazio">

        <div className="capacidade-diaria-header">

          <div className="capacidade-diaria-icon">

            <Gauge
              size={21}
            />

          </div>


          <div>

            <h2>
              Capacidade de produção
            </h2>

            <p>
              Aguardando ciclo, cavidades e eficiência válidos.
            </p>

          </div>

        </div>

      </section>
    );
  }


  return (
    <section className="capacidade-diaria-card">

      <div className="capacidade-diaria-header">

        <div className="capacidade-diaria-icon">

          <Gauge
            size={21}
          />

        </div>


        <div>

          <h2>
            Capacidade de produção
          </h2>

          <p>
            Estimativa automática com base no ciclo atual,
            cavidades e eficiência da injetora.
          </p>

        </div>

      </div>


      <div className="capacidade-diaria-grid">

        <div className="capacidade-diaria-item capacidade-diaria-item-principal">

          <div className="capacidade-diaria-item-topo">

            <Gauge
              size={18}
            />

            <span>
              Por hora
            </span>

          </div>


          <strong>
            {
              formatarQuantidade(
                capacidade.pecasHora,
              )
            }
          </strong>

          <small>
            peças/h
          </small>

        </div>


        <div className="capacidade-diaria-item">

          <div className="capacidade-diaria-item-topo">

            <Clock3
              size={18}
            />

            <span>
              Produção em 17h
            </span>

          </div>


          <strong>
            {
              formatarQuantidade(
                capacidade.horas17,
              )
            }
          </strong>

          <small>
            peças
          </small>

        </div>


        <div className="capacidade-diaria-item">

          <div className="capacidade-diaria-item-topo">

            <Clock3
              size={18}
            />

            <span>
              Produção em 22h
            </span>

          </div>


          <strong>
            {
              formatarQuantidade(
                capacidade.horas22,
              )
            }
          </strong>

          <small>
            peças
          </small>

        </div>


        <div className="capacidade-diaria-item">

          <div className="capacidade-diaria-item-topo">

            <Clock3
              size={18}
            />

            <span>
              Produção em 24h
            </span>

          </div>


          <strong>
            {
              formatarQuantidade(
                capacidade.horas24,
              )
            }
          </strong>

          <small>
            peças
          </small>

        </div>

      </div>


      <div className="capacidade-diaria-base">

        <span>
          Base do cálculo
        </span>

        <strong>
          Ciclo {
            formatarNumero(
              cicloSegundos,
              3,
            )
          } s
          {" • "}
          {
            formatarQuantidade(
              cavidades,
            )
          } cavidade(s)
          {" • "}
          {
            formatarNumero(
              eficienciaPercentual,
              2,
            )
          }% eficiência
        </strong>

      </div>

    </section>
  );
}


export default CapacidadeDiaria;