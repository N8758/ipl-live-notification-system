
import React from "react";
import { Bell, CheckCheck, Clock, Radio } from "lucide-react";

export default function NotificationPanel({
    notifications = [],
    unreadCount = 0,
    loading = false,
    onMarkAllRead
}) {
    const formatDate = (date) => {
        if (!date) return "Recently";

        const value = new Date(date);

        if (Number.isNaN(value.getTime())) return "Recently";

        return value.toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    return (
        <section className="notification-panel">
            <div className="notification-header">
                <div className="notification-heading">
                    <div className="notification-icon">
                        <Bell size={19} />
                    </div>
                    <div>
                        <h3>Notifications</h3>
                        <p>Your latest team updates</p>
                    </div>
                </div>

                {unreadCount > 0 && (
                    <span className="notification-count">{unreadCount}</span>
                )}
            </div>

            <div className="notification-actions">
                <span>{unreadCount} unread</span>
                <button
                    type="button"
                    onClick={onMarkAllRead}
                    disabled={loading || unreadCount === 0}
                >
                    <CheckCheck size={15} />
                    Mark all read
                </button>
            </div>

            <div className="notification-list">
                {loading && notifications.length === 0 ? (
                    <div className="notification-empty">
                        <Radio size={24} />
                        <p>Loading notifications...</p>
                    </div>
                ) : notifications.length === 0 ? (
                    <div className="notification-empty">
                        <Bell size={27} />
                        <h4>You're all caught up!</h4>
                        <p>New updates from your followed teams will appear here.</p>
                    </div>
                ) : (
                    notifications.map((notification, index) => {
                        const changes = notification.changes || [];
                        const isRead = notification.isRead ?? false;

                        return (
                            <article
                                key={notification._id || notification.id || index}
                                className={`notification-item ${!isRead ? "unread" : ""}`}
                            >
                                <div className="notification-item-top">
                                    <span className="notification-team">
                                        {notification.teamName ||
                                            notification.team?.name ||
                                            "IPL Team Update"}
                                    </span>

                                    {!isRead && <span className="notification-unread-dot"></span>}
                                </div>

                                <p className="notification-message">
                                    {notification.message ||
                                        `${changes.length || 0} team field(s) updated`}
                                </p>

                                {changes.length > 0 && (
                                    <div className="notification-changes">
                                        {changes.map((change, changeIndex) => (
                                            <div
                                                key={change.field || changeIndex}
                                                className="notification-change"
                                            >
                                                <span>{change.field}</span>
                                                <strong>{String(change.newValue ?? "Updated")}</strong>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div className="notification-time">
                                    <Clock size={12} />
                                    {formatDate(notification.createdAt)}
                                </div>
                            </article>
                        );
                    })
                )}
            </div>
        </section>
    );
}
