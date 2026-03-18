import { db } from "../mysql";
import {
  collection,
  addDoc,
  Timestamp,
  query,
  where,
  orderBy,
  onSnapshot,
  limit,
} from "mysql/store";

export interface AppNotification {
  id?: string;
  userId: string;
  userName: string;
  type: "permit" | "attendance_alert" | "system";
  title: string;
  message: string;
  read: boolean;
  createdAt: Timestamp;
  metadata?: any;
}

export const createNotification = async (
  notification: Omit<AppNotification, "id" | "createdAt" | "read">,
) => {
  try {
    await addDoc(collection(db, "notifications"), {
      ...notification,
      read: false,
      createdAt: Timestamp.now(),
    });
  } catch (error) {
    console.error("Error creating notification:", error);
  }
};

export const subscribeToNotifications = (
  callback: (notifications: AppNotification[]) => void,
) => {
  const q = query(
    collection(db, "notifications"),
    orderBy("createdAt", "desc"),
    limit(20),
  );

  return onSnapshot(q, (snapshot) => {
    const notifications = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as AppNotification[];
    callback(notifications);
  });
};
