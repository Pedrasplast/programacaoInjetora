/* =========================================================
   CONFIGURAÇÃO CENTRAL DE PERMISSÕES
========================================================= */

/*
  Perfis disponíveis no sistema:

  administrador
  programador
  producao
  consulta
*/


/* =========================================================
   PERMISSÕES DE TELAS
========================================================= */

export const PERMISSOES_TELAS = {
  administrador: [
    "injetoras",
    "produtos",
    "produto-injetora",
    "processo",
    "turnos",
    "calendario",
    "estoque",
    "pedidos",
    "necessidades",
    "programacao",
    "integracao-omie",
    "usuarios",
    "decisao-producao",
  ],

  programador: [
    "injetoras",
    "produtos",
    "produto-injetora",
    "processo",
    "turnos",
    "calendario",
    "estoque",
    "pedidos",
    "necessidades",
    "programacao",
    "decisao-producao",
  ],

  producao: [
    "injetoras",
    "processo",
    "turnos",
    "calendario",
    "estoque",
    "pedidos",
    "necessidades",
    "programacao",
    "decisao-producao",
  ],

  consulta: [
    "injetoras",
    "produtos",
    "produto-injetora",
    "processo",
    "turnos",
    "calendario",
    "estoque",
    "pedidos",
    "necessidades",
    "programacao",
    "decisao-producao",
  ],
};


/* =========================================================
   PERMISSÕES DE AÇÕES
========================================================= */

export const PERMISSOES_ACOES = {
  /*
    PROCESSO
  */

  registrarParametroProcesso: [
    "administrador",
    "programador",
    "producao",
  ],


  /*
    PRODUTOS
  */

  editarPlanejamentoProduto: [
    "administrador",
    "programador",
  ],


  /*
    PRODUTO × INJETORA
  */

  configurarProdutoInjetora: [
    "administrador",
    "programador",
  ],


  /*
    TURNOS
  */

  configurarTurnos: [
    "administrador",
    "programador",
  ],


  /*
    CALENDÁRIO
  */

  configurarCalendario: [
    "administrador",
    "programador",
  ],


  /*
    PEDIDOS
  */

  editarPlanejamentoPedido: [
    "administrador",
    "programador",
  ],


  /*
    PROGRAMAÇÃO
  */

  gerarProgramacao: [
    "administrador",
    "programador",
  ],

  alterarMaquinasProgramacao: [
    "administrador",
    "programador",
  ],

  aprovarProgramacao: [
    "administrador",
    "programador",
  ],

  iniciarProgramacao: [
    "administrador",
    "producao",
  ],

  cancelarProgramacao: [
    "administrador",
    "programador",
  ],


  /*
    OMIE
  */

  sincronizarOmie: [
    "administrador",
  ],


  /*
    USUÁRIOS
  */

  gerenciarUsuarios: [
    "administrador",
  ],
};


/* =========================================================
   TELA PADRÃO POR PERFIL
========================================================= */

export const TELA_INICIAL_POR_PERFIL = {
  administrador:
    "injetoras",

  programador:
    "injetoras",

  producao:
    "injetoras",

  consulta:
    "injetoras",
};