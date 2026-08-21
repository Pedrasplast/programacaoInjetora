import React, {
  useState,
} from "react";

import {
  LoaderCircle,
  LockKeyhole,
} from "lucide-react";

import AuthShell
  from "./AuthShell";


function LoginPage({
  onLogin,
}) {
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
      await onLogin(
        email,
        password,
      );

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


      setErro(
        "Não foi possível entrar. Verifique o e-mail e a senha.",
      );

    } finally {
      setCarregando(
        false,
      );
    }
  }


  return (
    <AuthShell
      descricao="Planejamento inteligente das 11 injetoras."
    >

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

            <label htmlFor="email">
              E-mail
            </label>


            <input
              id="email"
              type="email"
              value={
                email
              }
              onChange={(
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
              onChange={(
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

                  Entrando...

                </>
              )
              : (
                "Entrar"
              )}

          </button>

        </form>

      </div>

    </AuthShell>
  );
}


export default LoginPage;