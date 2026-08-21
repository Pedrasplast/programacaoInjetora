import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  CheckCircle2,
  Database,
  LoaderCircle,
  LockKeyhole,
  Save,
  TriangleAlert,
} from "lucide-react";

import {
  supabase,
} from "../../lib/supabaseClient";

import "./AprovacaoProgramacao.css";


/* =========================================================
   FORMATAR DATA PARA NOME
========================================================= */

function formatarDataCurta(
  valor,
) {
  if (
    !valor
  ) {
    return "";
  }

  const data =
    valor instanceof Date
      ? valor
      : new Date(valor);

  if (
    Number.isNaN(
      data.getTime(),
    )
  ) {
    return "";
  }

  return new Intl.DateTimeFormat(
    "pt-BR",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    },
  ).format(data);
}


/* =========================================================
   TRANSFORMAR DATA EM ISO
========================================================= */

function dataParaIso(
  valor,
) {
  const data =
    valor instanceof Date
      ? valor
      : new Date(valor);

  if (
    Number.isNaN(
      data.getTime(),
    )
  ) {
    throw new Error(
      "Foi encontrado um horário inválido na programação.",
    );
  }

  return data.toISOString();
}


/* =========================================================
   NORMALIZAR PRIORIDADE
========================================================= */

function normalizarPrioridade(
  valor,
) {
  const prioridade =
    Number(valor || 3);

  if (
    !Number.isFinite(
      prioridade,
    )
  ) {
    return 3;
  }

  return Math.min(
    Math.max(
      Math.round(prioridade),
      1,
    ),
    5,
  );
}


/* =========================================================
   DATA LOCAL PARA VALIDAÇÃO
========================================================= */

