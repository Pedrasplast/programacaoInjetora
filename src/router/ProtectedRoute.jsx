import React from "react";

import {
  Navigate,
} from "react-router-dom";

import {
  obterTelaInicial,
  podeAcessarTela,
} from "../components/permissoes/Permissoes";

import {
  obterRotaTela,
} from "../config/telas";


function ProtectedRoute({
  perfil,
  tela,
  children,
}) {
  if (
    podeAcessarTela(
      perfil,
      tela,
    )
  ) {
    return children;
  }


  const telaInicial =
    obterTelaInicial(
      perfil,
    );


  return (
    <Navigate
      to={
        obterRotaTela(
          telaInicial,
        )
      }
      replace
    />
  );
}


export default ProtectedRoute;