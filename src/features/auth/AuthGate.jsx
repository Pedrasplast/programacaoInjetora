import React from "react";

import AppLayout from "../../components/layout/AppLayout";

import AppLoading from "../../components/loading/AppLoading";

import useAuth from "../../hooks/useAuth";

import useNavegacao from "../../hooks/useNavegacao";

import LoginPage from "./LoginPage";

import PrimeiroAcessoPage from "./PrimeiroAcessoPage";

import AcessoBloqueadoPage from "./AcessoBloqueadoPage";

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
  } = useAuth();

  const { telaAtiva, navegarPara, voltarParaInicio, resetarNavegacao } =
    useNavegacao(usuario?.perfil);

  /* =====================================================
     LOGOUT
  ===================================================== */

  async function handleLogout() {
    try {
      await logout();

      resetarNavegacao();
    } catch (error) {
      console.error("Erro ao sair:", error);
    }
  }

  /* =====================================================
     PRIMEIRO ACESSO
  ===================================================== */

  async function handlePrimeiroAcesso(novaSenha, confirmarSenha) {
    await concluirPrimeiroAcesso(novaSenha, confirmarSenha);

    voltarParaInicio();
  }

  /* =====================================================
     LOADING
  ===================================================== */

  if (authLoading) {
    return <AppLoading texto="Carregando sistema..." />;
  }

  if (session && usuarioLoading) {
    return <AppLoading texto="Validando seu acesso..." />;
  }

  /* =====================================================
     LOGIN
  ===================================================== */

  if (!session) {
    return <LoginPage onLogin={login} />;
  }

  /* =====================================================
     SEM PERFIL
  ===================================================== */

  if (usuarioError || !usuario) {
    return (
      <AcessoBloqueadoPage
        titulo="Acesso não liberado"
        mensagem={
          usuarioError ||
          "Seu usuário não possui um perfil cadastrado no sistema."
        }
        onLogout={handleLogout}
      />
    );
  }

  /* =====================================================
     USUÁRIO INATIVO
  ===================================================== */

  if (!usuario.ativo) {
    return (
      <AcessoBloqueadoPage
        titulo="Usuário desativado"
        mensagem="Seu acesso está desativado. Procure o administrador do sistema."
        onLogout={handleLogout}
      />
    );
  }

  /* =====================================================
     PRIMEIRO ACESSO
  ===================================================== */

  if (usuario.primeiro_acesso) {
    return (
      <PrimeiroAcessoPage
        usuario={usuario}
        onConcluir={handlePrimeiroAcesso}
        onLogout={handleLogout}
      />
    );
  }

  /* =====================================================
     SISTEMA
  ===================================================== */

  return (
    <AppLayout
      usuario={usuario}
      session={session}
      telaAtiva={telaAtiva}
      onTelaChange={navegarPara}
      onLogout={handleLogout}
    />
  );
}

export default AuthGate;
