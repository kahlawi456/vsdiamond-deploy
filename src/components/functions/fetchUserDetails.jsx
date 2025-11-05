import { getAuth, onAuthStateChanged } from "firebase/auth";
import { getDatabase, ref, get } from "firebase/database";
import app from "../../backend/firebaseConfig";
import { db } from "../../backend/firebaseConfig";
import {  doc,
          getDoc,
          collection,
          updateDoc, 
          onSnapshot, } from "firebase/firestore";

/**
 * Dashboard for displaying patient info.
 *
 * @component
 * @param {Object} props - Component props.
 * @param {string} props.patientName - The name of the patient.
 * @param {number} props.age - The age of the patient.
 * @returns {JSX.Element} The rendered dashboard.
 */
export function fetchUserDetails(setUserDetails) {
  const auth = getAuth();
  return onAuthStateChanged(auth, async (user) => {
    if (user) {
      // Fetch user details from your database
      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const userData = userSnap.data();
        setUserDetails({ id: user.uid, ...userData });
      }
    }
  });
}
