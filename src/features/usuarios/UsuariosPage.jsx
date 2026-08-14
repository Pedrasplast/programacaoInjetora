import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  Mail,
  Pencil,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from "lucide-react";

import {
  supabase,
} from "../../lib/supabaseClient";

import "./UsuariosPage.css";


const USUARIOS_POR_PAGINA =
  8;


const PERFIS = [
  {
    value:
      "administrador",

    label:
      "Administrador",

    descricao:
      "Acesso total e administração de usuários.",
  },
  {
    value:
      "programador",

    label:
      "Programador",

    descricao:
      "Planejamento e programação da produção.",
  },
  {
    value:
      "producao",

    label:
      "Produção",

    descricao:
      "Consulta e acompanhamento da produção.",
  },
  {
    value:
      "consulta",

    label:
      "Consulta",

    descricao:
      "Acesso somente para consulta.",
  },
];


function obterNomePerfil(
  perfil,
) {
  return (
    PERFIS.find(
      (
        item,
      ) =>
        item.value ===
        perfil,
    )?.label ||
    perfil ||
    "-"
  );
}


function formatarDataHora(
  valor,
) {
  if (
    !valor
  ) {
    return "-";
  }


  const data =
    new Date(
      valor,
    );


  if (
    Number.isNaN(
      data.getTime(),
    )
  ) {
    return "-";
  }


  return new Intl.DateTimeFormat(
    "pt-BR",
    {
      day:
        "2-digit",

      month:
        "2-digit",

      year:
        "numeric",

      hour:
        "2-digit",

      minute:
        "2-digit",
    },
  ).format(
    data,
  );
}


async function obterMensagemErroFuncao(
  error,
  data,
) {
  if (
    data?.erro
  ) {
    return data.erro;
  }


  if (
    error?.context &&
    typeof error.context.json ===
      "function"
  ) {
    try {
      const resposta =
        await error.context.json();


      if (
        resposta?.erro
      ) {
        return resposta.erro;
      }


      if (
        resposta?.message
      ) {
        return resposta.message;
      }
    } catch {
      // Ignora falha ao ler o corpo do erro.
    }
  }


  return (
    error?.message ||
    "Não foi possível concluir a operação."
  );
}


