import React, { useCallback, useEffect, useState } from "react";

import { Factory, LoaderCircle, RefreshCw } from "lucide-react";

import { supabase } from "../../lib/supabaseClient";



import "./InjetorasPage.css";

function InjetorasPage() {
  const [injetoras, setInjetoras] = useState([]);

  const [carregando, setCarregando] = useState(true);

  const [erro, setErro] = useState("");

  /* =====================================================
     CARREGAR INJETORAS
  ===================================================== */

  const carregarInjetoras = useCallback(async () => {
    setCarregando(true);

    setErro("");

    try {
      const { data, error } = await supabase
        .from("injetoras")
        .select(
          `
                  id,
                  codigo,
                  nome,
                  ativa
                `,
        )
        .order("codigo", {
          ascending: true,
        });

      if (error) {
        throw error;
      }

      setInjetoras(data || []);
    } catch (error) {
      console.error("Erro ao buscar injetoras:", error);

      setErro("Não foi possível carregar as injetoras do banco.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarInjetoras();
  }, [carregarInjetoras]);

  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <main className="system-content">
      <section className="system-title injetoras-title">
        <div>
          <span>Estrutura produtiva</span>

          <h1>Injetoras</h1>

          <p>Máquinas disponíveis para a programação de produção.</p>
        </div>
      </section>

      {carregando && (
        <div className="status-card">
          <LoaderCircle size={24} className="app-spinner" />
          Carregando injetoras...
        </div>
      )}

      {erro && <div className="status-card status-error">{erro}</div>}

      {!carregando && !erro && (
        <div className="machines-grid">
          {injetoras.map((injetora) => (
            <article key={injetora.id} className="machine-card">
              <div className="machine-card-top">
                <div className="machine-icon">
                  <Factory size={22} />
                </div>

                <span
                  className={
                    injetora.ativa
                      ? "machine-status active"
                      : "machine-status inactive"
                  }
                >
                  {injetora.ativa ? "Ativa" : "Inativa"}
                </span>
              </div>

              <span className="machine-code">{injetora.codigo}</span>

              <h2>{injetora.nome}</h2>
            </article>
          ))}
        </div>
      )}

      {!carregando && !erro && injetoras.length === 11 && (
        <div className="success-message">
          11 injetoras disponíveis para programação.
        </div>
      )}
    </main>
  );
}

export default InjetorasPage;
