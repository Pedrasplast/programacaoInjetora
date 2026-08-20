import React from "react";

import {
  podeAcessarTela,
} from "../permissoes/Permissoes";

import InjetorasPage
  from "../../features/injetoras/InjetorasPage";

import ProdutosPage
  from "../../features/produtos/ProdutosPage";

import ProdutoInjetoraPage
  from "../../features/parametros/ProdutoInjetoraPage";

import ProcessoPage
  from "../../features/processo-ciclo/ProcessoPage";

import TurnosPage
  from "../../features/turnos/TurnosPage";

import CalendarioPage
  from "../../features/calendario/CalendarioPage";

import EstoquePage
  from "../../features/estoque/EstoquePage";

import PedidosPage
  from "../../features/pedidos/PedidosPage";

import NecessidadesPage
  from "../../features/necessidades/NecessidadesPage";

import ProgramacaoPage
  from "../../features/programacao/ProgramacaoPage";

import IntegracaoOmiePage
  from "../../features/integracao/IntegracaoOmiePage";

import UsuariosPage
  from "../../features/usuarios/UsuariosPage";


function TelaAtual({
  tela,
  usuario,
}) {
  const perfil =
    usuario?.perfil;


  if (
    !tela ||
    !podeAcessarTela(
      perfil,
      tela,
    )
  ) {
    return null;
  }


  switch (
    tela
  ) {
    case "injetoras":
      return (
        <InjetorasPage />
      );


    case "produtos":
      return (
        <ProdutosPage />
      );


    case "produto-injetora":
      return (
        <ProdutoInjetoraPage />
      );


    case "processo":
      return (
        <ProcessoPage
          perfilUsuario={
            perfil
          }
        />
      );


    case "turnos":
      return (
        <TurnosPage />
      );


    case "calendario":
      return (
        <CalendarioPage />
      );


    case "estoque":
      return (
        <EstoquePage />
      );


    case "pedidos":
      return (
        <PedidosPage />
      );


    case "necessidades":
      return (
        <NecessidadesPage />
      );


    case "programacao":
      return (
        <ProgramacaoPage
          perfilUsuario={
            perfil
          }
        />
      );


    case "integracao-omie":
      return (
        <IntegracaoOmiePage />
      );


    case "usuarios":
      return (
        <UsuariosPage
          usuarioAtual={
            usuario
          }
        />
      );


    default:
      return null;
  }
}


export default TelaAtual;