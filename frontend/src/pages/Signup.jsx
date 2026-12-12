
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { User, Mail, Lock, Eye, EyeOff, ArrowRight, Trophy } from "lucide-react";

export default function Signup() {
    const navigate = useNavigate();
    const { register, loading } = useAuth();

    const [form, setForm] = useState({
        username: "",
        email: "",
        password: ""
    });

    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (form.password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        if (form.password.length < 6) {
            setError("Password must contain at least 6 characters.");
            return;
        }

        try {
            const result = await register(form);

            if (result.user && localStorage.getItem("token")) {
                navigate("/dashboard");
            } else {
                navigate("/login", {
                    state: { message: "Account created successfully. Please sign in." }
                });
            }
        } catch (err) {
            setError(err.message || "Registration failed. Please try again.");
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

                    <span className="auth-tag">JOIN THE COMMUNITY</span>
                    <h1>Your team.<br /><span>Your passion.</span><br />Your updates.</h1>
                    <p>Create your account and never miss an important update from your favourite IPL teams.</p>
                    <div className="auth-visual-footer">LIVE CRICKET · LIVE UPDATES · LIVE EXPERIENCE</div>
                </div>
            </div>

            <div className="auth-form-section">
                <div className="auth-form-container">
                    <div className="auth-mobile-brand">
                        🏏 IPL <strong>LIVE</strong>
                    </div>

                    <span className="auth-tag">GET STARTED</span>
                    <h2>Create your account</h2>
                    <p className="auth-subtitle">Join IPL Live and follow your favourite teams.</p>

                    {error && <div className="auth-error">{error}</div>}

                    <form onSubmit={handleSubmit}>
                        <label>Username</label>
                        <div className="auth-input-wrap">
                            <User size={19} />
                            <input
                                type="text"
                                name="username"
                                placeholder="Choose a username"
                                value={form.username}
                                onChange={handleChange}
                                required
                            />
                        </div>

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
                                placeholder="Create a password"
                                value={form.password}
                                onChange={handleChange}
                                minLength={6}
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

                        <label>Confirm password</label>
                        <div className="auth-input-wrap">
                            <Lock size={19} />
                            <input
                                type={showPassword ? "text" : "password"}
                                placeholder="Confirm your password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                            />
                        </div>

                        <button className="auth-submit" type="submit" disabled={loading}>
                            {loading ? "Creating account..." : "Create account"}
                            {!loading && <ArrowRight size={19} />}
                        </button>
                    </form>

                    <p className="auth-switch">
                        Already have an account? <Link to="/login">Sign in</Link>
                    </p>

                    <Link to="/dashboard" className="auth-back">
                        Back to dashboard
                    </Link>
                </div>
            </div>
        </div>
    );
}
