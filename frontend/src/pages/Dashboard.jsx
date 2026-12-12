
import React, {
    useCallback,
    useEffect,
    useRef,
    useState
} from "react";

import { Link } from "react-router-dom";

import {
    Activity,
    Bell,
    RefreshCw,
    ShieldCheck,
    Trophy,
    Users,
    Radio,
    Zap,
    ArrowRight,
    Star,
    Target,
    Play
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

const LandingStyles = () => (
    <style>{`
    .ipl-public {
      --purple: #9868ff;
      --light-purple: #c0a3ff;
      --muted: #aaaac0;
      background: #080b18;
      color: #f8f7ff;
      overflow: hidden;
    }

    .ipl-public * {
      box-sizing: border-box;
    }

    .ipl-public a {
      text-decoration: none;
    }

    .ipl-public .public-hero {
      min-height: 600px;
      padding: 100px 9%;
      position: relative;
      display: flex;
      align-items: center;
      background:
        radial-gradient(ellipse at 80% 45%, #48247c 0%, transparent 38%),
        linear-gradient(120deg, #151329, #090c1c 75%);
      border-bottom: 1px solid #29243e;
    }

    .ipl-public .hero-glow {
      position: absolute;
      width: 400px;
      height: 400px;
      right: 12%;
      top: 15%;
      border-radius: 50%;
      background: #7440dc;
      filter: blur(150px);
      opacity: .18;
      pointer-events: none;
    }

    .ipl-public .hero-content {
      position: relative;
      z-index: 2;
      max-width: 700px;
    }

    .ipl-public .eyebrow,
    .ipl-public .section-label {
      color: #b99aff;
      font-size: 11px;
      letter-spacing: 2.5px;
      font-weight: 800;
      margin-bottom: 22px;
    }

    .ipl-public .eyebrow {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .ipl-public .live-dot {
      width: 9px;
      height: 9px;
      background: #30df8a;
      border-radius: 50%;
      box-shadow: 0 0 13px #30df8a;
    }

    .ipl-public .hero-content h1 {
      font-size: clamp(43px, 6vw, 76px);
      line-height: 1.08;
      letter-spacing: -3px;
      font-weight: 900;
      margin: 0;
      color: #fff;
    }

    .ipl-public .hero-content h1 span,
    .ipl-public h2 span {
      color: var(--light-purple);
    }

    .ipl-public .hero-description {
      color: #b8b6ca;
      line-height: 1.9;
      max-width: 590px;
      font-size: 15px;
      margin: 25px 0;
    }

    .ipl-public .hero-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 14px;
    }

    .ipl-public .public-btn {
      min-height: 52px;
      padding: 0 25px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 11px;
      border-radius: 10px;
      font-size: 14px;
      font-weight: 800;
      transition: .25s;
    }

    .ipl-public .public-btn-primary {
      color: #fff;
      background: linear-gradient(110deg, #7138eb, #a16bff);
      box-shadow: 0 10px 35px #8247ed38;
    }

    .ipl-public .public-btn-primary:hover {
      transform: translateY(-3px);
      box-shadow: 0 14px 40px #8247ed66;
    }

    .ipl-public .public-btn-secondary {
      color: #fff;
      background: #ffffff0c;
      border: 1px solid #ffffff25;
    }

    .ipl-public .public-btn-secondary:hover {
      background: #ffffff18;
    }

    .ipl-public .hero-note {
      display: flex;
      align-items: center;
      gap: 9px;
      margin-top: 27px;
      color: #aaa4c3;
      font-size: 12px;
    }

    .ipl-public .hero-note svg {
      color: #c4a5ff;
    }

    .ipl-public .hero-visual {
      position: absolute;
      right: 10%;
      top: 50%;
      transform: translateY(-50%);
      width: 370px;
      height: 370px;
      display: grid;
      place-items: center;
    }

    .ipl-public .orbit {
      position: absolute;
      border: 1px solid #9e78ff30;
      border-radius: 50%;
    }

    .ipl-public .orbit-one {
      width: 290px;
      height: 290px;
    }

    .ipl-public .orbit-two {
      width: 370px;
      height: 370px;
    }

    .ipl-public .trophy-circle {
      width: 205px;
      height: 205px;
      border-radius: 50%;
      background: linear-gradient(145deg, #292044, #111528);
      border: 1px solid #a37cff55;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      color: #aa87ff;
      box-shadow: 0 0 80px #8855ee20;
    }

    .ipl-public .trophy-circle span {
      font-weight: 900;
      letter-spacing: 5px;
      font-size: 13px;
      margin-top: 12px;
    }

    .ipl-public .floating-card {
      position: absolute;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 14px 17px;
      background: #201a36;
      border: 1px solid #8058ce55;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 700;
      box-shadow: 0 12px 35px #0005;
    }

    .ipl-public .floating-card svg {
      color: #b69aff;
    }

    .ipl-public .floating-top {
      top: 35px;
      right: -25px;
    }

    .ipl-public .floating-bottom {
      bottom: 38px;
      left: -25px;
    }

    .ipl-public .public-section {
      padding: 95px 9%;
    }

    .ipl-public .intro-section {
      max-width: 950px;
      margin: auto;
      text-align: center;
    }

    .ipl-public h2 {
      font-size: clamp(30px, 4vw, 46px);
      line-height: 1.2;
      letter-spacing: -1.5px;
      margin: 0 0 20px;
      color: #fff;
    }

    .ipl-public .intro-section > p {
      color: var(--muted);
      line-height: 1.9;
      max-width: 680px;
      margin: auto;
      font-size: 15px;
    }

    .ipl-public .features-section,
    .ipl-public .steps-section {
      background: #0d1020;
      border-top: 1px solid #24243a;
      border-bottom: 1px solid #24243a;
    }

    .ipl-public .section-heading {
      display: flex;
      justify-content: space-between;
      align-items: end;
      gap: 30px;
      margin-bottom: 42px;
    }

    .ipl-public .section-heading > p {
      color: var(--muted);
      line-height: 1.8;
      max-width: 340px;
      font-size: 14px;
    }

    .ipl-public .feature-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 18px;
    }

    .ipl-public .feature-card {
      position: relative;
      background: linear-gradient(145deg, #19192d, #111424);
      border: 1px solid #ffffff12;
      padding: 27px 23px;
      min-height: 235px;
      border-radius: 15px;
      transition: .25s;
    }

    .ipl-public .feature-card:hover {
      transform: translateY(-6px);
      border-color: #9b70ff75;
    }

    .ipl-public .feature-icon {
      width: 51px;
      height: 51px;
      display: grid;
      place-items: center;
      color: #b99cff;
      background: #8751ec20;
      border-radius: 13px;
      margin-bottom: 24px;
    }

    .ipl-public .feature-number {
      position: absolute;
      right: 20px;
      top: 28px;
      font-size: 12px;
      color: #77728f;
      font-weight: 800;
    }

    .ipl-public .feature-card h3,
    .ipl-public .step-card h3 {
      font-size: 17px;
      margin: 0 0 12px;
      color: #fff;
    }

    .ipl-public .feature-card p,
    .ipl-public .step-card p {
      color: #a5a5ba;
      line-height: 1.8;
      font-size: 13px;
      margin: 0;
    }

    .ipl-public .feature-line {
      width: 35px;
      height: 3px;
      background: var(--purple);
      margin-top: 22px;
      border-radius: 5px;
    }

    .ipl-public .experience-section {
      display: grid;
      grid-template-columns: 1fr 1fr;
      align-items: center;
      gap: 75px;
    }

    .ipl-public .experience-art {
      min-height: 380px;
      border-radius: 25px;
      position: relative;
      display: grid;
      place-items: center;
      background:
        radial-gradient(circle at center, #7041b855, transparent 55%),
        linear-gradient(145deg, #19162d, #101426);
      border: 1px solid #a17aff35;
    }

    .ipl-public .experience-circle {
      width: 230px;
      height: 230px;
      border-radius: 50%;
      border: 1px solid #a17aff55;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      gap: 18px;
      color: #b496ff;
      box-shadow: 0 0 90px #8b55ec20;
    }

    .ipl-public .experience-circle span {
      font-size: 11px;
      letter-spacing: 3px;
      font-weight: 900;
    }

    .ipl-public .experience-tag {
      position: absolute;
      bottom: 25px;
      left: 25px;
      display: flex;
      gap: 10px;
      align-items: center;
      color: #d4c4ff;
      font-size: 10px;
      letter-spacing: 1.5px;
      font-weight: 800;
    }

    .ipl-public .experience-content > p {
      color: var(--muted);
      line-height: 1.9;
      font-size: 14px;
      margin: 25px 0;
    }

    .ipl-public .experience-content ul {
      padding: 0;
      list-style: none;
      display: grid;
      gap: 18px;
      margin: 30px 0;
    }

    .ipl-public .experience-content li {
      display: flex;
      gap: 12px;
      align-items: center;
      font-size: 13px;
      color: #d4d0e6;
    }

    .ipl-public .experience-content li svg {
      color: #ac8aff;
    }

    .ipl-public .steps-section {
      text-align: center;
    }

    .ipl-public .steps-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 20px;
      margin-top: 45px;
      text-align: left;
    }

    .ipl-public .step-card {
      padding: 30px;
      border: 1px solid #ffffff16;
      background: #17182a;
      border-radius: 15px;
    }

    .ipl-public .step-number {
      display: block;
      font-size: 30px;
      font-weight: 900;
      color: #a17aff;
      margin-bottom: 25px;
    }

    .ipl-public .cta-section {
      padding: 100px 20px;
      text-align: center;
      background:
        radial-gradient(ellipse at center, #54328a55, transparent 65%),
        #0a0c19;
    }

    .ipl-public .cta-icon {
      width: 75px;
      height: 75px;
      border-radius: 22px;
      margin: 0 auto 28px;
      display: grid;
      place-items: center;
      color: #b69aff;
      background: #8c58e82b;
      border: 1px solid #9f79ff55;
    }

    .ipl-public .cta-section p {
      color: var(--muted);
      margin: 20px 0 30px;
      font-size: 14px;
    }

    .ipl-public .public-footer {
      padding: 35px 9%;
      border-top: 1px solid #ffffff17;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 18px;
      background: #080a14;
    }

    .ipl-public .footer-brand {
      display: flex;
      align-items: center;
      gap: 9px;
      color: #b69aff;
    }

    .ipl-public .footer-brand strong {
      color: white;
      font-size: 17px;
    }

    .ipl-public .footer-brand strong span {
      color: #ad8aff;
    }

    .ipl-public .public-footer p,
    .ipl-public .public-footer small {
      color: #88879f;
      font-size: 11px;
    }

    .ipl-public .footer-links {
      display: flex;
      gap: 20px;
    }

    .ipl-public .footer-links a {
      color: #c4b3ee;
      font-size: 12px;
    }

    @media (max-width: 1050px) {
      .ipl-public .hero-visual {
        right: 3%;
        opacity: .5;
      }

      .ipl-public .hero-content {
        max-width: 600px;
      }

      .ipl-public .feature-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }

    @media (max-width: 700px) {
      .ipl-public .public-hero {
        min-height: 600px;
        padding: 75px 7%;
      }

      .ipl-public .hero-visual {
        width: 200px;
        height: 200px;
        right: -35px;
        top: auto;
        bottom: 20px;
        transform: none;
        opacity: .22;
      }

      .ipl-public .orbit-one {
        width: 170px;
        height: 170px;
      }

      .ipl-public .orbit-two {
        width: 210px;
        height: 210px;
      }

      .ipl-public .trophy-circle {
        width: 120px;
        height: 120px;
      }

      .ipl-public .trophy-circle svg {
        width: 55px;
      }

      .ipl-public .floating-card {
        display: none;
      }

      .ipl-public .hero-content h1 {
        letter-spacing: -1.8px;
      }

      .ipl-public .public-section {
        padding: 70px 7%;
      }

      .ipl-public .section-heading {
        display: block;
      }

      .ipl-public .section-heading > p {
        margin-top: 15px;
      }

      .ipl-public .feature-grid,
      .ipl-public .steps-grid {
        grid-template-columns: 1fr;
      }

      .ipl-public .experience-section {
        grid-template-columns: 1fr;
        gap: 40px;
      }

      .ipl-public .experience-art {
        min-height: 290px;
      }

      .ipl-public .public-footer {
        justify-content: center;
        text-align: center;
        flex-direction: column;
      }
    }
  `}</style>
);

export default function Dashboard() {
    const { user, isAuthenticated } = useAuth();

    const [teams, setTeams] = useState([]);
    const [match, setMatch] = useState(null);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [subscribedIds, setSubscribedIds] = useState([]);

    const [loading, setLoading] = useState(true);
    const [teamLoading, setTeamLoading] = useState("");
    const [error, setError] = useState("");
    const [refreshing, setRefreshing] = useState(false);

    const previousMatchStatus = useRef(null);

    const loadTeams = useCallback(async () => {
        try {
            const result = await teamAPI.getAll();
            setTeams(getList(result.data, "teams"));
        } catch (err) {
            console.error("Unable to load teams:", err);
        }
    }, []);

    const loadMySubscriptions = useCallback(async () => {
        if (!isAuthenticated) {
            setSubscribedIds([]);
            return;
        }

        try {
            const response = await subscriptionAPI.getMySubscriptions();

            const subscriptions = response.data?.subscriptions || [];

            const teamIds = subscriptions
                .map((subscription) => {
                    const team = subscription.teamId;
                    return typeof team === "object" ? team?._id : team;
                })
                .filter(Boolean)
                .map(String);

            setSubscribedIds(teamIds);
        } catch (err) {
            console.error("Failed to load subscriptions:", err);
            setSubscribedIds([]);
        }
    }, [isAuthenticated]);

    const loadDashboard = useCallback(async () => {
        setError("");

        if (!isAuthenticated) {
            setTeams([]);
            setMatch(null);
            setNotifications([]);
            setUnreadCount(0);
            setSubscribedIds([]);
            setLoading(false);
            setRefreshing(false);
            return;
        }

        setLoading(true);

        try {
            const [
                teamResult,
                matchResult,
                notificationResult,
                countResult
            ] = await Promise.allSettled([
                teamAPI.getAll(),
                matchAPI.getCurrent(),
                notificationAPI.getAll(),
                notificationAPI.getUnreadCount()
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
        loadMySubscriptions();
    }, [loadDashboard, loadMySubscriptions]);

    useEffect(() => {
        if (!isAuthenticated) return;

        const socket = connectSocket();
        if (!socket) return;

        const removeNotificationListener = onNotification((notification) => {
            setNotifications((previous) => [notification, ...previous]);
            setUnreadCount((previous) => previous + 1);
            loadTeams();
        });

        const removeScoreListener = onLiveScore((score) => {
            const incomingMatch = getMatchData(score);
            if (!incomingMatch) return;

            setMatch(incomingMatch);

            const currentStatus = incomingMatch.status;
            const previousStatus = previousMatchStatus.current;

            if (
                currentStatus === "completed" &&
                previousStatus !== "completed"
            ) {
                loadTeams();
            }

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

        if (subscribedIds.includes(String(teamId))) return;

        if (subscribedIds.length >= 10) {
            setError("You can follow a maximum of 10 teams.");
            return;
        }

        setTeamLoading(teamId);
        setError("");

        try {
            await subscriptionAPI.subscribe(teamId, {
                selectedFields: []
            });

            await loadMySubscriptions();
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
        setError("");

        try {
            await subscriptionAPI.unsubscribe(teamId);
            await loadMySubscriptions();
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
        loadMySubscriptions();
    };

    const getMatchStatusLabel = () => {
        if (!match) return "—";

        switch (match.status) {
            case "live": return "LIVE";
            case "innings_break": return "BREAK";
            case "completed": return "COMPLETED";
            case "upcoming": return "UPCOMING";
            case "abandoned": return "ABANDONED";
            default: return match.status?.toUpperCase() || "—";
        }
    };

    // PUBLIC LANDING PAGE
    if (!isAuthenticated) {
        const features = [
            {
                icon: Radio,
                title: "Live Match Updates",
                description:
                    "Stay connected with match progress, scores and important moments as they happen."
            },
            {
                icon: Bell,
                title: "Instant Notifications",
                description:
                    "Receive timely notifications about the IPL teams you choose to follow."
            },
            {
                icon: Users,
                title: "Your Favourite Teams",
                description:
                    "Choose and manage your favourite IPL teams in one place."
            },
            {
                icon: Zap,
                title: "Real-Time Experience",
                description:
                    "Enjoy instant match updates without constantly refreshing."
            }
        ];

        const steps = [
            {
                number: "01",
                title: "Create Your Account",
                description: "Sign up and log in to your personal IPL dashboard."
            },
            {
                number: "02",
                title: "Choose Your Teams",
                description: "Follow up to 10 IPL teams you want to stay connected with."
            },
            {
                number: "03",
                title: "Never Miss an Update",
                description: "Receive updates and notifications about your followed teams."
            }
        ];

        return (
            <div className="ipl-public">
                <LandingStyles />

                <section className="public-hero">
                    <div className="hero-glow" />

                    <div className="hero-content">
                        <div className="eyebrow">
                            <span className="live-dot" />
                            YOUR IPL EXPERIENCE STARTS HERE
                        </div>

                        <h1>
                            Feel Every Moment.
                            <br />
                            <span>Live Every Game.</span>
                        </h1>

                        <p className="hero-description">
                            The excitement of IPL, right at your fingertips.
                            Follow your favourite teams, stay updated with match
                            progress and never miss an important moment.
                        </p>

                        <div className="hero-actions">
                            <Link to="/signup" className="public-btn public-btn-primary">
                                Get Started <ArrowRight size={18} />
                            </Link>

                            <Link to="/login" className="public-btn public-btn-secondary">
                                Login <ArrowRight size={17} />
                            </Link>
                        </div>

                        <div className="hero-note">
                            <Star size={15} />
                            Your teams. Your updates. Your IPL experience.
                        </div>
                    </div>

                    <div className="hero-visual">
                        <div className="orbit orbit-one" />
                        <div className="orbit orbit-two" />

                        <div className="trophy-circle">
                            <Trophy size={100} strokeWidth={1.2} />
                            <span>IPL LIVE</span>
                        </div>

                        <div className="floating-card floating-top">
                            <Activity size={17} />
                            Match Centre
                        </div>

                        <div className="floating-card floating-bottom">
                            <Bell size={17} />
                            Team Notifications
                        </div>
                    </div>
                </section>

                <section className="public-section intro-section">
                    <div className="section-label">WELCOME TO IPL LIVE</div>

                    <h2>
                        Cricket excitement.
                        <br />
                        <span>One connected experience.</span>
                    </h2>

                    <p>
                        Whether you support one team or follow the entire tournament,
                        IPL Live brings your favourite team updates and match
                        experience together in one place.
                    </p>
                </section>

                <section className="public-section features-section">
                    <div className="section-heading">
                        <div>
                            <div className="section-label">WHAT YOU GET</div>
                            <h2>Everything a fan needs.</h2>
                        </div>

                        <p>
                            Follow the action and stay connected to the teams
                            that matter to you.
                        </p>
                    </div>

                    <div className="feature-grid">
                        {features.map((feature, index) => {
                            const Icon = feature.icon;

                            return (
                                <article className="feature-card" key={feature.title}>
                                    <div className="feature-icon">
                                        <Icon size={25} />
                                    </div>

                                    <span className="feature-number">
                                        0{index + 1}
                                    </span>

                                    <h3>{feature.title}</h3>
                                    <p>{feature.description}</p>
                                    <div className="feature-line" />
                                </article>
                            );
                        })}
                    </div>
                </section>

                <section className="public-section experience-section">
                    <div className="experience-art">
                        <div className="experience-circle">
                            <Trophy size={76} strokeWidth={1.2} />
                            <span>THE GAME IS ON</span>
                        </div>

                        <div className="experience-tag">
                            <Play size={15} fill="currentColor" />
                            MADE FOR CRICKET FANS
                        </div>
                    </div>

                    <div className="experience-content">
                        <div className="section-label">YOUR PERSONAL IPL EXPERIENCE</div>

                        <h2>
                            Your passion.
                            <br />
                            <span>Your teams.</span>
                            <br />
                            Your IPL.
                        </h2>

                        <p>
                            Build your own IPL experience. Select the teams you love,
                            manage your subscriptions and get updates through your
                            personal dashboard.
                        </p>

                        <ul>
                            <li><Target size={18} /> Follow up to 10 teams</li>
                            <li><Bell size={18} /> Stay informed with notifications</li>
                            <li><Activity size={18} /> Access your personal dashboard</li>
                        </ul>

                        <Link to="/signup" className="public-btn public-btn-primary">
                            Start Your Experience <ArrowRight size={18} />
                        </Link>
                    </div>
                </section>

                <section className="public-section steps-section">
                    <div className="section-label">GET STARTED IN THREE STEPS</div>
                    <h2>Simple to join. Easy to follow.</h2>

                    <div className="steps-grid">
                        {steps.map((step) => (
                            <article className="step-card" key={step.number}>
                                <span className="step-number">{step.number}</span>
                                <h3>{step.title}</h3>
                                <p>{step.description}</p>
                            </article>
                        ))}
                    </div>
                </section>

                <section className="cta-section">
                    <div className="cta-icon">
                        <Trophy size={37} />
                    </div>

                    <div className="section-label">
                        THE NEXT MATCH STARTS WITH YOU
                    </div>

                    <h2>
                        Don't just watch the game.
                        <br />
                        <span>Live every moment.</span>
                    </h2>

                    <p>
                        Join IPL Live and make every match more exciting.
                    </p>

                    <Link to="/signup" className="public-btn public-btn-primary">
                        Create Your Account <ArrowRight size={18} />
                    </Link>
                </section>

                <footer className="public-footer">
                    <div className="footer-brand">
                        <Trophy size={21} />
                        <strong>IPL <span>LIVE</span></strong>
                    </div>

                    <p>Every Ball. Every Team. Every Update.</p>

                    <div className="footer-links">
                        <Link to="/login">Login</Link>
                        <Link to="/signup">Sign Up</Link>
                    </div>

                    <small>
                        © {new Date().getFullYear()} IPL Live. All rights reserved.
                    </small>
                </footer>
            </div>
        );
    }

    // AUTHENTICATED DASHBOARD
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
                        Welcome back, {user?.username || user?.email}.
                        Follow your favourite teams and never miss an update.
                    </p>

                    <div className="dashboard-hero-actions">
                        <a
                            href="#teams"
                            className="dashboard-primary-button"
                        >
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
                    <button type="button" onClick={() => setError("")}>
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
                                You can follow up to 10 teams.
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
                                    subscribed={subscribedIds.includes(String(team._id))}
                                    onSubscribe={handleSubscribe}
                                    onUnsubscribe={handleUnsubscribe}
                                    loading={teamLoading === team._id}
                                />
                            ))}
                        </div>
                    )}
                </section>

                <aside className="dashboard-sidebar">
                    <NotificationPanel
                        notifications={notifications}
                        unreadCount={unreadCount}
                        onMarkAllRead={handleMarkAllRead}
                    />
                </aside>
            </div>
        </div>
    );
}
