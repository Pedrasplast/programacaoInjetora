import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock3,
  Factory,
  Gauge,
  LoaderCircle,
  RefreshCw,
  Ruler,
  Save,
  Scale,
  Search,
  TimerReset,
  TriangleAlert,
} from "lucide-react";

import {
  supabase,
} from "../../lib/supabaseClient";

import {
  podeExecutarAcao,
} from "../../components/permissoes/Permissoes";

import "./ProcessoPage.css";


/* =========================================================
   FORMATAÇÃO
========================================================= */

function formatarNumero(
  valor,
  casas = 3,
) {
  if (
    valor === null ||
    valor === undefined ||
    valor === ""
  ) {
    return "-";
  }

  const numero =
    Number(
      valor,
    );

  if (
    !Number.isFinite(
      numero,
    )
  ) {
    return "-";
  }

  return numero.toLocaleString(
    "pt-BR",
    {
      minimumFractionDigits:
        casas,

      maximumFractionDigits:
        casas,
    },
  );
}


function formatarDataHora(
  valor,
) {
  if (
    !valor
  ) {
    return "-";
  }

  const data =
    new Date(
      valor,
    );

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
  ).format(
    data,
  );
}


function valorNumericoOuNull(
  valor,
) {
  if (
    valor === "" ||
    valor === null ||
    valor === undefined
  ) {
    return null;
  }

  const numero =
    Number(
      String(
        valor,
      ).replace(
        ",",
        ".",
      ),
    );

  return Number.isFinite(
    numero,
  )
    ? numero
    : null;
}


/* =========================================================
   COMPONENTE
========================================================= */

