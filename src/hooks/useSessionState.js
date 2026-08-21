import {
  useCallback,
  useState,
} from "react";


/* =========================================================
   SESSION STORAGE STATE

   Mantém o estado enquanto a aba do navegador estiver aberta.

   Exemplos:
   - filtros
   - paginação
   - busca
   - datas
   - opções visuais

   Ao fechar a aba/navegador, o sessionStorage é descartado.
========================================================= */

function useSessionState(
  chave,
  valorInicial,
) {
  const [
    valor,
    setValorInterno,
  ] =
    useState(
      () => {
        try {
          const salvo =
            window.sessionStorage.getItem(
              chave,
            );


          if (
            salvo ===
            null
          ) {
            return typeof valorInicial ===
              "function"
              ? valorInicial()
              : valorInicial;
          }


          return JSON.parse(
            salvo,
          );

        } catch (
          error
        ) {
          console.warn(
            `Não foi possível restaurar o estado "${chave}" do sessionStorage:`,
            error,
          );


          return typeof valorInicial ===
            "function"
              ? valorInicial()
              : valorInicial;
        }
      },
    );


  const setValor =
    useCallback(
      (
        proximoValor,
      ) => {
        setValorInterno(
          (
            valorAtual,
          ) => {
            const resolvido =
              typeof proximoValor ===
                "function"
                ? proximoValor(
                    valorAtual,
                  )
                : proximoValor;


            try {
              window.sessionStorage.setItem(
                chave,
                JSON.stringify(
                  resolvido,
                ),
              );

            } catch (
              error
            ) {
              console.warn(
                `Não foi possível salvar o estado "${chave}" no sessionStorage:`,
                error,
              );
            }


            return resolvido;
          },
        );
      },
      [
        chave,
      ],
    );


  const limparValor =
    useCallback(
      () => {
        try {
          window.sessionStorage.removeItem(
            chave,
          );

        } catch (
          error
        ) {
          console.warn(
            `Não foi possível remover o estado "${chave}" do sessionStorage:`,
            error,
          );
        }


        setValorInterno(
          typeof valorInicial ===
            "function"
              ? valorInicial()
              : valorInicial,
        );
      },
      [
        chave,
        valorInicial,
      ],
    );


  return [
    valor,
    setValor,
    limparValor,
  ];
}


export default useSessionState;