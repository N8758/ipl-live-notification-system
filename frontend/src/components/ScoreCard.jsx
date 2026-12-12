
import React, { useEffect, useState } from "react";
import { Activity, CircleDot, Trophy, Clock } from "lucide-react";

function getCountdown(date) {
    if (!date) return 0;

    return Math.max(
        0,
        Math.ceil((new Date(date).getTime() - Date.now()) / 1000)
    );
}

function formatCountdown(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
        remainingSeconds
    ).padStart(2, "0")}`;
}

function getTeamName(team) {
    if (!team) return "Unknown Team";
    return typeof team === "string" ? team : team.name || "Unknown Team";
}

function getScore(innings) {
    if (!innings) return "0/0";
    return `${innings.runs ?? 0}/${innings.wickets ?? 0}`;
}

export default function ScoreCard({ match, loading = false }) {
    const [countdown, setCountdown] = useState(0);

    const status = match?.status || "live";

    const isUpcoming = status === "upcoming";
    const isLive = status === "live";
    const isInningsBreak = status === "innings_break";
    const isCompleted = status === "completed";

    const countdownDate = isUpcoming
        ? match?.scheduledAt
        : isInningsBreak
            ? match?.inningsBreakEndsAt
            : isCompleted
                ? match?.nextMatchAt
                : null;

    useEffect(() => {
        if (!countdownDate) {
            setCountdown(0);
            return;
        }

        const updateCountdown = () => {
            setCountdown(getCountdown(countdownDate));
        };

        updateCountdown();

        const timer = setInterval(updateCountdown, 1000);

        return () => clearInterval(timer);
    }, [countdownDate, status]);

    if (loading) {
        return (
            <section style={styles.card}>
                <p style={styles.muted}>
                    Loading match information...
                </p>
            </section>
        );
    }

    if (!match) {
        return (
            <section style={styles.card}>
                <div style={styles.emptyIcon}>
                    <Trophy size={28} />
                </div>

                <h3 style={styles.title}>
                    No Match Scheduled
                </h3>

                <p style={styles.muted}>
                    The next demo match will appear here when scheduled.
                </p>
            </section>
        );
    }

    const battingTeam = match.battingTeam || {};
    const bowlingTeam = match.bowlingTeam || {};

    const battingName = getTeamName(battingTeam);
    const bowlingName = getTeamName(bowlingTeam);

    const batters = match.currentBatters || [];
    const bowler = match.currentBowler || {};
    const balls = match.currentOverBalls || [];

    const innings = match.innings || [];

    const firstInnings =
        match.firstInnings || innings[0] || null;

    const secondInnings =
        match.secondInnings || innings[1] || null;

    const runs = match.runs ?? 0;
    const wickets = match.wickets ?? 0;
    const overs = match.overs ?? 0;
    const totalOvers = match.totalOvers ?? 20;

    const target =
        match.target ??
        (firstInnings ? firstInnings.runs + 1 : null);

    const winner = match.winner || null;

    const winnerName = getTeamName(winner);

    const statusLabel = isUpcoming
        ? "UPCOMING"
        : isInningsBreak
            ? "INNINGS BREAK"
            : isCompleted
                ? "COMPLETED"
                : "LIVE";

    const statusStyle = isUpcoming
        ? styles.upcomingBadge
        : isInningsBreak
            ? styles.breakBadge
            : isCompleted
                ? styles.completedBadge
                : styles.liveBadge;

    return (
        <section style={styles.card}>
            {/* HEADER */}
            <div style={styles.header}>
                <div>
                    <span style={styles.eyebrow}>
                        MATCH CENTRE
                    </span>

                    <h2 style={styles.title}>
                        {isUpcoming
                            ? "Upcoming Demo Match"
                            : isInningsBreak
                                ? "Innings Break"
                                : isCompleted
                                    ? "Final Scorecard"
                                    : "Live Scorecard"}
                    </h2>
                </div>

                <span
                    style={{
                        ...styles.badge,
                        ...statusStyle,
                    }}
                >
                    {statusLabel}
                </span>
            </div>

            {/* UPCOMING MATCH */}
            {isUpcoming && (
                <div style={styles.upcomingBox}>
                    <Trophy size={30} color="#a78bfa" />

                    <h3 style={styles.teamName}>
                        {battingName} vs {bowlingName}
                    </h3>

                    <p style={styles.muted}>
                        Match starts in
                    </p>

                    <strong style={styles.countdown}>
                        {formatCountdown(countdown)}
                    </strong>

                    <p style={styles.muted}>
                        Scheduled start:{" "}
                        {match.scheduledAt
                            ? new Date(match.scheduledAt).toLocaleString()
                            : "Not available"}
                    </p>
                </div>
            )}

            {/* LIVE MATCH AND INNINGS BREAK */}
            {!isUpcoming && (
                <>
                    {/* FIRST INNINGS / CURRENT SCORE */}
                    <div style={styles.scoreArea}>
                        <div style={styles.teamRow}>
                            <div>
                                <p style={styles.label}>
                                    BATTING
                                </p>

                                <h3 style={styles.teamName}>
                                    {battingName}
                                </h3>
                            </div>

                            <div style={styles.score}>
                                {runs}/{wickets}
                            </div>
                        </div>

                        <div style={styles.overs}>
                            {overs} <span>/ {totalOvers} overs</span>
                        </div>

                        {isLive && match.inningsNumber === 2 && target && (
                            <div style={styles.targetBox}>
                                <strong>
                                    TARGET: {target} RUNS
                                </strong>

                                <p style={styles.muted}>
                                    {Math.max(0, target - runs)} runs
                                    required
                                </p>
                            </div>
                        )}

                        <div style={styles.divider} />

                        <div style={styles.teamRow}>
                            <div>
                                <p style={styles.label}>
                                    BOWLING
                                </p>

                                <h3 style={styles.teamName}>
                                    {bowlingName}
                                </h3>
                            </div>

                            <Activity size={22} color="#a78bfa" />
                        </div>
                    </div>

                    {/* FIRST INNINGS DETAILS */}
                    {firstInnings && (
                        <div style={styles.section}>
                            <h4 style={styles.sectionTitle}>
                                FIRST INNINGS
                            </h4>

                            <div style={styles.inningsBox}>
                                <strong style={styles.inningsScore}>
                                    {getTeamName(firstInnings.battingTeam)}
                                    {" "}
                                    {getScore(firstInnings)}
                                </strong>

                                <span style={styles.muted}>
                                    {firstInnings.overs ?? 0} overs
                                </span>
                            </div>
                        </div>
                    )}

                    {/* INNINGS BREAK COUNTDOWN */}
                    {isInningsBreak && (
                        <div style={styles.countdownBox}>
                            <Clock size={28} color="#fcd34d" />

                            <h3 style={styles.sectionTitle}>
                                INNINGS BREAK
                            </h3>

                            <p style={styles.muted}>
                                First innings completed.
                                Second innings starts in:
                            </p>

                            <strong style={styles.countdown}>
                                {formatCountdown(countdown)}
                            </strong>

                            <div style={styles.targetBox}>
                                <strong>
                                    TARGET: {target} RUNS
                                </strong>

                                <p style={styles.muted}>
                                    {getTeamName(firstInnings?.bowlingTeam)}
                                    {" "}will chase{" "}
                                    {getTeamName(firstInnings?.battingTeam)}.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* SECOND INNINGS / CURRENT PLAYERS */}
                    {(isLive || isCompleted) && (
                        <>
                            <div style={styles.section}>
                                <h4 style={styles.sectionTitle}>
                                    CURRENT BATTERS
                                </h4>

                                {batters.length > 0 ? (
                                    batters.map((batter, index) => (
                                        <div
                                            key={batter._id || batter.name || index}
                                            style={styles.playerRow}
                                        >
                                            <div>
                                                <span style={styles.playerName}>
                                                    {batter.name || "Batter"}

                                                    {batter.isOnStrike && (
                                                        <span style={styles.strike}>
                                                            {" "}*
                                                        </span>
                                                    )}
                                                </span>

                                                <span style={styles.playerMeta}>
                                                    {batter.balls ?? 0} balls
                                                </span>
                                            </div>

                                            <strong style={styles.playerScore}>
                                                {batter.runs ?? 0}
                                            </strong>
                                        </div>
                                    ))
                                ) : (
                                    <p style={styles.muted}>
                                        Batter information unavailable.
                                    </p>
                                )}
                            </div>

                            <div style={styles.section}>
                                <h4 style={styles.sectionTitle}>
                                    CURRENT BOWLER
                                </h4>

                                <div style={styles.playerRow}>
                                    <div>
                                        <span style={styles.playerName}>
                                            {bowler.name || "Bowler"}
                                        </span>

                                        <span style={styles.playerMeta}>
                                            {bowler.overs ?? 0} overs
                                        </span>
                                    </div>

                                    <strong style={styles.playerScore}>
                                        {bowler.runsConceded ?? 0}-
                                        {bowler.wickets ?? 0}
                                    </strong>
                                </div>
                            </div>

                            <div style={styles.section}>
                                <h4 style={styles.sectionTitle}>
                                    THIS OVER
                                </h4>

                                <div style={styles.balls}>
                                    {balls.map((ball, index) => (
                                        <span
                                            key={index}
                                            style={styles.ball}
                                        >
                                            {typeof ball === "object"
                                                ? ball.label ?? ball.runs ?? "•"
                                                : ball}
                                        </span>
                                    ))}

                                    {balls.length === 0 && (
                                        <span style={styles.muted}>
                                            Waiting for deliveries...
                                        </span>
                                    )}
                                </div>
                            </div>
                        </>
                    )}

                    {/* COMPLETED MATCH RESULT */}
                    {isCompleted && (
                        <div style={styles.resultBox}>
                            <Trophy
                                size={34}
                                color="#fbbf24"
                            />

                            <h3 style={styles.resultTitle}>
                                MATCH COMPLETED
                            </h3>

                            <p style={styles.resultText}>
                                {match.result || "Match finished"}
                            </p>

                            {winner && (
                                <strong style={styles.winnerName}>
                                    {winnerName}
                                </strong>
                            )}

                            {!winner && (
                                <strong style={styles.winnerName}>
                                    MATCH TIED
                                </strong>
                            )}

                            {secondInnings && (
                                <p style={styles.muted}>
                                    Second innings:{" "}
                                    {getScore(secondInnings)}
                                    {" "}in {secondInnings.overs ?? 0} overs
                                </p>
                            )}

                            <div style={styles.pointsInfo}>
                                <p>
                                    Winner: +2 points, +1 win
                                </p>
                                <p>
                                    Loser: +0 points, +1 loss
                                </p>
                            </div>

                            <div style={styles.divider} />

                            <p style={styles.muted}>
                                Next match starts in
                            </p>

                            <strong style={styles.countdown}>
                                {formatCountdown(countdown)}
                            </strong>

                            {countdown === 0 && (
                                <p style={styles.muted}>
                                    Selecting the next teams...
                                </p>
                            )}
                        </div>
                    )}
                </>
            )}

            {/* FOOTER */}
            <div style={styles.footer}>
                <CircleDot size={15} color="#a78bfa" />

                <span>
                    {isUpcoming
                        ? "Demo match scheduled"
                        : isInningsBreak
                            ? "Second innings starting soon"
                            : isCompleted
                                ? "Match completed - Next match countdown"
                                : "Live match updates"}
                </span>
            </div>
        </section>
    );
}

const styles = {
    card: {
        background: "linear-gradient(145deg, #131e30, #0d1523)",
        border: "1px solid #26364e",
        borderRadius: 18,
        padding: 24,
        color: "#f4f4f5",
        width: "100%",
        boxShadow: "0 15px 40px rgba(0,0,0,.15)",
    },

    header: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 24,
        gap: 12,
    },

    eyebrow: {
        color: "#a78bfa",
        fontSize: 10,
        fontWeight: 800,
        letterSpacing: 2,
    },

    title: {
        fontSize: 21,
        marginTop: 7,
        fontWeight: 800,
    },

    badge: {
        padding: "7px 12px",
        borderRadius: 20,
        fontSize: 11,
        fontWeight: 800,
    },

    liveBadge: {
        color: "#86efac",
        background: "rgba(34,197,94,.12)",
        border: "1px solid rgba(34,197,94,.3)",
    },

    upcomingBadge: {
        color: "#fcd34d",
        background: "rgba(245,158,11,.12)",
        border: "1px solid rgba(245,158,11,.3)",
    },

    breakBadge: {
        color: "#fcd34d",
        background: "rgba(245,158,11,.12)",
        border: "1px solid rgba(245,158,11,.3)",
    },

    completedBadge: {
        color: "#c4b5fd",
        background: "rgba(167,139,250,.12)",
        border: "1px solid rgba(167,139,250,.3)",
    },

    upcomingBox: {
        padding: 25,
        background: "#0a1220",
        borderRadius: 13,
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 12,
    },

    countdownBox: {
        marginTop: 24,
        padding: 24,
        background: "#0a1220",
        border: "1px solid #66542a",
        borderRadius: 13,
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 12,
    },

    countdown: {
        fontSize: 44,
        color: "#c4b5fd",
        fontWeight: 800,
        fontVariantNumeric: "tabular-nums",
    },

    scoreArea: {
        padding: 20,
        background: "#0a1220",
        borderRadius: 13,
    },

    teamRow: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
    },

    label: {
        fontSize: 10,
        color: "#8b96aa",
        letterSpacing: 1.5,
        marginBottom: 7,
    },

    teamName: {
        fontSize: 17,
        fontWeight: 700,
    },

    score: {
        fontSize: 35,
        fontWeight: 800,
        color: "#c4b5fd",
    },

    overs: {
        color: "#f4f4f5",
        fontSize: 14,
        marginTop: 5,
    },

    targetBox: {
        marginTop: 15,
        padding: 14,
        background: "#18253a",
        borderRadius: 10,
        color: "#fcd34d",
        textAlign: "center",
    },

    divider: {
        height: 1,
        background: "#263449",
        margin: "18px 0",
    },

    section: {
        marginTop: 24,
    },

    sectionTitle: {
        color: "#929caf",
        fontSize: 10,
        letterSpacing: 1.5,
        marginBottom: 13,
    },

    inningsBox: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12,
        padding: 14,
        background: "#0a1220",
        borderRadius: 10,
    },

    inningsScore: {
        fontSize: 14,
        color: "#f4f4f5",
    },

    playerRow: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "12px 0",
        borderBottom: "1px solid #263449",
    },

    playerName: {
        display: "block",
        fontSize: 13,
        fontWeight: 600,
    },

    playerMeta: {
        display: "block",
        fontSize: 11,
        color: "#929caf",
        marginTop: 5,
    },

    playerScore: {
        fontSize: 16,
        color: "#c4b5fd",
    },

    strike: {
        color: "#a78bfa",
    },

    balls: {
        display: "flex",
        flexWrap: "wrap",
        gap: 9,
    },

    ball: {
        width: 32,
        height: 32,
        borderRadius: "50%",
        display: "grid",
        placeItems: "center",
        background: "#202d42",
        color: "#e4e4e7",
        fontSize: 12,
        fontWeight: 700,
    },

    resultBox: {
        marginTop: 24,
        padding: 22,
        background: "#0a1220",
        border: "1px solid #66542a",
        borderRadius: 13,
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 12,
    },

    resultTitle: {
        color: "#fbbf24",
        fontSize: 17,
        fontWeight: 800,
    },

    resultText: {
        color: "#f4f4f5",
        fontSize: 15,
        fontWeight: 600,
    },

    winnerName: {
        color: "#86efac",
        fontSize: 19,
    },

    pointsInfo: {
        color: "#cbd5e1",
        fontSize: 12,
        lineHeight: 1.8,
    },

    footer: {
        display: "flex",
        alignItems: "center",
        gap: 8,
        color: "#929caf",
        fontSize: 11,
        marginTop: 22,
    },

    muted: {
        color: "#929caf",
        fontSize: 13,
    },

    emptyIcon: {
        color: "#a78bfa",
        marginBottom: 15,
    },
};
