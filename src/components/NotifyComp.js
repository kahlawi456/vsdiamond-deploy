import React, { useState, useEffect } from "react";
import { db } from "../backend/firebaseConfig";
import { collection, doc, onSnapshot, deleteDoc, updateDoc, addDoc } from "firebase/firestore";

// Fetch notifications
export const fetchNotifications = (currentUser, callback) => {
  if (currentUser) {
    const notificationsRef = collection(db, "notifications", currentUser.uid, "userNotifications");
    const unsubscribe = onSnapshot(notificationsRef, (snapshot) => {
      const fetchedNotifications = [];
      snapshot.forEach((doc) => {
        fetchedNotifications.push({
          id: doc.id,
          ...doc.data()
        });
      });
      callback(fetchedNotifications);
    });
    return unsubscribe;
  }
};

// Mark notification as read
export const markNotificationAsRead = async (currentUser, notificationId) => {
  if (currentUser) {
    const notificationRef = doc(db, "notifications", currentUser.uid, "userNotifications", notificationId);
    try {
      await updateDoc(notificationRef, { read: true });
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  }
};

// Delete notification
export const deleteNotification = async (currentUser, notificationId, callback) => {
  if (currentUser) {
    const notificationRef = doc(db, "notifications", currentUser.uid, "userNotifications", notificationId);
    try {
      await deleteDoc(notificationRef);
      if (callback) {
        callback((prev) => prev.filter((notif) => notif.id !== notificationId));
      }
    } catch (error) {
      console.error("Error deleting notification:", error);
    }
  }
};

// Add notification
export const addNotification = async (userId, message) => {
  const notificationsRef = collection(db, "notifications", userId, "userNotifications");
  const newNotification = {
    message,
    timestamp: new Date().toISOString(),
    read: false
  };
  try {
    await addDoc(notificationsRef, newNotification);
  } catch (error) {
    console.error("Error adding notification:", error);
  }
};



// NotifyComp Component
const NotifyComp = ({ currentUser }) => {
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    fetchNotifications(currentUser, setNotifications);
  }, [currentUser]);

  return (
    <div>
      <h1>Notifications</h1>
      {notifications.length > 0 ? (
        <ul>
           {notifications
    .filter(notification => 
      !(notification.message.toLowerCase().includes('welcome') &&
        notification.message.toLowerCase().includes('first notification'))
    )
    .map((notification) => (
      <li
        key={notification.id}
        style={{
          marginBottom: "10px",
          border: "1px solid #ddd",
          padding: "10px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <p>{notification.message}</p>
          <small>{new Date(notification.timestamp).toLocaleString()}</small>
        </div>
        <button
          onClick={() =>
            deleteNotification(currentUser, notification.id, setNotifications)
          }
          style={{
            background: "red",
            color: "white",
            border: "none",
            padding: "5px 10px",
            cursor: "pointer",
            borderRadius: "5px",
          }}
        >
          Delete
        </button>
      </li>
    ))}
</ul>
      ) : (
        <p>No notifications found.</p>
      )}
    </div>
  );
};

export default NotifyComp;