function obterDataHojeLocal() {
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


function obterDataLocalDoValor(
  valor,
) {
  if (
    !valor
  ) {
    return null;
  }


  if (
    typeof valor ===
      "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(
      valor,
    )
  ) {
    return valor;
  }


  const data =
    valor instanceof Date
      ? valor
      : new Date(
          valor,
        );


  if (
    Number.isNaN(
      data.getTime(),
    )
  ) {
    return null;
  }


  const ano =
    data.getFullYear();


  const mes =
    String(
      data.getMonth() +
      1,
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


function simulacaoPossuiDataPassada(
  simulacao,
  dataInicio,
) {
  const hoje =
    obterDataHojeLocal();


  if (
    dataInicio &&
    dataInicio <
      hoje
  ) {
    return true;
  }


  const blocos =
    simulacao?.blocos ||
    [];


  return blocos.some(
    (
      bloco,
    ) => {
      const inicio =
        bloco.inicio_previsto ||
        bloco.inicio ||
        null;


      const dataBloco =
        obterDataLocalDoValor(
          inicio,
        );


      return Boolean(
        dataBloco &&
        dataBloco <
          hoje,
      );
    },
  );
}


/* =========================================================
   COMPONENTE
========================================================= */

function AprovacaoProgramacao({
  simulacao,
  simulando = false,
  perfilUsuario = "consulta",
  podeAprovar = false,
  dataInicio = "",
}) {
  const [
    nome,
    setNome,
  ] =
    useState("");

  const [
    observacao,
    setObservacao,
  ] =
    useState("");

  const [
    aprovando,
    setAprovando,
  ] =
    useState(false);

  const [
    erro,
    setErro,
  ] =
    useState("");

  const [
    programacaoAprovadaId,
    setProgramacaoAprovadaId,
  ] =
    useState(null);


  /* =====================================================
     NOME PADRÃO
  ===================================================== */

  useEffect(() => {
    if (
      !simulacao?.resumo?.inicio
    ) {
      return;
    }

    setNome(
      `Programação ${formatarDataCurta(
        simulacao.resumo.inicio,
      )}`,
    );

    setObservacao("");

    setErro("");

    setProgramacaoAprovadaId(
      null,
    );
  }, [
    simulacao,
  ]);


  /* =====================================================
     CONDIÇÕES
  ===================================================== */

  const quantidadeNaoProgramada =
    Number(
      simulacao
        ?.resumo
        ?.quantidade_nao_programada ||
      0,
    );


  const blocos =
    simulacao?.blocos ||
    [];


  const simulacaoExpirada =
    simulacaoPossuiDataPassada(
      simulacao,
      dataInicio,
    );


  const aprovacaoPermitida =
    Boolean(
      podeAprovar &&
      simulacao &&
      blocos.length > 0 &&
      quantidadeNaoProgramada <= 0 &&
      !simulacaoExpirada &&
      nome.trim() &&
      !simulando &&
      !aprovando &&
      !programacaoAprovadaId,
    );


  /* =====================================================
     RESUMO
  ===================================================== */

  const resumoAprovacao =
    useMemo(
      () => {
        const produtos =
          new Set();

        const maquinas =
          new Set();

        blocos.forEach(
          (
            bloco,
          ) => {
            if (
              bloco.produto_id
            ) {
              produtos.add(
                bloco.produto_id,
              );
            }

            if (
              bloco.injetora_id
            ) {
              maquinas.add(
                bloco.injetora_id,
              );
            }
          },
        );

        return {
          produtos:
            produtos.size,

          maquinas:
            maquinas.size,

          blocos:
            blocos.length,
        };
      },
      [
        blocos,
      ],
    );


  /* =====================================================
     APROVAR
  ===================================================== */

  async function aprovarProgramacao() {

    if (
      !podeAprovar
    ) {
      setErro(
        "Seu perfil não possui permissão para aprovar programações.",
      );

      return;
    }


    setErro(
      "",
    );


    if (
      !simulacao
    ) {
      setErro(
        "Gere uma simulação antes de aprovar.",
      );

      return;
    }


    if (
      !nome.trim()
    ) {
      setErro(
        "Informe um nome para a programação.",
      );

      return;
    }


    if (
      blocos.length === 0
    ) {
      setErro(
        "A simulação não possui blocos para gravar.",
      );

      return;
    }


    if (
      quantidadeNaoProgramada >
      0
    ) {
      setErro(
        "Ainda existe quantidade não programada. Ajuste a programação antes de aprovar.",
      );

      return;
    }


    if (
      simulacaoPossuiDataPassada(
        simulacao,
        dataInicio,
      )
    ) {
      setErro(
        "Esta simulação possui data inicial ou blocos anteriores à data de hoje. Gere uma nova programação antes de aprovar.",
      );

      return;
    }


    const confirmou =
      window.confirm(
        `Deseja aprovar esta programação?\n\n` +
        `${resumoAprovacao.produtos} produto(s)\n` +
        `${resumoAprovacao.maquinas} injetora(s)\n` +
        `${resumoAprovacao.blocos} bloco(s)\n\n` +
        `Depois da aprovação, esses blocos passarão a ser considerados como produção já programada.`,
      );


    if (
      !confirmou
    ) {
      return;
    }


    setAprovando(
      true,
    );


    try {
      const itens =
        blocos.map(
          (
            bloco,
          ) => ({
            injetora_id:
              bloco.injetora_id,

            produto_id:
              bloco.produto_id,

            quantidade_programada:
              Number(
                bloco.quantidade_programada,
              ),

            inicio_previsto:
              dataParaIso(
                bloco.inicio_previsto,
              ),

            fim_previsto:
              dataParaIso(
                bloco.fim_previsto,
              ),

            ciclo_segundos:
              Number(
                bloco.ciclo_segundos,
              ),

            cavidades:
              Number(
                bloco.cavidades,
              ),

            eficiencia_percentual:
              Number(
                bloco.eficiencia_percentual,
              ),

            setup_minutos:
              Math.max(
                Math.round(
                  Number(
                    bloco.setup_minutos ||
                    0,
                  ),
                ),
                0,
              ),

            prioridade:
              normalizarPrioridade(
                bloco.prioridade_produto,
              ),
          }),
        );


      const {
        data,
        error,
      } =
        await supabase.rpc(
          "aprovar_programacao",
          {
            p_nome:
              nome.trim(),

            p_observacao:
              observacao.trim() ||
              null,

            p_itens:
              itens,
          },
        );


      if (
        error
      ) {
        throw error;
      }


      if (
        !data
      ) {
        throw new Error(
          "A programação foi processada, mas o banco não retornou o identificador.",
        );
      }


      setProgramacaoAprovadaId(
        data,
      );
    } catch (
      error
    ) {
      console.error(
        "Erro ao aprovar programação:",
        error,
      );

      setErro(
        error?.message ||
        "Não foi possível aprovar a programação.",
      );
    } finally {
      setAprovando(
        false,
      );
    }
  }


  /* =====================================================
     SEM SIMULAÇÃO
  ===================================================== */

  if (
    !simulacao
  ) {
    return null;
  }


  /* =====================================================
     APROVADA
  ===================================================== */

  if (
    programacaoAprovadaId
  ) {
    return (
      <section className="aprovacao-programacao aprovada">

        <div className="aprovacao-status-icon">

          <CheckCircle2
            size={26}
          />

        </div>


        <div className="aprovacao-sucesso-texto">

          <span>
            Programação aprovada
          </span>

          <strong>
            {nome}
          </strong>

          <small>
            Todos os blocos foram gravados
            no Supabase com sucesso.
          </small>

        </div>


        <div className="aprovacao-id">

          <span>
            ID
          </span>

          <code>
            {programacaoAprovadaId}
          </code>

        </div>

      </section>
    );
  }


  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <section className="aprovacao-programacao">

      <div className="aprovacao-header">

        <div>

          <div className="aprovacao-title-icon">

            <Database
              size={20}
            />

          </div>


          <div>

            <span>
              Etapa final
            </span>

            <h2>
              Aprovar programação
            </h2>

            <p>
              A simulação só será gravada
              após sua confirmação.
            </p>

          </div>

        </div>


        <div className="aprovacao-seguranca">

          <LockKeyhole
            size={16}
          />

          <span>
            Gravação atômica
          </span>

        </div>

      </div>


      {!podeAprovar && (
        <div className="aprovacao-bloqueada">

          <LockKeyhole
            size={18}
          />

          <span>
            Seu perfil ({perfilUsuario}) pode consultar esta simulação,
            mas não possui permissão para aprovar e gravar programações.
          </span>

        </div>
      )}


      {quantidadeNaoProgramada >
        0 && (
        <div className="aprovacao-bloqueada">

          <TriangleAlert
            size={18}
          />

          <span>
            Não é possível aprovar enquanto
            existir quantidade não programada.
          </span>

        </div>
      )}


      {simulacaoExpirada && (
        <div className="aprovacao-bloqueada">

          <TriangleAlert
            size={18}
          />

          <span>
            Esta simulação ficou desatualizada porque possui data inicial
            ou blocos anteriores à data de hoje. Gere uma nova programação
            para poder aprovar.
          </span>

        </div>
      )}


      {erro && (
        <div className="aprovacao-erro">

          <TriangleAlert
            size={18}
          />

          <span>
            {erro}
          </span>

        </div>
      )}


      <div className="aprovacao-resumo">

        <div>

          <span>
            Produtos
          </span>

          <strong>
            {
              resumoAprovacao.produtos
            }
          </strong>

        </div>


        <div>

          <span>
            Injetoras
          </span>

          <strong>
            {
              resumoAprovacao.maquinas
            }
          </strong>

        </div>


        <div>

          <span>
            Blocos
          </span>

          <strong>
            {
              resumoAprovacao.blocos
            }
          </strong>

        </div>

      </div>


      <div className="aprovacao-campos">

        <div className="aprovacao-field">

          <label
            htmlFor="nome-programacao"
          >
            Nome da programação
          </label>

          <input
            id="nome-programacao"

            type="text"

            value={
              nome
            }

            maxLength={120}

            disabled={
              !podeAprovar
            }

            onChange={(
              event,
            ) =>
              setNome(
                event.target.value,
              )
            }

            placeholder="Ex.: Programação 14/08/2026"
          />

        </div>


        <div className="aprovacao-field">

          <label
            htmlFor="observacao-programacao"
          >
            Observação
            <small>
              {" "}
              (opcional)
            </small>
          </label>

          <input
            id="observacao-programacao"

            type="text"

            value={
              observacao
            }

            maxLength={250}

            disabled={
              !podeAprovar
            }

            onChange={(
              event,
            ) =>
              setObservacao(
                event.target.value,
              )
            }

            placeholder="Ex.: Programação semanal"
          />

        </div>

      </div>


      <div className="aprovacao-footer">

        <div>

          <span>
            {podeAprovar
              ? "Ao aprovar, a programação passará para o status"
              : "Aprovação disponível somente para Administrador e Programador"}
          </span>

          <strong>
            {podeAprovar
              ? "APROVADA"
              : "SOMENTE CONSULTA"}
          </strong>

        </div>


        <button
          type="button"

          disabled={
            !aprovacaoPermitida
          }

          onClick={
            aprovarProgramacao
          }
        >
          {aprovando
            ? (
              <LoaderCircle
                size={18}
                className="aprovacao-spinner"
              />
            )
            : (
              <Save
                size={18}
              />
            )}


          {aprovando
            ? "Gravando..."
            : "Aprovar e gravar programação"}
        </button>

      </div>

    </section>
  );
}


export default AprovacaoProgramacao;