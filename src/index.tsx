import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import AppWithStartScreen from "./AppWithStartScreen";
import "./index.css";
import { applyAssetStyleVariables } from "./utils/assetStyles";

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Missing #root element for the React app.");
}

applyAssetStyleVariables();

createRoot(rootElement).render(
  <StrictMode>
    <AppWithStartScreen />
  </StrictMode>,
);
