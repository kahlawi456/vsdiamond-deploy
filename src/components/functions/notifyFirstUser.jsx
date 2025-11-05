import { getAuth, onAuthStateChanged } from "firebase/auth";
import { getDatabase, ref, get } from "firebase/database";
import app from "../../backend/firebaseConfig";
import { db } from "../../backend/firebaseConfig";
import {  doc,
          getDoc,
          collection,
          updateDoc, 
          onSnapshot, } from "firebase/firestore";
// import Customized Components
import {  markNotificationAsRead,
          deleteNotification,
          addNotification } from "../../components/NotifyComp";

export function notifyFirstUser() {
  const auth = getAuth();
  return onAuthStateChanged(auth, async (user) => {
    if (user) {
            // ...existing code...
    
            // Add a test notification if none exist (for de@bugging)
            const notificationsRef = collection(db, "notifications", user.uid, "userNotifications");
            onSnapshot(notificationsRef, (snapshot) => {
              if (snapshot.empty) {
                addNotification(user.uid, "Welcome! This is your first notification.");
              }
            });
          }
  });
}
