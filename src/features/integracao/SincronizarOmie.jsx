import React, { useEffect, useState } from "react";

import {
  CheckCircle2,
  CloudCog,
  Database,
  LoaderCircle,
  RefreshCw,
  ShoppingCart,
  TriangleAlert,
} from "lucide-react";

import { supabase } from "../../lib/supabaseClient";

import "./SincronizarOmie.css";

/* =========================================================
   ERRO DA EDGE FUNCTION
========================================================= */

async function obterMensagemErro(error) {
  try {
    if (error?.context && typeof error.context.json === "function") {
      const detalhe = await error.context.json();

      return (
        detalhe?.erro ||
        detalhe?.message ||
        error?.message ||
        "Erro na sincronização."
      );
    }
  } catch {
    // fallback abaixo
  }

  return error?.message || "Erro na sincronização.";
}

/* =========================================================
   FORMATAR NÚMERO
========================================================= */

function formatarNumero(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    maximumFractionDigits: 3,
  });
}

/* =========================================================
   FORMATAR DATA/HORA
========================================================= */

function formatarDataHora(valor) {
  if (!valor) {
    return "Nunca";
  }

  const data = new Date(valor);

  if (Number.isNaN(data.getTime())) {
    return "Nunca";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",

    month: "2-digit",

    year: "numeric",

    hour: "2-digit",

    minute: "2-digit",

    second: "2-digit",
  }).format(data);
}

/* =========================================================
   COMPONENTE
========================================================= */

