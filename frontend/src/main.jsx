import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import App from "./App";

import { ThemeProvider } from "./context/ThemeContext";
import { AuthProvider } from "./context/AuthContext";

import "./index.css";

// ========================================
// APPLICATION ROOT
// ========================================

createRoot(document.getElementById("root")).render(
  <React.StrictMode>

    <ThemeProvider>

      <AuthProvider>

        <BrowserRouter>

          <App />

          {/* Global Toast Notifications */}

          <Toaster
            position="top-right"
            reverseOrder={false}
            gutter={12}
            toastOptions={{
              duration: 4000,

              style: {
                background: "rgb(var(--color-surface))",
                color: "rgb(var(--color-foreground))",
                border: "1px solid rgb(var(--color-border))",
                borderRadius: "12px",
                padding: "12px 16px",
                fontSize: "14px",
                maxWidth: "420px",
              },

              success: {
                duration: 3000,

                iconTheme: {
                  primary: "#22C55E",
                  secondary: "#FFFFFF",
                },
              },

              error: {
                duration: 5000,

                iconTheme: {
                  primary: "#EF4444",
                  secondary: "#FFFFFF",
                },
              },
            }}
          />

        </BrowserRouter>

      </AuthProvider>

    </ThemeProvider>

  </React.StrictMode>
);
