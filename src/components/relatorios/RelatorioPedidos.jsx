import React, {
  useMemo,
  useState,
} from "react";

import {
  FileSpreadsheet,
  FileText,
  Filter,
  LoaderCircle,
  Search,
} from "lucide-react";

import * as XLSX from "xlsx";

import {
  jsPDF,
} from "jspdf";

import autoTable
  from "jspdf-autotable";

import "./RelatorioPedidos.css";


/* =========================================================
   DATA LOCAL
========================================================= */

function obterHojeLocal() {
  const agora =
    new Date();


  const ano =
    agora.getFullYear();


  const mes =
    String(
      agora.getMonth() +
      1,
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
   ENTREGA ATRASADA
========================================================= */

function pedidoEstaAtrasado(
  pedido,
) {
  const ativo =
    pedido?.status ===
      "aberto" ||
    pedido?.status ===
      "parcial";


  if (
    !ativo ||
    !pedido?.data_entrega
  ) {
    return false;
  }


  return (
    String(
      pedido.data_entrega,
    ).slice(
      0,
      10,
    ) <
    obterHojeLocal()
  );
}


/* =========================================================
   FORMATAÇÃO
========================================================= */

function formatarNumero(
  valor,
) {
  return Number(
    valor ||
    0,
  ).toLocaleString(
    "pt-BR",
    {
      maximumFractionDigits:
        3,
    },
  );
}


function formatarData(
  valor,
) {
  if (
    !valor
  ) {
    return "-";
  }


  const texto =
    String(
      valor,
    ).slice(
      0,
      10,
    );


  const partes =
    texto.split(
      "-",
    );


  if (
    partes.length !==
    3
  ) {
    return texto;
  }


  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}


function nomeArquivoData() {
  const agora =
    new Date();


  const ano =
    agora.getFullYear();


  const mes =
    String(
      agora.getMonth() +
      1,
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


  const hora =
    String(
      agora.getHours(),
    ).padStart(
      2,
      "0",
    );


  const minuto =
    String(
      agora.getMinutes(),
    ).padStart(
      2,
      "0",
    );


  return `${ano}${mes}${dia}_${hora}${minuto}`;
}


function obterPrioridadeTexto(
  valor,
) {
  switch (
    Number(
      valor,
    )
  ) {
    case 1:
      return "Urgente";

    case 2:
      return "Alta";

    case 3:
      return "Normal";

    case 4:
      return "Baixa";

    default:
      return "Muito baixa";
  }
}


function obterStatusTexto(
  pedido,
) {
  if (
    pedidoEstaAtrasado(
      pedido,
    )
  ) {
    return "Atrasado";
  }


  switch (
    pedido?.status
  ) {
    case "aberto":
      return "Aberto";

    case "parcial":
      return "Parcial";

    case "atendido":
      return "Atendido";

    case "cancelado":
      return "Cancelado";

    default:
      return pedido?.status ||
        "-";
  }
}


/* =========================================================
   COMPONENTE
========================================================= */

function RelatorioPedidos({
  pedidos = [],
}) {
  const [
    status,
    setStatus,
  ] =
    useState(
      "aberto",
    );


  const [
    dataInicial,
    setDataInicial,
  ] =
    useState(
      "",
    );


  const [
    dataFinal,
    setDataFinal,
  ] =
    useState(
      "",
    );


  const [
    cliente,
    setCliente,
  ] =
    useState(
      "",
    );


  const [
    filtrosAplicados,
    setFiltrosAplicados,
  ] =
    useState({
      status:
        "aberto",

      dataInicial:
        "",

      dataFinal:
        "",

      cliente:
        "",
    });


  const [
    gerado,
    setGerado,
  ] =
    useState(
      false,
    );


  const [
    exportando,
    setExportando,
  ] =
    useState(
      "",
    );


  /* =====================================================
     PEDIDOS FILTRADOS
  ===================================================== */

  const pedidosRelatorio =
    useMemo(
      () => {
        if (
          !gerado
        ) {
          return [];
        }


        const termoCliente =
          filtrosAplicados
            .cliente
            .trim()
            .toLowerCase();


        return pedidos.filter(
          (
            pedido,
          ) => {
            if (
              filtrosAplicados.status ===
              "atrasados"
            ) {
              if (
                !pedidoEstaAtrasado(
                  pedido,
                )
              ) {
                return false;
              }

            } else if (
              filtrosAplicados.status !==
                "todos" &&
              pedido.status !==
                filtrosAplicados.status
            ) {
              return false;
            }


            const dataEntrega =
              pedido.data_entrega
                ? String(
                    pedido.data_entrega,
                  ).slice(
                    0,
                    10,
                  )
                : "";


            if (
              filtrosAplicados.dataInicial &&
              (
                !dataEntrega ||
                dataEntrega <
                  filtrosAplicados.dataInicial
              )
            ) {
              return false;
            }


            if (
              filtrosAplicados.dataFinal &&
              (
                !dataEntrega ||
                dataEntrega >
                  filtrosAplicados.dataFinal
              )
            ) {
              return false;
            }


            if (
              termoCliente &&
              !String(
                pedido.cliente_nome ||
                "",
              )
                .toLowerCase()
                .includes(
                  termoCliente,
                )
            ) {
              return false;
            }


            return true;
          },
        );
      },
      [
        pedidos,
        gerado,
        filtrosAplicados,
      ],
    );


  /* =====================================================
     LINHAS DO RELATÓRIO

     Uma linha por ITEM de pedido.
  ===================================================== */

  const linhasRelatorio =
    useMemo(
      () =>
        pedidosRelatorio.flatMap(
          (
            pedido,
          ) => {
            if (
              !pedido.itens ||
              pedido.itens.length ===
                0
            ) {
              return [
                {
                  status:
                    obterStatusTexto(
                      pedido,
                    ),

                  pedido:
                    pedido.numero_pedido ||
                    "",

                  cliente:
                    pedido.cliente_nome ||
                    "",

                  dataPedido:
                    formatarData(
                      pedido.data_pedido,
                    ),

                  dataEntrega:
                    formatarData(
                      pedido.data_entrega,
                    ),

                  prioridade:
                    obterPrioridadeTexto(
                      pedido.prioridade,
                    ),

                  codigoProduto:
                    "",

                  descricaoProduto:
                    "",

                  unidade:
                    "",

                  quantidade:
                    0,

                  atendido:
                    0,

                  pendente:
                    0,

                  observacao:
                    pedido.observacao_omie ||
                    "",
                },
              ];
            }


            return pedido.itens.map(
              (
                item,
              ) => ({
                status:
                  obterStatusTexto(
                    pedido,
                  ),

                pedido:
                  pedido.numero_pedido ||
                  "",

                cliente:
                  pedido.cliente_nome ||
                  "",

                dataPedido:
                  formatarData(
                    pedido.data_pedido,
                  ),

                dataEntrega:
                  formatarData(
                    pedido.data_entrega,
                  ),

                prioridade:
                  obterPrioridadeTexto(
                    pedido.prioridade,
                  ),

                codigoProduto:
                  item.produto
                    ?.codigo ||
                  "",

                descricaoProduto:
                  item.produto
                    ?.descricao ||
                  "",

                unidade:
                  item.produto
                    ?.unidade ||
                  "",

                quantidade:
                  Number(
                    item.quantidade ||
                    0,
                  ),

                atendido:
                  Number(
                    item.quantidade_atendida ||
                    0,
                  ),

                pendente:
                  Number(
                    item.quantidade_pendente ||
                    0,
                  ),

                observacao:
                  pedido.observacao_omie ||
                  "",
              }),
            );
          },
        ),
      [
        pedidosRelatorio,
      ],
    );


  /* =====================================================
     RESUMO
  ===================================================== */

  const resumo =
    useMemo(
      () => {
        const clientes =
          new Set();


        let quantidadePedido =
          0;


        let quantidadeAtendida =
          0;


        let quantidadePendente =
          0;


        pedidosRelatorio.forEach(
          (
            pedido,
          ) => {
            if (
              pedido.cliente_nome
            ) {
              clientes.add(
                pedido.cliente_nome,
              );
            }
          },
        );


        linhasRelatorio.forEach(
          (
            linha,
          ) => {
            quantidadePedido +=
              Number(
                linha.quantidade ||
                0,
              );


            quantidadeAtendida +=
              Number(
                linha.atendido ||
                0,
              );


            quantidadePendente +=
              Number(
                linha.pendente ||
                0,
              );
          },
        );


        return {
          pedidos:
            pedidosRelatorio.length,

          clientes:
            clientes.size,

          itens:
            linhasRelatorio.length,

          quantidadePedido,

          quantidadeAtendida,

          quantidadePendente,
        };
      },
      [
        pedidosRelatorio,
        linhasRelatorio,
      ],
    );


  /* =====================================================
     GERAR
  ===================================================== */

  function gerarRelatorio() {
    setFiltrosAplicados({
      status,

      dataInicial,

      dataFinal,

      cliente:
        cliente.trim(),
    });


    setGerado(
      true,
    );
  }


  /* =====================================================
     EXCEL
  ===================================================== */

  async function exportarExcel() {
    if (
      linhasRelatorio.length ===
      0
    ) {
      return;
    }


    setExportando(
      "excel",
    );


    try {
      const workbook =
        XLSX.utils.book_new();


      const resumoDados =
        [
          [
            "RELATÓRIO DE PEDIDOS",
          ],

          [],

          [
            "Status",
            filtrosAplicados.status,
          ],

          [
            "Data inicial de entrega",
            filtrosAplicados.dataInicial
              ? formatarData(
                  filtrosAplicados.dataInicial,
                )
              : "Todas",
          ],

          [
            "Data final de entrega",
            filtrosAplicados.dataFinal
              ? formatarData(
                  filtrosAplicados.dataFinal,
                )
              : "Todas",
          ],

          [
            "Cliente",
            filtrosAplicados.cliente ||
            "Todos",
          ],

          [],

          [
            "Pedidos",
            resumo.pedidos,
          ],

          [
            "Clientes",
            resumo.clientes,
          ],

          [
            "Itens",
            resumo.itens,
          ],

          [
            "Qtd. pedida",
            resumo.quantidadePedido,
          ],

          [
            "Qtd. atendida",
            resumo.quantidadeAtendida,
          ],

          [
            "Qtd. pendente",
            resumo.quantidadePendente,
          ],
        ];


      const sheetResumo =
        XLSX.utils.aoa_to_sheet(
          resumoDados,
        );


      sheetResumo[
        "!cols"
      ] = [
        {
          wch:
            28,
        },
        {
          wch:
            28,
        },
      ];


      XLSX.utils.book_append_sheet(
        workbook,
        sheetResumo,
        "Resumo",
      );


      const dadosExcel =
        linhasRelatorio.map(
          (
            linha,
          ) => ({
            Status:
              linha.status,

            "Pedido Omie":
              linha.pedido,

            Cliente:
              linha.cliente,

            "Data Pedido":
              linha.dataPedido,

            "Data Entrega":
              linha.dataEntrega,

            Prioridade:
              linha.prioridade,

            "Código Produto":
              linha.codigoProduto,

            Produto:
              linha.descricaoProduto,

            Unidade:
              linha.unidade,

            "Qtd. Pedido":
              linha.quantidade,

            "Qtd. Atendida":
              linha.atendido,

            "Qtd. Pendente":
              linha.pendente,

            Observação:
              linha.observacao,
          }),
        );


      const sheetPedidos =
        XLSX.utils.json_to_sheet(
          dadosExcel,
        );


      sheetPedidos[
        "!cols"
      ] = [
        {
          wch:
            12,
        },
        {
          wch:
            14,
        },
        {
          wch:
            32,
        },
        {
          wch:
            14,
        },
        {
          wch:
            14,
        },
        {
          wch:
            14,
        },
        {
          wch:
            18,
        },
        {
          wch:
            52,
        },
        {
          wch:
            10,
        },
        {
          wch:
            14,
        },
        {
          wch:
            14,
        },
        {
          wch:
            14,
        },
        {
          wch:
            40,
        },
      ];


      XLSX.utils.book_append_sheet(
        workbook,
        sheetPedidos,
        "Pedidos",
      );


      XLSX.writeFile(
        workbook,
        `relatorio_pedidos_${nomeArquivoData()}.xlsx`,
      );

    } finally {
      setExportando(
        "",
      );
    }
  }


  /* =====================================================
     PDF
  ===================================================== */

  async function exportarPdf() {
    if (
      linhasRelatorio.length ===
      0
    ) {
      return;
    }


    setExportando(
      "pdf",
    );


    try {
      const doc =
        new jsPDF({
          orientation:
            "landscape",

          unit:
            "mm",

          format:
            "a4",
        });


      /* ===============================================
         CABEÇALHO DO PDF
      =============================================== */

      doc.setFont(
        "helvetica",
        "bold",
      );


      doc.setFontSize(
        16.5,
      );


      doc.text(
        "Relatório de Pedidos",
        12,
        14,
      );


      doc.setFont(
        "helvetica",
        "normal",
      );


      doc.setFontSize(
        9.2,
      );


      const filtroStatus =
        filtrosAplicados.status ===
          "todos"
          ? "Todos"
          : filtrosAplicados.status;


      const periodo =
        filtrosAplicados.dataInicial ||
        filtrosAplicados.dataFinal
          ? `${
              filtrosAplicados.dataInicial
                ? formatarData(
                    filtrosAplicados.dataInicial,
                  )
                : "início"
            } até ${
              filtrosAplicados.dataFinal
                ? formatarData(
                    filtrosAplicados.dataFinal,
                  )
                : "fim"
            }`
          : "Todas as datas";


      doc.text(
        `Status: ${filtroStatus}`,
        12,
        21,
      );


      doc.text(
        `Entrega: ${periodo}`,
        72,
        21,
      );


      doc.text(
        `Cliente: ${filtrosAplicados.cliente || "Todos"}`,
        156,
        21,
      );


      doc.setFont(
        "helvetica",
        "bold",
      );


      doc.setFontSize(
        9.4,
      );


      doc.text(
        `Pedidos: ${resumo.pedidos}`,
        12,
        27,
      );


      doc.text(
        `Clientes: ${resumo.clientes}`,
        52,
        27,
      );


      doc.text(
        `Itens: ${resumo.itens}`,
        92,
        27,
      );


      doc.text(
        `Qtd. pedida: ${formatarNumero(resumo.quantidadePedido)}`,
        126,
        27,
      );


      /* ===============================================
         TABELA DO PDF

         Colunas removidas:
         - Prioridade
         - Atendido
         - Pendente

         Incluído:
         - Observação do pedido
      =============================================== */

      autoTable(
        doc,
        {
          startY:
            32,

          margin: {
            left:
              10,

            right:
              10,

            bottom:
              12,
          },

          styles: {
            font:
              "helvetica",

            fontSize:
              8.2,

            cellPadding:
              2,

            overflow:
              "linebreak",

            valign:
              "middle",

            lineWidth:
              0.1,
          },

          headStyles: {
            fontStyle:
              "bold",

            fontSize:
              8.4,

            halign:
              "left",

            valign:
              "middle",

            cellPadding:
              2.2,
          },

          bodyStyles: {
            fontSize:
              8.2,
          },

          alternateRowStyles: {
            fillColor: [
              248,
              250,
              252,
            ],
          },

          head: [
            [
              "Status",
              "Pedido",
              "Cliente",
              "Entrega",
              "Código",
              "Produto",
              "Quantidade",
              "Observação",
            ],
          ],

          body:
            linhasRelatorio.map(
              (
                linha,
              ) => [
                linha.status,
                linha.pedido,
                linha.cliente,
                linha.dataEntrega,
                linha.codigoProduto,
                linha.descricaoProduto,
                formatarNumero(
                  linha.quantidade,
                ),
                linha.observacao ||
                  "-",
              ],
            ),

          columnStyles: {
            0: {
              cellWidth:
                18,
            },

            1: {
              cellWidth:
                18,
            },

            2: {
              cellWidth:
                38,
            },

            3: {
              cellWidth:
                20,
            },

            4: {
              cellWidth:
                24,
            },

            5: {
              cellWidth:
                70,
            },

            6: {
              cellWidth:
                20,

              halign:
                "right",
            },

            7: {
              cellWidth:
                69,
            },
          },

          didDrawPage: () => {
            const pagina =
              doc.getNumberOfPages();


            doc.setFont(
              "helvetica",
              "normal",
            );


            doc.setFontSize(
              8,
            );


            doc.text(
              `Página ${pagina}`,
              doc.internal.pageSize.getWidth() -
                27,
              doc.internal.pageSize.getHeight() -
                5,
            );
          },
        },
      );


      doc.save(
        `relatorio_pedidos_${nomeArquivoData()}.pdf`,
      );

    } finally {
      setExportando(
        "",
      );
    }
  }


  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <section className="relatorio-pedidos">

      <div className="relatorio-pedidos-header">

        <div>

          <span>
            RELATÓRIO
          </span>

          <h2>
            Relatório de pedidos
          </h2>

          <p>
            Gere uma visão consolidada por status e exporte
            todos os resultados para Excel ou PDF.
          </p>

        </div>

      </div>


      <div className="relatorio-pedidos-filtros">

        <div className="relatorio-pedidos-field">

          <label>
            Status do pedido
          </label>

          <select
            value={
              status
            }
            onChange={(
              event,
            ) =>
              setStatus(
                event.target.value,
              )
            }
          >
            <option value="aberto">
              Abertos
            </option>

            <option value="atrasados">
              Entregas atrasadas
            </option>

            <option value="parcial">
              Parciais
            </option>

            <option value="atendido">
              Atendidos
            </option>

            <option value="cancelado">
              Cancelados
            </option>

            <option value="todos">
              Todos
            </option>

          </select>

        </div>


        <div className="relatorio-pedidos-field">

          <label>
            Entrega de
          </label>

          <input
            type="date"
            value={
              dataInicial
            }
            onChange={(
              event,
            ) =>
              setDataInicial(
                event.target.value,
              )
            }
          />

        </div>


        <div className="relatorio-pedidos-field">

          <label>
            Entrega até
          </label>

          <input
            type="date"
            value={
              dataFinal
            }
            onChange={(
              event,
            ) =>
              setDataFinal(
                event.target.value,
              )
            }
          />

        </div>


        <div className="relatorio-pedidos-field relatorio-pedidos-field-cliente">

          <label>
            Cliente
          </label>

          <div className="relatorio-pedidos-search">

            <Search
              size={16}
            />

            <input
              type="text"
              placeholder="Todos os clientes"
              value={
                cliente
              }
              onChange={(
                event,
              ) =>
                setCliente(
                  event.target.value,
                )
              }
            />

          </div>

        </div>


        <button
          type="button"
          className="relatorio-pedidos-gerar"
          onClick={
            gerarRelatorio
          }
        >
          <Filter
            size={17}
          />

          Gerar relatório
        </button>

      </div>


      {gerado && (
        <>

          <div className="relatorio-pedidos-resumo">

            <div>

              <span>
                Pedidos
              </span>

              <strong>
                {resumo.pedidos}
              </strong>

            </div>


            <div>

              <span>
                Clientes
              </span>

              <strong>
                {resumo.clientes}
              </strong>

            </div>


            <div>

              <span>
                Itens
              </span>

              <strong>
                {resumo.itens}
              </strong>

            </div>


            <div>

              <span>
                Qtd. pedida
              </span>

              <strong>
                {
                  formatarNumero(
                    resumo.quantidadePedido,
                  )
                }
              </strong>

            </div>


            <div>

              <span>
                Qtd. pendente
              </span>

              <strong>
                {
                  formatarNumero(
                    resumo.quantidadePendente,
                  )
                }
              </strong>

            </div>

          </div>


          <div className="relatorio-pedidos-exportacao">

            <span>
              {
                linhasRelatorio.length ===
                  0
                  ? "Nenhum resultado para os filtros selecionados."
                  : `${linhasRelatorio.length} linha(s) de item serão exportadas.`
              }
            </span>


            <div>

              <button
                type="button"
                className="relatorio-exportar-excel"
                disabled={
                  linhasRelatorio.length ===
                    0 ||
                  Boolean(
                    exportando,
                  )
                }
                onClick={
                  exportarExcel
                }
              >
                {
                  exportando ===
                    "excel"
                    ? (
                      <LoaderCircle
                        size={17}
                        className="app-spinner"
                      />
                    )
                    : (
                      <FileSpreadsheet
                        size={17}
                      />
                    )
                }

                Excel
              </button>


              <button
                type="button"
                className="relatorio-exportar-pdf"
                disabled={
                  linhasRelatorio.length ===
                    0 ||
                  Boolean(
                    exportando,
                  )
                }
                onClick={
                  exportarPdf
                }
              >
                {
                  exportando ===
                    "pdf"
                    ? (
                      <LoaderCircle
                        size={17}
                        className="app-spinner"
                      />
                    )
                    : (
                      <FileText
                        size={17}
                      />
                    )
                }

                PDF
              </button>

            </div>

          </div>


          {linhasRelatorio.length >
            0 && (
            <div className="relatorio-pedidos-preview">

              <table>

                <thead>

                  <tr>

                    <th>
                      Status
                    </th>

                    <th>
                      Pedido
                    </th>

                    <th>
                      Cliente
                    </th>

                    <th>
                      Entrega
                    </th>

                    <th>
                      Produto
                    </th>

                    <th>
                      Qtd.
                    </th>

                    <th>
                      Pendente
                    </th>

                  </tr>

                </thead>


                <tbody>

                  {linhasRelatorio
                    .slice(
                      0,
                      20,
                    )
                    .map(
                      (
                        linha,
                        indice,
                      ) => (
                        <tr
                          key={
                            `${linha.pedido}-${linha.codigoProduto}-${indice}`
                          }
                        >

                          <td>
                            {
                              linha.status
                            }
                          </td>

                          <td>
                            {
                              linha.pedido
                            }
                          </td>

                          <td>
                            {
                              linha.cliente
                            }
                          </td>

                          <td>
                            {
                              linha.dataEntrega
                            }
                          </td>

                          <td>

                            <strong>
                              {
                                linha.codigoProduto
                              }
                            </strong>

                            <span>
                              {
                                linha.descricaoProduto
                              }
                            </span>

                          </td>

                          <td>
                            {
                              formatarNumero(
                                linha.quantidade,
                              )
                            }
                          </td>

                          <td>
                            {
                              formatarNumero(
                                linha.pendente,
                              )
                            }
                          </td>

                        </tr>
                      ),
                    )}

                </tbody>

              </table>


              {linhasRelatorio.length >
                20 && (
                <div className="relatorio-pedidos-preview-info">
                  Pré-visualização das primeiras 20 linhas.
                  O Excel e o PDF incluem todas as {
                    linhasRelatorio.length
                  } linhas.
                </div>
              )}

            </div>
          )}

        </>
      )}

    </section>
  );
}


export default RelatorioPedidos;