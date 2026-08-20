import React from "react";

import {
  Factory,
} from "lucide-react";

import "./Auth.css";


function AuthShell({
  descricao,
  children,
}) {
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
              {descricao}
            </p>

          </div>

        </div>


        {children}

      </div>

    </div>
  );
}


export default AuthShell;