function ProcessoPage({
  perfilUsuario,
}) {
  const [
    produtos,
    setProdutos,
  ] =
    useState([]);

  const [
    injetoras,
    setInjetoras,
  ] =
    useState([]);

  const [
    relacoes,
    setRelacoes,
  ] =
    useState([]);

  const [
    medias,
    setMedias,
  ] =
    useState([]);

  const [
    historico,
    setHistorico,
  ] =
    useState([]);

  const [
    perfilEfetivo,
    setPerfilEfetivo,
  ] =
    useState(
      perfilUsuario ||
      "",
    );

  const [
    produtoId,
    setProdutoId,
  ] =
    useState("");

  const [
    injetoraId,
    setInjetoraId,
  ] =
    useState("");

  const [
    buscaProduto,
    setBuscaProduto,
  ] =
    useState("");

  const [
    ciclo,
    setCiclo,
  ] =
    useState("");

  const [
    resfriamento,
    setResfriamento,
  ] =
    useState("");

  const [
    injecao,
    setInjecao,
  ] =
    useState("");

  const [
    cavidades,
    setCavidades,
  ] =
    useState("");

  const [
    pesoPeca,
    setPesoPeca,
  ] =
    useState("");

  const [
    pesoHaste,
    setPesoHaste,
  ] =
    useState("");

  const [
    observacao,
    setObservacao,
  ] =
    useState("");

  const [
    carregando,
    setCarregando,
  ] =
    useState(true);

  const [
    carregandoHistorico,
    setCarregandoHistorico,
  ] =
    useState(false);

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
     PERFIL DO USUÁRIO
  ===================================================== */

  useEffect(
    () => {
      if (
        perfilUsuario
      ) {
        setPerfilEfetivo(
          perfilUsuario,
        );

        return;
      }


      async function carregarPerfil() {
        try {
          const {
            data: authData,
          } =
            await supabase
              .auth
              .getUser();


          const usuarioId =
            authData
              ?.user
              ?.id;


          if (
            !usuarioId
          ) {
            return;
          }


          const {
            data,
            error,
          } =
            await supabase
              .from(
                "usuarios",
              )
              .select(
                "perfil",
              )
              .eq(
                "id",
                usuarioId,
              )
              .maybeSingle();


          if (
            error
          ) {
            throw error;
          }


          setPerfilEfetivo(
            data?.perfil ||
            "",
          );

        } catch (
          error
        ) {
          console.error(
            "Erro ao carregar perfil:",
            error,
          );
        }
      }


      carregarPerfil();
    },
    [
      perfilUsuario,
    ],
  );


  const podeRegistrar =
    useMemo(
      () =>
        podeExecutarAcao(
          perfilEfetivo,
          "registrarParametroProcesso",
        ),
      [
        perfilEfetivo,
      ],
    );


  /* =====================================================
     CARREGAR DADOS BASE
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
            resultadoInjetoras,
            resultadoRelacoes,
            resultadoMedias,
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
                  "injetoras",
                )
                .select(
                  "*",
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
                  "produto_injetora",
                )
                .select(
                  `
                    id,
                    produto_id,
                    injetora_id,
                    permitido,
                    ciclo_segundos,
                    cavidades,
                    eficiencia_percentual,
                    setup_minutos,
                    prioridade_maquina
                  `,
                )
                .eq(
                  "permitido",
                  true,
                ),

              supabase
                .from(
                  "vw_parametros_processo_medias_atuais",
                )
                .select(
                  "*",
                ),
            ]);


          if (
            resultadoProdutos.error
          ) {
            throw resultadoProdutos.error;
          }


          if (
            resultadoInjetoras.error
          ) {
            throw resultadoInjetoras.error;
          }


          if (
            resultadoRelacoes.error
          ) {
            throw resultadoRelacoes.error;
          }


          if (
            resultadoMedias.error
          ) {
            throw resultadoMedias.error;
          }


          setProdutos(
            resultadoProdutos.data ||
            [],
          );


          setInjetoras(
            (
              resultadoInjetoras.data ||
              []
            ).filter(
              (
                item,
              ) =>
                item.ativa !==
                false,
            ),
          );


          setRelacoes(
            resultadoRelacoes.data ||
            [],
          );


          setMedias(
            resultadoMedias.data ||
            [],
          );

        } catch (
          error
        ) {
          console.error(
            "Erro ao carregar parâmetros de processo:",
            error,
          );

          setErro(
            error?.message ||
            "Não foi possível carregar os dados da tela.",
          );

        } finally {
          setCarregando(
            false,
          );
        }
      },
      [],
    );


  useEffect(
    () => {
      carregarDados();
    },
    [
      carregarDados,
    ],
  );


  /* =====================================================
     PRODUTOS FILTRADOS
  ===================================================== */

  const produtosFiltrados =
    useMemo(
      () => {
        const termo =
          buscaProduto
            .trim()
            .toLowerCase();


        if (
          !termo
        ) {
          return produtos;
        }


        return produtos.filter(
          (
            produto,
          ) =>
            `${produto.codigo || ""} ${produto.descricao || ""}`
              .toLowerCase()
              .includes(
                termo,
              ),
        );
      },
      [
        produtos,
        buscaProduto,
      ],
    );


  /* =====================================================
     RELAÇÕES / INJETORAS DO PRODUTO
  ===================================================== */

  const relacoesProduto =
    useMemo(
      () =>
        relacoes
          .filter(
            (
              item,
            ) =>
              item.produto_id ===
              produtoId,
          )
          .map(
            (
              item,
            ) => {
              const injetora =
                injetoras.find(
                  (
                    maquina,
                  ) =>
                    maquina.id ===
                    item.injetora_id,
                ) ||
                null;


              return {
                ...item,
                injetora,
              };
            },
          )
          .sort(
            (
              a,
              b,
            ) =>
              Number(
                a.prioridade_maquina ||
                999,
              ) -
                Number(
                  b.prioridade_maquina ||
                  999,
                ) ||
              String(
                a.injetora
                  ?.codigo ||
                "",
              ).localeCompare(
                String(
                  b.injetora
                    ?.codigo ||
                  "",
                ),
                "pt-BR",
              ),
          ),
      [
        relacoes,
        injetoras,
        produtoId,
      ],
    );


  const relacaoSelecionada =
    useMemo(
      () =>
        relacoesProduto.find(
          (
            item,
          ) =>
            item.injetora_id ===
            injetoraId,
        ) ||
        null,
      [
        relacoesProduto,
        injetoraId,
      ],
    );


  const produtoSelecionado =
    useMemo(
      () =>
        produtos.find(
          (
            item,
          ) =>
            item.id ===
            produtoId,
        ) ||
        null,
      [
        produtos,
        produtoId,
      ],
    );


  const injetoraSelecionada =
    useMemo(
      () =>
        injetoras.find(
          (
            item,
          ) =>
            item.id ===
            injetoraId,
        ) ||
        null,
      [
        injetoras,
        injetoraId,
      ],
    );


  const mediaAtual =
    useMemo(
      () =>
        medias.find(
          (
            item,
          ) =>
            item.produto_id ===
              produtoId &&
            item.injetora_id ===
              injetoraId,
        ) ||
        null,
      [
        medias,
        produtoId,
        injetoraId,
      ],
    );


  /* =====================================================
     ALTERAÇÃO DO PRODUTO
  ===================================================== */

  useEffect(
    () => {
      setInjetoraId(
        "",
      );

      setHistorico(
        [],
      );

      setCiclo(
        "",
      );

      setResfriamento(
        "",
      );

      setInjecao(
        "",
      );

      setCavidades(
        "",
      );

      setPesoPeca(
        "",
      );

      setPesoHaste(
        "",
      );

      setObservacao(
        "",
      );
    },
    [
      produtoId,
    ],
  );


  /* =====================================================
     ALTERAÇÃO DA INJETORA
  ===================================================== */

  useEffect(
    () => {
      if (
        !relacaoSelecionada
      ) {
        setCavidades(
          "",
        );

        return;
      }


      setCavidades(
        String(
          relacaoSelecionada
            .cavidades ??
          "",
        ),
      );

      setCiclo(
        "",
      );

      setResfriamento(
        "",
      );

      setInjecao(
        "",
      );

      setPesoPeca(
        "",
      );

      setPesoHaste(
        "",
      );

      setObservacao(
        "",
      );
    },
    [
      relacaoSelecionada,
    ],
  );


  /* =====================================================
     CARREGAR HISTÓRICO DA SÉRIE ATUAL
  ===================================================== */

  const carregarHistorico =
    useCallback(
      async () => {
        if (
          !produtoId ||
          !injetoraId
        ) {
          setHistorico(
            [],
          );

          return;
        }


        setCarregandoHistorico(
          true,
        );


        try {
          const {
            data: ultimoRegistro,
            error: erroUltimo,
          } =
            await supabase
              .from(
                "parametros_processo",
              )
              .select(
                `
                  id,
                  serie_id,
                  cavidades,
                  criado_em
                `,
              )
              .eq(
                "produto_id",
                produtoId,
              )
              .eq(
                "injetora_id",
                injetoraId,
              )
              .order(
                "criado_em",
                {
                  ascending:
                    false,
                },
              )
              .order(
                "id",
                {
                  ascending:
                    false,
                },
              )
              .limit(
                1,
              )
              .maybeSingle();


          if (
            erroUltimo
          ) {
            throw erroUltimo;
          }


          if (
            !ultimoRegistro
              ?.serie_id
          ) {
            setHistorico(
              [],
            );

            return;
          }


          const {
            data,
            error,
          } =
            await supabase
              .from(
                "parametros_processo",
              )
              .select(
                `
                  id,
                  serie_id,
                  ciclo_segundos,
                  tempo_resfriamento_segundos,
                  tempo_injecao_segundos,
                  cavidades,
                  peso_peca_gramas,
                  peso_haste_gramas,
                  observacao,
                  criado_em
                `,
              )
              .eq(
                "produto_id",
                produtoId,
              )
              .eq(
                "injetora_id",
                injetoraId,
              )
              .eq(
                "serie_id",
                ultimoRegistro.serie_id,
              )
              .order(
                "criado_em",
                {
                  ascending:
                    false,
                },
              )
              .order(
                "id",
                {
                  ascending:
                    false,
                },
              )
              .limit(
                10,
              );


          if (
            error
          ) {
            throw error;
          }


          setHistorico(
            data ||
            [],
          );

        } catch (
          error
        ) {
          console.error(
            "Erro ao carregar histórico da medição:",
            error,
          );

          setErro(
            error?.message ||
            "Não foi possível carregar o histórico de medições.",
          );

        } finally {
          setCarregandoHistorico(
            false,
          );
        }
      },
      [
        produtoId,
        injetoraId,
      ],
    );


  useEffect(
    () => {
      carregarHistorico();
    },
    [
      carregarHistorico,
    ],
  );


  /* =====================================================
     CÁLCULOS DO FORMULÁRIO
  ===================================================== */

  const calculos =
    useMemo(
      () => {
        const cicloNumero =
          valorNumericoOuNull(
            ciclo,
          );

        const resfriamentoNumero =
          valorNumericoOuNull(
            resfriamento,
          ) ||
          0;

        const injecaoNumero =
          valorNumericoOuNull(
            injecao,
          ) ||
          0;

        const cavidadesNumero =
          valorNumericoOuNull(
            cavidades,
          );

        const pesoPecaNumero =
          valorNumericoOuNull(
            pesoPeca,
          );

        const pesoHasteNumero =
          valorNumericoOuNull(
            pesoHaste,
          ) ||
          0;


        const outrosTempos =
          cicloNumero !==
            null
            ? cicloNumero -
              resfriamentoNumero -
              injecaoNumero
            : null;


        const pesoTotal =
          pesoPecaNumero !==
            null &&
          cavidadesNumero !==
            null
            ? (
                pesoPecaNumero *
                cavidadesNumero
              ) +
              pesoHasteNumero
            : null;


        return {
          outrosTempos,
          pesoTotal,
        };
      },
      [
        ciclo,
        resfriamento,
        injecao,
        cavidades,
        pesoPeca,
        pesoHaste,
      ],
    );


  const cavidadeMudou =
    useMemo(
      () => {
        if (
          !mediaAtual ||
          cavidades ===
            ""
        ) {
          return false;
        }


        return (
          Number(
            cavidades,
          ) !==
          Number(
            mediaAtual.cavidades,
          )
        );
      },
      [
        mediaAtual,
        cavidades,
      ],
    );


  /* =====================================================
     RECARREGAR MÉDIA DA COMBINAÇÃO
  ===================================================== */

  const recarregarMedias =
    useCallback(
      async () => {
        const {
          data,
          error,
        } =
          await supabase
            .from(
              "vw_parametros_processo_medias_atuais",
            )
            .select(
              "*",
            );


        if (
          error
        ) {
          throw error;
        }


        setMedias(
          data ||
          [],
        );
      },
      [],
    );


  /* =====================================================
     SALVAR MEDIÇÃO
  ===================================================== */

  const salvarMedicao =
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
          !podeRegistrar
        ) {
          setErro(
            "Seu perfil possui somente permissão de consulta nesta tela.",
          );

          return;
        }


        if (
          !produtoId ||
          !injetoraId ||
          !relacaoSelecionada
        ) {
          setErro(
            "Selecione um produto e uma injetora configurada para ele.",
          );

          return;
        }


        const cicloNumero =
          valorNumericoOuNull(
            ciclo,
          );

        const resfriamentoNumero =
          valorNumericoOuNull(
            resfriamento,
          );

        const injecaoNumero =
          valorNumericoOuNull(
            injecao,
          );

        const cavidadesNumero =
          valorNumericoOuNull(
            cavidades,
          );

        const pesoPecaNumero =
          valorNumericoOuNull(
            pesoPeca,
          );

        const pesoHasteNumero =
          valorNumericoOuNull(
            pesoHaste,
          );


        if (
          cicloNumero ===
            null ||
          cicloNumero <=
            0
        ) {
          setErro(
            "Informe um ciclo maior que zero.",
          );

          return;
        }


        if (
          cavidadesNumero ===
            null ||
          cavidadesNumero <=
            0 ||
          !Number.isInteger(
            cavidadesNumero,
          )
        ) {
          setErro(
            "Informe uma quantidade inteira de cavidades maior que zero.",
          );

          return;
        }


        const valoresNaoNegativos =
          [
            resfriamentoNumero,
            injecaoNumero,
            pesoPecaNumero,
            pesoHasteNumero,
          ]
            .filter(
              (
                valor,
              ) =>
                valor !==
                null,
            )
            .every(
              (
                valor,
              ) =>
                valor >=
                0,
            );


        if (
          !valoresNaoNegativos
        ) {
          setErro(
            "Tempos e pesos não podem ser negativos.",
          );

          return;
        }


        const somaTempos =
          (
            resfriamentoNumero ||
            0
          ) +
          (
            injecaoNumero ||
            0
          );


        if (
          somaTempos >
          cicloNumero
        ) {
          setErro(
            "A soma do tempo de injeção com o resfriamento não pode ser maior que o ciclo total.",
          );

          return;
        }


        setSalvando(
          true,
        );


        try {
          const {
            error,
          } =
            await supabase
              .from(
                "parametros_processo",
              )
              .insert({
                produto_id:
                  produtoId,

                injetora_id:
                  injetoraId,

                ciclo_segundos:
                  cicloNumero,

                tempo_resfriamento_segundos:
                  resfriamentoNumero,

                tempo_injecao_segundos:
                  injecaoNumero,

                cavidades:
                  cavidadesNumero,

                peso_peca_gramas:
                  pesoPecaNumero,

                peso_haste_gramas:
                  pesoHasteNumero,

                observacao:
                  observacao
                    .trim() ||
                  null,
              });


          if (
            error
          ) {
            throw error;
          }


          await Promise.all([
            recarregarMedias(),
            carregarHistorico(),
          ]);


          setMensagem(
            cavidadeMudou
              ? "Medição registrada. Como a quantidade de cavidades mudou, uma nova série de médias foi iniciada."
              : "Medição registrada. As médias e o Produto × Injetora foram atualizados automaticamente.",
          );


          setCiclo(
            "",
          );

          setResfriamento(
            "",
          );

          setInjecao(
            "",
          );

          setPesoPeca(
            "",
          );

          setPesoHaste(
            "",
          );

          setObservacao(
            "",
          );

        } catch (
          error
        ) {
          console.error(
            "Erro ao registrar medição:",
            error,
          );

          setErro(
            error?.message ||
            "Não foi possível registrar a medição.",
          );

        } finally {
          setSalvando(
            false,
          );
        }
      },
      [
        podeRegistrar,
        produtoId,
        injetoraId,
        relacaoSelecionada,
        ciclo,
        resfriamento,
        injecao,
        cavidades,
        pesoPeca,
        pesoHaste,
        observacao,
        cavidadeMudou,
        recarregarMedias,
        carregarHistorico,
      ],
    );


  /* =====================================================
     LOADING
  ===================================================== */

  if (
    carregando
  ) {
    return (
      <div className="parametros-loading">

        <LoaderCircle
          size={30}
          className="parametros-spinner"
        />

        <span>
          Carregando parâmetros de processo...
        </span>

      </div>
    );
  }


  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <div className="parametros-page">

      {/* =================================================
          CABEÇALHO
      ================================================= */}

      <section className="parametros-header">

        <div>

          <span className="parametros-eyebrow">
            Engenharia de processo
          </span>

          <h1>
            Parâmetros de Processo
          </h1>

          <p>
            Registre as medições reais de cada produto na injetora.
            O ciclo utilizado em Produto × Injetora é atualizado pela
            média móvel dos últimos 10 registros da série atual.
          </p>

        </div>


        <button
          type="button"
          className="parametros-refresh"
          onClick={
            carregarDados
          }
          disabled={
            carregando
          }
        >
          <RefreshCw
            size={17}
          />

          Atualizar
        </button>

      </section>


      {/* =================================================
          REGRAS
      ================================================= */}

      <section className="parametros-regra">

        <BarChart3
          size={20}
        />

        <div>

          <strong>
            Média móvel protegida
          </strong>

          <span>
            Ciclo, resfriamento, injeção e pesos usam os últimos
            10 registros da série atual. Cavidades não recebem média.
            Ao alterar a quantidade de cavidades, o sistema inicia
            automaticamente uma nova série.
          </span>

        </div>

      </section>


      {/* =================================================
          ALERTAS
      ================================================= */}

      {erro && (
        <div className="parametros-alert parametros-alert-error">

          <AlertCircle
            size={18}
          />

          <span>
            {erro}
          </span>

        </div>
      )}


      {mensagem && (
        <div className="parametros-alert parametros-alert-success">

          <CheckCircle2
            size={18}
          />

          <span>
            {mensagem}
          </span>

        </div>
      )}


      {!podeRegistrar && (
        <div className="parametros-alert parametros-alert-info">

          <TriangleAlert
            size={18}
          />

          <span>
            Seu perfil está em modo consulta. Você pode visualizar
            as médias e o histórico, mas não registrar novas medições.
          </span>

        </div>
      )}


      {/* =================================================
          SELEÇÃO
      ================================================= */}

      <section className="parametros-card">

        <div className="parametros-card-header">

          <div className="parametros-card-icon">

            <Factory
              size={21}
            />

          </div>


          <div>

            <h2>
              Produto e injetora
            </h2>

            <p>
              A lista de injetoras considera somente as relações
              permitidas em Produto × Injetora.
            </p>

          </div>

        </div>


        <div className="parametros-selecao-grid">

          <div className="parametros-field parametros-field-produto">

            <label>
              Buscar produto
            </label>

            <div className="parametros-search">

              <Search
                size={17}
              />

              <input
                type="search"
                placeholder="Código ou descrição..."
                value={
                  buscaProduto
                }
                onChange={(
                  event,
                ) =>
                  setBuscaProduto(
                    event.target.value,
                  )
                }
              />

            </div>

          </div>


          <div className="parametros-field">

            <label>
              Produto
            </label>

            <select
              value={
                produtoId
              }
              onChange={(
                event,
              ) =>
                setProdutoId(
                  event.target.value,
                )
              }
            >
              <option value="">
                Selecione o produto
              </option>

              {produtosFiltrados.map(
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
                    {produto.codigo} - {produto.descricao}
                  </option>
                ),
              )}

            </select>

          </div>


          <div className="parametros-field">

            <label>
              Injetora
            </label>

            <select
              value={
                injetoraId
              }
              onChange={(
                event,
              ) =>
                setInjetoraId(
                  event.target.value,
                )
              }
              disabled={
                !produtoId
              }
            >
              <option value="">
                {
                  produtoId
                    ? "Selecione a injetora"
                    : "Selecione primeiro o produto"
                }
              </option>

              {relacoesProduto.map(
                (
                  relacao,
                ) => {
                  const nome =
                    relacao
                      .injetora
                      ?.codigo ||
                    relacao
                      .injetora
                      ?.nome ||
                    relacao
                      .injetora
                      ?.descricao ||
                    "Injetora";


                  return (
                    <option
                      key={
                        relacao.id
                      }
                      value={
                        relacao.injetora_id
                      }
                    >
                      {nome}
                    </option>
                  );
                },
              )}

            </select>

          </div>

        </div>


        {produtoId &&
          relacoesProduto.length ===
            0 && (
          <div className="parametros-sem-injetora">

            <TriangleAlert
              size={17}
            />

            <span>
              Este produto ainda não possui nenhuma injetora permitida
              em Produto × Injetora.
            </span>

          </div>
        )}

      </section>


      {/* =================================================
          CONFIGURAÇÃO ATUAL
      ================================================= */}

      {relacaoSelecionada && (
        <section className="parametros-config-atual">

          <div>

            <span>
              Produto
            </span>

            <strong>
              {produtoSelecionado?.codigo || "-"}
            </strong>

          </div>


          <div>

            <span>
              Injetora
            </span>

            <strong>
              {
                injetoraSelecionada?.codigo ||
                injetoraSelecionada?.nome ||
                injetoraSelecionada?.descricao ||
                "-"
              }
            </strong>

          </div>


          <div>

            <span>
              Ciclo atual em Produto × Injetora
            </span>

            <strong>
              {
                formatarNumero(
                  relacaoSelecionada.ciclo_segundos,
                  3,
                )
              } s
            </strong>

          </div>


          <div>

            <span>
              Cavidades atuais
            </span>

            <strong>
              {
                relacaoSelecionada.cavidades
              }
            </strong>

          </div>


          <div>

            <span>
              Eficiência
            </span>

            <strong>
              {
                formatarNumero(
                  relacaoSelecionada.eficiencia_percentual,
                  2,
                )
              }%
            </strong>

          </div>

        </section>
      )}


      {/* =================================================
          FORMULÁRIO
      ================================================= */}

      {relacaoSelecionada && (
        <form
          className="parametros-card parametros-form-card"
          onSubmit={
            salvarMedicao
          }
        >

          <div className="parametros-card-header">

            <div className="parametros-card-icon">

              <Gauge
                size={21}
              />

            </div>


            <div>

              <h2>
                Nova medição
              </h2>

              <p>
                Informe os valores medidos diretamente no processo.
              </p>

            </div>

          </div>


          <div className="parametros-form-grid">

            <div className="parametros-field">

              <label>
                Ciclo total (s) *
              </label>

              <input
                type="number"
                min="0.001"
                step="0.001"
                value={
                  ciclo
                }
                onChange={(
                  event,
                ) =>
                  setCiclo(
                    event.target.value,
                  )
                }
                disabled={
                  !podeRegistrar
                }
                placeholder="Tempo em segundos (s)"
                required
              />

            </div>


            <div className="parametros-field">

              <label>
                Tempo de resfriamento (s)
              </label>

              <input
                type="number"
                min="0"
                step="0.001"
                value={
                  resfriamento
                }
                onChange={(
                  event,
                ) =>
                  setResfriamento(
                    event.target.value,
                  )
                }
                disabled={
                  !podeRegistrar
                }
                placeholder="Tempo em segundos (s)"
              />

            </div>


            <div className="parametros-field">

              <label>
                Tempo de injeção (s)
              </label>

              <input
                type="number"
                min="0"
                step="0.001"
                value={
                  injecao
                }
                onChange={(
                  event,
                ) =>
                  setInjecao(
                    event.target.value,
                  )
                }
                disabled={
                  !podeRegistrar
                }
                placeholder="Tempo em segundos (s)"
              />

            </div>


            <div className="parametros-field">

              <label>
                Cavidades do molde *
              </label>

              <input
                type="number"
                min="1"
                step="1"
                value={
                  cavidades
                }
                onChange={(
                  event,
                ) =>
                  setCavidades(
                    event.target.value,
                  )
                }
                disabled={
                  !podeRegistrar
                }
                required
              />

            </div>


            <div className="parametros-field">

              <label>
                Peso da peça (g)
              </label>

              <input
                type="number"
                min="0"
                step="0.001"
                value={
                  pesoPeca
                }
                onChange={(
                  event,
                ) =>
                  setPesoPeca(
                    event.target.value,
                  )
                }
                disabled={
                  !podeRegistrar
                }
                placeholder="Peso em gramas (g)"
              />

            </div>


            <div className="parametros-field">

              <label>
                Peso da haste / galho (g)
              </label>

              <input
                type="number"
                min="0"
                step="0.001"
                value={
                  pesoHaste
                }
                onChange={(
                  event,
                ) =>
                  setPesoHaste(
                    event.target.value,
                  )
                }
                disabled={
                  !podeRegistrar
                }
                placeholder="Peso em gramas (g)"
              />

            </div>


            <div className="parametros-field parametros-field-wide">

              <label>
                Observação
              </label>

              <input
                type="text"
                value={
                  observacao
                }
                onChange={(
                  event,
                ) =>
                  setObservacao(
                    event.target.value,
                  )
                }
                disabled={
                  !podeRegistrar
                }
                placeholder="Opcional"
              />

            </div>

          </div>


          <div className="parametros-calculos">

            <div>

              <TimerReset
                size={18}
              />

              <span>
                Outros tempos do ciclo
              </span>

              <strong
                className={
                  calculos.outrosTempos !==
                    null &&
                  calculos.outrosTempos <
                    0
                    ? "negativo"
                    : ""
                }
              >
                {
                  calculos.outrosTempos ===
                    null
                    ? "-"
                    : `${formatarNumero(calculos.outrosTempos, 3)} s`
                }
              </strong>

            </div>


            <div>

              <Scale
                size={18}
              />

              <span>
                Peso total da injeção
              </span>

              <strong>
                {
                  calculos.pesoTotal ===
                    null
                    ? "-"
                    : `${formatarNumero(calculos.pesoTotal, 3)} g`
                }
              </strong>

            </div>

          </div>


          {cavidadeMudou && (
            <div className="parametros-aviso-serie">

              <TriangleAlert
                size={18}
              />

              <span>
                A série atual possui {
                  mediaAtual?.cavidades
                } cavidade(s). Ao salvar com {
                  cavidades
                }, uma nova série de médias será iniciada.
              </span>

            </div>
          )}


          <div className="parametros-form-actions">

            <button
              type="submit"
              className="parametros-save"
              disabled={
                salvando ||
                !podeRegistrar
              }
            >
              {salvando
                ? (
                  <LoaderCircle
                    size={18}
                    className="parametros-spinner"
                  />
                )
                : (
                  <Save
                    size={18}
                  />
                )}


              {
                salvando
                  ? "Salvando..."
                  : "Registrar medição"
              }

            </button>

          </div>

        </form>
      )}


      {/* =================================================
          MÉDIAS
      ================================================= */}

      {relacaoSelecionada && (
        <section className="parametros-card">

          <div className="parametros-card-header">

            <div className="parametros-card-icon media">

              <BarChart3
                size={21}
              />

            </div>


            <div>

              <h2>
                Média Atual              </h2>

              <p>
                Considera no máximo os últimos 10 registros da
                configuração atual de cavidades.
              </p>

            </div>

          </div>


          {!mediaAtual ? (
            <div className="parametros-vazio">

              <Ruler
                size={30}
              />

              <strong>
                Nenhuma medição registrada
              </strong>

              <span>
                A primeira medição criará a série inicial.
              </span>

            </div>
          ) : (
            <>

              <div className="parametros-media-resumo">

                <div>

                  <span>
                    Última medição
                  </span>

                  <strong>
                    {
                      formatarDataHora(
                        mediaAtual.ultima_medicao_em,
                      )
                    }
                  </strong>

                </div>


                <div>

                  <span>
                    Produto
                  </span>

                  <strong>
                    {
                      produtoSelecionado
                        ? `${produtoSelecionado.codigo} - ${produtoSelecionado.descricao}`
                        : "-"
                    }
                  </strong>

                </div>


                <div>

                  <span>
                    Injetora
                  </span>

                  <strong>
                    {
                      injetoraSelecionada?.codigo ||
                      injetoraSelecionada?.nome ||
                      injetoraSelecionada?.descricao ||
                      "-"
                    }
                  </strong>

                </div>


                <div>

                  <span>
                    Registros considerados
                  </span>

                  <strong>
                    {
                      mediaAtual.registros_considerados
                    } / 10
                  </strong>

                </div>


                <div>

                  <span>
                    Cavidades
                  </span>

                  <strong>
                    {
                      mediaAtual.cavidades
                    }
                  </strong>

                </div>

              </div>


              <div className="parametros-medias-grid">

                <div>

                  <span>
                    Ciclo médio
                  </span>

                  <strong>
                    {
                      formatarNumero(
                        mediaAtual.ciclo_medio_segundos,
                        3,
                      )
                    } s
                  </strong>

                </div>


                <div>

                  <span>
                    Resfriamento médio
                  </span>

                  <strong>
                    {
                      formatarNumero(
                        mediaAtual.resfriamento_medio_segundos,
                        3,
                      )
                    } s
                  </strong>

                </div>


                <div>

                  <span>
                    Injeção média
                  </span>

                  <strong>
                    {
                      formatarNumero(
                        mediaAtual.injecao_media_segundos,
                        3,
                      )
                    } s
                  </strong>

                </div>


                <div>

                  <span>
                    Peso médio da peça
                  </span>

                  <strong>
                    {
                      formatarNumero(
                        mediaAtual.peso_peca_medio_gramas,
                        3,
                      )
                    } g
                  </strong>

                </div>


                <div>

                  <span>
                    Peso médio da haste
                  </span>

                  <strong>
                    {
                      formatarNumero(
                        mediaAtual.peso_haste_medio_gramas,
                        3,
                      )
                    } g
                  </strong>

                </div>

              </div>

            </>
          )}

        </section>
      )}


      {/* =================================================
          HISTÓRICO
      ================================================= */}

      {relacaoSelecionada && (
        <section className="parametros-card">

          <div className="parametros-card-header">

            <div className="parametros-card-icon historico">

              <Clock3
                size={21}
              />

            </div>


            <div>

              <h2>
                Últimos Registros
              </h2>

              <p>
                Histórico utilizado para formar a média atual.
              </p>

            </div>

          </div>


          {carregandoHistorico ? (
            <div className="parametros-vazio">

              <LoaderCircle
                size={28}
                className="parametros-spinner"
              />

              <span>
                Carregando histórico...
              </span>

            </div>
          ) : historico.length ===
            0 ? (
            <div className="parametros-vazio">

              <Clock3
                size={30}
              />

              <strong>
                Sem histórico nesta série
              </strong>

            </div>
          ) : (
            <div className="parametros-table-wrapper">

              <table className="parametros-table">

                <thead>

                  <tr>

                    <th>
                      Data
                    </th>

                    <th>
                      Produto
                    </th>

                    <th>
                      Injetora
                    </th>

                    <th>
                      Ciclo
                    </th>

                    <th>
                      Resfriamento
                    </th>

                    <th>
                      Injeção
                    </th>

                    <th>
                      Cavidades
                    </th>

                    <th>
                      Peso peça
                    </th>

                    <th>
                      Peso haste
                    </th>

                  </tr>

                </thead>


                <tbody>

                  {historico.map(
                    (
                      item,
                    ) => (
                      <tr
                        key={
                          item.id
                        }
                      >

                        <td>
                          {
                            formatarDataHora(
                              item.criado_em,
                            )
                          }
                        </td>

                        <td>
                          <strong>
                            {
                              produtoSelecionado
                                ? `${produtoSelecionado.codigo} - ${produtoSelecionado.descricao}`
                                : "-"
                            }
                          </strong>
                        </td>

                        <td>
                          <strong>
                            {
                              injetoraSelecionada?.codigo ||
                              injetoraSelecionada?.nome ||
                              injetoraSelecionada?.descricao ||
                              "-"
                            }
                          </strong>
                        </td>

                        <td>
                          {
                            formatarNumero(
                              item.ciclo_segundos,
                              3,
                            )
                          } s
                        </td>

                        <td>
                          {
                            formatarNumero(
                              item.tempo_resfriamento_segundos,
                              3,
                            )
                          } s
                        </td>

                        <td>
                          {
                            formatarNumero(
                              item.tempo_injecao_segundos,
                              3,
                            )
                          } s
                        </td>

                        <td>
                          {
                            item.cavidades
                          }
                        </td>

                        <td>
                          {
                            formatarNumero(
                              item.peso_peca_gramas,
                              3,
                            )
                          } g
                        </td>

                        <td>
                          {
                            formatarNumero(
                              item.peso_haste_gramas,
                              3,
                            )
                          } g
                        </td>

                      </tr>
                    ),
                  )}

                </tbody>

              </table>

            </div>
          )}

        </section>
      )}

    </div>
  );
}


export default ProcessoPage;