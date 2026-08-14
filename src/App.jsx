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
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Package,
  Route,
  Settings2,
  ShoppingCart,
  Warehouse,
} from "lucide-react";

import {
  supabase,
} from "./lib/supabaseClient";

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
          !session?.user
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
      ],
    );


  useEffect(
    () => {

      if (
        session?.user
      ) {
        carregarInjetoras();
      }

    },
    [
      session,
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


          {/* PRODUTOS */}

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


          {/* PRODUTO × INJETORA */}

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


          {/* TURNOS */}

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


          {/* CALENDÁRIO */}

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


          {/* ESTOQUE */}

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


          {/* PEDIDOS */}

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


          {/* NECESSIDADES */}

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


          {/* PROGRAMAÇÃO */}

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


          {/* INTEGRAÇÃO OMIE */}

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

        </nav>


        {/* =================================================
            USUÁRIO
        ================================================= */}

        <div className="system-user">

          <span>
            {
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
        "injetoras" && (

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
        "produtos" && (

        <ProdutosPage />

      )}


      {/* =================================================
          PRODUTO × INJETORA
      ================================================= */}

      {telaAtiva ===
        "produto-injetora" && (

        <ProdutoInjetoraPage />

      )}


      {/* =================================================
          TURNOS
      ================================================= */}

      {telaAtiva ===
        "turnos" && (

        <TurnosPage />

      )}


      {/* =================================================
          CALENDÁRIO
      ================================================= */}

      {telaAtiva ===
        "calendario" && (

        <CalendarioPage />

      )}


      {/* =================================================
          ESTOQUE
      ================================================= */}

      {telaAtiva ===
        "estoque" && (

        <EstoquePage />

      )}


      {/* =================================================
          PEDIDOS
      ================================================= */}

      {telaAtiva ===
        "pedidos" && (

        <PedidosPage />

      )}


      {/* =================================================
          NECESSIDADES
      ================================================= */}

      {telaAtiva ===
        "necessidades" && (

        <NecessidadesPage />

      )}


      {/* =================================================
          PROGRAMAÇÃO
      ================================================= */}

      {telaAtiva ===
        "programacao" && (

        <ProgramacaoPage />

      )}


      {/* =================================================
          INTEGRAÇÃO OMIE
      ================================================= */}

      {telaAtiva ===
        "integracao-omie" && (

        <IntegracaoOmiePage />

      )}

    </div>
  );
}


export default App;