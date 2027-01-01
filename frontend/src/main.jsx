
import React from "react";
import ReactDOM from "react-dom/client";

import App from "./App";
import "./index.css";

import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";

// Apply saved theme before rendering the application.
const savedTheme = (() => {
  try {
    const theme = localStorage.getItem("theme");

    return theme === "light" || theme === "dark"
      ? theme
      : "dark";
  } catch {
    return "dark";
  }
})();

document.documentElement.setAttribute(
  "data-theme",
  savedTheme
);

document.documentElement.style.colorScheme = savedTheme;

ReactDOM.createRoot(
  document.getElementById("root")
).render(
  <React.StrictMode>
    <AuthProvider>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </AuthProvider>
  </React.StrictMode>
);
