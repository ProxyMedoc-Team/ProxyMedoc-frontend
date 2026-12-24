"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  formatNotificationDate,
  type AppNotification,
  type NotificationSpace
} from "@/features/notifications/types";

type Props = {
  space: NotificationSpace;
  initialNotifications: AppNotification[];
};

export function NotificationsScreen({ space, initialNotifications }: Props) {
  const [notifications, setNotifications] = useState(initialNotifications);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const unread = notifications.filter(notification => !notification.read).length;

  function markAllRead() {
    setError(null);
    startTransition(async () => {
      const response = await fetch(
        "/api/app/api/notifications/read-all",
        { method: "POST", headers: { "X-Active-Space": space } }
      ).catch(() => null);
      if (!response?.ok) {
        setError("Impossible de marquer les notifications comme lues.");
        return;
      }
      setNotifications(current => current.map(item => ({ ...item, read: true })));
    });
  }

  function markRead(notification: AppNotification) {
    if (notification.read) return;
    setNotifications(current =>
      current.map(item => (item.id === notification.id ? { ...item, read: true } : item))
    );
    void fetch(`/api/app/api/notifications/${encodeURIComponent(notification.id)}/read`, {
      method: "POST",
      headers: { "X-Active-Space": space }
    }).catch(() => undefined);
  }

  return (
    <div className="stack">
      <header className="stack stack--tight">
        <div className="row row--between">
          <div>
            <span className="eyebrow">Notifications</span>
            <h1>{unread > 0 ? `${unread} non lue${unread > 1 ? "s" : ""}` : "Tout est à jour"}</h1>
          </div>
          <button
            className="button button--ghost"
            type="button"
            onClick={markAllRead}
            disabled={pending || unread === 0}
          >
            Tout marquer comme lu
          </button>
        </div>
        <p className="lead">
          Les informations sensibles, comme le code de retrait, restent dans cet espace privé.
        </p>
      </header>

      {error ? (
        <p className="alert alert--error" role="alert">
          {error}
        </p>
      ) : null}

      {notifications.length === 0 ? (
        <div className="empty">
          Aucune notification pour le moment.
          <span className="small muted">
            {" "}
            Vous serez prévenu dès qu&apos;une activité concerne votre compte.
          </span>
        </div>
      ) : (
        <ul className="notification-list">
          {notifications.map(notification => {
            const content = (
              <>
                <div className="row row--between">
                  <strong>{notification.title}</strong>
                  {!notification.read ? (
                    <span className="notification-dot" aria-label="Non lue" />
                  ) : null}
                </div>
                {notification.body ? <p>{notification.body}</p> : null}
                <span className="small muted">
                  {formatNotificationDate(notification.createdAt)}
                </span>
              </>
            );
            return (
              <li key={notification.id}>
                {notification.targetPath ? (
                  <Link
                    className={`notification-item${notification.read ? "" : " notification-item--unread"}`}
                    href={notification.targetPath}
                    onClick={() => markRead(notification)}
                  >
                    {content}
                  </Link>
                ) : (
                  <div
                    className={`notification-item${notification.read ? "" : " notification-item--unread"}`}
                  >
                    {content}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
