
import React, { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";

import "./index.css";
import App from "./App.jsx";
import Admin from "./Admin.jsx";
import Kitchen from "./Kitchen.jsx";
import GamesPage from "./GamesPage.jsx";

const API_URL = "https://smartdine-qr-restaurant-system.onrender.com";

function LoginPage({ role, onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ username, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      if (data.role !== role) {
        throw new Error("You are not authorized for this dashboard.");
      }

      const user = {
        username: data.username,
        role: data.role,
        token: data.token
      };

      localStorage.setItem("smartdineUser", JSON.stringify(user));
      onLogin(user);

    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={pageStyle}>
      <form onSubmit={handleLogin} style={cardStyle}>

        <div style={logoStyle}>🍽️</div>

        <h1 style={headingStyle}>SmartDine</h1>

        <p style={subtitleStyle}>
          Restaurant Management System
        </p>

        <div style={dividerStyle}></div>

        <h2 style={roleHeadingStyle}>
          {role.toUpperCase()} LOGIN
        </h2>

        <p style={descriptionStyle}>
          Welcome back! Please login to continue.
        </p>

        <div style={fieldContainer}>
          <label style={labelStyle}>Username</label>
          <input
            type="text"
            placeholder="Enter your username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            style={inputStyle}
          />
        </div>

        <div style={fieldContainer}>
          <label style={labelStyle}>Password</label>
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={inputStyle}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            ...buttonStyle,
            opacity: loading ? 0.7 : 1
          }}
        >
          {loading ? "Please wait..." : "Login →"}
        </button>

        <p style={footerStyle}>
          © 2026 SmartDine. All rights reserved.
        </p>

      </form>
    </div>
  );
}

// LOGIN PAGE STYLES

const pageStyle = {
  minHeight: "100vh",
  background: "#fffaf3",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  padding: "20px",
  fontFamily: "Arial, sans-serif"
};

const cardStyle = {
  background: "#ffffff",
  padding: "35px",
  borderRadius: "18px",
  width: "100%",
  maxWidth: "400px",
  textAlign: "center",
  border: "1px solid #f0e3d5",
  boxShadow: "0 10px 35px rgba(43, 29, 20, 0.10)"
};

const logoStyle = {
  fontSize: "45px",
  marginBottom: "5px"
};

const headingStyle = {
  color: "#d9480f",
  fontSize: "30px",
  margin: "5px 0"
};

const subtitleStyle = {
  color: "#2b1d14",
  fontSize: "13px",
  marginBottom: "20px"
};

const dividerStyle = {
  height: "2px",
  background: "#f0e3d5",
  margin: "20px 0"
};

const roleHeadingStyle = {
  color: "#2b1d14",
  fontSize: "22px",
  marginBottom: "8px"
};

const descriptionStyle = {
  color: "#806e62",
  fontSize: "13px",
  marginBottom: "25px"
};

const fieldContainer = {
  textAlign: "left",
  marginBottom: "15px"
};

const labelStyle = {
  display: "block",
  color: "#2b1d14",
  fontWeight: "bold",
  fontSize: "14px",
  marginBottom: "7px"
};

const inputStyle = {
  width: "100%",
  padding: "13px",
  boxSizing: "border-box",
  borderRadius: "8px",
  border: "1px solid #e5d5c8",
  background: "#fffaf3",
  color: "#2b1d14",
  fontSize: "15px",
  outline: "none"
};

const buttonStyle = {
  width: "100%",
  padding: "14px",
  marginTop: "12px",
  background: "#d9480f",
  color: "#ffffff",
  border: "none",
  borderRadius: "8px",
  fontSize: "16px",
  fontWeight: "bold",
  cursor: "pointer"
};

const footerStyle = {
  color: "#9a887c",
  fontSize: "11px",
  marginTop: "25px"
};

function Main() {
  const path = window.location.pathname;

  const role =
    path === "/admin" ? "admin" :
    path === "/kitchen" ? "kitchen" :
    null;

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("smartdineUser"));
    } catch {
      return null;
    }
  });

  const logout = () => {
    localStorage.removeItem("smartdineUser");
    setUser(null);
  };

  // CUSTOMER GAMES PAGE
  if (path === "/games") {
    return <GamesPage />;
  }

  // CUSTOMER PAGE
  if (!role) {
    return <App />;
  }

  // ADMIN / KITCHEN LOGIN
  if (!user || user.role !== role || !user.token) {
    return <LoginPage role={role} onLogin={setUser} />;
  }

  return (
    <>
      {role === "admin" ? <Admin /> : <Kitchen />}
    </>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Main />
  </StrictMode>
);