function UsuariosPage({
  usuarioAtual,
}) {

  const [
    usuarios,
    setUsuarios,
  ] =
    useState([]);


  const [
    carregando,
    setCarregando,
  ] =
    useState(true);


  const [
    erro,
    setErro,
  ] =
    useState("");


  const [
    sucesso,
    setSucesso,
  ] =
    useState("");


  const [
    busca,
    setBusca,
  ] =
    useState("");


  const [
    filtroStatus,
    setFiltroStatus,
  ] =
    useState(
      "todos",
    );


  const [
    paginaAtual,
    setPaginaAtual,
  ] =
    useState(1);


  const [
    novoNome,
    setNovoNome,
  ] =
    useState("");


  const [
    novoEmail,
    setNovoEmail,
  ] =
    useState("");


  const [
    novoPerfil,
    setNovoPerfil,
  ] =
    useState(
      "consulta",
    );


  const [
    convidando,
    setConvidando,
  ] =
    useState(false);


  const [
    editandoId,
    setEditandoId,
  ] =
    useState(null);


  const [
    editNome,
    setEditNome,
  ] =
    useState("");


  const [
    editPerfil,
    setEditPerfil,
  ] =
    useState(
      "consulta",
    );


  const [
    editAtivo,
    setEditAtivo,
  ] =
    useState(true);


  const [
    salvandoId,
    setSalvandoId,
  ] =
    useState(null);


  /* =====================================================
     CARREGAR USUÁRIOS
  ===================================================== */

  const carregarUsuarios =
    useCallback(
      async () => {

        setCarregando(
          true,
        );


        setErro(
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
                  primeiro_acesso,
                  criado_por,
                  criado_em,
                  atualizado_em
                `,
              )
              .order(
                "nome",
                {
                  ascending:
                    true,
                },
              );


          if (
            error
          ) {
            throw error;
          }


          setUsuarios(
            data ||
            [],
          );

        } catch (
          error
        ) {
          console.error(
            "Erro ao carregar usuários:",
            error,
          );


          setErro(
            error?.message ||
            "Não foi possível carregar os usuários.",
          );

        } finally {
          setCarregando(
            false,
          );
        }
      },
      [],
    );


  useEffect(
    () => {
      carregarUsuarios();
    },
    [
      carregarUsuarios,
    ],
  );


  /* =====================================================
     CONVIDAR NOVO USUÁRIO
  ===================================================== */

  const handleConvidar =
    useCallback(
      async (
        event,
      ) => {

        event.preventDefault();


        setErro(
          "",
        );


        setSucesso(
          "",
        );


        const nome =
          novoNome.trim();


        const email =
          novoEmail
            .trim()
            .toLowerCase();


        if (
          nome.length <
          2
        ) {
          setErro(
            "Informe o nome do usuário.",
          );


          return;
        }


        if (
          !email ||
          !email.includes(
            "@",
          )
        ) {
          setErro(
            "Informe um e-mail válido.",
          );


          return;
        }


        setConvidando(
          true,
        );


        try {
          const {
            data,
            error,
          } =
            await supabase
              .functions
              .invoke(
                "administrar-usuarios",
                {
                  body: {
                    acao:
                      "convidar",

                    nome,

                    email,

                    perfil:
                      novoPerfil,
                  },
                },
              );


          if (
            error ||
            !data?.ok
          ) {
            const mensagem =
              await obterMensagemErroFuncao(
                error,
                data,
              );


            throw new Error(
              mensagem,
            );
          }


          setNovoNome(
            "",
          );


          setNovoEmail(
            "",
          );


          setNovoPerfil(
            "consulta",
          );


          setSucesso(
            "Usuário criado e convite enviado por e-mail.",
          );


          await carregarUsuarios();

        } catch (
          error
        ) {
          console.error(
            "Erro ao convidar usuário:",
            error,
          );


          setErro(
            error?.message ||
            "Não foi possível enviar o convite.",
          );

        } finally {
          setConvidando(
            false,
          );
        }
      },
      [
        novoNome,
        novoEmail,
        novoPerfil,
        carregarUsuarios,
      ],
    );


  /* =====================================================
     EDIÇÃO
  ===================================================== */

  const iniciarEdicao =
    useCallback(
      (
        usuario,
      ) => {

        setErro(
          "",
        );


        setSucesso(
          "",
        );


        setEditandoId(
          usuario.id,
        );


        setEditNome(
          usuario.nome ||
          "",
        );


        setEditPerfil(
          usuario.perfil ||
          "consulta",
        );


        setEditAtivo(
          usuario.ativo ===
          true,
        );
      },
      [],
    );


  const cancelarEdicao =
    useCallback(
      () => {

        setEditandoId(
          null,
        );


        setEditNome(
          "",
        );


        setEditPerfil(
          "consulta",
        );


        setEditAtivo(
          true,
        );
      },
      [],
    );


  const salvarEdicao =
    useCallback(
      async (
        usuario,
      ) => {

        setErro(
          "",
        );


        setSucesso(
          "",
        );


        const nome =
          editNome.trim();


        if (
          nome.length <
          2
        ) {
          setErro(
            "Informe o nome do usuário.",
          );


          return;
        }


        setSalvandoId(
          usuario.id,
        );


        try {
          const {
            data,
            error,
          } =
            await supabase
              .functions
              .invoke(
                "administrar-usuarios",
                {
                  body: {
                    acao:
                      "atualizar",

                    usuario_id:
                      usuario.id,

                    nome,

                    perfil:
                      editPerfil,

                    ativo:
                      editAtivo,
                  },
                },
              );


          if (
            error ||
            !data?.ok
          ) {
            const mensagem =
              await obterMensagemErroFuncao(
                error,
                data,
              );


            throw new Error(
              mensagem,
            );
          }


          setSucesso(
            "Usuário atualizado com sucesso.",
          );


          cancelarEdicao();


          await carregarUsuarios();

        } catch (
          error
        ) {
          console.error(
            "Erro ao atualizar usuário:",
            error,
          );


          setErro(
            error?.message ||
            "Não foi possível atualizar o usuário.",
          );

        } finally {
          setSalvandoId(
            null,
          );
        }
      },
      [
        editNome,
        editPerfil,
        editAtivo,
        cancelarEdicao,
        carregarUsuarios,
      ],
    );


  /* =====================================================
     RESUMO
  ===================================================== */

  const resumo =
    useMemo(
      () => {

        let ativos =
          0;


        let pendentes =
          0;


        let administradores =
          0;


        usuarios.forEach(
          (
            usuario,
          ) => {

            if (
              usuario.ativo
            ) {
              ativos +=
                1;
            }


            if (
              usuario.primeiro_acesso
            ) {
              pendentes +=
                1;
            }


            if (
              usuario.perfil ===
              "administrador"
            ) {
              administradores +=
                1;
            }
          },
        );


        return {
          total:
            usuarios.length,

          ativos,

          pendentes,

          administradores,
        };
      },
      [
        usuarios,
      ],
    );


  /* =====================================================
     FILTRO
  ===================================================== */

  const usuariosFiltrados =
    useMemo(
      () => {

        const termo =
          busca
            .trim()
            .toLowerCase();


        return usuarios.filter(
          (
            usuario,
          ) => {

            if (
              filtroStatus ===
                "ativos" &&
              !usuario.ativo
            ) {
              return false;
            }


            if (
              filtroStatus ===
                "inativos" &&
              usuario.ativo
            ) {
              return false;
            }


            if (
              filtroStatus ===
                "pendentes" &&
              !usuario.primeiro_acesso
            ) {
              return false;
            }


            if (
              !termo
            ) {
              return true;
            }


            const texto =
              `
                ${usuario.nome || ""}
                ${usuario.email || ""}
                ${usuario.perfil || ""}
              `
                .toLowerCase();


            return texto.includes(
              termo,
            );
          },
        );
      },
      [
        usuarios,
        busca,
        filtroStatus,
      ],
    );


  /* =====================================================
     PAGINAÇÃO
  ===================================================== */

  const totalPaginas =
    useMemo(
      () =>
        Math.max(
          1,
          Math.ceil(
            usuariosFiltrados.length /
            USUARIOS_POR_PAGINA,
          ),
        ),
      [
        usuariosFiltrados.length,
      ],
    );


  const usuariosPaginados =
    useMemo(
      () => {

        const inicio =
          (
            paginaAtual -
            1
          ) *
          USUARIOS_POR_PAGINA;


        return usuariosFiltrados.slice(
          inicio,
          inicio +
          USUARIOS_POR_PAGINA,
        );
      },
      [
        usuariosFiltrados,
        paginaAtual,
      ],
    );


  useEffect(
    () => {
      setPaginaAtual(
        1,
      );
    },
    [
      busca,
      filtroStatus,
    ],
  );


  useEffect(
    () => {
      if (
        paginaAtual >
        totalPaginas
      ) {
        setPaginaAtual(
          totalPaginas,
        );
      }
    },
    [
      paginaAtual,
      totalPaginas,
    ],
  );


  const inicioExibicao =
    usuariosFiltrados.length ===
      0
      ? 0
      : (
          paginaAtual -
          1
        ) *
          USUARIOS_POR_PAGINA +
        1;


  const fimExibicao =
    Math.min(
      paginaAtual *
        USUARIOS_POR_PAGINA,
      usuariosFiltrados.length,
    );


  /* =====================================================
     LOADING
  ===================================================== */

  if (
    carregando
  ) {
    return (
      <div className="usuarios-loading">

        <LoaderCircle
          size={30}
          className="usuarios-spinner"
        />

        <span>
          Carregando usuários...
        </span>

      </div>
    );
  }


  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <main className="usuarios-page">

      {/* =================================================
          CABEÇALHO
      ================================================= */}

      <section className="usuarios-header">

        <div>

          <span className="usuarios-eyebrow">
            Segurança e acesso
          </span>

          <h1>
            Administração de Usuários
          </h1>

          <p>
            Cadastre usuários, envie convites,
            defina perfis e controle quem pode
            acessar o sistema.
          </p>

        </div>


        <button
          type="button"
          className="usuarios-refresh"
          onClick={
            carregarUsuarios
          }
        >

          <RefreshCw
            size={17}
          />

          Atualizar

        </button>

      </section>


      {/* =================================================
          RESUMO
      ================================================= */}

      <section className="usuarios-resumo">

        <div className="usuarios-resumo-card">

          <Users
            size={20}
          />

          <div>

            <span>
              Usuários
            </span>

            <strong>
              {resumo.total}
            </strong>

            <small>
              Total cadastrado
            </small>

          </div>

        </div>


        <div className="usuarios-resumo-card">

          <UserCheck
            size={20}
          />

          <div>

            <span>
              Ativos
            </span>

            <strong>
              {resumo.ativos}
            </strong>

            <small>
              Acesso liberado
            </small>

          </div>

        </div>


        <div className="usuarios-resumo-card">

          <Clock3
            size={20}
          />

          <div>

            <span>
              Primeiro acesso
            </span>

            <strong>
              {resumo.pendentes}
            </strong>

            <small>
              Convite pendente
            </small>

          </div>

        </div>


        <div className="usuarios-resumo-card">

          <ShieldCheck
            size={20}
          />

          <div>

            <span>
              Administradores
            </span>

            <strong>
              {
                resumo.administradores
              }
            </strong>

            <small>
              Acesso administrativo
            </small>

          </div>

        </div>

      </section>


      {/* =================================================
          MENSAGENS
      ================================================= */}

      {erro && (
        <div className="usuarios-alert usuarios-alert-error">

          <AlertCircle
            size={18}
          />

          <span>
            {erro}
          </span>

        </div>
      )}


      {sucesso && (
        <div className="usuarios-alert usuarios-alert-success">

          <CheckCircle2
            size={18}
          />

          <span>
            {sucesso}
          </span>

        </div>
      )}


      {/* =================================================
          NOVO USUÁRIO
      ================================================= */}

      <section className="usuarios-form-card">

        <div className="usuarios-form-header">

          <UserPlus
            size={19}
          />

          <div>

            <strong>
              Novo usuário
            </strong>

            <span>
              O usuário receberá um convite por e-mail
              e criará a própria senha no primeiro acesso.
            </span>

          </div>

        </div>


        <form
          className="usuarios-form-grid"
          onSubmit={
            handleConvidar
          }
        >

          <div className="usuarios-field">

            <label htmlFor="usuario-nome">
              Nome
            </label>

            <input
              id="usuario-nome"
              type="text"
              value={
                novoNome
              }
              onChange={
                (
                  event,
                ) =>
                  setNovoNome(
                    event.target.value,
                  )
              }
              placeholder="Nome completo"
              required
            />

          </div>


          <div className="usuarios-field">

            <label htmlFor="usuario-email">
              E-mail
            </label>

            <div className="usuarios-input-icon">

              <Mail
                size={16}
              />

              <input
                id="usuario-email"
                type="email"
                value={
                  novoEmail
                }
                onChange={
                  (
                    event,
                  ) =>
                    setNovoEmail(
                      event.target.value,
                    )
                }
                placeholder="nome@empresa.com.br"
                required
              />

            </div>

          </div>


          <div className="usuarios-field">

            <label htmlFor="usuario-perfil">
              Perfil
            </label>

            <select
              id="usuario-perfil"
              value={
                novoPerfil
              }
              onChange={
                (
                  event,
                ) =>
                  setNovoPerfil(
                    event.target.value,
                  )
              }
            >

              {PERFIS.map(
                (
                  perfil,
                ) => (
                  <option
                    key={
                      perfil.value
                    }
                    value={
                      perfil.value
                    }
                  >
                    {
                      perfil.label
                    }
                  </option>
                ),
              )}

            </select>

          </div>


          <div className="usuarios-form-action">

            <button
              type="submit"
              disabled={
                convidando
              }
            >

              {convidando
                ? (
                  <>

                    <LoaderCircle
                      size={17}
                      className="usuarios-spinner"
                    />

                    Enviando...

                  </>
                )
                : (
                  <>

                    <UserPlus
                      size={17}
                    />

                    Enviar convite

                  </>
                )}

            </button>

          </div>

        </form>


        <div className="usuarios-perfis-info">

          {PERFIS.map(
            (
              perfil,
            ) => (
              <div
                key={
                  perfil.value
                }
              >

                <strong>
                  {perfil.label}
                </strong>

                <span>
                  {perfil.descricao}
                </span>

              </div>
            ),
          )}

        </div>

      </section>


      {/* =================================================
          FILTROS
      ================================================= */}

      <section className="usuarios-toolbar">

        <div className="usuarios-search">

          <Search
            size={18}
          />

          <input
            type="search"
            value={
              busca
            }
            onChange={
              (
                event,
              ) =>
                setBusca(
                  event.target.value,
                )
            }
            placeholder="Buscar nome, e-mail ou perfil..."
          />

        </div>


        <select
          className="usuarios-status-filter"
          value={
            filtroStatus
          }
          onChange={
            (
              event,
            ) =>
              setFiltroStatus(
                event.target.value,
              )
          }
        >

          <option value="todos">
            Todos
          </option>

          <option value="ativos">
            Ativos
          </option>

          <option value="inativos">
            Inativos
          </option>

          <option value="pendentes">
            Primeiro acesso pendente
          </option>

        </select>

      </section>


      {/* =================================================
          CONTAGEM / PAGINAÇÃO
      ================================================= */}

      {usuariosFiltrados.length >
        0 && (
        <section className="usuarios-paginacao-bar">

          <strong>
            Exibindo {
              inicioExibicao
            } a {
              fimExibicao
            } de {
              usuariosFiltrados.length
            } usuário(s)
          </strong>


          {totalPaginas >
            1 && (
            <div>

              <button
                type="button"
                disabled={
                  paginaAtual ===
                  1
                }
                onClick={
                  () =>
                    setPaginaAtual(
                      (
                        atual,
                      ) =>
                        Math.max(
                          1,
                          atual - 1,
                        ),
                    )
                }
              >
                Anterior
              </button>


              {Array.from(
                {
                  length:
                    totalPaginas,
                },
                (
                  _,
                  indice,
                ) =>
                  indice + 1,
              ).map(
                (
                  pagina,
                ) => (
                  <button
                    key={
                      pagina
                    }
                    type="button"
                    className={
                      pagina ===
                      paginaAtual
                        ? "active"
                        : ""
                    }
                    onClick={
                      () =>
                        setPaginaAtual(
                          pagina,
                        )
                    }
                  >
                    {
                      pagina
                    }
                  </button>
                ),
              )}


              <button
                type="button"
                disabled={
                  paginaAtual ===
                  totalPaginas
                }
                onClick={
                  () =>
                    setPaginaAtual(
                      (
                        atual,
                      ) =>
                        Math.min(
                          totalPaginas,
                          atual + 1,
                        ),
                    )
                }
              >
                Próxima
              </button>

            </div>
          )}

        </section>
      )}


      {/* =================================================
          LISTA
      ================================================= */}

      {usuariosFiltrados.length ===
        0 ? (
        <section className="usuarios-empty">

          <Users
            size={40}
          />

          <strong>
            Nenhum usuário encontrado
          </strong>

          <span>
            Ajuste os filtros ou cadastre um novo usuário.
          </span>

        </section>
      ) : (
        <section className="usuarios-lista">

          {usuariosPaginados.map(
            (
              item,
            ) => {

              const editando =
                editandoId ===
                item.id;


              const ehUsuarioAtual =
                item.id ===
                usuarioAtual?.id;


              return (
                <article
                  key={
                    item.id
                  }
                  className={
                    `usuario-card ${
                      item.ativo
                        ? "ativo"
                        : "inativo"
                    }`
                  }
                >

                  <div className="usuario-card-topo">

                    <div className="usuario-identificacao">

                      <div className="usuario-avatar">

                        {
                          String(
                            item.nome ||
                            "U",
                          )
                            .trim()
                            .charAt(
                              0,
                            )
                            .toUpperCase()
                        }

                      </div>


                      <div>

                        <div className="usuario-nome-linha">

                          <h2>
                            {
                              item.nome
                            }
                          </h2>


                          {ehUsuarioAtual && (
                            <span className="usuario-voce">
                              Você
                            </span>
                          )}

                        </div>


                        <span className="usuario-email">
                          {
                            item.email
                          }
                        </span>

                      </div>

                    </div>


                    <div className="usuario-badges">

                      <span
                        className={
                          `usuario-perfil-badge perfil-${item.perfil}`
                        }
                      >
                        {
                          obterNomePerfil(
                            item.perfil,
                          )
                        }
                      </span>


                      <span
                        className={
                          item.ativo
                            ? "usuario-status-badge ativo"
                            : "usuario-status-badge inativo"
                        }
                      >
                        {
                          item.ativo
                            ? "Ativo"
                            : "Inativo"
                        }
                      </span>


                      {item.primeiro_acesso && (
                        <span className="usuario-status-badge pendente">
                          Primeiro acesso
                        </span>
                      )}

                    </div>

                  </div>


                  <div className="usuario-card-info">

                    <div>

                      <span>
                        Criado em
                      </span>

                      <strong>
                        {
                          formatarDataHora(
                            item.criado_em,
                          )
                        }
                      </strong>

                    </div>


                    <div>

                      <span>
                        Última alteração
                      </span>

                      <strong>
                        {
                          formatarDataHora(
                            item.atualizado_em,
                          )
                        }
                      </strong>

                    </div>


                    <div>

                      <span>
                        Primeiro acesso
                      </span>

                      <strong>
                        {
                          item.primeiro_acesso
                            ? "Pendente"
                            : "Concluído"
                        }
                      </strong>

                    </div>

                  </div>


                  {editando ? (
                    <div className="usuario-edicao">

                      <div className="usuarios-field">

                        <label>
                          Nome
                        </label>

                        <input
                          type="text"
                          value={
                            editNome
                          }
                          onChange={
                            (
                              event,
                            ) =>
                              setEditNome(
                                event.target.value,
                              )
                          }
                        />

                      </div>


                      <div className="usuarios-field">

                        <label>
                          Perfil
                        </label>

                        <select
                          value={
                            editPerfil
                          }
                          disabled={
                            ehUsuarioAtual
                          }
                          onChange={
                            (
                              event,
                            ) =>
                              setEditPerfil(
                                event.target.value,
                              )
                          }
                        >

                          {PERFIS.map(
                            (
                              perfil,
                            ) => (
                              <option
                                key={
                                  perfil.value
                                }
                                value={
                                  perfil.value
                                }
                              >
                                {
                                  perfil.label
                                }
                              </option>
                            ),
                          )}

                        </select>

                      </div>


                      <label className="usuario-ativo-toggle">

                        <input
                          type="checkbox"
                          checked={
                            editAtivo
                          }
                          disabled={
                            ehUsuarioAtual
                          }
                          onChange={
                            (
                              event,
                            ) =>
                              setEditAtivo(
                                event.target.checked,
                              )
                          }
                        />

                        <span>
                          Usuário ativo
                        </span>

                      </label>


                      <div className="usuario-edicao-acoes">

                        <button
                          type="button"
                          className="usuario-cancelar"
                          onClick={
                            cancelarEdicao
                          }
                          disabled={
                            salvandoId ===
                            item.id
                          }
                        >

                          <X
                            size={16}
                          />

                          Cancelar

                        </button>


                        <button
                          type="button"
                          className="usuario-salvar"
                          onClick={
                            () =>
                              salvarEdicao(
                                item,
                              )
                          }
                          disabled={
                            salvandoId ===
                            item.id
                          }
                        >

                          {salvandoId ===
                            item.id
                            ? (
                              <LoaderCircle
                                size={16}
                                className="usuarios-spinner"
                              />
                            )
                            : (
                              <Save
                                size={16}
                              />
                            )}

                          Salvar alterações

                        </button>

                      </div>

                    </div>
                  ) : (
                    <div className="usuario-card-acoes">

                      <button
                        type="button"
                        onClick={
                          () =>
                            iniciarEdicao(
                              item,
                            )
                        }
                      >

                        <Pencil
                          size={16}
                        />

                        Editar usuário

                      </button>

                    </div>
                  )}

                </article>
              );
            },
          )}

        </section>
      )}

    </main>
  );
}


export default UsuariosPage;