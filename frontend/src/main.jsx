import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "react-toastify/dist/ReactToastify.css";
import { ToastContainer } from "react-toastify";
import App from "./App";
import "./i18n";
import { ThemeProvider, useTheme } from "./context/ThemeContext";
import "./styles/theme.css";
import "./index.css";
import "./styles/layout.css";

function ThemedApp() {
  const { isDark } = useTheme();

  return (
    <>
      <App />
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        theme={isDark ? "dark" : "light"}
      />
    </>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <ThemeProvider>
      <ThemedApp />
    </ThemeProvider>
  </BrowserRouter>
);
