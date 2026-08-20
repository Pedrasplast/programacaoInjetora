import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  obterTelaInicial,
  podeAcessarTela,
} from "../components/permissoes/Permissoes";


function useNavegacao(
  perfil,
) {
  const [
    telaAtiva,
    setTelaAtiva,
  ] =
    useState(
      () =>
        obterTelaInicial(
          perfil,
        ) ||
        "injetoras",
    );


  /* =====================================================
     GARANTIR TELA PERMITIDA
  ===================================================== */

  useEffect(
    () => {
      if (
        !perfil
      ) {
        return;
      }


      if (
        !podeAcessarTela(
          perfil,
          telaAtiva,
        )
      ) {
        setTelaAtiva(
          obterTelaInicial(
            perfil,
          ),
        );
      }
    },
    [
      perfil,
      telaAtiva,
    ],
  );


  /* =====================================================
     NAVEGAR
  ===================================================== */

  const navegarPara =
    useCallback(
      (
        tela,
      ) => {
        if (
          !perfil
        ) {
          return false;
        }


        if (
          !podeAcessarTela(
            perfil,
            tela,
          )
        ) {
          return false;
        }


        setTelaAtiva(
          tela,
        );


        return true;
      },
      [
        perfil,
      ],
    );


  /* =====================================================
     VOLTAR PARA TELA INICIAL DO PERFIL
  ===================================================== */

  const voltarParaInicio =
    useCallback(
      () => {
        setTelaAtiva(
          obterTelaInicial(
            perfil,
          ) ||
          "injetoras",
        );
      },
      [
        perfil,
      ],
    );


  /* =====================================================
     RESETAR APÓS LOGOUT
  ===================================================== */

  const resetarNavegacao =
    useCallback(
      () => {
        setTelaAtiva(
          "injetoras",
        );
      },
      [],
    );


  return {
    telaAtiva,
    navegarPara,
    voltarParaInicio,
    resetarNavegacao,
  };
}


export default useNavegacao;