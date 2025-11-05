import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";

export function useDashboardNextAppointment({ auth, fetchNextAppointment }) {
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        fetchNextAppointment(user.uid);
      }
    });

    return () => unsubscribe();
  }, [auth, fetchNextAppointment]);
}

export function logoutUser(navigate) {
  const auth = getAuth();
  signOut(auth).then(() => {
    navigate("/", { replace: true });
  });
}
