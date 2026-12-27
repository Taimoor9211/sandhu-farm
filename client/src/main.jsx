import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "@/index.css";
import { App } from "./App";
import { LockScreen } from "./components/LockScreen";
import { OfflineBanner } from "./components/OfflineBanner";
import { Toaster } from "./components/Toaster";
import { TooltipProvider } from "./components/Tooltip";
import { AuthProvider } from "./context/AuthContext";

// the built app keeps its own files on the phone, so it opens without the internet
if (import.meta.env.PROD && "serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <TooltipProvider delayDuration={120}>
      <BrowserRouter>
        <AuthProvider>
          <App />
          <LockScreen />
          <OfflineBanner />
          <Toaster />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </StrictMode>,
);
