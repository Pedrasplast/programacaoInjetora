import React from "react";

import {
  LoaderCircle,
} from "lucide-react";

import "./AppLoading.css";


function AppLoading({
  texto =
    "Carregando sistema...",
}) {
  return (
    <div className="app-loading">

      <LoaderCircle
        size={34}
        className="app-spinner"
      />

      <span>
        {texto}
      </span>

    </div>
  );
}


export default AppLoading;