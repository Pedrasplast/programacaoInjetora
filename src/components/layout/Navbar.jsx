import React, { useEffect, useMemo, useRef, useState } from "react";

import { NavLink, useLocation } from "react-router-dom";

import { ChevronDown } from "lucide-react";

import { podeAcessarTela } from "../permissoes/Permissoes";

import { GRUPOS_NAVEGACAO, TELAS_NAVEGACAO } from "../../config/telas";

import "./Navbar.css";

function Navbar({ perfil }) {
  const location = useLocation();

  const [grupoAberto, setGrupoAberto] = useState(null);

  const navRef = useRef(null);

  const telasPermitidas = useMemo(
    () => TELAS_NAVEGACAO.filter((tela) => podeAcessarTela(perfil, tela.id)),
    [perfil],
  );

  const grupos = useMemo(
    () =>
      GRUPOS_NAVEGACAO.map((grupo) => ({
        ...grupo,
        telas: telasPermitidas.filter((tela) => tela.grupo === grupo.id),
      })).filter((grupo) => grupo.telas.length > 0),
    [telasPermitidas],
  );

  useEffect(() => {
    setGrupoAberto(null);
  }, [location.pathname]);

  useEffect(() => {
    function aoClicarFora(event) {
      if (navRef.current && !navRef.current.contains(event.target)) {
        setGrupoAberto(null);
      }
    }

    function aoPressionarEscape(event) {
      if (event.key === "Escape") {
        setGrupoAberto(null);
      }
    }

    document.addEventListener("mousedown", aoClicarFora);
    document.addEventListener("keydown", aoPressionarEscape);

    return () => {
      document.removeEventListener("mousedown", aoClicarFora);
      document.removeEventListener("keydown", aoPressionarEscape);
    };
  }, []);

  return (
    <nav className="system-navigation" ref={navRef}>
      {grupos.map((grupo) => {
        const grupoAtivo = grupo.telas.some(
          (tela) => tela.rota === location.pathname,
        );

        const grupoExpandido = grupoAberto === grupo.id;

        return (
          <div key={grupo.id} className="system-nav-group">
            <button
              type="button"
              className={
                grupoAtivo || grupoExpandido
                  ? "system-nav-group-button active"
                  : "system-nav-group-button"
              }
              aria-haspopup="true"
              aria-expanded={grupoExpandido}
              onClick={() =>
                setGrupoAberto((atual) => (atual === grupo.id ? null : grupo.id))
              }
            >
              <span>{grupo.nome}</span>
              <ChevronDown size={14} />
            </button>

            {grupoExpandido && (
              <div className="system-nav-dropdown" role="menu">
                {grupo.telas.map((tela) => {
                  const Icone = tela.icone;

                  return (
                    <NavLink
                      key={tela.id}
                      to={tela.rota}
                      role="menuitem"
                      className={({ isActive }) =>
                        isActive
                          ? "system-nav-dropdown-item active"
                          : "system-nav-dropdown-item"
                      }
                      onClick={() => setGrupoAberto(null)}
                    >
                      <Icone size={16} />
                      <span>{tela.nome}</span>
                    </NavLink>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

export default Navbar;
