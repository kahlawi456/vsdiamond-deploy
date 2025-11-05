/*
-------------------------------------------------------------------------------------
Authors         : Alinsonorin, John Myl B., Awi, Joseph Kahl L., Gozon, Daniel Allan
Date Created    : April 30, 2025
Folder          : src/components/homepage
File            : Homepage.tsx
Description     : 
    This component allows the user to access the homepage of the web app.
Copyright © 2025. All rights reserved.
-------------------------------------------------------------------------------------
*/



// Import React Systems
import { useRef, useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from "react-router-dom";

// Import Atoms
import ButtonComp from "../../../components/UI/atoms/button/Button"

import SplashScreen from "../../../components/UI/atoms/splash/SplashScreen"

// Import Firebase Systems
import app from "../../../backend/firebaseConfig";
import {  
 getAuth, 
  signInWithEmailAndPassword,
  sendEmailVerification,
  onAuthStateChanged,
  updateEmail
} from "firebase/auth";
import { 
  doc, 
  getDoc, 
  getDocs,
  collection,
  getFirestore,
  query,
  where,
  updateDoc,
  setDoc
} from "firebase/firestore";

// Import 2FA Components
import TwoFactorModal from "../../../components/TwoFactorModal";
import { send2FACode } from "../../../services/twoFactorService";

// Import Atoms
import TextFieldComp from "../../../components/UI/atoms/text-fields/TextFieldComp";

// Import Molecules
import AlertComp from "../../../components/UI/molecules/alert/AlertComp";

// Import Assets
import stars from "../../../assets/stars.png";
import back from "../../../assets/back.png";
import logo from "../../../assets/logo.png";

// Imports MUI Components
import {  Box,
          Button,
          Stack,
          Typography,
          CircularProgress } from "@mui/material"


// Import Functions
import { fetchUserDetails } from "../../../components/functions/fetchUserDetails";
import { notifyFirstUser } from "../../../components/functions/notifyFirstUser";
import { redirectIfNotLoggedIn } from "../../../components/functions/redirectIfNotLoggedIn";

// Import CSS
import "./styles.css"
import Icon from '../../../components/UI/atoms/icon/Icon';
import Snackbar from '../../../components/UI/atoms/snackbar/Snackbar';

// function TutorialOverlay({ rect, onClose }) {
//   const overlayStyle = {
//     position: 'fixed',
//     top: 0,
//     left: 0,
//     width: '100vw',
//     height: '100vh',
//     backgroundColor: 'rgba(0,0,0,0.6)',
//     zIndex: 999,
//   };

//   const highlightStyle = {
//     position: 'absolute',
//   top: rect.top - 22.5,
//   left: rect.left - 5,
//   width: rect.width + 10,
//   height: rect.height + 10,
//   border: '2px solid #4fc3f7',
//   boxShadow: '0 0 10px #4fc3f7',
//   zIndex: 1000,
//   pointerEvents: 'none'
//   };

//   const tooltipStyle = {
//      position: 'fixed',
//   top: rect.top + rect.height + 12,
//   left: rect.left,
//   backgroundColor: '#4fc3f7',
//   color: '#fff',
//   padding: '10px',
//   borderRadius: '6px',
//   zIndex: 1001,
//   };

//   return (
//     <>
//       <div style={overlayStyle} onClick={onClose}></div>
//       <div style={highlightStyle}></div>
//       <div style={tooltipStyle}>
//         <p>Let’s start by signing in to your account. Click here to sign in.</p>
//         <button onClick={onClose} 
//           style={{
//             marginTop: '8px',
//             background: '#fff',
//             color: '#4fc3f7',
//             border: 'none',
//             padding: '6px 12px',
//             borderRadius: '4px',
//             hover: {
//               background: '#4fc3f7',
//               color: '#fff',
//               cursor: "pointer"
//             }
//           }}>
//           Got it
//         </button>
//       </div>
//     </>
//   );
// }

const SignIn = () => {
  // ADDED
  const signInRef = useRef(null);
  const [rect, setRect] = useState(true);
  const [showTutorial, setShowTutorial] = useState(true);

  // Initialization State variables
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [userRole, setUserRole] = useState("");
  const [noInput, setNoInput] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const auth = getAuth(app);

  // Signing state defined early to avoid TDZ issues
  const [isSigningIn, setIsSigningIn] = useState(false);

  const [showCustomAlert, setShowCustomAlert] = useState(false);
  const [showSplash, setShowSplash] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState(false);
  const [showSnackbar, setShowSnackbar] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [alertTitle, setAlertTitle] = useState("")
  const [alertImage, setAlertImage] = useState("");
  const [alertButton, setAlertButton] = useState("")
  const [alertButtonType, setAlertButtonType] = useState("false")
  const [alertLink, setAlertLink] = useState("")
  const [userDetails, setUserDetails] = useState(null);

  // 2FA related state
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [pendingUser, setPendingUser] = useState(null);
  const [pendingUserData, setPendingUserData] = useState(null);
  const [pendingUserRole, setPendingUserRole] = useState("");
  const [isClosing2FA, setIsClosing2FA] = useState(() => {
    // Initialize from sessionStorage in case of page refresh
    return sessionStorage.getItem("closing2FA") === "true";
  });

  // UseEffects
  useEffect(() => {
    const details = fetchUserDetails(setUserDetails);
    // const redirect = redirectIfNotLoggedIn(setShowCustomAlert, navigate);
    const notify = notifyFirstUser();
    
    // Clean up closing2FA flag if user is not authenticated
    if (!auth.currentUser && sessionStorage.getItem("closing2FA") === "true") {
      sessionStorage.removeItem("closing2FA");
      setIsClosing2FA(false);
    }
    
    return () => {
      details && details();
      // redirect && redirect();
      notify && notify();
    };
  }, [auth]);

  useEffect(() => {
    setShowSplash(true);

    const timeout = setTimeout(() => {
      const user = auth.currentUser;
      const userId = user?.uid;
      if (!userId) {
        setShowSplash(false);
      } else {
        setShowSplash(false);
      }
    }, 1000);
    return () => clearTimeout(timeout);
  }, []);


  // Check if user was redirected here for 2FA verification
  // Also check if user just signed in and needs 2FA
  useEffect(() => {
    const user = auth.currentUser;
    const require2FA = location.state?.require2FA;
    const pending2FA = sessionStorage.getItem("pending2FA");
    
    // Prevent duplicate modal triggers:
    // - Don't show if modal is already showing
    // - Don't show if pending2FA is already set (modal should be shown by handleSignIn)
    // - Don't show if user is currently signing in (let handleSignIn handle it)
    if (user && !pending2FA && require2FA && !show2FAModal && !isSigningIn) {
      // Fetch user data to check 2FA status and show modal
      const checkAndShow2FA = async () => {
        try {
          const db = getFirestore(app);
          const userRef = doc(db, "users", user.uid);
          const userSnap = await getDoc(userRef);
          
          if (userSnap.exists()) {
            const userData = userSnap.data();
            const is2FAEnabled = userData.twoFactorEnabled === true;
            
            // Double-check that modal isn't already showing and pending2FA isn't set
            if (is2FAEnabled && !sessionStorage.getItem("pending2FA") && !show2FAModal) {
              sessionStorage.setItem("pending2FA", user.uid);
              setPendingUser(user);
              setPendingUserData(userData);
              setPendingUserRole(userData.userType || userData.role);
              setShow2FAModal(true);
            }
          }
        } catch (error) {
          console.error("Error checking 2FA status:", error);
        }
      };
      
      checkAndShow2FA();
    }
  }, [auth, location.state, show2FAModal, isSigningIn]);

  // ADDED
  useEffect(() => {
    if (signInRef.current) {
      requestAnimationFrame(() => {
      setRect(signInRef.current.getBoundingClientRect());
    });
    }
  }, []);

  // Function to handle sign in
  const handleSignIn = async () => {
    const trimmedEmail = email.trim();
    
    if (!trimmedEmail || !password) {
      setNoInput(true);
      return;
    }

    setIsSigningIn(true);

    try {
      const db = getFirestore(app);
      
      // Check if signing in with mobile or email
      const isMobile = /^09\d{9}$/.test(trimmedEmail);
      
      // Flag to track if we've already authenticated the user
      let skipEmailChecks = false;
      
      if (!isMobile) {
        // Check if this email is a pendingEmailChange (mobile-only user adding email)
        const pendingEmailQuery = query(
          collection(db, "users"),
          where("pendingEmailChange", "==", trimmedEmail)
        );
        const pendingSnapshot = await getDocs(pendingEmailQuery);
        
        if (!pendingSnapshot.empty) {
          // Found user with pending email
          const userData = pendingSnapshot.docs[0].data();
          const userId = pendingSnapshot.docs[0].id;
          const userAuthEmail = userData.authEmail; // Mobile dummy email
          const userMobile = userData.mobile;
          const currentVerifiedEmail = userData.email || ""; // existing verified email is retained during email-change
          
          // First, try to sign in with the pending email (in case it's been verified)
          // Prevent dashboard auto-redirects while we probe verification status
          sessionStorage.setItem('suppressPostSignInRedirect', 'true');
          try {
            const credential = await signInWithEmailAndPassword(auth, trimmedEmail, password);
            
              // Success! The email has been verified in Firebase Auth
              // Now we need to sync Firestore
              if (credential.user.emailVerified) {
                const userRef = doc(db, "users", userId);
                await updateDoc(userRef, {
                  authEmail: trimmedEmail,
                  email: trimmedEmail,
                  emailVerified: true,
                  pendingEmailChange: null,
                  emailChangeStatus: null,
                  emailChangeTimestamp: null,
                  // Reset 2FA when email changes for security
                  twoFactorEnabled: false,
                  twoFactorMethod: null,
                  twoFASessionVerified: false,
                  twoFASessionExpiry: null
                });
                
                // Email verified — allow normal redirects and continue to normal flow (2FA is now disabled)
                sessionStorage.removeItem('suppressPostSignInRedirect');
                // User is already authenticated, skip further email checks
                skipEmailChecks = true;
                authEmail = trimmedEmail;
                // Don't return - continue to normal sign-in flow
            } else {
              // Email exists in Firebase Auth but not verified yet
              if (!userMobile && !currentVerifiedEmail) {
                // No mobile on file anymore → redirect to verify-email page
                setIsSigningIn(false);
                sessionStorage.setItem('suppressPostSignInRedirect', 'true');
                navigate('/verify-email', { 
                  state: { 
                    email: trimmedEmail, 
                    userId: userId,
                    fromSignIn: true,
                    hasMobile: false
                  },
                  replace: true
                });
                return;
              }
              // Has mobile → show sticky snackbar with guidance
              // Prevent any auto-redirects triggered by auth state changes
              sessionStorage.setItem('suppressPostSignInRedirect', 'true');
              try { await auth.signOut(); } catch (_) {}
              const suggestedIdentifier = (() => {
                // Prefer a verified email only
                const isEmailVerified = userData.emailVerified === "Yes" || userData.emailVerified === true;
                if (currentVerifiedEmail && isEmailVerified) return currentVerifiedEmail;
                // Otherwise suggest the mobile number if available
                if (userMobile) return userMobile;
                // Fallback generic text
                return "your verified email";
              })();
              const mobileNote = userMobile && suggestedIdentifier !== userMobile ? ` or ${userMobile}` : "";
              setShowSnackbar(true);
              setSnackbarMessage(`Email not yet verified. Please verify your email or sign-in as ${suggestedIdentifier}${mobileNote}.`);
              setIsSigningIn(false);
              return;
            }
          } catch (pendingAuthError) {
            // Pending email doesn't exist in Firebase Auth yet, or wrong password
            // Try with mobile dummy email to validate password
            try {
              // Still suppress during this probe
              sessionStorage.setItem('suppressPostSignInRedirect', 'true');
              await signInWithEmailAndPassword(auth, userAuthEmail, password);
              // Password correct - but user tried to sign in with unverified pending email
              
              // Sign out the user immediately - they must verify the email first
              try { await auth.signOut(); } catch (_) {}
              
              // Clear suppression flag
              sessionStorage.removeItem('suppressPostSignInRedirect');
              
              // Show message telling them to verify or use verified credentials
              const suggestedIdentifier = (() => {
                const isEmailVerified = userData.emailVerified === "Yes" || userData.emailVerified === true;
                if (currentVerifiedEmail && isEmailVerified) return currentVerifiedEmail;
                if (userMobile) return userMobile;
                return "your verified credentials";
              })();
              const hasMobileMsg = userMobile && suggestedIdentifier !== userMobile ? ` or ${userMobile}` : "";
              setShowSnackbar(true);
              setSnackbarMessage(`Email not yet verified. Please verify your email or sign-in as ${suggestedIdentifier}${hasMobileMsg}.`);
              setIsSigningIn(false);
              return;
            } catch (authError) {
              // Password is incorrect or other error
              // Clear suppression flag before showing error
              sessionStorage.removeItem('suppressPostSignInRedirect');
              setShowSnackbar(true);
              setSnackbarMessage("Incorrect email/password. Please try again.");
              setTimeout(() => setShowSnackbar(false), 5000);
              setIsSigningIn(false);
              return;
            }
          }
        }
        
        // Signing in with email - check if email exists and is unverified
        // Skip this check if we already authenticated above
        if (!skipEmailChecks) {
          // Query for users with this email (Firestore may store emailVerified as false, "No", or "Yes")
          const emailQuery = query(
            collection(db, "users"),
            where("email", "==", trimmedEmail)
          );
          const emailSnapshot = await getDocs(emailQuery);
          
          if (!emailSnapshot.empty) {
          // Found user with this email - check verification status
          const userData = emailSnapshot.docs[0].data();
          const userId = emailSnapshot.docs[0].id;
          const userMobile = userData.mobile;
          const emailVerified = userData.emailVerified;
          
          // Check if email is unverified (could be false, "No", or any value other than "Yes", "MobileOnly")
          const isUnverified = emailVerified !== "Yes" && 
                               emailVerified !== "MobileOnly" && 
                               emailVerified !== true;
          
          if (isUnverified) {
            // User has unverified email, try to sign in to validate password
            try {
              // Suppress redirects during verification probe
              sessionStorage.setItem('suppressPostSignInRedirect', 'true');
              const credential = await signInWithEmailAndPassword(auth, trimmedEmail, password);
              
              // Check if email is now verified in Firebase Auth
              if (credential.user.emailVerified) {
                // Email verified! Update Firestore
                const userRef = doc(db, "users", userId);
                await updateDoc(userRef, {
                  emailVerified: "Yes"
                });
                
                // Allow normal redirects now that user is verified
                sessionStorage.removeItem('suppressPostSignInRedirect');
                // User is already authenticated, skip further checks
                skipEmailChecks = true;
                // Don't return - continue to 2FA check
              } else {
                // Email not verified
                if (userMobile) {
                  // If user has mobile on file, suggest signing in with mobile instead of redirecting
                  // Keep suppression flag while we sign out to avoid bounce
                  sessionStorage.setItem('suppressPostSignInRedirect', 'true');
                  try { await auth.signOut(); } catch (_) {}
                  setShowSnackbar(true);
                  setSnackbarMessage(`Email not yet verified. Please verify your email or sign-in as ${userMobile}.`);
                  setIsSigningIn(false);
                  return;
                }
                // No mobile available → redirect to verify-email page
                setIsSigningIn(false);
                sessionStorage.setItem('suppressPostSignInRedirect', 'true');
                navigate('/verify-email', { 
                  state: { 
                    email: trimmedEmail, 
                    userId: userId,
                    fromSignIn: true,
                    hasMobile: false
                  },
                  replace: true
                });
                return;
              }
            } catch (authError) {
              // Password is incorrect or other auth error
              setShowSnackbar(true);
              setSnackbarMessage("Incorrect email/password. Please try again.");
              setTimeout(() => setShowSnackbar(false), 5000);
              setIsSigningIn(false);
              return;
            }
          } else {
            // Email is verified, continue with normal sign-in flow
            // Clear any suppression flags from previous checks
            sessionStorage.removeItem('suppressPostSignInRedirect');
          }
          // If email is verified, continue with normal sign-in flow below
          } else {
            // Email not found in Firestore, continuing to sign-in flow
            // Clear any suppression flags - this is a normal sign-in
            sessionStorage.removeItem('suppressPostSignInRedirect');
          }
        }
      }
      
      // Determine if the identifier is a mobile number or email
      let authEmail = trimmedEmail;
      // Check if user signed in with mobile (from sessionStorage or current attempt)
      let mobileSignInSuccess = sessionStorage.getItem("mobileSignIn") === "true" || false; // Track if mobile sign-in was successful
      let updatedLocalUserData = null; // Track updated userData after mobile sign-in
      
      // PREEMPTIVELY set pending2FA if we detect this might be a mobile sign-in with 2FA
      // This prevents ProtectedRoute from redirecting and triggering duplicate modals
      if (isMobile) {
        // Check if this user might have 2FA enabled BEFORE signing in
        // to prevent race condition with ProtectedRoute
        try {
          const db = getFirestore(app);
          const q = query(collection(db, "users"), where("mobile", "==", trimmedEmail));
          const snapshot = await getDocs(q);
          if (!snapshot.empty) {
            const userData = snapshot.docs[0].data();
            if (userData.twoFactorEnabled === true) {
              // Pre-emptively set pending2FA to prevent ProtectedRoute redirect
              // We'll update it with the actual UID after sign-in
              sessionStorage.setItem("pending2FA", "pending");
            }
          }
        } catch (error) {
          // Ignore errors - we'll check again after sign-in
        }
      }

      // If mobile number, look up authEmail from Firestore
      if (isMobile) {
        const q = query(collection(db, "users"), where("mobile", "==", trimmedEmail));
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
          let userData = snapshot.docs[0].data();
          const userId = snapshot.docs[0].id;
          
          // Additional check: Make sure mobile field is not empty
          // This prevents sign-in if mobile was removed from profile
          if (!userData.mobile || userData.mobile.trim() === "") {
            setShowSnackbar(true);
            setSnackbarMessage("Mobile number not found. Please sign in with your email or contact support.");
            setTimeout(() => setShowSnackbar(false), 5000);
            setIsSigningIn(false);
            return;
          }
          
          authEmail = userData.authEmail;
          
          // Try signing in with the authEmail
          try {
            const testCredential = await signInWithEmailAndPassword(auth, authEmail, password);
            const user = testCredential.user;
            
            // Check if email is unverified and move to pendingEmailChange
            const userRef = doc(db, "users", userId);
            
            // If email is NOT verified, move it to pendingEmailChange
            if (!user.emailVerified && userData.email && userData.emailVerified !== "Yes" && userData.emailVerified !== "MobileOnly") {
              const originalEmail = userData.email;
              await updateDoc(userRef, {
                email: "", // Clear email field
                pendingEmailChange: originalEmail, // Store unverified email
                emailChangeStatus: "pending",
                emailChangeTimestamp: Date.now(),
                emailVerified: "No"
              });
              
              // Immediately re-fetch to get the updated data
              const updatedSnap = await getDoc(userRef);
              if (updatedSnap.exists()) {
                updatedLocalUserData = updatedSnap.data();
                userData = updatedLocalUserData;
              }
            } else {
              // Immediately sync Firestore if Firebase Auth email differs
              if (userData.authEmail !== user.email && user.emailVerified) {
                await updateDoc(userRef, {
                  authEmail: user.email,
                  email: user.email,
                  emailVerified: true,
                  pendingEmailChange: null,
                  emailChangeStatus: null,
                  emailChangeTimestamp: null
                });
              }
            }
            
            // Mark mobile sign-in as successful
            mobileSignInSuccess = true;
            sessionStorage.setItem("mobileSignIn", "true");
            
          } catch (authError) {
            // Failed with stored authEmail - maybe Firebase Auth was updated to pendingEmailChange
            if (userData.pendingEmailChange) {
              try {
                // Try signing in with pending email
                const pendingCredential = await signInWithEmailAndPassword(auth, userData.pendingEmailChange, password);
                const user = pendingCredential.user;
                
                // Success! Sync Firestore
                const userRef = doc(db, "users", userId);
                await updateDoc(userRef, {
                  authEmail: userData.pendingEmailChange,
                  email: userData.pendingEmailChange,
                  emailVerified: user.emailVerified ? true : false,
                  pendingEmailChange: null,
                  emailChangeStatus: null,
                  emailChangeTimestamp: null
                });
                
                // Mark mobile sign-in as successful
                mobileSignInSuccess = true;
                sessionStorage.setItem("mobileSignIn", "true");
                
              } catch (pendingError) {
                // Password is incorrect
                setShowSnackbar(true);
                setSnackbarMessage("Incorrect password. Please try again.");
                setTimeout(() => setShowSnackbar(false), 5000);
                setIsSigningIn(false);
                return;
              }
            } else {
              // Password is incorrect
              setShowSnackbar(true);
              setSnackbarMessage("Incorrect password. Please try again.");
              setTimeout(() => setShowSnackbar(false), 5000);
              setIsSigningIn(false);
              return;
            }
          }
        } else {
          setShowSnackbar(true);
          setSnackbarMessage("Mobile number not found. Please sign up first.");
          setTimeout(() => setShowSnackbar(false), 5000);
          setIsSigningIn(false);
          return;
        }
      }

      // Sign in the user with the provided email and password (for non-mobile sign-ins)
      let userCredential;
      let user;
      
      // Check if user is already authenticated (from email verification check above)
      const alreadyAuthenticated = auth.currentUser !== null;
      
      if (!isMobile) {
        if (alreadyAuthenticated && skipEmailChecks) {
          // User already authenticated from email verification check, use current user
          user = auth.currentUser;
        } else {
          // Normal email sign-in
          userCredential = await signInWithEmailAndPassword(auth, authEmail, password);
          user = userCredential.user;
        }
      } else {
        // Mobile sign-in already handled above, get current user
        user = auth.currentUser;
        
        if (!user) {
          setShowSnackbar(true);
          setSnackbarMessage("Sign-in failed. Please try again.");
          setTimeout(() => setShowSnackbar(false), 5000);
          setIsSigningIn(false);
          return;
        }
      }

      // For mobile sign-in with updated local data, use it if available
      // Otherwise, fetch from Firestore
      const userRef = doc(db, "users", user.uid);
      let finalUserData;
      
      if (isMobile && mobileSignInSuccess && updatedLocalUserData) {
        // Use the updated local data that already has pendingEmailChange set
        finalUserData = updatedLocalUserData;
      } else {
        // Fetch from Firestore
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          finalUserData = userSnap.data();
        } else {
          throw new Error("User data not found in Firestore");
        }
      }
      
      if (finalUserData) {
        const userData = finalUserData; // Use finalUserData consistently
        const emailVerified = userData.emailVerified;

        // Skip email verification check if:
        // 1. User signed in with mobile number (isMobile = true OR mobileSignInSuccess = true)
        // 2. User is mobile-only (dummy email)
        // 3. User has pendingEmailChange (email is in pending state)
        const isMobileOnlyAccount = authEmail.includes("@mobileuser.dentalapp.com");
        const hasPendingEmail = userData.pendingEmailChange && (!userData.email || userData.email.trim() === "");
        
        // CRITICAL: Skip ALL email verification redirects for mobile sign-ins
        // This includes users who just signed in with mobile (mobileSignInSuccess = true)
        // OR users who have unverified email and are signing in with mobile
        const hasUnverifiedEmail = userData.email && emailVerified !== "MobileOnly" && emailVerified !== "Yes" && user && !user.emailVerified;
        
        // CRITICAL: Mobile sign-ins should NEVER redirect to verify-email
        // Check this FIRST before any email verification checks
        if (isMobile) {
          // Continue to dashboard - don't redirect
        } else if (mobileSignInSuccess || isMobileOnlyAccount || hasPendingEmail) {
          // Mobile sign-in or has pending email - skip verification check completely
        } else if (hasUnverifiedEmail && user) {
          // If user has a mobile on file, do NOT redirect — sign out and show snackbar
          const userMobile = userData.mobile;
          if (userMobile && userMobile.trim() !== '') {
            // Keep suppression active to avoid any route bounces while signing out
            sessionStorage.setItem('suppressPostSignInRedirect', 'true');
            try { await auth.signOut(); } catch (_) {}
            setShowSnackbar(true);
            setSnackbarMessage(`Email not yet verified. Please verify your email or sign-in as ${userMobile}.`);
            setIsSigningIn(false);
            return;
          }
          // Otherwise, proceed to verify-email flow
          await sendEmailVerification(user);
          navigate('/verify-email', { 
            state: { 
              from: '/sign-in',
              email: user.email
            },
            replace: true 
          });
          return;
        }
      }

      let userType = ""; // Temporary variable to determine the user type
     
      if (finalUserData) {
        const userData = finalUserData; // Use the same finalUserData
        userType = userData.userType || userData.role; // Check both userType and role fields
        
        if (userType) {
          // Check if 2FA is enabled for this user
          const is2FAEnabled = userData.twoFactorEnabled === true;
        
          if (is2FAEnabled) {
            // Prevent duplicate modal triggers - check if modal is ACTUALLY showing
            // Don't just rely on sessionStorage as it might be stale
            const existingPending2FA = sessionStorage.getItem("pending2FA");
            if (existingPending2FA === user.uid && show2FAModal) {
              // Modal is already showing for this user, don't trigger again
              setIsSigningIn(false);
              return;
            }
            
            // Clear any stale pending2FA first, then set the current user
            sessionStorage.removeItem("pending2FA");
            sessionStorage.setItem("pending2FA", user.uid);
            // Store user data for 2FA verification
            setPendingUser(user);
            setPendingUserData(userData);
            setPendingUserRole(userType);
            setShow2FAModal(true);
            setIsSigningIn(false); // Stop loading state - wait for 2FA verification
            return; // Don't navigate yet - wait for 2FA verification
          } else {
            // 2FA not enabled - clear any suppression flags and navigate normally
            sessionStorage.removeItem('suppressPostSignInRedirect');
            
            setUserRole(userType); // Store the user role in state

            // Navigate to the appropriate dashboard
            let dashboardRoute =
              userType === "Patient"
                ? "/dashboard"
                : userType === "DentistOwner"
                // ? "/dashboard-dentistowner"
                ? "/dashboard"
                : userType === "AssociateDentist"
                // ? "/dashboard-associatedentist"
                ? "/dashboard"
                : userType === "ClinicStaff"
                // ? "/dashboard-clinicstaff"
                ? "/dashboard"
                : "/"; // Default route in case of unexpected error

            navigate(dashboardRoute, { state: { userRole: userType }, replace: true }); // Pass userRole via navigation state
          }
        } else {
          setAlertMessage("User type not determined. Please contact support.");
          setAlertTitle("Sign In Failed");
          setAlertImage("caution");
          setAlertButton("Try Again")
          setAlertLink("none")
          setAlertButtonType(false)
          setShowCustomAlert(true);
        }
      } else {
        setAlertMessage("User type not determined. Please contact support.");
        setAlertTitle("Sign In Failed");
        setAlertImage("caution");
        setAlertButton("Try Again")
        setAlertLink("none")
        setAlertButtonType(false)
        setShowCustomAlert(true);
      }
    } catch (error) {
      console.error("Error signing in:", error);
      
      // Check if user exists in Firestore but email is not verified
      try {
        const db = getFirestore(app);
        const usersRef = collection(db, 'users');
        const snapshot = await getDocs(usersRef);
        
        if (!snapshot.empty) {
          const usersList = [];
          snapshot.forEach((doc) => {
            usersList.push({ id: doc.id, ...doc.data() });
          });
          
          // Find a user with matching email
          const userMatch = usersList.find(
            (val) => val.email === trimmedEmail
          );
          
          if (userMatch && userMatch.emailVerified === "No") {
            // User exists but email is not verified, redirect to verify email page
            navigate('/verify-email', { 
              state: { 
                from: '/sign-in',
                email: trimmedEmail
              },
              replace: true 
            });
            return;
          }
        }
        
        // If normal sign-in fails, check pendingPersonnel
        const pendingRef = collection(db, 'pendingPersonnel');
        const pendingSnapshot = await getDocs(pendingRef);
        if (!pendingSnapshot.empty) {
          const pendingList = [];
          pendingSnapshot.forEach((doc) => {
            pendingList.push({ id: doc.id, ...doc.data() });
          });
          // Find a pending personnel with matching email and password
          const match = pendingList.find(
            (val) => val.email === trimmedEmail && val.password === password && val.status === "pending"
          );
          if (match) {
            // Redirect to the correct signup page based on type
            let signupRoute = "/sign-up";
            // Pass email and type via navigation state
            navigate(signupRoute, { state: { pendingEmail: trimmedEmail, pendingType: match.type, pendingKey: match.id } });
            return;
          } else {
            // If found but don't match
            setShowSnackbar(true)
            setSnackbarMessage("This account is not linked in our system.")
            setTimeout(() => setShowSnackbar(false), 5000);
          }
        } else {
          // If not found in system
          setShowSnackbar(true)
          setSnackbarMessage("Incorrect email/password. Please try again.")
          setTimeout(() => setShowSnackbar(false), 5000);
        }
      } catch (pendingError) {
        setShowSnackbar(true)
        setSnackbarMessage("An error occurred during signing in. Please try again.")
        setTimeout(() => setShowSnackbar(false), 5000);
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      // if there's a pending 2FA, allow user to complete it
      if (sessionStorage.getItem("pending2FA")) return;
      // if 2FA was just verified and navigation is in progress, don't interfere
      if (sessionStorage.getItem("2FAJustVerified") === "true") return;
      // if we're closing the 2FA modal, don't navigate
      if (sessionStorage.getItem("closing2FA") === "true") return;
      // if we're explicitly redirecting to verify-email, suppress dashboard redirect
      if (sessionStorage.getItem('suppressPostSignInRedirect') === 'true') return;
      // don't auto-redirect while an explicit sign-in is in progress
      if (isSigningIn) return;
      if (u) {
        // already signed in — check if there's a 'from' location to redirect to
        const from = location.state?.from;
        if (from && from !== "/sign-in") {
          // Redirect to the original destination
          navigate(from, { replace: true });
        } else {
          // No specific destination - send to dashboard
          navigate("/dashboard", { replace: true });
        }
      }
    });
    return () => unsub && unsub();
  }, [auth, navigate, isSigningIn, location]);

  // Post-sign-in safety redirect in case the auth listener fired while isSigningIn was true
  useEffect(() => {
    if (!isSigningIn) {
      if (sessionStorage.getItem("pending2FA")) return;
      if (sessionStorage.getItem("2FAJustVerified") === "true") return;
      if (sessionStorage.getItem("closing2FA") === "true") return;
      if (sessionStorage.getItem('suppressPostSignInRedirect') === 'true') return;
      const u = auth.currentUser;
      if (u) {
        const from = location.state?.from;
        navigate(from && from !== "/sign-in" ? from : "/dashboard", { replace: true });
      }
    }
  }, [isSigningIn, auth, navigate, location]);

  // Handle 2FA verification success
  const handle2FASuccess = async () => {
    setShow2FAModal(false);
    
    // Store role before clearing state
    const userRole = pendingUserRole;
    setUserRole(userRole);
    
    // Clear all session flags that might interfere with navigation
    sessionStorage.removeItem("pending2FA");
    sessionStorage.removeItem("mobileSignIn"); // Clear mobile sign-in flag
    sessionStorage.removeItem("suppressPostSignInRedirect"); // Clear suppression flag
    
    // Set flag to indicate 2FA verification just completed
    sessionStorage.setItem("2FAJustVerified", "true");
    
    // Clear pending user data
    setPendingUser(null);
    setPendingUserData(null);
    setPendingUserRole("");
    
    // Show signing in state while waiting for Firestore to propagate
    setIsSigningIn(true);
    
    // Wait for Firestore to propagate before navigating
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Navigate to the appropriate dashboard
    let dashboardRoute =
      userRole === "Patient"
        ? "/dashboard"
        : userRole === "DentistOwner"
        ? "/dashboard"
        : userRole === "AssociateDentist"
        ? "/dashboard"
        : userRole === "ClinicStaff"
        ? "/dashboard"
        : "/";

    setIsSigningIn(false);
    navigate(dashboardRoute, { state: { userRole: userRole }, replace: true });
    
    // Clear the flag after navigation completes
    setTimeout(() => {
      sessionStorage.removeItem("2FAJustVerified");
    }, 2000); // Shorter timeout since we already waited
  };

  // Handle 2FA modal close
  const handle2FAClose = (cancelled = false) => {
    // Set flags FIRST to prevent splash screen immediately
    sessionStorage.setItem("closing2FA", "true"); // Persist flag in sessionStorage (set first)
    setIsClosing2FA(true); // Set React state flag
    
    // Clear modal state
    setShow2FAModal(false);
    setPendingUser(null);
    setPendingUserData(null);
    setPendingUserRole("");
    sessionStorage.removeItem("pending2FA");
    sessionStorage.removeItem("mobileSignIn"); // Clear mobile sign-in flag
    sessionStorage.removeItem("suppressPostSignInRedirect"); // Clear suppression flag
    
    // Always sign out when closing 2FA modal - user hasn't completed verification
    // This prevents the user from being stuck on splash screen
    auth.signOut().then(() => {
      setIsClosing2FA(false); // Clear flag after sign-out completes
      sessionStorage.removeItem("closing2FA"); // Clear sessionStorage flag
    }).catch((error) => {
      console.error("Error signing out:", error);
      setIsClosing2FA(false); // Clear flag even on error
      sessionStorage.removeItem("closing2FA"); // Clear sessionStorage flag
    });
  };

  // Show splash only when already authenticated (not during sign-in attempts)
  // But allow 2FA modal to show if 2FA verification is pending
  // Also don't show splash if we're closing the 2FA modal or actively signing in
  const pending2FA = sessionStorage.getItem("pending2FA");
  const closing2FA = sessionStorage.getItem("closing2FA") === "true";
  if (auth.currentUser && !pending2FA && !isClosing2FA && !isSigningIn && !closing2FA) {
    return <SplashScreen isOpen={true} />;
  }

  // Get 2FA methods from user data
  const get2FAMethods = () => {
    if (!pendingUserData || !pendingUserData.twoFactorMethod) {
      return ['email'];
    }
    
    if (pendingUserData.twoFactorMethod.includes(',')) {
      return pendingUserData.twoFactorMethod.split(',').filter(m => m.trim());
    }
    
    return [pendingUserData.twoFactorMethod];
  };

  // Styling
  const buttonStylesTextForgot = {
    color: "#2C251E",
    fontSize: "14px",
    padding: "5px 10px",
    textTransform: "none",
    backgroundColor: "transparent",
  }

  return (
    <div>

      {/* Head Section */}
      <head>
        <title>VSDiamond Dental Clinic - Sign In</title>
      </head>
        
      {/* All Container */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
          // backgroundColor: "#2e2e2e",
          backgroundColor: "#FDF9F3",
        }}>

        {/* Upper Stars Container */}
        <Box
          sx={{
            display: "flex",
            width: "100%",
            top: 0,
            position: "absolute",
            justifyContent: "end",
            opacity: "0.5",
          }}>

          <Box
            sx={{
              mr: {
                xs: null,
                sm: null,
                md: "20px",
                lg: "35px",
                xl: "35px"
              }
            }}
          >
            <Icon
              src={stars}
              size="stars"/>
          </Box>

        </Box>

        {/* Lower Stars Container */}
        <Box
          sx={{
            display: "flex",
            width: "100%",
            bottom: 0,
            position: "absolute",
            justifyContent: "start",
            opacity: "0.5",
          }}>

          <Box
            sx={{
              ml: {
                xs: null,
                sm: null,
                md: "20px",
                lg: "35px",
                xl: "35px"
              }
            }}
          >
            <Icon
              src={stars}
              size="stars"/>
          </Box>

        </Box>

        {/* Content Container */}
        <Box
          sx={{
            width: "100%",
            maxWidth: "700px",
            maxHeight: "700px",
            height: "100%",
            padding: "15px",
            margin: "0 20px",
            // border: "1px solid black",
            // background-color: "cadetblue",
            backgroundColor: "#FEFEFE",
            boxShadow: "0 0 1px 0.1px #2E2D2D",
            borderRadius: 3,
            zIndex: "1",
          }}>

          {/* All Wrapper */}
          <Stack
            direction="column"
            sx={{
              height: "100%",
              justifyContent: "space-between"
            }}>

            {/* Header Container */}
            <Box
              sx={{
                display: "flex",
                // border: "1px solid black",
              }}>

                {/* Link to Home Page*/}
                <Link 
                  to="/#"
                  className="links"
                  style={{ 
                    textDecoration: "none" 
                  }}>
                  
                  {/* Link to Home Page Container */}
                  <Box
                    sx={{
                      display: "flex",
                      flexDirection: "row",
                      justifyContent: "start",
                      alignItems: "center",
                      textDecoration: "none",
                      padding: "10px",
                      cursor: "pointer",
                      "&:hover": {
                        opacity: 0.6,
                        borderRadius: 2,
                        transition: "background-color 0.3s",
                      },
                    }}>

                    {/* Image */}
                    <img
                      src={back}
                      alt="home"
                      className="back-text"
                      style={{
                        transition: "filter 0.2s, width 0.2s, height 0.2s"
                      }}/>

                    {/* Text */}
                    <Typography
                      variant="body1"
                      className="home-text"
                      sx={{
                        color: "#2C251E",
                        fontWeight: "300",
                        fontSize: "14px",
                        padding: "0px 5px",
                        transition: "font-size 0.2s",
                        // border: "1px solid black"
                      }}>Home
                    </Typography>

                  </Box>

                </Link>

            </Box>


            {/* Body Container */}
            <Box
              sx={{
                textAlign: "center",
                justifyItems: "center",
                // border: "1px solid black"
                alignContent: "center",
              }}>
        
              {/* Logo Container */}
              <Box>
                <img src={logo} alt="logo" className="logos"/>
              </Box>

              {/* Heading Message */}
              <Typography 
                variant="h2"
                sx={{
                  color: "#2C251E",
                  fontSize: {
                    xs: "23px",
                    sm: "30px",
                    md: "30px",
                    lg: "30px",
                    xl: "30px",
                  },
                  padding: "5px 25px",
                  // backgroundColor: "#896c40ff",
                }}>Welcome to VSDiamond
              </Typography>

              {/* Subheading Message */}
              <Typography 
                variant="h3"
                sx={{
                  color: "#59544A",
                  fontWeight: "300",
                  fontSize: "17px",
                  padding: "5px 15px",
                  // backgroundColor: "#896c40ff",
                }}>Enter your details to sign in.
              </Typography>

              {/* Forms Container */}
              <Stack
                spacing={4}
                sx={{
                  // backgroundColor: "aqua",
                  width: {
                    xs: "75%",
                    sm: "50%",
                    md: "50%",
                    lg: "50%",
                    xl: "50%",
                  },
                  textAlign: "center",
                  marginTop: "20px",
                }}>
        
                {/* {showTutorial && rect && (
                  <TutorialOverlay rect={rect} onClose={() => setShowTutorial(false)} />
                )} */}

                {/* Forms TextBoxes Container */}
                <Stack
                  direction="column"
                  spacing={2}>

                  {/* TextField Email/Mobile Number Container*/}
                  <TextFieldComp
                    id="signin-email"
                    label="Email/Mobile Number"
                    type="text"
                    value={email}
                    color="primary"
                    onChange={(value) => {
                      // Check if it's a Philippine mobile number (starts with 09)
                      // Only apply mobile validation if it's actually a mobile number
                      const isPhilippineMobile = /^09\d*$/.test(value);
                      
                      if (isPhilippineMobile) {
                        // Limit to 11 digits for Philippine mobile numbers
                        setEmail(value.replace(/\D/g, '').slice(0, 11));
                      } else {
                        // Allow normal input for emails and other identifiers
                        setEmail(value);
                      }
                    }}
                    state={false}
                    requires={true}
                    check={noInput}>
                  </TextFieldComp>

                  {/* TextField Password Container*/}
                  <TextFieldComp
                    id="signin-password"
                    label="Password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    color="primary"
                    showPasswordToggle={true}
                    showPassword={showPassword}
                    onTogglePassword={() => setShowPassword(!showPassword)}
                    onChange={setPassword}
                    state={false}
                    requires={true}
                    check={noInput}>
                  </TextFieldComp>

                </Stack>

                {/* Forgot Password Link */}
                <Box 
                  sx={{
                    textAlign: "end"
                  }}>
                  
                  {/* Link */}
                  <Link
                      to="/forgot-password"
                      className="forgot"
                    >

                  <Button 
                    variant="contained"
                    disableElevation
                    disableRipple
                    className="forgots"
                    sx={buttonStylesTextForgot}>

                    Forgot Password?
                    

                  </Button>
                  </Link>

                </Box>

                {/* Button Container */}
                <Box>

                  {/* Sign In Button */}
                  <Button
                    variant="contained"
                    disabled={isSigningIn}
                    onClick={handleSignIn}
                    sx={{
                      color: "#FDF9F3",
                      backgroundColor: isSigningIn ? "#8F7049" : "#C5A572",
                      fontSize: "14px",
                      borderRadius: "50px",
                      padding: "15px 30px",
                      textTransform: "none",
                      width: "100%",
                      fontWeight: 600,
                      "&:hover": {
                        backgroundColor: isSigningIn ? "#8F7049" : "#8F7049",
                      },
                      "&:disabled": {
                        backgroundColor: "#8F7049",
                        color: "#FDF9F3",
                      },
                    }}
                  >
                    {isSigningIn ? (
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <CircularProgress size={20} sx={{ color: "#FDF9F3" }} />
                        <span>Signing In...</span>
                      </Box>
                    ) : (
                      "Sign In"
                    )}
                  </Button>

                </Box>

                {/* Sign Up Link */}
                <Box>

                  {/* Sign Up Link Container */}
                  <Box
                    sx={{
                      display: "flex",
                      flexDirection: {
                        xs: "column",
                        sm: "row",
                        md: "row",
                        lg: "row",
                        xl: "row",
                      },
                      justifyContent: "center",
                      alignItems: "center",
                      textDecoration: "none",
                      "&:hover .back-text": {
                        width: "30px",
                        height: "30px",
                      },
                      "&:hover .home-text": {
                        fontSize: "16px",
                      },
                    }}>
                
                    {/* Text */}
                    <Typography
                      variant="h3"
                        sx={{
                          color: "#2C251E",
                          fontWeight: "300",
                          fontSize: "14px",
                      }}>Don't have an account?
                    </Typography>

                    {/* Button */}
                    <Button
                      variant="contained"
                      disableElevation
                      sx={{
                        color: "#2C251E",
                        fontSize: "14px",
                        padding: "5px 10px",
                        textTransform: "none",
                        backgroundColor: "transparent",
                      }}>
                    
                      {/* Link  */}
                      <Link
                        to="/sign-up"
                        className="link"
                      >Sign Up
                      </Link>
                      
                    </Button>

                  </Box>

                </Box>

              </Stack>

            </Box>
              
            {/* Footer Container */}
            <Box
              sx={{
                display: "flex",
                // border: "1px solid black",
                padding: "5px",
              }}>
            </Box>

          </Stack>
            
        </Box>

      </Box>

      {/* Alert Message */}
      <AlertComp
        message={alertMessage}
        title={alertTitle}
        isOpen={showCustomAlert}
        image={alertImage}
        button={alertButton}
        buttonType={alertButtonType}
        destination={alertLink}
        onClose={() => setShowCustomAlert(false)}/>

      {/* Two-Factor Authentication Modal */}
      {show2FAModal && pendingUser && pendingUserData && (
        <TwoFactorModal
          isOpen={show2FAModal}
          onClose={handle2FAClose}
          onSuccess={handle2FASuccess}
          userId={pendingUser.uid}
          userDetails={pendingUserData}
          methods={get2FAMethods()}
          requireInitialSend={true}
        />
      )}

      <Snackbar
        open={showSnackbar}
        message={snackbarMessage || null}
        background="error"
        autoHideDuration={null}
      />

      <SplashScreen
        message={alertMessage}
        title={alertTitle}
        isOpen={showSplash}
        image={alertImage}
        button={alertButton}
        buttonType={alertButtonType}
        destination={alertLink}
        onClose={() => setShowCustomAlert(false)}/>

    </div>
  );
};

export default SignIn;