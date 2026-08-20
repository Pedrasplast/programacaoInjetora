import React, {
  useMemo,
} from "react";

import {
  NavLink,
} from "react-router-dom";

import {
  podeAcessarTela,
} from "../permissoes/Permissoes";

import {
  TELAS_NAVEGACAO,
} from "../../config/telas";

import "./Navbar.css";


function Navbar({
  perfil,
}) {
  const telasPermitidas =
    useMemo(
      () =>
        TELAS_NAVEGACAO.filter(
          (
            tela,
          ) =>
            podeAcessarTela(
              perfil,
              tela.id,
            ),
        ),
      [
        perfil,
      ],
    );


  return (
    <nav className="system-navigation">

      {telasPermitidas.map(
        (
          tela,
        ) => {
          const Icone =
            tela.icone;


          return (
            <NavLink
              key={
                tela.id
              }
              to={
                tela.rota
              }
              className={({
                isActive,
              }) =>
                isActive
                  ? "system-nav-button active"
                  : "system-nav-button"
              }
            >

              <Icone
                size={18}
              />

              <span>
                {tela.nome}
              </span>

            </NavLink>
          );
        },
      )}

    </nav>
  );
}


export default Navbar;