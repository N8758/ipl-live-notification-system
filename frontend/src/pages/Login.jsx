
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Mail, Lock, Eye, EyeOff, ArrowRight, Trophy } from "lucide-react";

export default function Login() {
    const navigate = useNavigate();
    const { login, loading } = useAuth();

    const [form, setForm] = useState({
        email: "",
        password: ""
    });

    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        try {
            await login(form);
            navigate("/dashboard");
        } catch (err) {
            setError(err.message || "Unable to login. Please try again.");
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-visual">
                <div className="auth-visual-content">
                    <div className="auth-brand">
                        <Trophy size={30} />
                        <span>IPL <strong>LIVE</strong></span>
                    </div>

                    <span className="auth-tag">THE GAME NEVER STOPS</span>
                    <h1>Every team.<br /><span>Every update.</span><br />One place.</h1>
                    <p>Stay connected with your favourite IPL teams through instant real-time notifications.</p>
                    <div className="auth-visual-footer">LIVE CRICKET · LIVE UPDATES · LIVE EXPERIENCE</div>
                </div>
            </div>

            <div className="auth-form-section">
                <div className="auth-form-container">
                    <div className="auth-mobile-brand">
                        🏏 IPL <strong>LIVE</strong>
                    </div>

                    <span className="auth-tag">WELCOME BACK</span>
                    <h2>Sign in to your account</h2>
                    <p className="auth-subtitle">Enter your details to continue to IPL Live.</p>

                    {error && <div className="auth-error">{error}</div>}

                    <form onSubmit={handleSubmit}>
                        <label>Email address</label>
                        <div className="auth-input-wrap">
                            <Mail size={19} />
                            <input
                                type="email"
                                name="email"
                                placeholder="Enter your email"
                                value={form.email}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <label>Password</label>
                        <div className="auth-input-wrap">
                            <Lock size={19} />
                            <input
                                type={showPassword ? "text" : "password"}
                                name="password"
                                placeholder="Enter your password"
                                value={form.password}
                                onChange={handleChange}
                                required
                            />
                            <button
                                type="button"
                                className="auth-password-toggle"
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>

                        <button className="auth-submit" type="submit" disabled={loading}>
                            {loading ? "Signing in..." : "Sign in"}
                            {!loading && <ArrowRight size={19} />}
                        </button>
                    </form>

                    <p className="auth-switch">
                        Don't have an account? <Link to="/signup">Create account</Link>
                    </p>

                    <Link to="/dashboard" className="auth-back">
                        Back to dashboard
                    </Link>
                </div>
            </div>
        </div>
    );
}
