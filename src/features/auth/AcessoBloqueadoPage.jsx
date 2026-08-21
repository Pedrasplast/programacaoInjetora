import React from "react";

import {
  LockKeyhole,
} from "lucide-react";

import AuthShell
  from "./AuthShell";


function AcessoBloqueadoPage({
  titulo,
  mensagem,
  onLogout,
}) {
  return (
    <AuthShell
      descricao="Controle de acesso ao sistema."
    >

      <div className="login-card">

        <div className="login-card-icon">

          <LockKeyhole
            size={25}
          />

        </div>


        <h2>
          {titulo}
        </h2>


        <p className="login-subtitle">
          {mensagem}
        </p>


        <button
          type="button"
          className="login-button"
          onClick={
            onLogout
          }
        >
          Sair
        </button>

      </div>

    </AuthShell>
  );
}


export default AcessoBloqueadoPage;