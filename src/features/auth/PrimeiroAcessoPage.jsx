import React, {
  useState,
} from "react";

import {
  LoaderCircle,
  LockKeyhole,
} from "lucide-react";

import AuthShell
  from "./AuthShell";


function PrimeiroAcessoPage({
  usuario,
  onConcluir,
  onLogout,
}) {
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
    carregando,
    setCarregando,
  ] =
    useState(false);


  const [
    erro,
    setErro,
  ] =
    useState("");


  async function handleSubmit(
    event,
  ) {
    event.preventDefault();

    setCarregando(
      true,
    );

    setErro(
      "",
    );


    try {
      await onConcluir(
        novaSenha,
        confirmarSenha,
      );

      setNovaSenha(
        "",
      );

      setConfirmarSenha(
        "",
      );

    } catch (
      error
    ) {
      console.error(
        "Erro ao concluir primeiro acesso:",
        error,
      );


      setErro(
        error?.message ||
        "Não foi possível criar sua senha.",
      );

    } finally {
      setCarregando(
        false,
      );
    }
  }


  return (
    <AuthShell
      descricao="Primeiro acesso ao sistema."
    >

      <div className="login-card">

        <div className="login-card-icon">

          <LockKeyhole
            size={25}
          />

        </div>


        <span className="login-welcome">
          Bem-vindo, {
            usuario?.nome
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


        {erro && (
          <div className="login-error">

            {erro}

          </div>
        )}


        <form
          onSubmit={
            handleSubmit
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
              onChange={(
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
              onChange={(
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
              carregando
            }
          >

            {carregando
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
              )}

          </button>

        </form>


        <button
          type="button"
          className="login-secondary-button"
          onClick={
            onLogout
          }
          disabled={
            carregando
          }
        >
          Sair
        </button>

      </div>

    </AuthShell>
  );
}


export default PrimeiroAcessoPage;