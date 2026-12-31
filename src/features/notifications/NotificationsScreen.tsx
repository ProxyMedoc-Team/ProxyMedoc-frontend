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
        "/api/app/api/notifications/me/lues",
        { method: "PATCH", headers: { "X-Active-Space": space } }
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
    void fetch(`/api/app/api/notifications/${encodeURIComponent(notification.id)}/lue`, {
      method: "PATCH",
      headers: { "X-Active-Space": space }
    }).catch(() => undefined);
  }

  return (
    <div className="espace espace--serre notifications">
      <header className="espace__tete">
        <h1>{unread > 0 ? `${unread} non lue${unread > 1 ? "s" : ""}.` : "Tout est à jour."}</h1>
        <button
            className="button button--contour"
            type="button"
            onClick={markAllRead}
            disabled={pending || unread === 0}
          >
            Tout marquer comme lu
          </button>
      </header>
      <p className="espace__note">
        Les informations sensibles, comme le code de retrait, restent dans cet espace privé.
      </p>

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
                <span className="notification-item__icone" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" focusable="false">
                    <path d={notification.read ? "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01" : "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"} />
                  </svg>
                </span>
                <span className="notification-item__texte">
                  <strong>{notification.title}</strong>
                  {notification.body ? <span>{notification.body}</span> : null}
                  <span className="notification-item__date">
                    {formatNotificationDate(notification.createdAt)}
                  </span>
                </span>
                {!notification.read ? (
                  <span className="notification-dot" role="img" aria-label="Non lue" />
                ) : null}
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
