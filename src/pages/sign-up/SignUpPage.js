import React, { useState } from "react";
import "./SignUpPage.css";
import logo from "../../assets/logo.png";
import { useNavigate } from "react-router-dom";
import { signUpFunction } from "../../firebase/Firebase";

export const SignUpPage = () => {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const showLastName = firstName.trim().length > 0;
  const showEmail = showLastName && lastName.trim().length > 0;

  const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const showPassword = showEmail && isValidEmail;

  const isValidForm = showPassword && password.length >= 8;

  const handleSignUp = async (e) => {
    e.preventDefault();
    setError("");

    if (!isValidForm) {
      return;
    }

    try {
      setLoading(true);

      await signUpFunction(
        firstName.trim(),
        lastName.trim(),
        email.trim(),
        password,
      );

      setFirstName("");
      setLastName("");
      setEmail("");
      setPassword("");

      navigate("/");
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signup-page">
      <div className="signup-card">
        <button
          className="signup-close-button"
          type="button"
          aria-label="Close"
          onClick={() => navigate("/")}
        >
          ×
        </button>

        <h1 className="signup-title">Бүртгүүлэх</h1>

        <img src={logo} alt="Logo" className="signup-logo" />

        <form className="signup-form" onSubmit={handleSignUp}>
          <label htmlFor="firstName">First name</label>

          <input
            id="firstName"
            type="text"
            placeholder="Enter your first name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            autoComplete="given-name"
            required
          />

          {showLastName && (
            <>
              <label htmlFor="lastName">Last name</label>

              <input
                id="lastName"
                type="text"
                placeholder="Enter your last name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                autoComplete="family-name"
                required
              />
            </>
          )}

          {showEmail && (
            <>
              <label htmlFor="email">Email</label>

              <input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
                autoComplete="email"
                required
              />
            </>
          )}

          {showPassword && (
            <>
              <label htmlFor="password">Password</label>

              <input
                id="password"
                type="password"
                placeholder="Create a password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                minLength={8}
                required
              />

              <p className="password-hint">
                Password must be at least 8 characters.
              </p>
            </>
          )}

          {error && <p className="signup-error">{error}</p>}

          <button
            className={`signup-button ${isValidForm ? "active" : ""}`}
            type="submit"
            disabled={!isValidForm || loading}
          >
            {loading ? "Please wait..." : "Sign Up"}
          </button>
        </form>
      </div>

      <footer className="signup-footer">©2024 Copyright</footer>
    </div>
  );
};
