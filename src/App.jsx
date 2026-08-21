import React from "react";

import {
  BrowserRouter,
} from "react-router-dom";

import AuthGate
  from "./features/auth/AuthGate";

import "./App.css";


function App() {
  return (
    <BrowserRouter>

      <AuthGate />

    </BrowserRouter>
  );
}


export default App;