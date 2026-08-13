import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  CirclePlus,
  Edit3,
  LoaderCircle,
  PackagePlus,
  RefreshCw,
  Save,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";

import {
  supabase,
} from "../../lib/supabaseClient";

import "./PedidosPage.css";


/* =========================================================
   FORMULÁRIO INICIAL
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


function criarItemVazio() {
  return {
    id: null,
    produto_id: "",
    quantidade: "",
    quantidade_atendida: "0",
    observacao: "",
  };
}


function criarFormularioInicial() {
  return {
    id: null,

    numero_pedido: "",

    cliente_codigo_omie: "",

    cliente_nome: "",

    data_pedido:
      obterHojeLocal(),

    data_entrega: "",

    status: "aberto",

    prioridade: 3,

    observacao: "",

    itens: [
      criarItemVazio(),
    ],
  };
}


/* =========================================================
   FORMATAÇÃO
========================================================= */

function formatarNumero(
  valor,
) {
  return Number(
    valor || 0,
  ).toLocaleString(
    "pt-BR",
    {
      maximumFractionDigits: 3,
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

  const [
    ano,
    mes,
    dia,
  ] =
    String(
      valor,
    )
      .split("-")
      .map(
        Number,
      );

  if (
    !ano ||
    !mes ||
    !dia
  ) {
    return valor;
  }

  return new Intl.DateTimeFormat(
    "pt-BR",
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

function PedidosPage() {
  const [
    produtos,
    setProdutos,
  ] =
    useState([]);

  const [
    pedidos,
    setPedidos,
  ] =
    useState([]);

  const [
    formulario,
    setFormulario,
  ] =
    useState(
      criarFormularioInicial(),
    );

  const [
    busca,
    setBusca,
  ] =
    useState("");

  const [
    filtroStatus,
    setFiltroStatus,
  ] =
    useState("todos");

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
    excluindoId,
    setExcluindoId,
  ] =
    useState(null);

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
     CARREGAR PRODUTOS E PEDIDOS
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

        try {
          const [
            resultadoProdutos,
            resultadoPedidos,
            resultadoItens,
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
                    unidade,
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
                  "pedidos",
                )
                .select(
                  `
                    id,
                    codigo_omie,
                    numero_pedido,
                    cliente_codigo_omie,
                    cliente_nome,
                    data_pedido,
                    data_entrega,
                    status,
                    prioridade,
                    origem,
                    observacao,
                    created_at,
                    updated_at
                  `,
                )
                .order(
                  "data_entrega",
                  {
                    ascending:
                      true,

                    nullsFirst:
                      false,
                  },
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
                  "pedido_itens",
                )
                .select(
                  `
                    id,
                    pedido_id,
                    produto_id,
                    sequencia,
                    quantidade,
                    quantidade_atendida,
                    codigo_item_omie,
                    observacao
                  `,
                )
                .order(
                  "sequencia",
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
            resultadoPedidos.error
          ) {
            throw resultadoPedidos.error;
          }


          if (
            resultadoItens.error
          ) {
            throw resultadoItens.error;
          }


          const listaProdutos =
            resultadoProdutos.data ||
            [];

          const listaPedidos =
            resultadoPedidos.data ||
            [];

          const listaItens =
            resultadoItens.data ||
            [];


          const mapaProdutos =
            new Map(
              listaProdutos.map(
                (
                  produto,
                ) => [
                  produto.id,
                  produto,
                ],
              ),
            );


          const pedidosMontados =
            listaPedidos.map(
              (
                pedido,
              ) => {
                const itensPedido =
                  listaItens
                    .filter(
                      (
                        item,
                      ) =>
                        item.pedido_id ===
                        pedido.id,
                    )
                    .map(
                      (
                        item,
                      ) => ({
                        ...item,

                        produto:
                          mapaProdutos.get(
                            item.produto_id,
                          ) ||
                          null,

                        quantidade_pendente:
                          Math.max(
                            Number(
                              item.quantidade ||
                              0,
                            ) -
                            Number(
                              item.quantidade_atendida ||
                              0,
                            ),
                            0,
                          ),
                      }),
                    );


                const quantidadeTotal =
                  itensPedido.reduce(
                    (
                      total,
                      item,
                    ) =>
                      total +
                      Number(
                        item.quantidade ||
                        0,
                      ),
                    0,
                  );


                const quantidadePendente =
                  itensPedido.reduce(
                    (
                      total,
                      item,
                    ) =>
                      total +
                      Number(
                        item.quantidade_pendente ||
                        0,
                      ),
                    0,
                  );


                return {
                  ...pedido,

                  itens:
                    itensPedido,

                  quantidade_total:
                    quantidadeTotal,

                  quantidade_pendente:
                    quantidadePendente,
                };
              },
            );


          setProdutos(
            listaProdutos,
          );

          setPedidos(
            pedidosMontados,
          );
        } catch (
          error
        ) {
          console.error(
            "Erro ao carregar pedidos:",
            error,
          );

          setErro(
            "Não foi possível carregar os pedidos.",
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
     ALTERAR CAMPO DO PEDIDO
  ===================================================== */

  const alterarCampo =
    useCallback(
      (
        campo,
        valor,
      ) => {
        setFormulario(
          (
            atual,
          ) => ({
            ...atual,

            [campo]:
              valor,
          }),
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
     ALTERAR ITEM
  ===================================================== */

  const alterarItem =
    useCallback(
      (
        indice,
        campo,
        valor,
      ) => {
        setFormulario(
          (
            atual,
          ) => {
            const itens =
              atual.itens.map(
                (
                  item,
                  indiceAtual,
                ) =>
                  indiceAtual ===
                  indice
                    ? {
                        ...item,

                        [campo]:
                          valor,
                      }
                    : item,
              );


            return {
              ...atual,

              itens,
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
     ADICIONAR ITEM
  ===================================================== */

  const adicionarItem =
    useCallback(
      () => {
        setFormulario(
          (
            atual,
          ) => ({
            ...atual,

            itens: [
              ...atual.itens,

              criarItemVazio(),
            ],
          }),
        );
      },
      [],
    );


  /* =====================================================
     REMOVER ITEM
  ===================================================== */

  const removerItem =
    useCallback(
      (
        indice,
      ) => {
        setFormulario(
          (
            atual,
          ) => {
            if (
              atual.itens.length <=
              1
            ) {
              return {
                ...atual,

                itens: [
                  criarItemVazio(),
                ],
              };
            }


            return {
              ...atual,

              itens:
                atual.itens.filter(
                  (
                    _,
                    indiceAtual,
                  ) =>
                    indiceAtual !==
                    indice,
                ),
            };
          },
        );
      },
      [],
    );


  /* =====================================================
     LIMPAR FORMULÁRIO
  ===================================================== */

  const limparFormulario =
    useCallback(
      () => {
        setFormulario(
          criarFormularioInicial(),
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
     EDITAR PEDIDO
  ===================================================== */

  const editarPedido =
    useCallback(
      (
        pedido,
      ) => {
        setFormulario({
          id:
            pedido.id,

          numero_pedido:
            pedido.numero_pedido ||
            "",

          cliente_codigo_omie:
            pedido.cliente_codigo_omie ||
            "",

          cliente_nome:
            pedido.cliente_nome ||
            "",

          data_pedido:
            pedido.data_pedido ||
            obterHojeLocal(),

          data_entrega:
            pedido.data_entrega ||
            "",

          status:
            pedido.status ||
            "aberto",

          prioridade:
            pedido.prioridade ||
            3,

          observacao:
            pedido.observacao ||
            "",

          itens:
            pedido.itens.length >
            0
              ? pedido.itens.map(
                  (
                    item,
                  ) => ({
                    id:
                      item.id,

                    produto_id:
                      item.produto_id,

                    quantidade:
                      String(
                        item.quantidade ??
                        "",
                      ),

                    quantidade_atendida:
                      String(
                        item.quantidade_atendida ??
                        0,
                      ),

                    observacao:
                      item.observacao ||
                      "",
                  }),
                )
              : [
                  criarItemVazio(),
                ],
        });


        setErro(
          "",
        );

        setMensagem(
          "",
        );


        window.scrollTo({
          top: 0,
          behavior:
            "smooth",
        });
      },
      [],
    );


  /* =====================================================
     VALIDAR
  ===================================================== */

  const validarFormulario =
    useCallback(
      () => {
        if (
          !formulario.numero_pedido
            .trim()
        ) {
          setErro(
            "Informe o número do pedido.",
          );

          return false;
        }


        if (
          !formulario.cliente_nome
            .trim()
        ) {
          setErro(
            "Informe o nome do cliente.",
          );

          return false;
        }


        if (
          !formulario.data_pedido
        ) {
          setErro(
            "Informe a data do pedido.",
          );

          return false;
        }


        if (
          !formulario.data_entrega
        ) {
          setErro(
            "Informe a data de entrega.",
          );

          return false;
        }


        if (
          formulario.data_entrega <
          formulario.data_pedido
        ) {
          setErro(
            "A data de entrega não pode ser anterior à data do pedido.",
          );

          return false;
        }


        if (
          formulario.itens.length ===
          0
        ) {
          setErro(
            "O pedido precisa ter pelo menos um item.",
          );

          return false;
        }


        for (
          let indice = 0;
          indice <
          formulario.itens.length;
          indice += 1
        ) {
          const item =
            formulario.itens[
              indice
            ];


          if (
            !item.produto_id
          ) {
            setErro(
              `Selecione o produto do item ${indice + 1}.`,
            );

            return false;
          }


          const quantidade =
            Number(
              item.quantidade,
            );


          const atendida =
            Number(
              item.quantidade_atendida ||
              0,
            );


          if (
            !Number.isFinite(
              quantidade,
            ) ||
            quantidade <=
              0
          ) {
            setErro(
              `Informe uma quantidade válida no item ${indice + 1}.`,
            );

            return false;
          }


          if (
            !Number.isFinite(
              atendida,
            ) ||
            atendida <
              0
          ) {
            setErro(
              `A quantidade atendida do item ${indice + 1} é inválida.`,
            );

            return false;
          }


          if (
            atendida >
            quantidade
          ) {
            setErro(
              `No item ${indice + 1}, a quantidade atendida não pode ser maior que a quantidade pedida.`,
            );

            return false;
          }
        }


        return true;
      },
      [
        formulario,
      ],
    );


  /* =====================================================
     SALVAR PEDIDO
  ===================================================== */

  const salvarPedido =
    useCallback(
      async (
        event,
      ) => {
        event.preventDefault();

        setErro(
          "",
        );

        setMensagem(
          "",
        );


        if (
          !validarFormulario()
        ) {
          return;
        }


        setSalvando(
          true,
        );


        try {
          const dadosPedido = {
            numero_pedido:
              formulario.numero_pedido
                .trim(),

            cliente_codigo_omie:
              formulario.cliente_codigo_omie
                .trim() ||
              null,

            cliente_nome:
              formulario.cliente_nome
                .trim(),

            data_pedido:
              formulario.data_pedido,

            data_entrega:
              formulario.data_entrega,

            status:
              formulario.status,

            prioridade:
              Number(
                formulario.prioridade,
              ),

            origem:
              "manual",

            observacao:
              formulario.observacao
                .trim() ||
              null,
          };


          let pedidoId =
            formulario.id;


          /* ===============================================
             INSERIR OU ATUALIZAR CABEÇALHO
          =============================================== */

          if (
            formulario.id
          ) {
            const {
              error:
                erroPedido,
            } =
              await supabase
                .from(
                  "pedidos",
                )
                .update(
                  dadosPedido,
                )
                .eq(
                  "id",
                  formulario.id,
                );


            if (
              erroPedido
            ) {
              throw erroPedido;
            }
          } else {
            const {
              data:
                novoPedido,
              error:
                erroPedido,
            } =
              await supabase
                .from(
                  "pedidos",
                )
                .insert({
                  ...dadosPedido,

                  codigo_omie:
                    null,
                })
                .select(
                  "id",
                )
                .single();


            if (
              erroPedido
            ) {
              throw erroPedido;
            }


            pedidoId =
              novoPedido.id;
          }


          /* ===============================================
             ITENS JÁ EXISTENTES
          =============================================== */

          let idsExistentes =
            [];


          if (
            formulario.id
          ) {
            const {
              data:
                itensExistentes,
              error:
                erroItensExistentes,
            } =
              await supabase
                .from(
                  "pedido_itens",
                )
                .select(
                  "id",
                )
                .eq(
                  "pedido_id",
                  pedidoId,
                );


            if (
              erroItensExistentes
            ) {
              throw erroItensExistentes;
            }


            idsExistentes =
              (
                itensExistentes ||
                []
              ).map(
                (
                  item,
                ) =>
                  item.id,
              );
          }


          const idsMantidos =
            formulario.itens
              .filter(
                (
                  item,
                ) =>
                  item.id,
              )
              .map(
                (
                  item,
                ) =>
                  item.id,
              );


          const idsRemover =
            idsExistentes.filter(
              (
                id,
              ) =>
                !idsMantidos.includes(
                  id,
                ),
            );


          /* ===============================================
             REMOVER ITENS EXCLUÍDOS
          =============================================== */

          if (
            idsRemover.length >
            0
          ) {
            const {
              error:
                erroRemover,
            } =
              await supabase
                .from(
                  "pedido_itens",
                )
                .delete()
                .in(
                  "id",
                  idsRemover,
                );


            if (
              erroRemover
            ) {
              throw erroRemover;
            }
          }


          /* ===============================================
             ATUALIZAR / INSERIR ITENS
          =============================================== */

          for (
            let indice = 0;
            indice <
            formulario.itens.length;
            indice += 1
          ) {
            const item =
              formulario.itens[
                indice
              ];


            const dadosItem = {
              pedido_id:
                pedidoId,

              produto_id:
                item.produto_id,

              sequencia:
                indice + 1,

              quantidade:
                Number(
                  item.quantidade,
                ),

              quantidade_atendida:
                Number(
                  item.quantidade_atendida ||
                  0,
                ),

              observacao:
                item.observacao
                  .trim() ||
                null,
            };


            if (
              item.id
            ) {
              const {
                error:
                  erroAtualizarItem,
              } =
                await supabase
                  .from(
                    "pedido_itens",
                  )
                  .update(
                    dadosItem,
                  )
                  .eq(
                    "id",
                    item.id,
                  );


              if (
                erroAtualizarItem
              ) {
                throw erroAtualizarItem;
              }
            } else {
              const {
                error:
                  erroInserirItem,
              } =
                await supabase
                  .from(
                    "pedido_itens",
                  )
                  .insert(
                    dadosItem,
                  );


              if (
                erroInserirItem
              ) {
                throw erroInserirItem;
              }
            }
          }


          setMensagem(
            formulario.id
              ? "Pedido atualizado com sucesso."
              : "Pedido cadastrado com sucesso.",
          );


          setFormulario(
            criarFormularioInicial(),
          );


          await carregarDados();
        } catch (
          error
        ) {
          console.error(
            "Erro ao salvar pedido:",
            error,
          );


          if (
            error?.code ===
            "23505"
          ) {
            setErro(
              "Existe um conflito de dados no pedido. Verifique os itens e tente novamente.",
            );
          } else {
            setErro(
              "Não foi possível salvar o pedido.",
            );
          }
        } finally {
          setSalvando(
            false,
          );
        }
      },
      [
        formulario,
        validarFormulario,
        carregarDados,
      ],
    );


  /* =====================================================
     EXCLUIR PEDIDO
  ===================================================== */

  const excluirPedido =
    useCallback(
      async (
        pedido,
      ) => {
        const confirmar =
          window.confirm(
            `Deseja excluir o pedido ${pedido.numero_pedido}?`,
          );


        if (
          !confirmar
        ) {
          return;
        }


        setExcluindoId(
          pedido.id,
        );

        setErro(
          "",
        );

        setMensagem(
          "",
        );


        try {
          const {
            error,
          } =
            await supabase
              .from(
                "pedidos",
              )
              .delete()
              .eq(
                "id",
                pedido.id,
              );


          if (
            error
          ) {
            throw error;
          }


          if (
            formulario.id ===
            pedido.id
          ) {
            setFormulario(
              criarFormularioInicial(),
            );
          }


          setMensagem(
            "Pedido excluído com sucesso.",
          );


          await carregarDados();
        } catch (
          error
        ) {
          console.error(
            "Erro ao excluir pedido:",
            error,
          );

          setErro(
            "Não foi possível excluir o pedido.",
          );
        } finally {
          setExcluindoId(
            null,
          );
        }
      },
      [
        formulario.id,
        carregarDados,
      ],
    );


  /* =====================================================
     PEDIDOS FILTRADOS
  ===================================================== */

  const pedidosFiltrados =
    useMemo(
      () => {
        const termo =
          busca
            .trim()
            .toLowerCase();


        return pedidos.filter(
          (
            pedido,
          ) => {
            if (
              filtroStatus !==
                "todos" &&
              pedido.status !==
                filtroStatus
            ) {
              return false;
            }


            if (
              !termo
            ) {
              return true;
            }


            const produtosTexto =
              pedido.itens
                .map(
                  (
                    item,
                  ) =>
                    `${item.produto?.codigo || ""} ${item.produto?.descricao || ""}`,
                )
                .join(
                  " ",
                );


            const texto =
              `
                ${pedido.numero_pedido || ""}
                ${pedido.cliente_nome || ""}
                ${produtosTexto}
              `
                .toLowerCase();


            return texto.includes(
              termo,
            );
          },
        );
      },
      [
        pedidos,
        busca,
        filtroStatus,
      ],
    );


  /* =====================================================
     RESUMO
  ===================================================== */

  const resumo =
    useMemo(
      () => {
        let abertos =
          0;

        let parciais =
          0;

        let atrasados =
          0;

        let quantidadePendente =
          0;


        const hoje =
          obterHojeLocal();


        pedidos.forEach(
          (
            pedido,
          ) => {
            if (
              pedido.status ===
              "aberto"
            ) {
              abertos +=
                1;
            }


            if (
              pedido.status ===
              "parcial"
            ) {
              parciais +=
                1;
            }


            if (
              (
                pedido.status ===
                  "aberto" ||
                pedido.status ===
                  "parcial"
              ) &&
              pedido.data_entrega &&
              pedido.data_entrega <
                hoje
            ) {
              atrasados +=
                1;
            }


            if (
              pedido.status ===
                "aberto" ||
              pedido.status ===
                "parcial"
            ) {
              quantidadePendente +=
                Number(
                  pedido.quantidade_pendente ||
                  0,
                );
            }
          },
        );


        return {
          abertos,
          parciais,
          atrasados,
          quantidadePendente,
        };
      },
      [
        pedidos,
      ],
    );


  /* =====================================================
     PRIORIDADE
  ===================================================== */

  const obterPrioridade =
    useCallback(
      (
        prioridade,
      ) => {
        switch (
          Number(
            prioridade,
          )
        ) {
          case 1:
            return {
              texto:
                "Urgente",
              classe:
                "urgente",
            };

          case 2:
            return {
              texto:
                "Alta",
              classe:
                "alta",
            };

          case 3:
            return {
              texto:
                "Normal",
              classe:
                "normal",
            };

          case 4:
            return {
              texto:
                "Baixa",
              classe:
                "baixa",
            };

          default:
            return {
              texto:
                "Muito baixa",
              classe:
                "muito-baixa",
            };
        }
      },
      [],
    );


  /* =====================================================
     LOADING
  ===================================================== */

  if (
    carregando
  ) {
    return (
      <div className="pedidos-loading">

        <LoaderCircle
          size={30}
          className="pedidos-spinner"
        />

        <span>
          Carregando pedidos...
        </span>

      </div>
    );
  }


  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <div className="pedidos-page">

      {/* =================================================
          CABEÇALHO
      ================================================= */}

      <section className="pedidos-header">

        <div>

          <span className="pedidos-eyebrow">
            Demanda de produção
          </span>

          <h1>
            Pedidos de Venda
          </h1>

          <p>
            Cadastre os pedidos que
            precisam ser considerados
            pela programação de produção.
            Depois estes dados virão
            automaticamente do Omie.
          </p>

        </div>


        <button
          type="button"
          className="pedidos-refresh"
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

      <section className="pedidos-resumo">

        <div className="pedidos-resumo-card">

          <span>
            Pedidos abertos
          </span>

          <strong>
            {
              resumo.abertos
            }
          </strong>

          <small>
            Aguardando atendimento
          </small>

        </div>


        <div className="pedidos-resumo-card">

          <span>
            Pedidos parciais
          </span>

          <strong>
            {
              resumo.parciais
            }
          </strong>

          <small>
            Atendimento parcial
          </small>

        </div>


        <div className="pedidos-resumo-card">

          <span>
            Pedidos atrasados
          </span>

          <strong>
            {
              resumo.atrasados
            }
          </strong>

          <small>
            Entrega vencida
          </small>

        </div>


        <div className="pedidos-resumo-card">

          <span>
            Quantidade pendente
          </span>

          <strong>
            {
              formatarNumero(
                resumo.quantidadePendente,
              )
            }
          </strong>

          <small>
            Itens ainda não atendidos
          </small>

        </div>

      </section>


      {/* =================================================
          ALERTAS
      ================================================= */}

      {erro && (
        <div className="pedidos-alert pedidos-alert-error">

          <AlertCircle
            size={18}
          />

          <span>
            {erro}
          </span>

        </div>
      )}


      {mensagem && (
        <div className="pedidos-alert pedidos-alert-success">

          <CheckCircle2
            size={18}
          />

          <span>
            {mensagem}
          </span>

        </div>
      )}


      {/* =================================================
          FORMULÁRIO
      ================================================= */}

      <form
        className="pedido-form-card"
        onSubmit={
          salvarPedido
        }
      >

        <div className="pedido-form-header">

          <div>

            <ShoppingCart
              size={21}
            />

            <div>

              <h2>
                {
                  formulario.id
                    ? "Editar pedido"
                    : "Novo pedido"
                }
              </h2>

              <span>
                {
                  formulario.id
                    ? "Altere os dados e salve novamente."
                    : "Cadastre um pedido para a programação."
                }
              </span>

            </div>

          </div>


          {formulario.id && (
            <button
              type="button"
              className="pedido-cancel-edit"
              onClick={
                limparFormulario
              }
            >
              <X
                size={16}
              />

              Cancelar edição
            </button>
          )}

        </div>


        {/* =================================================
            DADOS DO PEDIDO
        ================================================= */}

        <div className="pedido-form-grid">

          <div className="pedido-field">

            <label>
              Número do pedido *
            </label>

            <input
              type="text"

              placeholder="Ex.: PV-1001"

              value={
                formulario.numero_pedido
              }

              onChange={(
                event,
              ) =>
                alterarCampo(
                  "numero_pedido",
                  event.target.value,
                )
              }
            />

          </div>


          <div className="pedido-field">

            <label>
              Cliente *
            </label>

            <input
              type="text"

              placeholder="Nome do cliente"

              value={
                formulario.cliente_nome
              }

              onChange={(
                event,
              ) =>
                alterarCampo(
                  "cliente_nome",
                  event.target.value,
                )
              }
            />

          </div>


          <div className="pedido-field">

            <label>
              Código cliente Omie
            </label>

            <input
              type="text"

              placeholder="Opcional"

              value={
                formulario.cliente_codigo_omie
              }

              onChange={(
                event,
              ) =>
                alterarCampo(
                  "cliente_codigo_omie",
                  event.target.value,
                )
              }
            />

          </div>


          <div className="pedido-field">

            <label>
              Data do pedido *
            </label>

            <input
              type="date"

              value={
                formulario.data_pedido
              }

              onChange={(
                event,
              ) =>
                alterarCampo(
                  "data_pedido",
                  event.target.value,
                )
              }
            />

          </div>


          <div className="pedido-field">

            <label>
              Data de entrega *
            </label>

            <input
              type="date"

              value={
                formulario.data_entrega
              }

              onChange={(
                event,
              ) =>
                alterarCampo(
                  "data_entrega",
                  event.target.value,
                )
              }
            />

          </div>


          <div className="pedido-field">

            <label>
              Status
            </label>

            <select
              value={
                formulario.status
              }

              onChange={(
                event,
              ) =>
                alterarCampo(
                  "status",
                  event.target.value,
                )
              }
            >
              <option value="aberto">
                Aberto
              </option>

              <option value="parcial">
                Parcial
              </option>

              <option value="atendido">
                Atendido
              </option>

              <option value="cancelado">
                Cancelado
              </option>

            </select>

          </div>


          <div className="pedido-field">

            <label>
              Prioridade
            </label>

            <select
              value={
                formulario.prioridade
              }

              onChange={(
                event,
              ) =>
                alterarCampo(
                  "prioridade",
                  Number(
                    event.target.value,
                  ),
                )
              }
            >
              <option value="1">
                1 - Urgente
              </option>

              <option value="2">
                2 - Alta
              </option>

              <option value="3">
                3 - Normal
              </option>

              <option value="4">
                4 - Baixa
              </option>

              <option value="5">
                5 - Muito baixa
              </option>

            </select>

          </div>


          <div className="pedido-field pedido-field-wide">

            <label>
              Observação
            </label>

            <input
              type="text"

              placeholder="Observação opcional"

              value={
                formulario.observacao
              }

              onChange={(
                event,
              ) =>
                alterarCampo(
                  "observacao",
                  event.target.value,
                )
              }
            />

          </div>

        </div>


        {/* =================================================
            ITENS
        ================================================= */}

        <div className="pedido-itens-section">

          <div className="pedido-itens-header">

            <div>

              <PackagePlus
                size={19}
              />

              <div>

                <h3>
                  Itens do pedido
                </h3>

                <span>
                  Adicione um ou mais produtos.
                </span>

              </div>

            </div>


            <button
              type="button"
              className="pedido-add-item"
              onClick={
                adicionarItem
              }
            >
              <CirclePlus
                size={17}
              />

              Adicionar item
            </button>

          </div>


          <div className="pedido-itens-list">

            {formulario.itens.map(
              (
                item,
                indice,
              ) => {
                const quantidade =
                  Number(
                    item.quantidade ||
                    0,
                  );

                const atendida =
                  Number(
                    item.quantidade_atendida ||
                    0,
                  );

                const pendente =
                  Math.max(
                    quantidade -
                    atendida,
                    0,
                  );


                return (
                  <div
                    key={
                      item.id ||
                      `novo-${indice}`
                    }
                    className="pedido-item-card"
                  >

                    <div className="pedido-item-number">

                      <span>
                        Item
                      </span>

                      <strong>
                        {
                          indice + 1
                        }
                      </strong>

                    </div>


                    <div className="pedido-item-fields">

                      <div className="pedido-field pedido-item-produto">

                        <label>
                          Produto *
                        </label>

                        <div className="pedido-select-wrapper">

                          <select
                            value={
                              item.produto_id
                            }

                            onChange={(
                              event,
                            ) =>
                              alterarItem(
                                indice,
                                "produto_id",
                                event.target.value,
                              )
                            }
                          >
                            <option value="">
                              Selecione...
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


                          <ChevronDown
                            size={16}
                          />

                        </div>

                      </div>


                      <div className="pedido-field">

                        <label>
                          Quantidade *
                        </label>

                        <input
                          type="number"

                          min="0.001"

                          step="0.001"

                          value={
                            item.quantidade
                          }

                          onChange={(
                            event,
                          ) =>
                            alterarItem(
                              indice,
                              "quantidade",
                              event.target.value,
                            )
                          }
                        />

                      </div>


                      <div className="pedido-field">

                        <label>
                          Já atendida
                        </label>

                        <input
                          type="number"

                          min="0"

                          step="0.001"

                          value={
                            item.quantidade_atendida
                          }

                          onChange={(
                            event,
                          ) =>
                            alterarItem(
                              indice,
                              "quantidade_atendida",
                              event.target.value,
                            )
                          }
                        />

                      </div>


                      <div className="pedido-item-pendente">

                        <span>
                          Pendente
                        </span>

                        <strong>
                          {
                            formatarNumero(
                              pendente,
                            )
                          }
                        </strong>

                      </div>


                      <div className="pedido-field pedido-item-observacao">

                        <label>
                          Observação
                        </label>

                        <input
                          type="text"

                          placeholder="Opcional"

                          value={
                            item.observacao
                          }

                          onChange={(
                            event,
                          ) =>
                            alterarItem(
                              indice,
                              "observacao",
                              event.target.value,
                            )
                          }
                        />

                      </div>

                    </div>


                    <button
                      type="button"
                      className="pedido-remove-item"
                      title="Remover item"
                      onClick={
                        () =>
                          removerItem(
                            indice,
                          )
                      }
                    >
                      <Trash2
                        size={17}
                      />
                    </button>

                  </div>
                );
              },
            )}

          </div>

        </div>


        {/* =================================================
            SALVAR
        ================================================= */}

        <div className="pedido-form-actions">

          <button
            type="button"
            className="pedido-clear-button"
            onClick={
              limparFormulario
            }
          >
            <X
              size={17}
            />

            Limpar
          </button>


          <button
            type="submit"
            className="pedido-save-button"
            disabled={
              salvando
            }
          >
            {salvando
              ? (
                <LoaderCircle
                  size={18}
                  className="pedidos-spinner"
                />
              )
              : (
                <Save
                  size={18}
                />
              )}


            {salvando
              ? "Salvando..."
              : formulario.id
                ? "Salvar alterações"
                : "Cadastrar pedido"}
          </button>

        </div>

      </form>


      {/* =================================================
          PEDIDOS CADASTRADOS
      ================================================= */}

      <section className="pedidos-list-card">

        <div className="pedidos-list-header">

          <div>

            <h2>
              Pedidos cadastrados
            </h2>

            <p>
              {
                pedidosFiltrados.length
              } pedido(s) encontrado(s).
            </p>

          </div>


          <div className="pedidos-filtros">

            <div className="pedidos-search">

              <Search
                size={17}
              />

              <input
                type="search"

                placeholder="Pedido, cliente ou produto..."

                value={
                  busca
                }

                onChange={(
                  event,
                ) =>
                  setBusca(
                    event.target.value,
                  )
                }
              />

            </div>


            <select
              className="pedidos-status-filter"

              value={
                filtroStatus
              }

              onChange={(
                event,
              ) =>
                setFiltroStatus(
                  event.target.value,
                )
              }
            >
              <option value="todos">
                Todos os status
              </option>

              <option value="aberto">
                Abertos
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

            </select>

          </div>

        </div>


        {pedidosFiltrados.length ===
          0 ? (
          <div className="pedidos-empty">

            <ShoppingCart
              size={38}
            />

            <strong>
              Nenhum pedido encontrado
            </strong>

            <span>
              Cadastre o primeiro pedido
              de venda para iniciar a
              análise de necessidade.
            </span>

          </div>
        ) : (
          <div className="pedidos-list">

            {pedidosFiltrados.map(
              (
                pedido,
              ) => {
                const prioridade =
                  obterPrioridade(
                    pedido.prioridade,
                  );


                return (
                  <article
                    key={
                      pedido.id
                    }
                    className="pedido-card"
                  >

                    <div className="pedido-card-top">

                      <div>

                        <span className="pedido-card-label">
                          Pedido
                        </span>

                        <h3>
                          {
                            pedido.numero_pedido
                          }
                        </h3>

                        <p>
                          {
                            pedido.cliente_nome
                          }
                        </p>

                      </div>


                      <div className="pedido-card-badges">

                        <span
                          className={
                            `pedido-prioridade ${prioridade.classe}`
                          }
                        >
                          {
                            prioridade.texto
                          }
                        </span>


                        <span
                          className={
                            `pedido-status status-${pedido.status}`
                          }
                        >
                          {
                            pedido.status
                          }
                        </span>

                      </div>

                    </div>


                    <div className="pedido-card-info">

                      <div>

                        <span>
                          Pedido em
                        </span>

                        <strong>
                          {
                            formatarData(
                              pedido.data_pedido,
                            )
                          }
                        </strong>

                      </div>


                      <div>

                        <span>
                          Entrega
                        </span>

                        <strong>
                          {
                            formatarData(
                              pedido.data_entrega,
                            )
                          }
                        </strong>

                      </div>


                      <div>

                        <span>
                          Itens
                        </span>

                        <strong>
                          {
                            pedido.itens.length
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
                              pedido.quantidade_pendente,
                            )
                          }
                        </strong>

                      </div>

                    </div>


                    <div className="pedido-card-itens">

                      {pedido.itens.map(
                        (
                          item,
                        ) => (
                          <div
                            key={
                              item.id
                            }
                            className="pedido-card-item"
                          >

                            <div>

                              <strong>
                                {
                                  item.produto
                                    ?.codigo ||
                                  "-"
                                }
                              </strong>

                              <span>
                                {
                                  item.produto
                                    ?.descricao ||
                                  "Produto"
                                }
                              </span>

                            </div>


                            <div>

                              <span>
                                Pedido
                              </span>

                              <strong>
                                {
                                  formatarNumero(
                                    item.quantidade,
                                  )
                                }
                              </strong>

                            </div>


                            <div>

                              <span>
                                Atendido
                              </span>

                              <strong>
                                {
                                  formatarNumero(
                                    item.quantidade_atendida,
                                  )
                                }
                              </strong>

                            </div>


                            <div>

                              <span>
                                Pendente
                              </span>

                              <strong className="pedido-pendente-value">
                                {
                                  formatarNumero(
                                    item.quantidade_pendente,
                                  )
                                }
                              </strong>

                            </div>

                          </div>
                        ),
                      )}

                    </div>


                    {pedido.observacao && (
                      <div className="pedido-card-observacao">
                        {
                          pedido.observacao
                        }
                      </div>
                    )}


                    <div className="pedido-card-actions">

                      <button
                        type="button"
                        className="pedido-edit-button"

                        onClick={
                          () =>
                            editarPedido(
                              pedido,
                            )
                        }
                      >
                        <Edit3
                          size={16}
                        />

                        Editar
                      </button>


                      <button
                        type="button"
                        className="pedido-delete-button"

                        disabled={
                          excluindoId ===
                          pedido.id
                        }

                        onClick={
                          () =>
                            excluirPedido(
                              pedido,
                            )
                        }
                      >
                        {excluindoId ===
                          pedido.id
                          ? (
                            <LoaderCircle
                              size={16}
                              className="pedidos-spinner"
                            />
                          )
                          : (
                            <Trash2
                              size={16}
                            />
                          )}

                        Excluir
                      </button>

                    </div>

                  </article>
                );
              },
            )}

          </div>
        )}

      </section>

    </div>
  );
}


export default PedidosPage;