function SincronizarOmie({ onSincronizado }) {
  const [sincronizando, setSincronizando] = useState(false);

  const [carregandoHistorico, setCarregandoHistorico] = useState(true);

  const [etapa, setEtapa] = useState("");

  const [erro, setErro] = useState("");

  const [resultadoEstoque, setResultadoEstoque] = useState(null);

  const [resultadoPedidos, setResultadoPedidos] = useState(null);

  const [ultimaSincronizacao, setUltimaSincronizacao] = useState(null);

  /* =====================================================
     CARREGAR ÚLTIMA SINCRONIZAÇÃO DO BANCO
  ===================================================== */

  async function carregarUltimaSincronizacao() {
    setCarregandoHistorico(true);

    try {
      const { data, error } = await supabase
        .from("integracao_execucoes")
        .select(
          `
              id,
              status,
              produtos_sincronizados,
              pedidos_sincronizados,
              quantidade_pedidos,
              mensagem,
              erro,
              iniciado_em,
              finalizado_em
            `,
        )
        .eq("integracao", "omie")
        .eq("tipo", "sincronizacao_completa")
        .eq("status", "concluido")
        .not("finalizado_em", "is", null)
        .order("finalizado_em", {
          ascending: false,
        })
        .limit(1);

      if (error) {
        throw error;
      }

      const ultima = data?.[0] || null;

      setUltimaSincronizacao(ultima?.finalizado_em || null);
    } catch (error) {
      console.error("Erro ao carregar última sincronização:", error);
    } finally {
      setCarregandoHistorico(false);
    }
  }

  useEffect(() => {
    carregarUltimaSincronizacao();
  }, []);

  /* =====================================================
     CRIAR REGISTRO DA EXECUÇÃO
  ===================================================== */

  async function criarExecucao() {
    const {
      data: dadosUsuario,

      error: erroUsuario,
    } = await supabase.auth.getUser();

    if (erroUsuario) {
      throw erroUsuario;
    }

    const usuarioId = dadosUsuario?.user?.id || null;

    const { data, error } = await supabase
      .from("integracao_execucoes")
      .insert({
        integracao: "omie",

        tipo: "sincronizacao_completa",

        status: "em_execucao",

        produtos_sincronizados: 0,

        pedidos_sincronizados: 0,

        quantidade_pedidos: 0,

        mensagem: "Sincronização do Omie iniciada.",

        iniciado_em: new Date().toISOString(),

        usuario_id: usuarioId,
      })
      .select("id")
      .single();

    if (error) {
      throw error;
    }

    return data.id;
  }

  /* =====================================================
     FINALIZAR COM SUCESSO
  ===================================================== */

  async function concluirExecucao(execucaoId, dadosEstoque, dadosPedidos) {
    const finalizadoEm = new Date().toISOString();

    const { error } = await supabase
      .from("integracao_execucoes")
      .update({
        status: "concluido",

        produtos_sincronizados: Number(
          dadosEstoque?.resumo?.sincronizados || 0,
        ),

        pedidos_sincronizados: Number(
          dadosPedidos?.resumo?.pedidos_sincronizados || 0,
        ),

        quantidade_pedidos: Number(dadosPedidos?.resumo?.quantidade_ativa || 0),

        mensagem: "Estoque, pedidos e necessidades atualizados com sucesso.",

        erro: null,

        finalizado_em: finalizadoEm,
      })
      .eq("id", execucaoId);

    if (error) {
      throw error;
    }

    return finalizadoEm;
  }

  /* =====================================================
     REGISTRAR ERRO
  ===================================================== */

  async function registrarErroExecucao(
    execucaoId,
    mensagemErro,
    dadosEstoque,
    dadosPedidos,
  ) {
    if (!execucaoId) {
      return;
    }

    try {
      await supabase
        .from("integracao_execucoes")
        .update({
          status: "erro",

          produtos_sincronizados: Number(
            dadosEstoque?.resumo?.sincronizados || 0,
          ),

          pedidos_sincronizados: Number(
            dadosPedidos?.resumo?.pedidos_sincronizados || 0,
          ),

          quantidade_pedidos: Number(
            dadosPedidos?.resumo?.quantidade_ativa || 0,
          ),

          mensagem: "A sincronização do Omie foi interrompida.",

          erro: mensagemErro,

          finalizado_em: new Date().toISOString(),
        })
        .eq("id", execucaoId);
    } catch (erroRegistro) {
      console.error("Erro ao registrar falha da integração:", erroRegistro);
    }
  }

  /* =====================================================
     EXECUTAR SINCRONIZAÇÃO
  ===================================================== */

  async function sincronizarTudo() {
    const confirmou = window.confirm(
      "Sincronizar agora os dados do Omie?\n\n" +
        "Serão atualizados:\n" +
        "• Estoques\n" +
        "• Pedidos\n" +
        "• Necessidades de produção\n\n" +
        "Os parâmetros de produção não serão alterados.",
    );

    if (!confirmou) {
      return;
    }

    let execucaoId = null;

    let dadosEstoqueAtual = null;

    let dadosPedidosAtual = null;

    setSincronizando(true);

    setErro("");

    setResultadoEstoque(null);

    setResultadoPedidos(null);

    try {
      /* =================================================
         REGISTRAR INÍCIO
      ================================================= */

      execucaoId = await criarExecucao();

      /* =================================================
         1. ESTOQUES
      ================================================= */

      setEtapa("estoques");

      const {
        data: dadosEstoque,

        error: erroEstoque,
      } = await supabase.functions.invoke("omie-sincronizar-estoques", {
        body: {},
      });

      if (erroEstoque) {
        throw new Error(await obterMensagemErro(erroEstoque));
      }

      if (!dadosEstoque?.ok) {
        throw new Error(
          dadosEstoque?.erro || "Não foi possível sincronizar os estoques.",
        );
      }

      dadosEstoqueAtual = dadosEstoque;

      setResultadoEstoque(dadosEstoque);

      /* =================================================
         2. PEDIDOS
      ================================================= */

      setEtapa("pedidos");

      const {
        data: dadosPedidos,

        error: erroPedidos,
      } = await supabase.functions.invoke("omie-sincronizar-pedidos-todos", {
        body: {},
      });

      if (erroPedidos) {
        throw new Error(await obterMensagemErro(erroPedidos));
      }

      if (!dadosPedidos?.ok) {
        throw new Error(
          dadosPedidos?.erro || "Não foi possível sincronizar os pedidos.",
        );
      }

      dadosPedidosAtual = dadosPedidos;

      setResultadoPedidos(dadosPedidos);

      /* =================================================
         3. NECESSIDADES

         A view recalcula automaticamente
         quando estoque e pedidos mudam.

         Fazemos uma leitura para confirmar
         que a view está acessível.
      ================================================= */

      setEtapa("necessidades");

      const { error: erroNecessidades } = await supabase
        .from("vw_necessidades_producao")
        .select(
          `
              produto_id,
              necessidade_producao
            `,
        )
        .limit(1);

      if (erroNecessidades) {
        throw erroNecessidades;
      }

      /* =================================================
         REGISTRAR SUCESSO
      ================================================= */

      const finalizadoEm = await concluirExecucao(
        execucaoId,
        dadosEstoqueAtual,
        dadosPedidosAtual,
      );

      setUltimaSincronizacao(finalizadoEm);

      setEtapa("concluido");

      if (typeof onSincronizado === "function") {
        onSincronizado();
      }
    } catch (error) {
      console.error("Erro na sincronização geral do Omie:", error);

      const mensagemErro =
        error?.message || "Não foi possível concluir a sincronização do Omie.";

      await registrarErroExecucao(
        execucaoId,
        mensagemErro,
        dadosEstoqueAtual,
        dadosPedidosAtual,
      );

      setErro(mensagemErro);

      setEtapa("erro");
    } finally {
      setSincronizando(false);
    }
  }

  /* =====================================================
     STATUS
  ===================================================== */

  const estoqueOk = Boolean(resultadoEstoque?.ok);

  const pedidosOk = Boolean(resultadoPedidos?.ok);

  const concluido = etapa === "concluido";

  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <section className="sync-omie-geral">
      {/* =================================================
          TOPO
      ================================================= */}

      <div className="sync-omie-geral-topo">
        <div className="sync-omie-geral-identidade">
          <div className="sync-omie-geral-icon">
            <CloudCog size={24} />
          </div>

          <div>
            <span>CENTRAL DE SINCRONIZAÇÃO</span>

            <h2>Sincronizar Omie</h2>

            <p>
              Atualize estoque e pedidos antes de gerar uma nova programação.
            </p>
          </div>
        </div>

        <div className="sync-omie-geral-acao">
          <div className="sync-omie-ultima">
            <span>Última sincronização</span>

            <strong>
              {carregandoHistorico
                ? "Carregando..."
                : formatarDataHora(ultimaSincronizacao)}
            </strong>
          </div>

          <button
            type="button"
            onClick={sincronizarTudo}
            disabled={sincronizando}
          >
            {sincronizando ? (
              <LoaderCircle size={18} className="sync-omie-spinner" />
            ) : (
              <RefreshCw size={18} />
            )}

            {sincronizando ? "Sincronizando..." : "Sincronizar agora"}
          </button>
        </div>
      </div>

      {/* =================================================
          ETAPAS
      ================================================= */}

      <div className="sync-omie-etapas">
        {/* ESTOQUES */}

        <div
          className={
            estoqueOk
              ? "sync-omie-etapa concluida"
              : etapa === "estoques"
                ? "sync-omie-etapa executando"
                : "sync-omie-etapa"
          }
        >
          <div>
            {estoqueOk ? (
              <CheckCircle2 size={18} />
            ) : etapa === "estoques" ? (
              <LoaderCircle size={18} className="sync-omie-spinner" />
            ) : (
              <Database size={18} />
            )}
          </div>

          <span>Estoques</span>

          <strong>
            {estoqueOk
              ? `${resultadoEstoque?.resumo?.sincronizados ?? 0} produtos`
              : etapa === "estoques"
                ? "Atualizando..."
                : "Aguardando"}
          </strong>
        </div>

        <div className="sync-omie-etapa-seta">→</div>

        {/* PEDIDOS */}

        <div
          className={
            pedidosOk
              ? "sync-omie-etapa concluida"
              : etapa === "pedidos"
                ? "sync-omie-etapa executando"
                : "sync-omie-etapa"
          }
        >
          <div>
            {pedidosOk ? (
              <CheckCircle2 size={18} />
            ) : etapa === "pedidos" ? (
              <LoaderCircle size={18} className="sync-omie-spinner" />
            ) : (
              <ShoppingCart size={18} />
            )}
          </div>

          <span>Pedidos</span>

          <strong>
            {pedidosOk
              ? `${formatarNumero(
                  resultadoPedidos?.resumo?.quantidade_ativa,
                )} UN`
              : etapa === "pedidos"
                ? "Atualizando..."
                : "Aguardando"}
          </strong>
        </div>

        <div className="sync-omie-etapa-seta">→</div>

        {/* NECESSIDADES */}

        <div
          className={
            concluido
              ? "sync-omie-etapa concluida"
              : etapa === "necessidades"
                ? "sync-omie-etapa executando"
                : "sync-omie-etapa"
          }
        >
          <div>
            {concluido ? (
              <CheckCircle2 size={18} />
            ) : etapa === "necessidades" ? (
              <LoaderCircle size={18} className="sync-omie-spinner" />
            ) : (
              <RefreshCw size={18} />
            )}
          </div>

          <span>Necessidades</span>

          <strong>
            {concluido
              ? "Atualizadas"
              : etapa === "necessidades"
                ? "Calculando..."
                : "Aguardando"}
          </strong>
        </div>
      </div>

      {/* =================================================
          ERRO
      ================================================= */}

      {erro && (
        <div className="sync-omie-geral-erro">
          <TriangleAlert size={18} />

          <div>
            <strong>Sincronização interrompida</strong>

            <span>{erro}</span>
          </div>
        </div>
      )}

      {/* =================================================
          SUCESSO
      ================================================= */}

      {concluido && (
        <div className="sync-omie-geral-sucesso">
          <CheckCircle2 size={18} />

          <div>
            <strong>Sincronização concluída</strong>

            <span>
              Os dados utilizados pela Programação estão atualizados e a
              execução foi registrada no histórico.
            </span>
          </div>
        </div>
      )}
    </section>
  );
}

export default SincronizarOmie;
