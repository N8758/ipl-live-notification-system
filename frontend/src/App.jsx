
import React from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";

function ProtectedAdmin() {
    const adminToken = localStorage.getItem("adminToken");

    if (!adminToken) {
        return <Navigate to="/admin/login" replace />;
    }

    return <AdminDashboard />;
}

function AppRoutes() {
    const { user } = useAuth();
    const location = useLocation();

    const isAdminRoute = location.pathname.startsWith("/admin");

    return (
        <div className="app-layout">
            {!isAdminRoute && <Navbar />}

            <main className="app-main">
                <Routes>
                    <Route
                        path="/"
                        element={<Navigate to="/dashboard" replace />}
                    />

                    <Route
                        path="/dashboard"
                        element={<Dashboard />}
                    />

                    <Route
                        path="/login"
                        element={
                            user
                                ? <Navigate to="/dashboard" replace />
                                : <Login />
                        }
                    />

                    <Route
                        path="/signup"
                        element={
                            user
                                ? <Navigate to="/dashboard" replace />
                                : <Signup />
                        }
                    />

                    <Route
                        path="/admin/login"
                        element={
                            localStorage.getItem("adminToken")
                                ? <Navigate to="/admin" replace />
                                : <AdminLogin />
                        }
                    />

                    <Route
                        path="/admin"
                        element={<ProtectedAdmin />}
                    />

                    <Route
                        path="*"
                        element={<Navigate to="/dashboard" replace />}
                    />
                </Routes>
            </main>

            {!isAdminRoute && (
                <footer className="app-footer">
                    <span>IPL LIVE</span> · Real-time Team Updates
                </footer>
            )}
        </div>
    );
}

export default function App() {
    return (
        <AuthProvider>
            <AppRoutes />
        </AuthProvider>
    );
}
