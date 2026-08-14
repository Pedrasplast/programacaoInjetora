import React, {
  useState,
} from "react";

import {
  CloudCog,
  Database,
  PackageSearch,
  ShoppingCart,
} from "lucide-react";

import ImportarProdutosOmie
  from "../programacao/ImportarProdutosOmie";

import SincronizarEstoquesOmie
  from "../programacao/SincronizarEstoquesOmie";

import SincronizarPedidosOmie
  from "../programacao/SincronizarPedidosOmie";

import SincronizarOmie
  from "./SincronizarOmie";

import HistoricoSincronizacoesOmie
  from "./HistoricoSincronizacoesOmie";

import "./IntegracaoOmiePage.css";


function IntegracaoOmiePage() {

  const [
    historicoVersao,
    setHistoricoVersao,
  ] =
    useState(0);


  /* =====================================================
     SINCRONIZAÇÃO CONCLUÍDA
  ===================================================== */

  function atualizarHistorico() {

    setHistoricoVersao(
      (
        valorAtual,
      ) =>
        valorAtual + 1,
    );
  }


  return (
    <div className="integracao-omie-page">

      {/* =================================================
          CABEÇALHO
      ================================================= */}

      <div className="integracao-omie-page-header">

        <div className="integracao-omie-page-header-icon">

          <CloudCog
            size={24}
          />

        </div>


        <div>

          <span className="integracao-omie-page-kicker">
            INTEGRAÇÕES
          </span>


          <h1>
            Integração Omie
          </h1>


          <p>
            Central de importação e sincronização
            dos dados utilizados pela Programação.
          </p>

        </div>

      </div>


      {/* =================================================
          FLUXO
      ================================================= */}

      <div className="integracao-omie-fluxo">

        {/* PRODUTOS */}

        <div className="integracao-omie-fluxo-item">

          <div className="integracao-omie-fluxo-icon produto">

            <PackageSearch
              size={18}
            />

          </div>


          <div>

            <span>
              PRODUTOS
            </span>

            <strong>
              Importação seletiva
            </strong>

            <p>
              Escolha no Omie somente os produtos
              que serão utilizados no planejamento
              da produção.
            </p>

          </div>

        </div>


        <div className="integracao-omie-fluxo-seta">
          →
        </div>


        {/* ESTOQUE */}

        <div className="integracao-omie-fluxo-item">

          <div className="integracao-omie-fluxo-icon estoque">

            <Database
              size={18}
            />

          </div>


          <div>

            <span>
              ESTOQUE
            </span>

            <strong>
              Estoque físico Omie
            </strong>

            <p>
              Atualiza o estoque físico e reservado
              dos produtos já importados.
            </p>

          </div>

        </div>


        <div className="integracao-omie-fluxo-seta">
          →
        </div>


        {/* PEDIDOS */}

        <div className="integracao-omie-fluxo-item">

          <div className="integracao-omie-fluxo-icon pedido">

            <ShoppingCart
              size={18}
            />

          </div>


          <div>

            <span>
              PEDIDOS
            </span>

            <strong>
              Demanda real
            </strong>

            <p>
              Sincroniza os pedidos ativos que
              alimentam o cálculo da necessidade
              de produção.
            </p>

          </div>

        </div>

      </div>


      {/* =================================================
          SINCRONIZAÇÃO GERAL
      ================================================= */}

      <SincronizarOmie
        onSincronizado={
          atualizarHistorico
        }
      />


      {/* =================================================
          HISTÓRICO
      ================================================= */}

      <HistoricoSincronizacoesOmie
        refreshKey={
          historicoVersao
        }
      />


      {/* =================================================
          01 - PRODUTOS
      ================================================= */}

      <section className="integracao-omie-secao">

        <div className="integracao-omie-secao-titulo">

          <span>
            01
          </span>


          <div>

            <h2>
              Cadastro de produtos
            </h2>

            <p>
              Pesquise e importe produtos diretamente
              do cadastro do Omie.
            </p>

          </div>

        </div>


        <ImportarProdutosOmie />

      </section>


      {/* =================================================
          02 - ESTOQUES
      ================================================= */}

      <section className="integracao-omie-secao">

        <div className="integracao-omie-secao-titulo">

          <span>
            02
          </span>


          <div>

            <h2>
              Estoques
            </h2>

            <p>
              Atualize a posição de estoque dos
              produtos importados.
            </p>

          </div>

        </div>


        <SincronizarEstoquesOmie />

      </section>


      {/* =================================================
          03 - PEDIDOS
      ================================================= */}

      <section className="integracao-omie-secao">

        <div className="integracao-omie-secao-titulo">

          <span>
            03
          </span>


          <div>

            <h2>
              Pedidos de venda
            </h2>

            <p>
              Sincronize os pedidos do Omie utilizados
              no cálculo da necessidade.
            </p>

          </div>

        </div>


        <SincronizarPedidosOmie />

      </section>

    </div>
  );
}


export default IntegracaoOmiePage;