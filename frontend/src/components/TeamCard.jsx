
import React from "react";
import { Bell, BellOff, MapPin, Trophy, Users } from "lucide-react";

const teamColors = {
    CSK: "#facc15",
    MI: "#3b82f6",
    RCB: "#ef4444",
    KKR: "#a78bfa",
    SRH: "#fb923c",
    RR: "#ec4899",
    DC: "#60a5fa",
    PBKS: "#f87171",
    GT: "#94a3b8",
    LSG: "#38bdf8"
};

export default function TeamCard({
    team,
    subscribed = false,
    onSubscribe,
    onUnsubscribe,
    loading = false
}) {
    if (!team) return null;

    const short = team.short || team.shortName || "IPL";
    const color = teamColors[short] || "#a78bfa";

    return (
        <article style={styles.card}>
            <div style={{ ...styles.accent, background: color }}></div>

            <div style={styles.top}>
                <div style={{ ...styles.logo, background: `${color}20`, color }}>
                    {short}
                </div>

                <span style={styles.titles}>
                    <Trophy size={13} />
                    {team.titles ?? 0} titles
                </span>
            </div>

            <h3 style={styles.name}>{team.name || "IPL Team"}</h3>

            <div style={styles.details}>
                <div style={styles.detail}>
                    <Users size={15} />
                    <span>Captain: {team.captain || "Not available"}</span>
                </div>

                <div style={styles.detail}>
                    <MapPin size={15} />
                    <span>{team.homeGround || team.home_ground || "Ground not available"}</span>
                </div>
            </div>

            <div style={styles.stats}>
                <div>
                    <strong>{team.wins ?? 0}</strong>
                    <span>Wins</span>
                </div>
                <div>
                    <strong>{team.losses ?? 0}</strong>
                    <span>Losses</span>
                </div>
                <div>
                    <strong>{team.points ?? 0}</strong>
                    <span>Points</span>
                </div>
            </div>

            <button
                type="button"
                disabled={loading}
                onClick={() => subscribed ? onUnsubscribe?.(team._id) : onSubscribe?.(team._id)}
                style={{
                    ...styles.button,
                    background: subscribed ? "#202d42" : color,
                    color: subscribed && short !== "CSK" ? "#e4e4e7" : "#111827",
                    opacity: loading ? 0.6 : 1
                }}
            >
                {subscribed ? <BellOff size={16} /> : <Bell size={16} />}
                {loading ? "Please wait..." : subscribed ? "Unsubscribe" : "Follow Team"}
            </button>
        </article>
    );
}

const styles = {
    card: {
        position: "relative",
        overflow: "hidden",
        padding: 21,
        background: "linear-gradient(145deg, #131e30, #0d1523)",
        border: "1px solid #26364e",
        borderRadius: 16,
        color: "#f4f4f5",
        minWidth: 0,
        transition: "transform .2s, border-color .2s"
    },
    accent: {
        height: 3,
        position: "absolute",
        top: 0,
        left: 0,
        right: 0
    },
    top: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 18
    },
    logo: {
        width: 53,
        height: 53,
        borderRadius: 14,
        display: "grid",
        placeItems: "center",
        fontSize: 15,
        fontWeight: 900
    },
    titles: {
        display: "flex",
        alignItems: "center",
        gap: 5,
        color: "#fbbf24",
        fontSize: 11
    },
    name: {
        fontSize: 17,
        fontWeight: 800,
        marginBottom: 17
    },
    details: {
        display: "grid",
        gap: 12,
        marginBottom: 20
    },
    detail: {
        display: "flex",
        alignItems: "center",
        gap: 9,
        color: "#a1a1aa",
        fontSize: 12
    },
    stats: {
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        gap: 8,
        padding: "15px 0",
        borderTop: "1px solid #263449",
        borderBottom: "1px solid #263449",
        marginBottom: 17
    },
    button: {
        width: "100%",
        minHeight: 42,
        border: "none",
        borderRadius: 9,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        fontSize: 12,
        fontWeight: 800,
        cursor: "pointer"
    }
};
