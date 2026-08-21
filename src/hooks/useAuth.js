import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  supabase,
} from "../lib/supabaseClient";


function useAuth() {
  const [
    session,
    setSession,
  ] =
    useState(null);


  const [
    authLoading,
    setAuthLoading,
  ] =
    useState(true);


  const [
    usuario,
    setUsuario,
  ] =
    useState(null);


  const [
    usuarioLoading,
    setUsuarioLoading,
  ] =
    useState(false);


  const [
    usuarioError,
    setUsuarioError,
  ] =
    useState("");


  /* =====================================================
     SESSÃO
  ===================================================== */

  useEffect(
    () => {
      let mounted =
        true;


      async function carregarSessao() {
        try {
          const {
            data,
            error,
          } =
            await supabase
              .auth
              .getSession();


          if (
            error
          ) {
            throw error;
          }


          if (
            mounted
          ) {
            setSession(
              data.session,
            );
          }

        } catch (
          error
        ) {
          console.error(
            "Erro ao carregar sessão:",
            error,
          );

        } finally {
          if (
            mounted
          ) {
            setAuthLoading(
              false,
            );
          }
        }
      }


      carregarSessao();


      const {
        data:
          authListener,
      } =
        supabase
          .auth
          .onAuthStateChange(
            (
              event,
              novaSessao,
            ) => {
              setSession(
                novaSessao,
              );


              setAuthLoading(
                false,
              );


              if (
                event ===
                "SIGNED_OUT"
              ) {
                setUsuario(
                  null,
                );

                setUsuarioError(
                  "",
                );

                setUsuarioLoading(
                  false,
                );
              }
            },
          );


      return () => {
        mounted =
          false;

        authListener
          ?.subscription
          ?.unsubscribe();
      };
    },
    [],
  );


  /* =====================================================
     PERFIL DO USUÁRIO
  ===================================================== */

  const carregarUsuario =
    useCallback(
      async (
        usuarioId,
      ) => {
        if (
          !usuarioId
        ) {
          setUsuario(
            null,
          );

          setUsuarioLoading(
            false,
          );

          return;
        }


        setUsuarioLoading(
          true,
        );

        setUsuarioError(
          "",
        );


        try {
          const {
            data,
            error,
          } =
            await supabase
              .from(
                "usuarios",
              )
              .select(
                `
                  id,
                  nome,
                  email,
                  perfil,
                  ativo,
                  primeiro_acesso
                `,
              )
              .eq(
                "id",
                usuarioId,
              )
              .maybeSingle();


          if (
            error
          ) {
            throw error;
          }


          if (
            !data
          ) {
            setUsuario(
              null,
            );

            setUsuarioError(
              "Seu acesso ainda não foi liberado para este sistema. Procure o administrador.",
            );

            return;
          }


          setUsuario(
            data,
          );

        } catch (
          error
        ) {
          console.error(
            "Erro ao carregar perfil do usuário:",
            error,
          );


          setUsuario(
            null,
          );

          setUsuarioError(
            "Não foi possível validar seu usuário no sistema.",
          );

        } finally {
          setUsuarioLoading(
            false,
          );
        }
      },
      [],
    );


  useEffect(
    () => {
      if (
        session?.user?.id
      ) {
        carregarUsuario(
          session.user.id,
        );
      } else {
        setUsuario(
          null,
        );

        setUsuarioLoading(
          false,
        );
      }
    },
    [
      session,
      carregarUsuario,
    ],
  );


  /* =====================================================
     LOGIN
  ===================================================== */

  const login =
    useCallback(
      async (
        email,
        password,
      ) => {
        const {
          error,
        } =
          await supabase
            .auth
            .signInWithPassword({
              email:
                email.trim(),

              password,
            });


        if (
          error
        ) {
          throw error;
        }
      },
      [],
    );


  /* =====================================================
     LOGOUT
  ===================================================== */

  const logout =
    useCallback(
      async () => {
        const {
          error,
        } =
          await supabase
            .auth
            .signOut();


        if (
          error
        ) {
          throw error;
        }
      },
      [],
    );


  /* =====================================================
     PRIMEIRO ACESSO
  ===================================================== */

  const concluirPrimeiroAcesso =
    useCallback(
      async (
        novaSenha,
        confirmarSenha,
      ) => {
        if (
          novaSenha.length <
          8
        ) {
          throw new Error(
            "A senha deve ter pelo menos 8 caracteres.",
          );
        }


        if (
          novaSenha !==
          confirmarSenha
        ) {
          throw new Error(
            "As senhas informadas não são iguais.",
          );
        }


        const {
          error:
            senhaError,
        } =
          await supabase
            .auth
            .updateUser({
              password:
                novaSenha,
            });


        if (
          senhaError
        ) {
          throw senhaError;
        }


        const {
          data:
            concluido,
          error:
            concluirError,
        } =
          await supabase
            .rpc(
              "concluir_primeiro_acesso",
            );


        if (
          concluirError
        ) {
          throw concluirError;
        }


        if (
          concluido !==
          true
        ) {
          throw new Error(
            "A senha foi definida, mas não foi possível concluir o primeiro acesso.",
          );
        }


        setUsuario(
          (
            atual,
          ) => ({
            ...atual,
            primeiro_acesso:
              false,
          }),
        );


        return true;
      },
      [],
    );


  return {
    session,
    authLoading,
    usuario,
    usuarioLoading,
    usuarioError,
    login,
    logout,
    concluirPrimeiroAcesso,
  };
}


export default useAuth;