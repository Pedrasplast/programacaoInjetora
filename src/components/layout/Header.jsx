import React from "react";

import {
  Factory,
  LogOut,
} from "lucide-react";

import Navbar
  from "./Navbar";

import "./Header.css";


function Header({
  usuario,
  session,
  telaAtiva,
  onTelaChange,
  onLogout,
}) {
  const nomeUsuario =
    usuario?.nome ||
    session?.user?.email ||
    "Usuário";


  return (
    <header className="system-header">

      {/* =================================================
          MARCA
      ================================================= */}

      <div className="system-brand">

        <div className="system-brand-icon">

          <Factory
            size={24}
          />

        </div>


        <div>

          <strong>
            Programação de Produção
          </strong>

          <span>
            Gestão das 11 Injetoras
          </span>

        </div>

      </div>


      {/* =================================================
          NAVEGAÇÃO
      ================================================= */}

      <Navbar
        perfil={
          usuario?.perfil
        }
        telaAtiva={
          telaAtiva
        }
        onTelaChange={
          onTelaChange
        }
      />


      {/* =================================================
          USUÁRIO
      ================================================= */}

      <div className="system-user">

        <span>
          {nomeUsuario}
        </span>


        <button
          type="button"
          onClick={
            onLogout
          }
        >

          <LogOut
            size={17}
          />

          Sair

        </button>

      </div>

    </header>
  );
}


export default Header;