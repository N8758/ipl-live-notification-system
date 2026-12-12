
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, Mail, Lock, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { adminAPI } from "../services/api";

export default function AdminLogin() {
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const response = await adminAPI.login({
                email: email.trim(),
                password,
            });

            const data = response.data;

            if (!data.token) {
                throw new Error("Admin token was not received from the server.");
            }

            localStorage.setItem("adminToken", data.token);
            localStorage.setItem(
                "admin",
                JSON.stringify(data.admin || { email: email.trim(), role: "admin" })
            );

            navigate("/admin", { replace: true });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Admin login failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            style={{
                minHeight: "100vh",
                display: "grid",
                placeItems: "center",
                padding: "24px",
                background:
                    "radial-gradient(circle at top, #18243b 0%, #0b1120 45%, #070b14 100%)",
                color: "#f8fafc",
                fontFamily: "Inter, Arial, sans-serif",
            }}
        >
            <div
                style={{
                    width: "100%",
                    maxWidth: "420px",
                    padding: "36px",
                    border: "1px solid #273449",
                    borderRadius: "22px",
                    background: "rgba(15, 23, 42, 0.96)",
                    boxShadow: "0 24px 70px rgba(0,0,0,0.4)",
                }}
            >
                <div style={{ textAlign: "center", marginBottom: "30px" }}>
                    <div
                        style={{
                            width: "64px",
                            height: "64px",
                            display: "grid",
                            placeItems: "center",
                            margin: "0 auto 18px",
                            borderRadius: "18px",
                            background: "#243b60",
                            color: "#93c5fd",
                        }}
                    >
                        <ShieldCheck size={32} />
                    </div>

                    <h1 style={{ fontSize: "27px", margin: "0 0 9px" }}>
                        Admin Portal
                    </h1>

                    <p style={{ color: "#94a3b8", fontSize: "14px", margin: 0 }}>
                        Sign in with your administrator credentials
                    </p>
                </div>

                <form onSubmit={handleSubmit}>
                    <label
                        style={{
                            display: "block",
                            marginBottom: "9px",
                            fontSize: "13px",
                            color: "#cbd5e1",
                        }}
                    >
                        Admin Email
                    </label>

                    <div style={{ position: "relative", marginBottom: "20px" }}>
                        <Mail
                            size={18}
                            style={{
                                position: "absolute",
                                left: "14px",
                                top: "15px",
                                color: "#94a3b8",
                            }}
                        />
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Enter admin email"
                            required
                            autoComplete="username"
                            style={inputStyle}
                        />
                    </div>

                    <label
                        style={{
                            display: "block",
                            marginBottom: "9px",
                            fontSize: "13px",
                            color: "#cbd5e1",
                        }}
                    >
                        Admin Password
                    </label>

                    <div style={{ position: "relative", marginBottom: "20px" }}>
                        <Lock
                            size={18}
                            style={{
                                position: "absolute",
                                left: "14px",
                                top: "15px",
                                color: "#94a3b8",
                            }}
                        />

                        <input
                            type={showPassword ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter admin password"
                            required
                            autoComplete="current-password"
                            style={{ ...inputStyle, paddingRight: "46px" }}
                        />

                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            style={{
                                position: "absolute",
                                right: "13px",
                                top: "12px",
                                border: "none",
                                background: "transparent",
                                color: "#94a3b8",
                                cursor: "pointer",
                            }}
                        >
                            {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                        </button>
                    </div>

                    {error && (
                        <div
                            role="alert"
                            style={{
                                padding: "12px",
                                marginBottom: "18px",
                                borderRadius: "9px",
                                background: "#451f2a",
                                color: "#fda4af",
                                fontSize: "13px",
                            }}
                        >
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            width: "100%",
                            padding: "14px",
                            border: "none",
                            borderRadius: "10px",
                            background: loading ? "#475569" : "#2563eb",
                            color: "white",
                            fontSize: "15px",
                            fontWeight: 700,
                            cursor: loading ? "not-allowed" : "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "9px",
                        }}
                    >
                        {loading ? (
                            <>
                                <LoaderCircle size={18} />
                                Signing in...
                            </>
                        ) : (
                            "Sign In as Admin"
                        )}
                    </button>
                </form>

                <p
                    style={{
                        textAlign: "center",
                        margin: "24px 0 0",
                        color: "#64748b",
                        fontSize: "12px",
                    }}
                >
                    Restricted access · Authorized administrators only
                </p>
            </div>
        </div>
    );
}

const inputStyle = {
    width: "100%",
    boxSizing: "border-box",
    padding: "14px 14px 14px 43px",
    border: "1px solid #334155",
    borderRadius: "10px",
    outline: "none",
    background: "#0b1220",
    color: "#f8fafc",
    fontSize: "14px",
};
