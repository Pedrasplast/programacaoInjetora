import React, {
  Suspense,
} from "react";

import {
  Outlet,
} from "react-router-dom";

import Header
  from "./Header";

import PageLoading
  from "../loading/PageLoading";

import "./AppLayout.css";


function AppLayout({
  usuario,
  session,
  onLogout,
}) {
  return (
    <div className="system-page">

      <Header
        usuario={
          usuario
        }
        session={
          session
        }
        onLogout={
          onLogout
        }
      />


      <Suspense
        fallback={
          <PageLoading />
        }
      >

        <Outlet />

      </Suspense>

    </div>
  );
}


export default AppLayout;