import React from "react";

import AppLoading
  from "../../components/loading/AppLoading";

import useAuth
  from "../../hooks/useAuth";

import AppRouter
  from "../../router/AppRouter";

import LoginPage
  from "./LoginPage";

import PrimeiroAcessoPage
  from "./PrimeiroAcessoPage";

import AcessoBloqueadoPage
  from "./AcessoBloqueadoPage";


function AuthGate() {
  const {
    session,
    authLoading,
    usuario,
    usuarioLoading,
    usuarioError,
    login,
    logout,
    concluirPrimeiroAcesso,
  } =
    useAuth();


  async function handleLogout() {
    try {
      await logout();

    } catch (
      error
    ) {
      console.error(
        "Erro ao sair:",
        error,
      );
    }
  }


  async function handlePrimeiroAcesso(
    novaSenha,
    confirmarSenha,
  ) {
    await concluirPrimeiroAcesso(
      novaSenha,
      confirmarSenha,
    );
  }


  if (
    authLoading
  ) {
    return (
      <AppLoading
        texto="Carregando sistema..."
      />
    );
  }


  if (
    session &&
    usuarioLoading
  ) {
    return (
      <AppLoading
        texto="Validando seu acesso..."
      />
    );
  }


  if (
    !session
  ) {
    return (
      <LoginPage
        onLogin={
          login
        }
      />
    );
  }


  if (
    usuarioError ||
    !usuario
  ) {
    return (
      <AcessoBloqueadoPage
        titulo="Acesso não liberado"
        mensagem={
          usuarioError ||
          "Seu usuário não possui um perfil cadastrado no sistema."
        }
        onLogout={
          handleLogout
        }
      />
    );
  }


  if (
    !usuario.ativo
  ) {
    return (
      <AcessoBloqueadoPage
        titulo="Usuário desativado"
        mensagem="Seu acesso está desativado. Procure o administrador do sistema."
        onLogout={
          handleLogout
        }
      />
    );
  }


  if (
    usuario.primeiro_acesso
  ) {
    return (
      <PrimeiroAcessoPage
        usuario={
          usuario
        }
        onConcluir={
          handlePrimeiroAcesso
        }
        onLogout={
          handleLogout
        }
      />
    );
  }


  return (
    <AppRouter
      usuario={
        usuario
      }
      session={
        session
      }
      onLogout={
        handleLogout
      }
    />
  );
}


export default AuthGate;