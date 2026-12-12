
import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

let socket = null;

export const connectSocket = () => {
    const token = localStorage.getItem("token");

    if (!token) {
        return null;
    }

    if (socket?.connected) {
        return socket;
    }

    if (socket) {
        socket.auth = { token };
        socket.connect();
        return socket;
    }

    socket = io(SOCKET_URL, {
        auth: {
            token
        },
        transports: ["websocket", "polling"],
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 1000
    });

    return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
};

export const onNotification = (callback) => {
    if (!socket) return () => { };

    socket.on("notification", callback);

    return () => {
        socket?.off("notification", callback);
    };
};

export const onLiveScore = (callback) => {
    if (!socket) return () => { };

    socket.on("live-score", callback);

    return () => {
        socket?.off("live-score", callback);
    };
};

export default socket;
