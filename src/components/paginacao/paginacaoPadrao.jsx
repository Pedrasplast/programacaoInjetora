import React, {
  useMemo,
} from "react";

import {
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
} from "lucide-react";

import "./PaginacaoPadrao.css";


function gerarPaginasVisiveis(
  paginaAtual,
  totalPaginas,
) {
  if (
    totalPaginas <=
    7
  ) {
    return Array.from(
      {
        length:
          totalPaginas,
      },
      (
        _,
        indice,
      ) =>
        indice + 1,
    );
  }


  if (
    paginaAtual <=
    4
  ) {
    return [
      1,
      2,
      3,
      4,
      5,
      "ellipsis-right",
      totalPaginas,
    ];
  }


  if (
    paginaAtual >=
    totalPaginas - 3
  ) {
    return [
      1,
      "ellipsis-left",
      totalPaginas - 4,
      totalPaginas - 3,
      totalPaginas - 2,
      totalPaginas - 1,
      totalPaginas,
    ];
  }


  return [
    1,
    "ellipsis-left",
    paginaAtual - 1,
    paginaAtual,
    paginaAtual + 1,
    "ellipsis-right",
    totalPaginas,
  ];
}


function PaginacaoPadrao({
  paginaAtual = 1,
  totalPaginas = 1,
  totalItens = 0,
  itensPorPagina = 10,
  onPaginaChange,
  mostrarContagem = true,
  textoItem = "item",
  className = "",
}) {

  const paginasVisiveis =
    useMemo(
      () =>
        gerarPaginasVisiveis(
          paginaAtual,
          totalPaginas,
        ),
      [
        paginaAtual,
        totalPaginas,
      ],
    );


  const inicio =
    totalItens ===
      0
      ? 0
      : (
          paginaAtual -
          1
        ) *
          itensPorPagina +
        1;


  const fim =
    Math.min(
      paginaAtual *
        itensPorPagina,
      totalItens,
    );


  function irParaPagina(
    pagina,
  ) {
    if (
      typeof onPaginaChange !==
      "function"
    ) {
      return;
    }


    const destino =
      Math.min(
        Math.max(
          Number(
            pagina,
          ) ||
            1,
          1,
        ),
        totalPaginas,
      );


    if (
      destino ===
      paginaAtual
    ) {
      return;
    }


    onPaginaChange(
      destino,
    );
  }


  if (
    totalPaginas <=
      1 &&
    !mostrarContagem
  ) {
    return null;
  }


  return (
    <nav
      className={
        `paginacao-padrao ${
          className
        }`
          .trim()
      }
      aria-label="Paginação"
    >

      {mostrarContagem && (
        <div className="paginacao-padrao-info">

          <span>
            Exibindo
          </span>

          <strong>
            {inicio}
            {" a "}
            {fim}
          </strong>

          <span>
            de
          </span>

          <strong>
            {totalItens}
          </strong>

          <span>
            {totalItens ===
              1
              ? textoItem
              : `${textoItem}s`}
          </span>

        </div>
      )}


      {totalPaginas >
        1 && (
        <div className="paginacao-padrao-controles">

          <button
            type="button"
            className="paginacao-padrao-nav"
            disabled={
              paginaAtual <=
              1
            }
            onClick={
              () =>
                irParaPagina(
                  paginaAtual -
                    1,
                )
            }
          >

            <ChevronLeft
              size={16}
            />

            <span>
              Anterior
            </span>

          </button>


          <div className="paginacao-padrao-paginas">

            {paginasVisiveis.map(
              (
                item,
                indice,
              ) => {

                if (
                  typeof item ===
                  "string"
                ) {
                  return (
                    <span
                      key={
                        `${item}-${indice}`
                      }
                      className="paginacao-padrao-ellipsis"
                      aria-hidden="true"
                    >

                      <MoreHorizontal
                        size={16}
                      />

                    </span>
                  );
                }


                const ativa =
                  item ===
                  paginaAtual;


                return (
                  <button
                    key={
                      item
                    }
                    type="button"
                    className={
                      ativa
                        ? "paginacao-padrao-pagina active"
                        : "paginacao-padrao-pagina"
                    }
                    aria-current={
                      ativa
                        ? "page"
                        : undefined
                    }
                    onClick={
                      () =>
                        irParaPagina(
                          item,
                        )
                    }
                  >
                    {
                      item
                    }
                  </button>
                );
              },
            )}

          </div>


          <button
            type="button"
            className="paginacao-padrao-nav"
            disabled={
              paginaAtual >=
              totalPaginas
            }
            onClick={
              () =>
                irParaPagina(
                  paginaAtual +
                    1,
                )
            }
          >

            <span>
              Próxima
            </span>

            <ChevronRight
              size={16}
            />

          </button>

        </div>
      )}


      {totalPaginas >
        1 && (
        <div className="paginacao-padrao-pagina-atual">

          <span>
            Página
          </span>

          <strong>
            {paginaAtual}
            {" de "}
            {totalPaginas}
          </strong>

        </div>
      )}

    </nav>
  );
}


export default PaginacaoPadrao;