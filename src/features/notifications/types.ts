export type NotificationSpace = "MOI" | "OFFICINE";

export type AppNotification = {
  id: string;
  space: NotificationSpace;
  type: string;
  title: string;
  body: string | null;
  targetPath: string | null;
  read: boolean;
  createdAt: string;
};

export function formatNotificationDate(value: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}
