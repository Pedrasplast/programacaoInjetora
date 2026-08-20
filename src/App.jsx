import React, {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  CalendarDays,
  ClipboardList,
  Clock3,
  CloudCog,
  Factory,
  Gauge,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Package,
  Route,
  Settings2,
  ShoppingCart,
  Users,
  Warehouse,
} from "lucide-react";

import {
  supabase,
} from "./lib/supabaseClient";

import {
  obterTelaInicial,
  podeAcessarTela,
} from "./components/permissoes/Permissoes";

import ProdutosPage
  from "./features/produtos/ProdutosPage";

import ProdutoInjetoraPage
  from "./features/parametros/ProdutoInjetoraPage";

import TurnosPage
  from "./features/turnos/TurnosPage";

import CalendarioPage
  from "./features/calendario/CalendarioPage";

import EstoquePage
  from "./features/estoque/EstoquePage";

import PedidosPage
  from "./features/pedidos/PedidosPage";

import NecessidadesPage
  from "./features/necessidades/NecessidadesPage";

import ProgramacaoPage
  from "./features/programacao/ProgramacaoPage";

import IntegracaoOmiePage
  from "./features/integracao/IntegracaoOmiePage";

import UsuariosPage
  from "./features/usuarios/UsuariosPage";

import ProcessoPage
  from "./features/processo-ciclo/ProcessoPage";

import "./App.css";


