import { getAuth, signOut } from "firebase/auth";


export function redirectIfLoggedIn(setShowCustomAlert, navigate, delay = 1000) {
  const auth = getAuth();
  setShowCustomAlert(true);
  const timeout = setTimeout(() => {
    const user = auth.currentUser;
    const userId = user?.uid;
    if (userId) {
      navigate("/dashboard", { replace: true });
    } else {
      setShowCustomAlert(false);
    }
  }, delay);

  return () => clearTimeout(timeout);
}
