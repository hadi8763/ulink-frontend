import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./index.css";

function BootFallback() {
  return (
    <div style={{minHeight:"100vh",display:"grid",placeItems:"center",color:"#667"}}>
      Loading…
    </div>
  );
}

const rootEl = document.getElementById("root");
if (!rootEl) {
  throw new Error('Missing <div id="root"></div> in index.html');
}

createRoot(rootEl).render(
  <React.StrictMode>
    <BrowserRouter>
      <React.Suspense fallback={<BootFallback />}>
        <App />
      </React.Suspense>
    </BrowserRouter>
  </React.StrictMode>
);