
import React from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Trophy, LogOut, UserCircle, Menu } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    return (
        <header className="navbar">
            <div className="navbar-inner">
                <Link to="/dashboard" className="navbar-brand">
                    <span className="navbar-brand-icon"><Trophy size={23} /></span>
                    <span>IPL <strong>LIVE</strong></span>
                </Link>

                <nav className="navbar-links">
                    <NavLink to="/dashboard">Dashboard</NavLink>
                    {user?.role === "admin" && <NavLink to="/admin">Admin</NavLink>}
                    {!user && <NavLink to="/login">Login</NavLink>}
                    {!user && <Link to="/signup" className="navbar-signup">Get Started</Link>}
                </nav>

                {user && (
                    <div className="navbar-user">
                        <div className="navbar-user-info">
                            <UserCircle size={19} />
                            <span>{user.username || user.email || "User"}</span>
                        </div>
                        <button className="navbar-logout" onClick={handleLogout}>
                            <LogOut size={17} />
                            <span>Logout</span>
                        </button>
                    </div>
                )}
            </div>
        </header>
    );
}
