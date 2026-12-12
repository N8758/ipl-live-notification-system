
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
    Activity,
    Bell,
    RefreshCw,
    ShieldCheck,
    Trophy,
    Users
} from "lucide-react";

import {
    teamAPI,
    matchAPI,
    notificationAPI,
    subscriptionAPI
} from "../services/api";

import {
    connectSocket,
    onLiveScore,
    onNotification
} from "../services/socket";

import { useAuth } from "../context/AuthContext";
import ScoreCard from "../components/ScoreCard";
import TeamCard from "../components/TeamCard";
import NotificationPanel from "../components/NotificationPanel";

const getList = (data, key) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.[key])) return data[key];
    if (Array.isArray(data?.data?.[key])) return data.data[key];
    if (Array.isArray(data?.data)) return data.data;
    return [];
};

const getMatchData = (data) => {
    return data?.match || data?.data?.match || data?.data || data || null;
};

export default function Dashboard() {
    const { user, isAuthenticated } = useAuth();

    const [teams, setTeams] = useState([]);
    const [match, setMatch] = useState(null);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);

    const [subscribedIds, setSubscribedIds] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("followedTeams") || "[]");
        } catch {
            return [];
        }
    });

    const [loading, setLoading] = useState(true);
    const [teamLoading, setTeamLoading] = useState("");
    const [error, setError] = useState("");
    const [refreshing, setRefreshing] = useState(false);

    // Tracks the previous match status to detect match completion once.
    const previousMatchStatus = useRef(null);

    // Refresh team statistics directly from the backend.
    const loadTeams = useCallback(async () => {
        try {
            const result = await teamAPI.getAll();
            setTeams(getList(result.data, "teams"));
        } catch (err) {
            console.error("Unable to refresh team statistics:", err);
        }
    }, []);

    const loadDashboard = useCallback(async () => {
        setError("");

        try {
            const [teamResult, matchResult] = await Promise.allSettled([
                teamAPI.getAll(),
                matchAPI.getCurrent()
            ]);

            if (teamResult.status === "fulfilled") {
                setTeams(getList(teamResult.value.data, "teams"));
            } else {
                setError("Unable to load IPL teams. Please check your backend.");
            }

            if (matchResult.status === "fulfilled") {
                const currentMatch = getMatchData(matchResult.value.data);
                setMatch(currentMatch);
                previousMatchStatus.current = currentMatch?.status || null;
            } else if (matchResult.reason?.response?.status === 404) {
                setMatch(null);
                previousMatchStatus.current = null;
            } else {
                setMatch(null);
            }

            if (isAuthenticated) {
                const [notificationResult, countResult] = await Promise.allSettled([
                    notificationAPI.getAll(),
                    notificationAPI.getUnreadCount()
                ]);

                if (notificationResult.status === "fulfilled") {
                    setNotifications(
                        getList(notificationResult.value.data, "notifications")
                    );
                }

                if (countResult.status === "fulfilled") {
                    const countData = countResult.value.data;

                    setUnreadCount(
                        countData.count ??
                        countData.unreadCount ??
                        countData.data?.count ??
                        0
                    );
                }
            } else {
                setNotifications([]);
                setUnreadCount(0);
            }
        } catch (err) {
            console.error("Dashboard loading error:", err);
            setError("Something went wrong while loading the dashboard.");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [isAuthenticated]);

    useEffect(() => {
        loadDashboard();
    }, [loadDashboard]);

    // Real-time Socket.IO listeners.
    useEffect(() => {
        if (!isAuthenticated) return;

        const socket = connectSocket();
        if (!socket) return;

        // Notification received.
        const removeNotificationListener = onNotification((notification) => {
            setNotifications((previous) => [
                notification,
                ...previous
            ]);

            setUnreadCount((previous) => previous + 1);

            // A team update notification may contain changed team statistics.
            loadTeams();
        });

        // Live score and match status received.
        const removeScoreListener = onLiveScore((score) => {
            const incomingMatch = getMatchData(score);

            if (!incomingMatch) return;

            setMatch(incomingMatch);

            const currentStatus = incomingMatch.status;
            const previousStatus = previousMatchStatus.current;

            // Refresh team wins, losses and points when a match completes.
            if (
                currentStatus === "completed" &&
                previousStatus !== "completed"
            ) {
                loadTeams();
            }

            // Keep the previous status updated.
            previousMatchStatus.current = currentStatus || previousStatus;
        });

        return () => {
            removeNotificationListener?.();
            removeScoreListener?.();
        };
    }, [isAuthenticated, loadTeams]);

    const handleSubscribe = async (teamId) => {
        if (!isAuthenticated) {
            window.location.href = "/login";
            return;
        }

        setTeamLoading(teamId);

        try {
            await subscriptionAPI.subscribe(teamId, {
                selectedFields: []
            });

            setSubscribedIds((previous) => {
                const updated = [...new Set([...previous, teamId])];
                localStorage.setItem("followedTeams", JSON.stringify(updated));
                return updated;
            });
        } catch (err) {
            setError(
                err.response?.data?.message || "Unable to follow this team."
            );
        } finally {
            setTeamLoading("");
        }
    };

    const handleUnsubscribe = async (teamId) => {
        setTeamLoading(teamId);

        try {
            await subscriptionAPI.unsubscribe(teamId);

            setSubscribedIds((previous) => {
                const updated = previous.filter((id) => id !== teamId);
                localStorage.setItem("followedTeams", JSON.stringify(updated));
                return updated;
            });
        } catch (err) {
            setError(
                err.response?.data?.message || "Unable to unfollow this team."
            );
        } finally {
            setTeamLoading("");
        }
    };

    const handleMarkAllRead = async () => {
        try {
            await notificationAPI.markAllRead();

            setNotifications((previous) =>
                previous.map((notification) => ({
                    ...notification,
                    isRead: true
                }))
            );

            setUnreadCount(0);
        } catch {
            setError("Unable to mark notifications as read.");
        }
    };

    const handleRefresh = () => {
        setRefreshing(true);
        loadDashboard();
    };

    const getMatchStatusLabel = () => {
        if (!match) return "—";

        switch (match.status) {
            case "live":
                return "LIVE";
            case "innings_break":
                return "BREAK";
            case "completed":
                return "COMPLETED";
            case "upcoming":
                return "UPCOMING";
            case "abandoned":
                return "ABANDONED";
            default:
                return match.status?.toUpperCase() || "—";
        }
    };

    return (
        <div className="dashboard-page">
            <section className="dashboard-hero">
                <div className="dashboard-hero-content">
                    <div className="dashboard-live-label">
                        <span></span>
                        IPL TEAM UPDATES
                    </div>

                    <h1>
                        The game is always
                        <span> ON.</span>
                    </h1>

                    <p>
                        {user
                            ? `Welcome back, ${user.username || user.email}. Follow your favourite teams and never miss an update.`
                            : "Follow your favourite IPL teams and stay updated with every team change in real time."}
                    </p>

                    <div className="dashboard-hero-actions">
                        <a href="#teams" className="dashboard-primary-button">
                            <Trophy size={17} />
                            Explore Teams
                        </a>

                        <button
                            type="button"
                            className="dashboard-refresh-button"
                            onClick={handleRefresh}
                            disabled={refreshing}
                        >
                            <RefreshCw size={16} />
                            {refreshing ? "Refreshing..." : "Refresh"}
                        </button>
                    </div>
                </div>

                <div className="dashboard-hero-decoration">
                    <div className="hero-circle hero-circle-one"></div>
                    <div className="hero-circle hero-circle-two"></div>
                    <Trophy size={105} strokeWidth={1} />
                    <span>IPL</span>
                </div>
            </section>

            {error && (
                <div className="dashboard-error">
                    {error}
                    <button
                        type="button"
                        onClick={() => setError("")}
                    >
                        ×
                    </button>
                </div>
            )}

            <section className="dashboard-stats">
                <div className="dashboard-stat-card">
                    <div className="dashboard-stat-icon purple">
                        <Users size={21} />
                    </div>
                    <div>
                        <strong>{teams.length}</strong>
                        <span>IPL Teams</span>
                    </div>
                </div>

                <div className="dashboard-stat-card">
                    <div className="dashboard-stat-icon green">
                        <ShieldCheck size={21} />
                    </div>
                    <div>
                        <strong>{subscribedIds.length}</strong>
                        <span>Teams Followed</span>
                    </div>
                </div>

                <div className="dashboard-stat-card">
                    <div className="dashboard-stat-icon orange">
                        <Bell size={21} />
                    </div>
                    <div>
                        <strong>{unreadCount}</strong>
                        <span>Unread Updates</span>
                    </div>
                </div>

                <div className="dashboard-stat-card">
                    <div className="dashboard-stat-icon blue">
                        <Activity size={21} />
                    </div>
                    <div>
                        <strong>{getMatchStatusLabel()}</strong>
                        <span>Match Status</span>
                    </div>
                </div>
            </section>

            <section className="dashboard-section">
                <div className="dashboard-section-heading">
                    <div>
                        <span className="section-eyebrow">MATCH CENTRE</span>
                        <h2>Live Match</h2>
                        <p>
                            Follow the latest match score and player performance.
                        </p>
                    </div>
                </div>

                <ScoreCard match={match} loading={loading} />
            </section>

            <div className="dashboard-main-grid">
                <section className="dashboard-section" id="teams">
                    <div className="dashboard-section-heading">
                        <div>
                            <span className="section-eyebrow">CHOOSE YOUR SIDE</span>
                            <h2>Explore IPL Teams</h2>
                            <p>
                                Follow teams to receive instant notifications.
                            </p>
                        </div>

                        <span className="dashboard-team-count">
                            {teams.length} Teams
                        </span>
                    </div>

                    {loading ? (
                        <div className="dashboard-loading">
                            Loading IPL teams...
                        </div>
                    ) : teams.length === 0 ? (
                        <div className="dashboard-empty">
                            <Trophy size={30} />
                            <h3>No teams available</h3>
                            <p>
                                Check your backend connection and team seed data.
                            </p>
                        </div>
                    ) : (
                        <div className="team-grid">
                            {teams.map((team) => (
                                <TeamCard
                                    key={team._id}
                                    team={team}
                                    subscribed={subscribedIds.includes(team._id)}
                                    onSubscribe={handleSubscribe}
                                    onUnsubscribe={handleUnsubscribe}
                                    loading={teamLoading === team._id}
                                />
                            ))}
                        </div>
                    )}
                </section>

                <aside className="dashboard-sidebar">
                    {isAuthenticated ? (
                        <NotificationPanel
                            notifications={notifications}
                            unreadCount={unreadCount}
                            onMarkAllRead={handleMarkAllRead}
                        />
                    ) : (
                        <section className="dashboard-login-card">
                            <div className="notification-icon">
                                <Bell size={21} />
                            </div>

                            <h3>Stay in the loop</h3>

                            <p>
                                Create an account or sign in to follow teams
                                and receive real-time notifications.
                            </p>

                            <a href="/login">Sign in to continue</a>
                        </section>
                    )}
                </aside>
            </div>
        </div>
    );
}
