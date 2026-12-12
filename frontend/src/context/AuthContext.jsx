
import React, { createContext, useContext, useEffect, useState } from "react";
import { authAPI } from "../services/api";
import { connectSocket, disconnectSocket } from "../services/socket";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("user")) || null;
        } catch {
            return null;
        }
    });

    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (localStorage.getItem("token")) {
            connectSocket();
        }

        return () => disconnectSocket();
    }, []);

    const login = async (credentials) => {
        setLoading(true);

        try {
            const response = await authAPI.login(credentials);
            const data = response.data;

            const token = data.token || data.accessToken || data.data?.token;
            const loggedInUser = data.user || data.data?.user;

            if (!token) {
                throw new Error("Login response did not contain an authentication token.");
            }

            localStorage.setItem("token", token);

            if (loggedInUser) {
                localStorage.setItem("user", JSON.stringify(loggedInUser));
                setUser(loggedInUser);
            }

            connectSocket();

            return { success: true, user: loggedInUser };
        } catch (error) {
            throw new Error(
                error.response?.data?.message ||
                error.response?.data?.error ||
                error.message ||
                "Login failed."
            );
        } finally {
            setLoading(false);
        }
    };

    const register = async (details) => {
        setLoading(true);

        try {
            const response = await authAPI.register(details);
            const data = response.data;

            const token = data.token || data.accessToken || data.data?.token;
            const registeredUser = data.user || data.data?.user;

            if (token) {
                localStorage.setItem("token", token);

                if (registeredUser) {
                    localStorage.setItem("user", JSON.stringify(registeredUser));
                    setUser(registeredUser);
                }

                connectSocket();
            }

            return { success: true, user: registeredUser };
        } catch (error) {
            throw new Error(
                error.response?.data?.message ||
                error.response?.data?.error ||
                error.message ||
                "Registration failed."
            );
        } finally {
            setLoading(false);
        }
    };

    const logout = () => {
        disconnectSocket();
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{ user, loading, login, register, logout, isAuthenticated: Boolean(user && localStorage.getItem("token")) }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider.");
    }

    return context;
}
