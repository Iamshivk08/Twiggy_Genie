import { useState } from "react";
import { registerUser } from "../services/authService";
import "./Auth.css";

const initialForm = {
  name: "",
  email: "",
  password: "",
  diet: "",
  city: "",
};

export default function Register({ onBack, onSwitch, onSuccess }) {
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);
    try {
      await registerUser(form);
      onSuccess?.();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(
        typeof detail === "string"
          ? detail
          : "Registration failed. Please check your details and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <button type="button" className="auth-back" onClick={onBack}>
          ← Back to home
        </button>

        <div className="auth-heading">
          <span className="auth-eyebrow">JOIN THE TABLE</span>
          <h1>Create account</h1>
          <p>Tell us a little about yourself to get started.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <label htmlFor="register-name">Full name</label>
          <input
            id="register-name"
            name="name"
            autoComplete="name"
            placeholder="Your full name"
            value={form.name}
            onChange={handleChange}
            required
          />

          <label htmlFor="register-email">Email address</label>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={handleChange}
            required
          />

          <label htmlFor="register-password">Password</label>
          <input
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            placeholder="At least 8 characters"
            value={form.password}
            onChange={handleChange}
            required
          />

          <label htmlFor="register-diet">Food preference</label>
          <select
            id="register-diet"
            name="diet"
            value={form.diet}
            onChange={handleChange}
            required
          >
            <option value="">Choose your preference</option>
            <option value="Vegetarian">Vegetarian</option>
            <option value="Non-Vegetarian">Non-Vegetarian</option>
            <option value="Vegan">Vegan</option>
            <option value="Eggetarian">Eggetarian</option>
          </select>

          <label htmlFor="register-city">City</label>
          <input
            id="register-city"
            name="city"
            autoComplete="address-level2"
            placeholder="Your city"
            value={form.city}
            onChange={handleChange}
            required
          />

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account?{" "}
          <button type="button" onClick={onSwitch}>
            Sign in
          </button>
        </p>
      </section>
    </main>
  );
}