function App() {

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
    email,
    setEmail,
  ] =
    useState("");


  const [
    password,
    setPassword,
  ] =
    useState("");


  const [
    loginLoading,
    setLoginLoading,
  ] =
    useState(false);


  const [
    loginError,
    setLoginError,
  ] =
    useState("");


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


  const [
    novaSenha,
    setNovaSenha,
  ] =
    useState("");


  const [
    confirmarSenha,
    setConfirmarSenha,
  ] =
    useState("");


  const [
    primeiroAcessoLoading,
    setPrimeiroAcessoLoading,
  ] =
    useState(false);


  const [
    primeiroAcessoError,
    setPrimeiroAcessoError,
  ] =
    useState("");


  const [
    injetoras,
    setInjetoras,
  ] =
    useState([]);


  const [
    dadosLoading,
    setDadosLoading,
  ] =
    useState(false);


  const [
    dadosError,
    setDadosError,
  ] =
    useState("");


  const [
    telaAtiva,
    setTelaAtiva,
  ] =
    useState(
      "injetoras",
    );


  /* =====================================================
     CONTROLE DE ACESSO ÀS TELAS
     Regras centralizadas em components/permissoes
  ===================================================== */

  useEffect(
    () => {
      if (
        usuario &&
        !podeAcessarTela(
          usuario?.perfil,
          telaAtiva,
        )
      ) {
        setTelaAtiva(
          obterTelaInicial(
            usuario?.perfil,
          ),
        );
      }
    },
    [
      usuario,
      telaAtiva,
    ],
  );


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


          if (error) {
            throw error;
          }


          if (mounted) {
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
          if (mounted) {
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


                setNovaSenha(
                  "",
                );


                setConfirmarSenha(
                  "",
                );


                setPrimeiroAcessoError(
                  "",
                );


                setInjetoras(
                  [],
                );


                setTelaAtiva(
                  "injetoras",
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
     CARREGAR PERFIL DO USUÁRIO
  ===================================================== */

  const carregarUsuario =
    useCallback(
      async () => {

        if (
          !session?.user?.id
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
                session.user.id,
              )
              .maybeSingle();


          if (error) {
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
      [
        session,
      ],
    );


  useEffect(
    () => {

      if (
        session?.user
      ) {
        carregarUsuario();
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

  const handleLogin =
    useCallback(
      async (
        event,
      ) => {

        event.preventDefault();


        setLoginLoading(
          true,
        );


        setLoginError(
          "",
        );


        try {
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


          if (error) {
            throw error;
          }


          setPassword(
            "",
          );

        } catch (
          error
        ) {
          console.error(
            "Erro no login:",
            error,
          );


          setLoginError(
            "Não foi possível entrar. Verifique o e-mail e a senha.",
          );

        } finally {
          setLoginLoading(
            false,
          );
        }
      },
      [
        email,
        password,
      ],
    );


  /* =====================================================
     PRIMEIRO ACESSO / CRIAR SENHA
  ===================================================== */

  const handlePrimeiroAcesso =
    useCallback(
      async (
        event,
      ) => {

        event.preventDefault();


        setPrimeiroAcessoLoading(
          true,
        );


        setPrimeiroAcessoError(
          "",
        );


        try {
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


          setNovaSenha(
            "",
          );


          setConfirmarSenha(
            "",
          );


          setTelaAtiva(
            obterTelaInicial(
              usuario?.perfil,
            ),
          );

        } catch (
          error
        ) {
          console.error(
            "Erro ao concluir primeiro acesso:",
            error,
          );


          setPrimeiroAcessoError(
            error?.message ||
            "Não foi possível criar sua senha.",
          );

        } finally {
          setPrimeiroAcessoLoading(
            false,
          );
        }
      },
      [
        novaSenha,
        confirmarSenha,
        usuario?.perfil,
      ],
    );


  /* =====================================================
     LOGOUT
  ===================================================== */

  const handleLogout =
    useCallback(
      async () => {

        try {
          const {
            error,
          } =
            await supabase
              .auth
              .signOut();


          if (error) {
            throw error;
          }

        } catch (
          error
        ) {
          console.error(
            "Erro ao sair:",
            error,
          );
        }
      },
      [],
    );


  /* =====================================================
     CARREGAR INJETORAS
  ===================================================== */

  const carregarInjetoras =
    useCallback(
      async () => {

        if (
          !session?.user ||
          !usuario?.ativo ||
          usuario?.primeiro_acesso
        ) {
          return;
        }


        setDadosLoading(
          true,
        );


        setDadosError(
          "",
        );


        try {
          const {
            data,
            error,
          } =
            await supabase
              .from(
                "injetoras",
              )
              .select(
                `
                  id,
                  codigo,
                  nome,
                  ativa
                `,
              )
              .order(
                "codigo",
                {
                  ascending:
                    true,
                },
              );


          if (error) {
            throw error;
          }


          setInjetoras(
            data ||
            [],
          );

        } catch (
          error
        ) {
          console.error(
            "Erro ao buscar injetoras:",
            error,
          );


          setDadosError(
            "Não foi possível carregar as injetoras do banco.",
          );

        } finally {
          setDadosLoading(
            false,
          );
        }
      },
      [
        session,
        usuario,
      ],
    );


  useEffect(
    () => {

      if (
        session?.user &&
        usuario?.ativo &&
        !usuario?.primeiro_acesso
      ) {
        carregarInjetoras();
      }

    },
    [
      session,
      usuario,
      carregarInjetoras,
    ],
  );


  /* =====================================================
     LOADING
  ===================================================== */

  if (
    authLoading
  ) {
    return (
      <div className="app-loading">

        <LoaderCircle
          size={34}
          className="app-spinner"
        />

        <span>
          Carregando sistema...
        </span>

      </div>
    );
  }


  /* =====================================================
     VALIDANDO PERFIL
  ===================================================== */

  if (
    session &&
    usuarioLoading
  ) {
    return (
      <div className="app-loading">

        <LoaderCircle
          size={34}
          className="app-spinner"
        />

        <span>
          Validando seu acesso...
        </span>

      </div>
    );
  }


  /* =====================================================
     LOGIN
  ===================================================== */

  if (
    !session
  ) {
    return (
      <div className="login-page">

        <div className="login-panel">

          <div className="login-brand">

            <div className="login-brand-icon">

              <Factory
                size={34}
              />

            </div>


            <div>

              <span>
                Gestão Industrial
              </span>

              <h1>
                Programação de Produção
              </h1>

              <p>
                Planejamento inteligente das 11 injetoras.
              </p>

            </div>

          </div>


          <div className="login-card">

            <div className="login-card-icon">

              <LockKeyhole
                size={25}
              />

            </div>


            <h2>
              Acesso ao sistema
            </h2>


            <p className="login-subtitle">
              Entre com seu e-mail e senha cadastrados.
            </p>


            {loginError && (
              <div className="login-error">

                {loginError}

              </div>
            )}


            <form
              onSubmit={
                handleLogin
              }
            >

              <div className="form-group">

                <label htmlFor="email">
                  E-mail
                </label>


                <input
                  id="email"

                  type="email"

                  value={
                    email
                  }

                  onChange={
                    (
                      event,
                    ) =>
                      setEmail(
                        event.target.value,
                      )
                  }

                  placeholder="nome@empresa.com"

                  autoComplete="email"

                  required
                />

              </div>


              <div className="form-group">

                <label htmlFor="password">
                  Senha
                </label>


                <input
                  id="password"

                  type="password"

                  value={
                    password
                  }

                  onChange={
                    (
                      event,
                    ) =>
                      setPassword(
                        event.target.value,
                      )
                  }

                  placeholder="••••••••"

                  autoComplete="current-password"

                  required
                />

              </div>


              <button
                type="submit"

                className="login-button"

                disabled={
                  loginLoading
                }
              >

                {loginLoading
                  ? (
                    <>

                      <LoaderCircle
                        size={18}
                        className="app-spinner"
                      />

                      Entrando...

                    </>
                  )
                  : (
                    "Entrar"
                  )}

              </button>

            </form>

          </div>

        </div>

      </div>
    );
  }


  /* =====================================================
     USUÁRIO SEM PERFIL LIBERADO
  ===================================================== */

  if (
    session &&
    (
      usuarioError ||
      !usuario
    )
  ) {
    return (
      <div className="login-page">

        <div className="login-panel">

          <div className="login-brand">

            <div className="login-brand-icon">

              <Factory
                size={34}
              />

            </div>


            <div>

              <span>
                Gestão Industrial
              </span>

              <h1>
                Programação de Produção
              </h1>

              <p>
                Controle de acesso ao sistema.
              </p>

            </div>

          </div>


          <div className="login-card">

            <div className="login-card-icon">

              <LockKeyhole
                size={25}
              />

            </div>


            <h2>
              Acesso não liberado
            </h2>


            <p className="login-subtitle">
              {
                usuarioError ||
                "Seu usuário não possui um perfil cadastrado no sistema."
              }
            </p>


            <button
              type="button"
              className="login-button"
              onClick={
                handleLogout
              }
            >
              Sair
            </button>

          </div>

        </div>

      </div>
    );
  }


  /* =====================================================
     USUÁRIO INATIVO
  ===================================================== */

  if (
    session &&
    usuario &&
    !usuario.ativo
  ) {
    return (
      <div className="login-page">

        <div className="login-panel">

          <div className="login-brand">

            <div className="login-brand-icon">

              <Factory
                size={34}
              />

            </div>


            <div>

              <span>
                Gestão Industrial
              </span>

              <h1>
                Programação de Produção
              </h1>

              <p>
                Controle de acesso ao sistema.
              </p>

            </div>

          </div>


          <div className="login-card">

            <div className="login-card-icon">

              <LockKeyhole
                size={25}
              />

            </div>


            <h2>
              Usuário desativado
            </h2>


            <p className="login-subtitle">
              Seu acesso está desativado.
              Procure o administrador do sistema.
            </p>


            <button
              type="button"
              className="login-button"
              onClick={
                handleLogout
              }
            >
              Sair
            </button>

          </div>

        </div>

      </div>
    );
  }


  /* =====================================================
     PRIMEIRO ACESSO
  ===================================================== */

  if (
    session &&
    usuario?.ativo &&
    usuario?.primeiro_acesso
  ) {
    return (
      <div className="login-page">

        <div className="login-panel">

          <div className="login-brand">

            <div className="login-brand-icon">

              <Factory
                size={34}
              />

            </div>


            <div>

              <span>
                Gestão Industrial
              </span>

              <h1>
                Programação de Produção
              </h1>

              <p>
                Primeiro acesso ao sistema.
              </p>

            </div>

          </div>


          <div className="login-card">

            <div className="login-card-icon">

              <LockKeyhole
                size={25}
              />

            </div>


            <span
              style={{
                display:
                  "block",
                marginBottom:
                  "8px",
                color:
                  "#2563eb",
                fontSize:
                  "0.72rem",
                fontWeight:
                  800,
              }}
            >
              Bem-vindo, {
                usuario.nome
              }
            </span>


            <h2>
              Crie sua senha
            </h2>


            <p className="login-subtitle">
              Para concluir seu cadastro,
              defina a senha que será usada
              nos próximos acessos.
            </p>


            {primeiroAcessoError && (
              <div className="login-error">

                {
                  primeiroAcessoError
                }

              </div>
            )}


            <form
              onSubmit={
                handlePrimeiroAcesso
              }
            >

              <div className="form-group">

                <label htmlFor="nova-senha">
                  Nova senha
                </label>


                <input
                  id="nova-senha"

                  type="password"

                  value={
                    novaSenha
                  }

                  onChange={
                    (
                      event,
                    ) =>
                      setNovaSenha(
                        event.target.value,
                      )
                  }

                  placeholder="Mínimo de 8 caracteres"

                  autoComplete="new-password"

                  minLength={8}

                  required

                  autoFocus
                />

              </div>


              <div className="form-group">

                <label htmlFor="confirmar-senha">
                  Confirmar senha
                </label>


                <input
                  id="confirmar-senha"

                  type="password"

                  value={
                    confirmarSenha
                  }

                  onChange={
                    (
                      event,
                    ) =>
                      setConfirmarSenha(
                        event.target.value,
                      )
                  }

                  placeholder="Digite a senha novamente"

                  autoComplete="new-password"

                  minLength={8}

                  required
                />

              </div>


              <button
                type="submit"

                className="login-button"

                disabled={
                  primeiroAcessoLoading
                }
              >

                {
                  primeiroAcessoLoading
                    ? (
                      <>

                        <LoaderCircle
                          size={18}
                          className="app-spinner"
                        />

                        Criando senha...

                      </>
                    )
                    : (
                      "Criar senha e entrar"
                    )
                }

              </button>

            </form>


            <button
              type="button"
              onClick={
                handleLogout
              }
              disabled={
                primeiroAcessoLoading
              }
              style={{
                width:
                  "100%",
                marginTop:
                  "10px",
                padding:
                  "10px",
                background:
                  "transparent",
                color:
                  "#64748b",
                border:
                  "none",
                cursor:
                  "pointer",
                fontWeight:
                  700,
              }}
            >
              Sair
            </button>

          </div>

        </div>

      </div>
    );
  }


  /* =====================================================
     SISTEMA
  ===================================================== */

  return (
    <div className="system-page">

      {/* =================================================
          CABEÇALHO
      ================================================= */}

      <header className="system-header">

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

        <nav className="system-navigation">

          {/* INJETORAS */}

          {podeAcessarTela(
            usuario?.perfil,
            "injetoras",
          ) && (

          <button
            type="button"

            className={
              telaAtiva ===
              "injetoras"
                ? "system-nav-button active"
                : "system-nav-button"
            }

            onClick={
              () =>
                setTelaAtiva(
                  "injetoras",
                )
            }
          >

            <Factory
              size={18}
            />

            <span>
              Injetoras
            </span>

          </button>

          )}


          {/* PRODUTOS */}

          {podeAcessarTela(
            usuario?.perfil,
            "produtos",
          ) && (

          <button
            type="button"

            className={
              telaAtiva ===
              "produtos"
                ? "system-nav-button active"
                : "system-nav-button"
            }

            onClick={
              () =>
                setTelaAtiva(
                  "produtos",
                )
            }
          >

            <Package
              size={18}
            />

            <span>
              Produtos
            </span>

          </button>

          )}


          {/* PRODUTO × INJETORA */}

          {podeAcessarTela(
            usuario?.perfil,
            "produto-injetora",
          ) && (

          <button
            type="button"

            className={
              telaAtiva ===
              "produto-injetora"
                ? "system-nav-button active"
                : "system-nav-button"
            }

            onClick={
              () =>
                setTelaAtiva(
                  "produto-injetora",
                )
            }
          >

            <Settings2
              size={18}
            />

            <span>
              Produto × Injetora
            </span>

          </button>

          )}


          {/* PROCESSO */}

          {podeAcessarTela(
            usuario?.perfil,
            "processo",
          ) && (

          <button
            type="button"

            className={
              telaAtiva ===
              "processo"
                ? "system-nav-button active"
                : "system-nav-button"
            }

            onClick={
              () =>
                setTelaAtiva(
                  "processo",
                )
            }
          >

            <Gauge
              size={18}
            />

            <span>
              Processo
            </span>

          </button>

          )}


          {/* TURNOS */}

          {podeAcessarTela(
            usuario?.perfil,
            "turnos",
          ) && (

          <button
            type="button"

            className={
              telaAtiva ===
              "turnos"
                ? "system-nav-button active"
                : "system-nav-button"
            }

            onClick={
              () =>
                setTelaAtiva(
                  "turnos",
                )
            }
          >

            <Clock3
              size={18}
            />

            <span>
              Turnos
            </span>

          </button>

          )}


          {/* CALENDÁRIO */}

          {podeAcessarTela(
            usuario?.perfil,
            "calendario",
          ) && (

          <button
            type="button"

            className={
              telaAtiva ===
              "calendario"
                ? "system-nav-button active"
                : "system-nav-button"
            }

            onClick={
              () =>
                setTelaAtiva(
                  "calendario",
                )
            }
          >

            <CalendarDays
              size={18}
            />

            <span>
              Calendário
            </span>

          </button>

          )}


          {/* ESTOQUE */}

          {podeAcessarTela(
            usuario?.perfil,
            "estoque",
          ) && (

          <button
            type="button"

            className={
              telaAtiva ===
              "estoque"
                ? "system-nav-button active"
                : "system-nav-button"
            }

            onClick={
              () =>
                setTelaAtiva(
                  "estoque",
                )
            }
          >

            <Warehouse
              size={18}
            />

            <span>
              Estoque
            </span>

          </button>

          )}


          {/* PEDIDOS */}

          {podeAcessarTela(
            usuario?.perfil,
            "pedidos",
          ) && (

          <button
            type="button"

            className={
              telaAtiva ===
              "pedidos"
                ? "system-nav-button active"
                : "system-nav-button"
            }

            onClick={
              () =>
                setTelaAtiva(
                  "pedidos",
                )
            }
          >

            <ShoppingCart
              size={18}
            />

            <span>
              Pedidos
            </span>

          </button>

          )}


          {/* NECESSIDADES */}

          {podeAcessarTela(
            usuario?.perfil,
            "necessidades",
          ) && (

          <button
            type="button"

            className={
              telaAtiva ===
              "necessidades"
                ? "system-nav-button active"
                : "system-nav-button"
            }

            onClick={
              () =>
                setTelaAtiva(
                  "necessidades",
                )
            }
          >

            <ClipboardList
              size={18}
            />

            <span>
              Necessidades
            </span>

          </button>

          )}


          {/* PROGRAMAÇÃO */}

          {podeAcessarTela(
            usuario?.perfil,
            "programacao",
          ) && (

          <button
            type="button"

            className={
              telaAtiva ===
              "programacao"
                ? "system-nav-button active"
                : "system-nav-button"
            }

            onClick={
              () =>
                setTelaAtiva(
                  "programacao",
                )
            }
          >

            <Route
              size={18}
            />

            <span>
              Programação
            </span>

          </button>

          )}


          {/* INTEGRAÇÃO OMIE */}

          {podeAcessarTela(
            usuario?.perfil,
            "integracao-omie",
          ) && (

          <button
            type="button"

            className={
              telaAtiva ===
              "integracao-omie"
                ? "system-nav-button active"
                : "system-nav-button"
            }

            onClick={
              () =>
                setTelaAtiva(
                  "integracao-omie",
                )
            }
          >

            <CloudCog
              size={18}
            />

            <span>
              Integração Omie
            </span>

          </button>

          )}


          {/* USUÁRIOS - SOMENTE ADMINISTRADOR */}

          {podeAcessarTela(
            usuario?.perfil,
            "usuarios",
          ) && (

            <button
              type="button"

              className={
                telaAtiva ===
                "usuarios"
                  ? "system-nav-button active"
                  : "system-nav-button"
              }

              onClick={
                () =>
                  setTelaAtiva(
                    "usuarios",
                  )
              }
            >

              <Users
                size={18}
              />

              <span>
                Usuários
              </span>

            </button>

          )}

        </nav>


        {/* =================================================
            USUÁRIO
        ================================================= */}

        <div className="system-user">

          <span>
            {
              usuario
                ?.nome ||
              session
                ?.user
                ?.email
            }
          </span>


          <button
            type="button"

            onClick={
              handleLogout
            }
          >

            <LogOut
              size={17}
            />

            Sair

          </button>

        </div>

      </header>


      {/* =================================================
          INJETORAS
      ================================================= */}

      {telaAtiva ===
        "injetoras" &&
        podeAcessarTela(
          usuario?.perfil,
          "injetoras",
        ) && (

        <main className="system-content">

          <section className="system-title">

            <span>
              Estrutura produtiva
            </span>

            <h1>
              Injetoras
            </h1>

            <p>
              Máquinas disponíveis para a programação de produção.
            </p>

          </section>


          {dadosLoading && (

            <div className="status-card">

              <LoaderCircle
                size={24}
                className="app-spinner"
              />

              Carregando injetoras...

            </div>
          )}


          {dadosError && (

            <div className="status-card status-error">

              {dadosError}

            </div>
          )}


          {!dadosLoading &&
            !dadosError && (

            <div className="machines-grid">

              {injetoras.map(
                (
                  injetora,
                ) => (

                  <article
                    key={
                      injetora.id
                    }

                    className="machine-card"
                  >

                    <div className="machine-card-top">

                      <div className="machine-icon">

                        <Factory
                          size={22}
                        />

                      </div>


                      <span
                        className={
                          injetora.ativa
                            ? "machine-status active"
                            : "machine-status inactive"
                        }
                      >

                        {
                          injetora.ativa
                            ? "Ativa"
                            : "Inativa"
                        }

                      </span>

                    </div>


                    <span className="machine-code">

                      {injetora.codigo}

                    </span>


                    <h2>
                      {injetora.nome}
                    </h2>

                  </article>
                ),
              )}

            </div>
          )}


          {!dadosLoading &&
            !dadosError &&
            injetoras.length ===
              11 && (

            <div className="success-message">

              11 injetoras disponíveis para programação.

            </div>
          )}

        </main>
      )}


      {/* =================================================
          PRODUTOS
      ================================================= */}

      {telaAtiva ===
        "produtos" &&
        podeAcessarTela(
          usuario?.perfil,
          "produtos",
        ) && (

        <ProdutosPage />

      )}


      {/* =================================================
          PRODUTO × INJETORA
      ================================================= */}

      {telaAtiva ===
        "produto-injetora" &&
        podeAcessarTela(
          usuario?.perfil,
          "produto-injetora",
        ) && (

        <ProdutoInjetoraPage />

      )}


      {/* =================================================
          PROCESSO
      ================================================= */}

      {telaAtiva ===
        "processo" &&
        podeAcessarTela(
          usuario?.perfil,
          "processo",
        ) && (

        <ProcessoPage
          perfilUsuario={
            usuario?.perfil
          }
        />

      )}


      {/* =================================================
          TURNOS
      ================================================= */}

      {telaAtiva ===
        "turnos" &&
        podeAcessarTela(
          usuario?.perfil,
          "turnos",
        ) && (

        <TurnosPage />

      )}


      {/* =================================================
          CALENDÁRIO
      ================================================= */}

      {telaAtiva ===
        "calendario" &&
        podeAcessarTela(
          usuario?.perfil,
          "calendario",
        ) && (

        <CalendarioPage />

      )}


      {/* =================================================
          ESTOQUE
      ================================================= */}

      {telaAtiva ===
        "estoque" &&
        podeAcessarTela(
          usuario?.perfil,
          "estoque",
        ) && (

        <EstoquePage />

      )}


      {/* =================================================
          PEDIDOS
      ================================================= */}

      {telaAtiva ===
        "pedidos" &&
        podeAcessarTela(
          usuario?.perfil,
          "pedidos",
        ) && (

        <PedidosPage />

      )}


      {/* =================================================
          NECESSIDADES
      ================================================= */}

      {telaAtiva ===
        "necessidades" &&
        podeAcessarTela(
          usuario?.perfil,
          "necessidades",
        ) && (

        <NecessidadesPage />

      )}


      {/* =================================================
          PROGRAMAÇÃO
      ================================================= */}

      {telaAtiva ===
        "programacao" &&
        podeAcessarTela(
          usuario?.perfil,
          "programacao",
        ) && (

        <ProgramacaoPage
          perfilUsuario={
            usuario?.perfil
          }
        />

      )}


      {/* =================================================
          INTEGRAÇÃO OMIE
      ================================================= */}

      {telaAtiva ===
        "integracao-omie" &&
        podeAcessarTela(
          usuario?.perfil,
          "integracao-omie",
        ) && (

        <IntegracaoOmiePage />

      )}


      {/* =================================================
          USUÁRIOS - SOMENTE ADMINISTRADOR
      ================================================= */}

      {telaAtiva ===
        "usuarios" &&
        podeAcessarTela(
          usuario?.perfil,
          "usuarios",
        ) && (

        <UsuariosPage
          usuarioAtual={
            usuario
          }
        />

      )}

    </div>
  );
}


export default App;