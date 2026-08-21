import React from "react";

import {
  PERMISSOES_ACOES,
  PERMISSOES_TELAS,
  TELA_INICIAL_POR_PERFIL,
} from "./config";


/* =========================================================
   NORMALIZAR PERFIL
========================================================= */

export function normalizarPerfil(
  perfil,
) {
  return String(
    perfil ||
    "",
  )
    .trim()
    .toLowerCase();
}


/* =========================================================
   ACESSO À TELA
========================================================= */

export function podeAcessarTela(
  perfil,
  tela,
) {
  const perfilNormalizado =
    normalizarPerfil(
      perfil,
    );


  const telasPermitidas =
    PERMISSOES_TELAS[
      perfilNormalizado
    ] ||
    [];


  return telasPermitidas.includes(
    tela,
  );
}


/* =========================================================
   EXECUTAR AÇÃO
========================================================= */

export function podeExecutarAcao(
  perfil,
  acao,
) {
  const perfilNormalizado =
    normalizarPerfil(
      perfil,
    );


  const perfisPermitidos =
    PERMISSOES_ACOES[
      acao
    ] ||
    [];


  return perfisPermitidos.includes(
    perfilNormalizado,
  );
}


/* =========================================================
   TELA INICIAL
========================================================= */

export function obterTelaInicial(
  perfil,
) {
  const perfilNormalizado =
    normalizarPerfil(
      perfil,
    );


  return (
    TELA_INICIAL_POR_PERFIL[
      perfilNormalizado
    ] ||
    "injetoras"
  );
}


/* =========================================================
   COMPONENTE PARA AÇÕES
========================================================= */

/*
  Exemplo:

  <Pode
    perfil={usuario?.perfil}
    acao="registrarParametroProcesso"
  >
    <button>
      Registrar medição
    </button>
  </Pode>
*/

export function Pode({
  perfil,
  acao,
  children,
  fallback = null,
}) {
  if (
    !podeExecutarAcao(
      perfil,
      acao,
    )
  ) {
    return fallback;
  }


  return (
    <>
      {children}
    </>
  );
}


/* =========================================================
   COMPONENTE PARA TELAS / BLOCOS
========================================================= */

/*
  Exemplo:

  <PodeAcessar
    perfil={usuario?.perfil}
    tela="processo"
  >
    <ProcessoPage />
  </PodeAcessar>
*/

export function PodeAcessar({
  perfil,
  tela,
  children,
  fallback = null,
}) {
  if (
    !podeAcessarTela(
      perfil,
      tela,
    )
  ) {
    return fallback;
  }


  return (
    <>
      {children}
    </>
  );
}