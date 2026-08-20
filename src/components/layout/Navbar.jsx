import React, {
  useMemo,
} from "react";

import {
  podeAcessarTela,
} from "../permissoes/Permissoes";

import {
  TELAS_NAVEGACAO,
} from "../../config/telas";

import "./Navbar.css";


function Navbar({
  perfil,
  telaAtiva,
  onTelaChange,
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


          const ativa =
            telaAtiva ===
            tela.id;


          return (
            <button
              key={
                tela.id
              }
              type="button"
              className={
                ativa
                  ? "system-nav-button active"
                  : "system-nav-button"
              }
              onClick={
                () =>
                  onTelaChange(
                    tela.id,
                  )
              }
            >

              <Icone
                size={18}
              />

              <span>
                {tela.nome}
              </span>

            </button>
          );
        },
      )}

    </nav>
  );
}


export default Navbar;