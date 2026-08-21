import React from "react";

import {
  LoaderCircle,
} from "lucide-react";

import "./PageLoading.css";


function PageLoading({
  texto =
    "Carregando tela...",
}) {
  return (
    <div className="page-loading">

      <LoaderCircle
        size={28}
        className="app-spinner"
      />

      <span>
        {texto}
      </span>

    </div>
  );
}


export default PageLoading;