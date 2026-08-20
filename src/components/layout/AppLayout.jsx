import React from "react";

import Header from "./Header";

import TelaAtual from "../navegacao/TelaAtual";

import "./AppLayout.css";

function AppLayout({ usuario, session, telaAtiva, onTelaChange, onLogout }) {
  return (
    <div className="system-page">
      <Header
        usuario={usuario}
        session={session}
        telaAtiva={telaAtiva}
        onTelaChange={onTelaChange}
        onLogout={onLogout}
      />

      <TelaAtual tela={telaAtiva} usuario={usuario} />
    </div>
  );
}

export default AppLayout;
