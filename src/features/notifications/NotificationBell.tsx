import Link from "next/link";
import { authedBackendFetch } from "@/lib/backendSession";
import { requireSession } from "@/lib/dal";
import type { NotificationSpace } from "@/features/notifications/types";

type Props = {
  space: NotificationSpace;
};

export async function NotificationBell({ space }: Props) {
  const session = await requireSession();
  const result = await authedBackendFetch<{ count: number }>(
    session,
    `/api/notifications/unread-count?space=${encodeURIComponent(space)}`
  );
  const count = result.ok ? Math.max(0, result.data.count) : 0;
  const href = space === "MOI" ? "/compte/notifications" : "/officine/notifications";

  return (
    <Link className="notification-bell" href={href} aria-label={`Notifications${count > 0 ? `, ${count} non lues` : ""}`}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
        <path
          d="M12 3a5 5 0 0 0-5 5v3.2c0 .9-.3 1.7-.9 2.4L4.6 15.4A1 1 0 0 0 5.4 17h13.2a1 1 0 0 0 .8-1.6l-1.5-1.8a4 4 0 0 1-.9-2.4V8a5 5 0 0 0-5-5Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M10 19a2 2 0 0 0 4 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
      {count > 0 ? (
        <span className="notification-bell__badge">{count > 9 ? "9+" : count}</span>
      ) : null}
      <span className="visually-hidden">Notifications</span>
    </Link>
  );
}
