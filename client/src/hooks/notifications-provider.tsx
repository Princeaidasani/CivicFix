import { createContext, ReactNode, useContext } from "react";
import { useNotificationsSocket } from "./use-notifications-socket";

type NotificationsContextType = {
  notificationCount: number;
  connected: boolean;
};

const NotificationsContext = createContext<NotificationsContextType | null>(null);

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { notificationCount, connected } = useNotificationsSocket();

  return (
    <NotificationsContext.Provider value={{ notificationCount, connected }}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) {
    throw new Error("useNotifications must be used within a NotificationsProvider");
  }
  return context;
}