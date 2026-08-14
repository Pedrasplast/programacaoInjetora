import React, { useCallback, useEffect, useState } from "react";

import {
  CheckCircle2,
  Clock3,
  History,
  LoaderCircle,
  RefreshCw,
  TriangleAlert,
  XCircle,
} from "lucide-react";

import { supabase } from "../../lib/supabaseClient";

import "./HistoricoSincronizacoesOmie.css";

/* =========================================================
   DATA / HORA
========================================================= */

function formatarDataHora(valor) {
  if (!valor) {
    return "-";
  }

  const data = new Date(valor);

  if (Number.isNaN(data.getTime())) {
    return "-";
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
   NÚMERO
========================================================= */

function formatarNumero(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    maximumFractionDigits: 3,
  });
}

/* =========================================================
   DURAÇÃO
========================================================= */

function calcularDuracao(inicio, fim) {
  if (!inicio || !fim) {
    return "-";
  }

  const dataInicio = new Date(inicio);

  const dataFim = new Date(fim);

  if (Number.isNaN(dataInicio.getTime()) || Number.isNaN(dataFim.getTime())) {
    return "-";
  }

  const segundos = Math.max(
    0,
    Math.round((dataFim.getTime() - dataInicio.getTime()) / 1000),
  );

  if (segundos < 60) {
    return `${segundos}s`;
  }

  const minutos = Math.floor(segundos / 60);

  const segundosRestantes = segundos % 60;

  return `${minutos}min ${segundosRestantes}s`;
}

/* =========================================================
   COMPONENTE
========================================================= */

function HistoricoSincronizacoesOmie({ refreshKey = 0 }) {
  const [carregando, setCarregando] = useState(true);

  const [erro, setErro] = useState("");

  const [execucoes, setExecucoes] = useState([]);

  /* =====================================================
     CARREGAR
  ===================================================== */

  const carregarHistorico = useCallback(async () => {
    setCarregando(true);

    setErro("");

    try {
      const { data, error } = await supabase
        .from("integracao_execucoes")
        .select(
          `
                  id,
                  integracao,
                  tipo,
                  status,
                  produtos_sincronizados,
                  pedidos_sincronizados,
                  quantidade_pedidos,
                  mensagem,
                  erro,
                  iniciado_em,
                  finalizado_em,
                  usuario_id
                `,
        )
        .eq("integracao", "omie")
        .order("iniciado_em", {
          ascending: false,
        })
        .limit(20);

      if (error) {
        throw error;
      }

      setExecucoes(data || []);
    } catch (error) {
      console.error("Erro ao carregar histórico Omie:", error);

      setErro(
        error?.message ||
          "Não foi possível carregar o histórico de sincronizações.",
      );
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarHistorico();
  }, [carregarHistorico, refreshKey]);

  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <section className="historico-omie">
      {/* =================================================
          CABEÇALHO
      ================================================= */}

      <div className="historico-omie-header">
        <div className="historico-omie-header-info">
          <div className="historico-omie-icon">
            <History size={20} />
          </div>

          <div>
            <span>AUDITORIA</span>

            <h2>Histórico de sincronizações</h2>

            <p>Últimas execuções da integração entre o Omie e a Programação.</p>
          </div>
        </div>

        <button type="button" onClick={carregarHistorico} disabled={carregando}>
          {carregando ? (
            <LoaderCircle size={16} className="historico-omie-spinner" />
          ) : (
            <RefreshCw size={16} />
          )}
          Atualizar
        </button>
      </div>

      {/* =================================================
          ERRO
      ================================================= */}

      {erro && (
        <div className="historico-omie-erro">
          <TriangleAlert size={18} />

          <span>{erro}</span>
        </div>
      )}

      {/* =================================================
          LOADING
      ================================================= */}

      {carregando && (
        <div className="historico-omie-loading">
          <LoaderCircle size={22} className="historico-omie-spinner" />

          <span>Carregando histórico...</span>
        </div>
      )}

      {/* =================================================
          SEM REGISTROS
      ================================================= */}

      {!carregando && !erro && execucoes.length === 0 && (
        <div className="historico-omie-vazio">
          <History size={25} />

          <strong>Nenhuma sincronização registrada</strong>

          <span>As próximas execuções aparecerão aqui.</span>
        </div>
      )}

      {/* =================================================
          TABELA
      ================================================= */}

      {!carregando && execucoes.length > 0 && (
        <div className="historico-omie-tabela">
          <div className="historico-omie-tabela-header">
            <span>Status</span>

            <span>Início</span>

            <span>Duração</span>

            <span>Produtos</span>

            <span>Pedidos</span>

            <span>Quantidade ativa</span>

            <span>Resultado</span>
          </div>

          {execucoes.map((execucao) => {
            const concluido = execucao.status === "concluido";

            const comErro = execucao.status === "erro";

            const emExecucao = execucao.status === "em_execucao";

            return (
              <div key={execucao.id} className="historico-omie-linha">
                {/* STATUS */}

                <div>
                  <span
                    className={
                      concluido
                        ? "historico-status concluido"
                        : comErro
                          ? "historico-status erro"
                          : "historico-status executando"
                    }
                  >
                    {concluido && <CheckCircle2 size={14} />}

                    {comErro && <XCircle size={14} />}

                    {emExecucao && (
                      <LoaderCircle
                        size={14}
                        className="historico-omie-spinner"
                      />
                    )}

                    {concluido ? "Concluído" : comErro ? "Erro" : "Em execução"}
                  </span>
                </div>

                {/* INÍCIO */}

                <div>
                  <span className="historico-mobile-label">Início</span>

                  <strong>{formatarDataHora(execucao.iniciado_em)}</strong>
                </div>

                {/* DURAÇÃO */}

                <div>
                  <span className="historico-mobile-label">Duração</span>

                  <strong className="historico-duracao">
                    <Clock3 size={13} />

                    {calcularDuracao(
                      execucao.iniciado_em,
                      execucao.finalizado_em,
                    )}
                  </strong>
                </div>

                {/* PRODUTOS */}

                <div>
                  <span className="historico-mobile-label">Produtos</span>

                  <strong>{execucao.produtos_sincronizados ?? 0}</strong>
                </div>

                {/* PEDIDOS */}

                <div>
                  <span className="historico-mobile-label">Pedidos</span>

                  <strong>{execucao.pedidos_sincronizados ?? 0}</strong>
                </div>

                {/* QUANTIDADE */}

                <div>
                  <span className="historico-mobile-label">Quantidade</span>

                  <strong>
                    {formatarNumero(execucao.quantidade_pedidos)}
                    {" UN"}
                  </strong>
                </div>

                {/* RESULTADO */}

                <div className="historico-resultado">
                  <span className="historico-mobile-label">Resultado</span>

                  <strong title={execucao.erro || execucao.mensagem || ""}>
                    {execucao.erro || execucao.mensagem || "-"}
                  </strong>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default HistoricoSincronizacoesOmie;
