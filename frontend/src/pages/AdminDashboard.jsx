
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ShieldCheck,
    RefreshCw,
    Save,
    Trophy,
    Users,
    LogOut
} from "lucide-react";
import { teamAPI, adminAPI } from "../services/api";

export default function AdminDashboard() {
    const navigate = useNavigate();

    const [teams, setTeams] = useState([]);
    const [selectedTeam, setSelectedTeam] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const handleLogout = () => {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("admin");
        navigate("/admin/login", { replace: true });
    };

    const loadTeams = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await teamAPI.getAll();
            const data = response.data;

            const list = Array.isArray(data)
                ? data
                : data.teams || data.data?.teams || data.data || [];

            setTeams(list);

            if (list.length > 0) {
                setSelectedTeam((current) => {
                    const updated = list.find(
                        (team) => team._id === current?._id
                    );

                    return updated || list[0];
                });
            } else {
                setSelectedTeam(null);
            }
        } catch (err) {
            setError(
                err.response?.data?.message || "Unable to load teams."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!localStorage.getItem("adminToken")) {
            navigate("/admin/login", { replace: true });
            return;
        }

        loadTeams();
    }, []);

    const updateField = (field, value) => {
        setSelectedTeam((current) => ({
            ...current,
            [field]: value
        }));
    };

    const handleSave = async (event) => {
        event.preventDefault();

        if (!selectedTeam?._id) return;

        try {
            setSaving(true);
            setMessage("");
            setError("");

            const payload = {
                name: selectedTeam.name,
                short: selectedTeam.short,
                captain: selectedTeam.captain,
                headCoach: selectedTeam.headCoach,
                homeGround: selectedTeam.homeGround,
                titles: Number(selectedTeam.titles),
                wins: Number(selectedTeam.wins),
                losses: Number(selectedTeam.losses),
                points: Number(selectedTeam.points)
            };

            await adminAPI.updateTeam(selectedTeam._id, payload);

            setMessage("Team details updated successfully.");
            await loadTeams();
        } catch (err) {
            if (err.response?.status === 401 ||
                err.response?.status === 403) {
                handleLogout();
                return;
            }

            setError(
                err.response?.data?.message ||
                "Failed to update team details."
            );
        } finally {
            setSaving(false);
        }
    };

    const inputStyle = {
        width: "100%",
        padding: "13px 14px",
        marginTop: 8,
        background: "#0b1220",
        border: "1px solid #29364b",
        borderRadius: 9,
        color: "#ffffff",
        outline: "none",
        fontSize: 14,
        boxSizing: "border-box"
    };

    const labelStyle = {
        display: "block",
        color: "#aab6ca",
        fontSize: 13,
        fontWeight: 600,
        marginBottom: 17
    };

    const fields = [
        { label: "Team Name", field: "name", type: "text" },
        { label: "Short Name", field: "short", type: "text" },
        { label: "Captain", field: "captain", type: "text" },
        { label: "Head Coach", field: "headCoach", type: "text" },
        { label: "Home Ground", field: "homeGround", type: "text" },
        { label: "IPL Titles", field: "titles", type: "number" },
        { label: "Wins", field: "wins", type: "number" },
        { label: "Losses", field: "losses", type: "number" },
        { label: "Points", field: "points", type: "number" }
    ];

    return (
        <section style={{
            maxWidth: 1250,
            margin: "0 auto",
            padding: "35px 20px",
            color: "#ffffff"
        }}>
            <div style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 20,
                marginBottom: 30
            }}>
                <div>
                    <div style={{
                        color: "#a78bfa",
                        fontSize: 12,
                        fontWeight: 800,
                        letterSpacing: 2,
                        marginBottom: 10
                    }}>
                        ADMINISTRATION
                    </div>

                    <h1 style={{ fontSize: 32, margin: 0 }}>
                        Admin Dashboard
                    </h1>

                    <p style={{
                        color: "#94a3b8",
                        marginTop: 9
                    }}>
                        Manage IPL team information and statistics.
                    </p>
                </div>

                <div style={{
                    display: "flex",
                    gap: 10,
                    flexWrap: "wrap"
                }}>
                    <button
                        onClick={loadTeams}
                        disabled={loading}
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 9,
                            padding: "12px 18px",
                            borderRadius: 9,
                            border: "1px solid #374151",
                            background: "#151e30",
                            color: "#ffffff",
                            cursor: "pointer"
                        }}
                    >
                        <RefreshCw size={16} />
                        Refresh Teams
                    </button>

                    <button
                        onClick={handleLogout}
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 9,
                            padding: "12px 18px",
                            borderRadius: 9,
                            border: "1px solid #7f1d1d",
                            background: "#451b28",
                            color: "#fecaca",
                            cursor: "pointer"
                        }}
                    >
                        <LogOut size={16} />
                        Admin Logout
                    </button>
                </div>
            </div>

            <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                gap: 16,
                marginBottom: 28
            }}>
                <div className="stat-card">
                    <Users color="#a78bfa" size={23} />
                    <h2>{teams.length}</h2>
                    <p>Total IPL Teams</p>
                </div>

                <div className="stat-card">
                    <Trophy color="#facc15" size={23} />
                    <h2>
                        {teams.reduce(
                            (total, team) =>
                                total + Number(team.titles || 0),
                            0
                        )}
                    </h2>
                    <p>Total IPL Titles</p>
                </div>

                <div className="stat-card">
                    <ShieldCheck color="#34d399" size={23} />
                    <h2>Admin</h2>
                    <p>Management Access</p>
                </div>
            </div>

            {error && (
                <div style={{
                    padding: 14,
                    background: "#451b28",
                    color: "#fda4af",
                    borderRadius: 9,
                    marginBottom: 20
                }}>
                    {error}
                </div>
            )}

            {message && (
                <div style={{
                    padding: 14,
                    background: "#123c31",
                    color: "#86efac",
                    borderRadius: 9,
                    marginBottom: 20
                }}>
                    {message}
                </div>
            )}

            {loading ? (
                <p style={{ color: "#94a3b8" }}>
                    Loading teams...
                </p>
            ) : (
                <div style={{
                    display: "grid",
                    gridTemplateColumns:
                        "minmax(220px, 0.8fr) minmax(300px, 1.7fr)",
                    gap: 22,
                    alignItems: "start"
                }}>
                    <div style={{
                        background: "#121c2e",
                        border: "1px solid #263449",
                        borderRadius: 15,
                        padding: 20
                    }}>
                        <h3 style={{
                            marginTop: 0,
                            marginBottom: 18
                        }}>
                            Select Team
                        </h3>

                        {teams.map((team) => (
                            <button
                                key={team._id}
                                onClick={() => {
                                    setSelectedTeam(team);
                                    setMessage("");
                                    setError("");
                                }}
                                style={{
                                    width: "100%",
                                    textAlign: "left",
                                    padding: 15,
                                    marginBottom: 9,
                                    borderRadius: 9,
                                    border:
                                        selectedTeam?._id === team._id
                                            ? "1px solid #8b5cf6"
                                            : "1px solid #29364b",
                                    background:
                                        selectedTeam?._id === team._id
                                            ? "#302052"
                                            : "#0d1626",
                                    color: "#ffffff",
                                    cursor: "pointer"
                                }}
                            >
                                <strong>{team.name}</strong>

                                <div style={{
                                    color: "#94a3b8",
                                    fontSize: 12,
                                    marginTop: 5
                                }}>
                                    {team.short}
                                </div>
                            </button>
                        ))}
                    </div>

                    {selectedTeam && (
                        <form
                            onSubmit={handleSave}
                            style={{
                                background: "#121c2e",
                                border: "1px solid #263449",
                                borderRadius: 15,
                                padding: 24
                            }}
                        >
                            <h3 style={{
                                marginTop: 0,
                                marginBottom: 7
                            }}>
                                Edit Team Details
                            </h3>

                            <p style={{
                                color: "#94a3b8",
                                fontSize: 13,
                                marginBottom: 25
                            }}>
                                Update information for {selectedTeam.name}.
                            </p>

                            <div style={{
                                display: "grid",
                                gridTemplateColumns:
                                    "repeat(auto-fit, minmax(210px, 1fr))",
                                gap: "0 18px"
                            }}>
                                {fields.map((item) => (
                                    <label
                                        key={item.field}
                                        style={labelStyle}
                                    >
                                        {item.label}

                                        <input
                                            type={item.type}
                                            min={
                                                item.type === "number"
                                                    ? 0
                                                    : undefined
                                            }
                                            value={
                                                selectedTeam[item.field] ?? ""
                                            }
                                            onChange={(event) =>
                                                updateField(
                                                    item.field,
                                                    event.target.value
                                                )
                                            }
                                            style={inputStyle}
                                        />
                                    </label>
                                ))}
                            </div>

                            <button
                                type="submit"
                                disabled={saving}
                                style={{
                                    width: "100%",
                                    padding: 15,
                                    marginTop: 8,
                                    border: "none",
                                    borderRadius: 10,
                                    background: saving
                                        ? "#6d5b9d"
                                        : "#7c3aed",
                                    color: "#ffffff",
                                    fontWeight: 700,
                                    fontSize: 15,
                                    cursor: saving
                                        ? "not-allowed"
                                        : "pointer",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: 9
                                }}
                            >
                                <Save size={17} />
                                {saving
                                    ? "Saving..."
                                    : "Save Team Changes"}
                            </button>
                        </form>
                    )}
                </div>
            )}
        </section>
    );
}
