import React, { useState } from "react";
import "./SignInPage.css";
import logo from "../../assets/logo.png";
import { useNavigate } from "react-router-dom";
import { signInFunction } from "../../firebase/Firebase";

export const SignInPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const handleContinue = () => {
    if (isValidEmail) {
      setShowPassword(true);
      setError("");
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!password) {
      setError("Нууц үгээ оруулна уу");
      return;
    }

    try {
      setLoading(true);

      await signInFunction(email.trim(), password);

      navigate("/");
    } catch (error) {
      setError("Имэйл эсвэл нууц үг буруу байна.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <button
          className="close-button"
          type="button"
          onClick={() => navigate("/")}
        >
          ×
        </button>

        <h1 className="login-title">Нэвтрэх</h1>

        <img src={logo} alt="Logo" className="login-logo" />

        <form
          className="login-form"
          onSubmit={showPassword ? handleLogin : (e) => e.preventDefault()}
        >
          <label htmlFor="email">Имэйл хаяг</label>

          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setShowPassword(false);
              setPassword("");
              setError("");
            }}
            required
          />

          {showPassword && (
            <>
              <label htmlFor="password">Нууц үг</label>

              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Нууц үг"
                required
              />
            </>
          )}

          {error && <p className="login-error">{error}</p>}

          <button
            className={`login-button ${isValidEmail ? "active" : ""}`}
            type={showPassword ? "submit" : "button"}
            disabled={!isValidEmail || (showPassword && (!password || loading))}
            onClick={!showPassword ? handleContinue : undefined}
          >
            {loading ? "Түр хүлээнэ үү..." : "Нэвтрэх"}
          </button>
        </form>
      </div>

      <footer className="login-footer">©2024 Copyright</footer>
    </div>
  );
};
