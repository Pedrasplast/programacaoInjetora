import React, {
  lazy,
} from "react";

import {
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import {
  obterTelaInicial,
} from "../components/permissoes/Permissoes";

import {
  obterRotaTela,
} from "../config/telas";

import AppLayout
  from "../components/layout/AppLayout";

import ProtectedRoute
  from "./ProtectedRoute";


/* =========================================================
   TELAS CARREGADAS SOB DEMANDA
========================================================= */

const InjetorasPage =
  lazy(
    () =>
      import(
        "../features/injetoras/InjetorasPage"
      ),
  );


const ProdutosPage =
  lazy(
    () =>
      import(
        "../features/produtos/ProdutosPage"
      ),
  );


const ProdutoInjetoraPage =
  lazy(
    () =>
      import(
        "../features/parametros/ProdutoInjetoraPage"
      ),
  );


const ProcessoPage =
  lazy(
    () =>
      import(
        "../features/processo-ciclo/ProcessoPage"
      ),
  );


const TurnosPage =
  lazy(
    () =>
      import(
        "../features/turnos/TurnosPage"
      ),
  );


const CalendarioPage =
  lazy(
    () =>
      import(
        "../features/calendario/CalendarioPage"
      ),
  );


const EstoquePage =
  lazy(
    () =>
      import(
        "../features/estoque/EstoquePage"
      ),
  );


const PedidosPage =
  lazy(
    () =>
      import(
        "../features/pedidos/PedidosPage"
      ),
  );


const NecessidadesPage =
  lazy(
    () =>
      import(
        "../features/necessidades/NecessidadesPage"
      ),
  );


const ProgramacaoPage =
  lazy(
    () =>
      import(
        "../features/programacao/ProgramacaoPage"
      ),
  );


const IntegracaoOmiePage =
  lazy(
    () =>
      import(
        "../features/integracao/IntegracaoOmiePage"
      ),
  );


const UsuariosPage =
  lazy(
    () =>
      import(
        "../features/usuarios/UsuariosPage"
      ),
  );


function AppRouter({
  usuario,
  session,
  onLogout,
}) {
  const perfil =
    usuario?.perfil;


  const rotaInicial =
    obterRotaTela(
      obterTelaInicial(
        perfil,
      ),
    );


  return (
    <Routes>

      <Route
        element={
          <AppLayout
            usuario={
              usuario
            }
            session={
              session
            }
            onLogout={
              onLogout
            }
          />
        }
      >

        <Route
          index
          element={
            <Navigate
              to={
                rotaInicial
              }
              replace
            />
          }
        />


        <Route
          path="/injetoras"
          element={
            <ProtectedRoute
              perfil={
                perfil
              }
              tela="injetoras"
            >
              <InjetorasPage />
            </ProtectedRoute>
          }
        />


        <Route
          path="/produtos"
          element={
            <ProtectedRoute
              perfil={
                perfil
              }
              tela="produtos"
            >
              <ProdutosPage />
            </ProtectedRoute>
          }
        />


        <Route
          path="/produto-injetora"
          element={
            <ProtectedRoute
              perfil={
                perfil
              }
              tela="produto-injetora"
            >
              <ProdutoInjetoraPage />
            </ProtectedRoute>
          }
        />


        <Route
          path="/processo"
          element={
            <ProtectedRoute
              perfil={
                perfil
              }
              tela="processo"
            >
              <ProcessoPage
                perfilUsuario={
                  perfil
                }
              />
            </ProtectedRoute>
          }
        />


        <Route
          path="/turnos"
          element={
            <ProtectedRoute
              perfil={
                perfil
              }
              tela="turnos"
            >
              <TurnosPage />
            </ProtectedRoute>
          }
        />


        <Route
          path="/calendario"
          element={
            <ProtectedRoute
              perfil={
                perfil
              }
              tela="calendario"
            >
              <CalendarioPage />
            </ProtectedRoute>
          }
        />


        <Route
          path="/estoque"
          element={
            <ProtectedRoute
              perfil={
                perfil
              }
              tela="estoque"
            >
              <EstoquePage />
            </ProtectedRoute>
          }
        />


        <Route
          path="/pedidos"
          element={
            <ProtectedRoute
              perfil={
                perfil
              }
              tela="pedidos"
            >
              <PedidosPage />
            </ProtectedRoute>
          }
        />


        <Route
          path="/necessidades"
          element={
            <ProtectedRoute
              perfil={
                perfil
              }
              tela="necessidades"
            >
              <NecessidadesPage />
            </ProtectedRoute>
          }
        />


        <Route
          path="/programacao"
          element={
            <ProtectedRoute
              perfil={
                perfil
              }
              tela="programacao"
            >
              <ProgramacaoPage
                perfilUsuario={
                  perfil
                }
              />
            </ProtectedRoute>
          }
        />


        <Route
          path="/integracao-omie"
          element={
            <ProtectedRoute
              perfil={
                perfil
              }
              tela="integracao-omie"
            >
              <IntegracaoOmiePage />
            </ProtectedRoute>
          }
        />


        <Route
          path="/usuarios"
          element={
            <ProtectedRoute
              perfil={
                perfil
              }
              tela="usuarios"
            >
              <UsuariosPage
                usuarioAtual={
                  usuario
                }
              />
            </ProtectedRoute>
          }
        />


        <Route
          path="*"
          element={
            <Navigate
              to={
                rotaInicial
              }
              replace
            />
          }
        />

      </Route>

    </Routes>
  );
}


export default AppRouter;