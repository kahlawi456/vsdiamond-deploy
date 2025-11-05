import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { db, auth, storage } from "../../../../backend/firebaseConfig";
import { doc, getDoc, updateDoc, collection, query, where, getDocs, onSnapshot } from "firebase/firestore";
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import CustomAlert from "../../../../components/UI/molecules/alert/CustomAlert";
import SplashScreen from "../../../../components/UI/atoms/splash/SplashScreen";
import {
  getAuth,
  signOut,
  updatePassword,
  updateEmail,
  sendEmailVerification,
  onAuthStateChanged,
  reauthenticateWithCredential,
  EmailAuthProvider,
  verifyBeforeUpdateEmail,
} from "firebase/auth";
import TwoFactorModal from "../../../../components/TwoFactorModal";
import Modal from "react-modal";
import { send2FACode } from "../../../../services/twoFactorService";

import PropTypes from "prop-types";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";

// Imports MUI Components
import {
  Box,
  Button,
  Stack,
  Typography,
  Grid,
  CardContent,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  ListItemAvatar,
  Avatar,
  TextField,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormGroup,
  FormControlLabel,
  Switch,
  FormControl,
  Select,
  MenuItem
} from "@mui/material";
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';

// Import Organisms
import Sidebar from "../../../../components/UI/organisms/sidebar/Sidebar";
import ProfileSettings from "../../../../components/UI/organisms/settings/ProfileSettings";

// Import Molecules
import Header from "../../../../components/UI/organisms/header/logged-in/HeaderLoggedIn";
import Alert from "../../../../components/UI/molecules/alert/AlertShortMessage";

// Import Assets
import profile from "../../../../assets/user.png";
import camera from "../../../../assets/camera.png";

// Import Atoms
import Text from "../../../../components/UI/atoms/text/Text";
import ButtonComp from "../../../../components/UI/atoms/button/Button";
import TextFieldComp from "../../../../components/UI/atoms/text-fields/TextField";
import Icon from "../../../../components/UI/atoms/icon/Icon";

import { redirectIfNotLoggedIn } from "../../../../components/functions/redirectIfNotLoggedIn";

import "./styles.css";
import AlertComp from "../../molecules/alert/AlertComp";

function formatDateMMDDYYYY(dateStr) {
  if (!dateStr) return "";
  const [year, month, day] = dateStr.split("-");
  return `${month}-${day}-${year}`;
}

// Add CSS keyframes for animations and disable browser password icons
const styles = `
  @keyframes pulse {
    0% { opacity: 1; }
    50% { opacity: 0.5; }
    100% { opacity: 1; }
  }
  
  /* Disable browser's default show password icons */
  input[type="password"]::-webkit-credentials-auto-fill-button,
  input[type="password"]::-webkit-strong-password-auto-fill-button {
    display: none !important;
  }
  
  input[type="password"]::-ms-reveal,
  input[type="password"]::-ms-clear {
    display: none !important;
  }
`;

// Inject styles into document head
if (typeof document !== "undefined") {
  const styleSheet = document.createElement("style");
  styleSheet.type = "text/css";
  styleSheet.innerText = styles;
  document.head.appendChild(styleSheet);
}

function CustomTabPanel(props) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`simple-tabpanel-${index}`}
      aria-labelledby={`simple-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

CustomTabPanel.propTypes = {
  children: PropTypes.node,
  index: PropTypes.number.isRequired,
  value: PropTypes.number.isRequired,
};

function a11yProps(index) {
  return {
    id: `simple-tab-${index}`,
    "aria-controls": `simple-tabpanel-${index}`,
  };
}

const Settings = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("Profile"); // Default to "Profile"
  const [user, setCurrentUser] = useState(null);
  const [userDetails, setUserDetails] = useState(null);
  const [isEditing, setIsEditing] = useState(false); // State to toggle edit mode
  const [editedDetails, setEditedDetails] = useState({}); // State to store edited values
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [currentPasswordAuthError, setCurrentPasswordAuthError] = useState("");
  const [newPasswordFieldError, setNewPasswordFieldError] = useState("");
  const [confirmPasswordFieldError, setConfirmPasswordFieldError] = useState("");
  const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*]).+$/;
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [twoFactorMethods, setTwoFactorMethods] = useState([]); // Array of selected methods: ["email"] or []

  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [profilePictureUrl, setProfilePictureUrl] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [pending2FAMethod, setPending2FAMethod] = useState(null); // Track pending method change

  const [showCustomAlert, setShowCustomAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [alertTitle, setAlertTitle] = useState("");
  const [alertImage, setAlertImage] = useState("");
  const [alertButton, setAlertButton] = useState("");
  const [alertButtonType, setAlertButtonType] = useState("false");
  const [alertLink, setAlertLink] = useState("");
  const [showReauthModal, setShowReauthModal] = useState(false);
  const [reauthPassword, setReauthPassword] = useState("");
  const [reauthPromptMessage, setReauthPromptMessage] = useState(
    "Enter your current password to proceed."
  );
  const reauthPromiseRef = useRef(null);
  const [showEmailChangeModal, setShowEmailChangeModal] = useState(false);
  const [newEmailInput, setNewEmailInput] = useState("");
  const [emailChangePassword, setEmailChangePassword] = useState("");
  const [emailValidationErrors, setEmailValidationErrors] = useState({
    email: "",
    password: "",
  });
  const [resendCooldown, setResendCooldown] = useState(0);
  const countdownIntervalRef = useRef(null);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isPasswordSaving, setIsPasswordSaving] = useState(false);
  const [is2FASaving, setIs2FASaving] = useState(false);
  const [isOKButtonLoading, setIsOKButtonLoading] = useState(false);
  const [isProfileSaving, setIsProfileSaving] = useState(false);
  const [isProfileCanceling, setIsProfileCanceling] = useState(false);
  const [isProfileEditing, setIsProfileEditing] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({
    firstName: "",
    middleName: "",
    lastName: "",
    contactNumber: "",
  });

  // Original 2FA settings for comparison
  const [originalTwoFactorEnabled, setOriginalTwoFactorEnabled] =
    useState(false);
  const [originalTwoFactorMethods, setOriginalTwoFactorMethods] = useState([]);

  // Success/Error modals
  const [successModal, setSuccessModal] = useState({
    isOpen: false,
    message: "",
    title: "",
    verificationMethod: "",
  });
  const [errorModal, setErrorModal] = useState({ isOpen: false, message: "" });

  // Function to check if email is verified
  const isEmailVerified = () => {
    if (!userDetails?.email) return false;
    return userDetails.emailVerified === "Yes" || userDetails.emailVerified === "MobileOnly";
  };

  // Function to check if 2FA settings have changed
  const has2FAChanges = () => {
    // Check if enabled status changed
    if (twoFactorEnabled !== originalTwoFactorEnabled) {
      return true;
    }

    // Check if methods changed (only if 2FA is enabled)
    if (twoFactorEnabled && originalTwoFactorEnabled) {
      const currentMethods = [...twoFactorMethods].sort();
      const originalMethods = [...originalTwoFactorMethods].sort();

      if (currentMethods.length !== originalMethods.length) {
        return true;
      }

      for (let i = 0; i < currentMethods.length; i++) {
        if (currentMethods[i] !== originalMethods[i]) {
          return true;
        }
      }
    }

    return false;
  };

  // For delete confirmation modal
  const [deleteModalConfig, setDeleteModalConfig] = useState({
    isOpen: false,
  });

  const [value, setValue] = React.useState(0);

  const handleChange = (event, newValue) => {
    setValue(newValue);
  };

  // Fetch user details from the database
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user); // <-- store the whole user object

        // Email change logic is now handled globally in useAuth hook

        fetchUserDetails(user.uid); // Fetch user details from the database
      } else {
        setCurrentUser(null);
        setUserDetails(null);
      }
    });

    return () => unsubscribe();
  }, []);

  // Set up real-time listener for user document changes (especially email verification status)
  useEffect(() => {
    if (!user?.uid) return;

    const userRef = doc(db, "users", user.uid);
    const currentUser = user; // Capture user reference
    
    // Set up real-time listener for user document
    const unsubscribeSnapshot = onSnapshot(
      userRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const userData = snapshot.data();
          
          // Update user details when document changes
          setUserDetails(userData);
          setProfilePictureUrl(userData.profilePictureUrl || null);

          // Load 2FA settings if they exist - ONLY update current state, NOT original
          // Original values should only be set on initial load and after successful save
          if (userData.twoFactorEnabled !== undefined) {
            setTwoFactorEnabled(userData.twoFactorEnabled);
            // DON'T update originalTwoFactorEnabled - it's only set on load/save
          } else {
            setTwoFactorEnabled(false);
            // DON'T update originalTwoFactorEnabled
          }

          if (userData.twoFactorMethod) {
            if (userData.twoFactorMethod.includes(",")) {
              const methods = userData.twoFactorMethod
                .split(",")
                .filter((m) => m.trim());
              setTwoFactorMethods(methods);
              // DON'T update originalTwoFactorMethods
            } else {
              setTwoFactorMethods([userData.twoFactorMethod]);
              // DON'T update originalTwoFactorMethods
            }
          } else {
            // If 2FA is enabled but no method set, automatically set email if verified
            if (userData.twoFactorEnabled && (userData.emailVerified === "Yes" || userData.emailVerified === "MobileOnly")) {
              setTwoFactorMethods(["email"]);
              // DON'T update originalTwoFactorMethods
            } else {
              setTwoFactorMethods([]);
              // DON'T update originalTwoFactorMethods
            }
          }

          // Reload Firebase Auth user to sync email verification status
          if (currentUser) {
            currentUser.reload().catch(console.error);
          }
        }
      },
      (error) => {
        console.error("Error listening to user document:", error);
      }
    );

    return () => unsubscribeSnapshot();
  }, [user?.uid]);

  // Set up BroadcastChannel listener for email verification events
  useEffect(() => {
    const broadcastChannel = typeof BroadcastChannel !== 'undefined' 
      ? new BroadcastChannel('email_verification') 
      : null;

    if (broadcastChannel && user?.uid) {
      const currentUserId = user.uid;
      const currentUser = user;
      
      const handleMessage = async (event) => {
        if (event.data.type === 'email_verified' && currentUserId) {
          // Refresh user details when email is verified in another tab
          await fetchUserDetails(currentUserId);
          
          // Reload Firebase Auth user
          if (currentUser) {
            await currentUser.reload();
          }
        }
      };

      broadcastChannel.addEventListener('message', handleMessage);

      return () => {
        broadcastChannel.removeEventListener('message', handleMessage);
        broadcastChannel.close();
      };
    }
  }, [user?.uid]);

  const fetchUserDetails = async (uid) => {
    const userRef = doc(db, "users", uid);
    try {
      const snapshot = await getDoc(userRef);
      if (snapshot.exists()) {
        const userData = snapshot.data();
        setUserDetails(userData);
        setProfilePictureUrl(userData.profilePictureUrl || null);

        // Load 2FA settings if they exist - ensure proper state sync

        if (userData.twoFactorEnabled !== undefined) {
          setTwoFactorEnabled(userData.twoFactorEnabled);
          setOriginalTwoFactorEnabled(userData.twoFactorEnabled); // Store original value
        } else {
          setTwoFactorEnabled(false); // Default to false if not set
          setOriginalTwoFactorEnabled(false); // Store original value
        }

        if (userData.twoFactorMethod) {
          // Handle both single method and comma-separated multiple methods
          if (userData.twoFactorMethod.includes(",")) {
            const methods = userData.twoFactorMethod
              .split(",")
              .filter((m) => m.trim());
            setTwoFactorMethods(methods);
            setOriginalTwoFactorMethods([...methods]); // Store original value
          } else {
            setTwoFactorMethods([userData.twoFactorMethod]);
            setOriginalTwoFactorMethods([userData.twoFactorMethod]); // Store original value
          }
        } else {
          setTwoFactorMethods([]); // No methods selected by default
          setOriginalTwoFactorMethods([]); // Store original value
        }
      } else {
        console.error("User details not found.");
      }
    } catch (error) {
      console.error("Error fetching user details:", error.message);
    }
  };

  // Handle logout
  const handleLogout = () => {
    signOut(auth).then(() => {
      navigate("/", { replace: true });
    });
  };

  // Handle input changes
  const handleInputChange = (field, payload) => {
    let value = payload;
    if (payload && payload.target && typeof payload.target.value !== "undefined") {
      value = payload.target.value;
    } else if (payload && typeof payload === "object" && "value" in payload) {
      value = payload.value;
    }

    // sanitize & validate by field
    if (field === "firstName" || field === "middleName" || field === "lastName") {
      // allow letters, spaces, hyphen and apostrophe
      const sanitized = String(value).replace(/[^a-zA-Z\s'-]/g, "");
      setEditedDetails((prev) => ({ ...prev, [field]: sanitized }));
      setFieldErrors((prev) => ({
        ...prev,
        [field]:
          sanitized !== String(value)
            ? "Only letters, spaces, dash and apostrophe are allowed."
            : "",
      }));
      return;
    }

    if (field === "contactNumber") {
      // digits only
      const raw = String(value);
      const digitsOnly = raw.replace(/\D/g, "");
      const limited = digitsOnly.slice(0, 11);
      setEditedDetails((prev) => ({ ...prev, [field]: limited }));
      
      // Validate: empty is okay (optional), or must be exactly 11 digits
      let error = "";
      if (limited.length > 0 && limited.length !== 11) {
        error = "Mobile number must be exactly 11 digits.";
      } else if (limited.length > 0 && !limited.startsWith('09')) {
        error = "Mobile numbers must start with '09'.";
      }
      
      setFieldErrors((prev) => ({
        ...prev,
        contactNumber: error,
      }));
      return;
    }

    // default behavior for other fields
    setEditedDetails((prev) => ({ ...prev, [field]: value }));
  };


  // Handle email change modal submission
  const handleEmailChangeSubmit = async () => {
    // Clear previous validation errors
    setEmailValidationErrors({ email: "", password: "" });

    let hasErrors = false;
    const newErrors = { email: "", password: "" };

    // Custom email format validation
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    // Validate new email
    if (!newEmailInput || newEmailInput.trim() === "") {
      newErrors.email = userDetails?.email ? "Please enter the new email address" : "Please enter an email address";
      hasErrors = true;
    } else if (!emailRegex.test(newEmailInput.trim())) {
      newErrors.email =
        "Please enter a valid email address format (e.g., user@example.com)";
      hasErrors = true;
    } else if (userDetails?.email && newEmailInput.trim() === userDetails?.email) {
      // Only check if same email when user already has an email (changing, not adding)
      newErrors.email = "Please enter a different email address";
      hasErrors = true;
    }

    // Validate password
    if (!emailChangePassword || emailChangePassword.trim() === "") {
      newErrors.password = "Please enter your password";
      hasErrors = true;
    }

    // If there are validation errors, show them and return
    if (hasErrors) {
      setEmailValidationErrors(newErrors);
      return;
    }

    const newEmail = newEmailInput.trim();
    
    // Check if email already exists in system
    try {
      const emailQuery = query(
        collection(db, "users"),
        where("email", "==", newEmail)
      );
      const emailSnapshot = await getDocs(emailQuery);
      
      // Also check pending email changes
      const pendingEmailQuery = query(
        collection(db, "users"),
        where("pendingEmailChange", "==", newEmail)
      );
      const pendingSnapshot = await getDocs(pendingEmailQuery);
      
      // Check if any user (except current user) has this email
      const existingEmailDoc = emailSnapshot.docs.find(doc => doc.id !== user.uid);
      const existingPendingDoc = pendingSnapshot.docs.find(doc => doc.id !== user.uid);
      
      if (existingEmailDoc || existingPendingDoc) {
        setEmailValidationErrors({
          email: "This email address is already in use by another account",
          password: ""
        });
        return;
      }
    } catch (checkError) {
      console.error("Error checking email availability:", checkError);
      // Continue with email change if check fails (don't block user)
    }

    try {
      const credential = EmailAuthProvider.credential(
        user.email,
        emailChangePassword
      );
      await reauthenticateWithCredential(user, credential);
      
      // Always use verifyBeforeUpdateEmail for email changes
      // Firebase requires verification before updating email regardless of current email status
      const actionCodeSettings = {
        url: `${window.location.origin}/verify-email`,
        handleCodeInApp: true,
      };

      await verifyBeforeUpdateEmail(user, newEmail, actionCodeSettings);

      // Store pending email in Firestore (will be synced after verification)
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        pendingEmailChange: newEmail,
        emailChangeStatus: "pending",
        emailChangeTimestamp: Date.now(),
      });

      // Update local state
      setUserDetails((prev) => ({
        ...prev,
        pendingEmailChange: newEmail,
        emailChangeStatus: "pending",
        emailChangeTimestamp: Date.now(),
      }));

      // Set initial cooldown of 60 seconds after sending verification email
      setResendCooldown(60);

      // Start cooldown timer
      const timer = setInterval(() => {
        setResendCooldown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      countdownIntervalRef.current = timer;

      // Check if user is adding email for first time or changing it
      const isAddingEmail = !userDetails?.email || userDetails?.email === "";
      
      setSuccessModal({
        isOpen: true,
        title: isAddingEmail ? "Email Verification Sent" : "Email Change Verification Sent",
        message: isAddingEmail
          ? `A verification email has been sent to ${newEmail}. Please check your inbox and click the verification link to add your email.`
          : `A verification email has been sent to ${newEmail}. Please check your inbox and click the verification link to change your email.`,
      });

      // Clear form fields and close modal
      setNewEmailInput("");
      setEmailChangePassword("");
      setShowEmailChangeModal(false);
    } catch (error) {
      console.error("Email change error:", error);
      const code = error?.code || "";
      const msg = error?.message || "";

      // Handle specific errors with inline validation
      if (
        code === "auth/wrong-password" ||
        code === "auth/invalid-credential" ||
        /wrong-password|invalid-credential/i.test(msg)
      ) {
        setEmailValidationErrors({
          email: "",
          password: "Current Password is Incorrect",
        });
      } else if (code === "auth/email-already-in-use") {
        setEmailValidationErrors({
          email: "That email address is already in use",
          password: "",
        });
      } else if (
        code === "auth/invalid-email" ||
        code === "auth/invalid-new-email"
      ) {
        setEmailValidationErrors({
          email:
            "Please enter a valid email address format (e.g., user@example.com)",
          password: "",
        });
      } else if (code === "auth/operation-not-allowed") {
        setEmailValidationErrors({
          email:
            "Email change is currently disabled. Please contact your administrator to enable Email/Password sign-in in the Firebase Console (Authentication → Sign-in method)",
          password: "",
        });
      } else {
        setEmailValidationErrors({
          email: "Failed to change email. " + msg,
          password: "",
        });
      }
    }
  };

  // Handle closing email change modal and clearing form
  const handleEmailChangeModalClose = () => {
    setShowEmailChangeModal(false);
    setNewEmailInput("");
    setEmailChangePassword("");
    setEmailValidationErrors({ email: "", password: "" });
  };

  // Function to resend email verification
  const handleResendEmailChangeVerification = async () => {
    if (!user) return;

    // Check cooldown - show message if cooldown is active
    if (resendCooldown > 0) {
      // Don't show error modal, just return silently (button is already disabled)
      return;
    }

    // Set cooldown to 60 seconds (always 60s to match signup behavior)
    setResendCooldown(60);
    
    // Start countdown timer immediately
    const countdownInterval = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownInterval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    countdownIntervalRef.current = countdownInterval;

    try {
      // Check if user has pending email change or unverified current email
      if (userDetails?.pendingEmailChange) {
        // Check if Firebase Auth email matches the pending email
        // If it does, the email is already updated in Firebase Auth, so use sendEmailVerification
        // If it doesn't, use verifyBeforeUpdateEmail to verify before updating
        const authEmail = user.email;
        const pendingEmail = userDetails.pendingEmailChange;
        
        if (authEmail === pendingEmail) {
          // Email is already updated in Firebase Auth, just needs verification
          await sendEmailVerification(user);
        } else {
          // Email needs to be updated in Firebase Auth first, then verified
          const actionCodeSettings = {
            url: `${window.location.origin}/verify-email`,
            handleCodeInApp: true,
          };
          await verifyBeforeUpdateEmail(user, pendingEmail, actionCodeSettings);
        }
      } else if (userDetails?.email && userDetails.emailVerified !== "Yes" && userDetails.emailVerified !== "MobileOnly") {
        // Resend verification for current unverified email
        await sendEmailVerification(user);
      } else {
        // If no email but Firebase Auth has an email, try to verify it
        if (user.email && user.emailVerified === false) {
          await sendEmailVerification(user);
        } else {
          // Clear cooldown if no email to verify
          clearInterval(countdownIntervalRef.current);
          setResendCooldown(0);
          return; // No email to verify
        }
      }

      // Email sent successfully - cooldown already set to 60s
      const emailToDisplay = userDetails?.pendingEmailChange || userDetails?.email || user.email;
      setSuccessModal({
        isOpen: true,
        title: "Verification Email Resent",
        message: `Verification email resent to ${emailToDisplay}. Please check your inbox and click the verification link.`,
      });
    } catch (error) {
      console.error("Error resending verification email:", error);
      
      // Handle Firebase rate limiting errors - still use 60s cooldown
      if (error.code === "auth/too-many-requests") {
        // Keep the 60s cooldown that's already running
        // Don't show error modal - the cooldown will be visible in the UI
        return;
      }
      
      // Clear cooldown for other errors
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
      }
      setResendCooldown(0);
      
      // For other errors, show error modal
      setErrorModal({
        isOpen: true,
        message: "Failed to resend verification email. Please try again.",
      });
    }
  };

  // Function to resend email verification for current email
  const handleResendVerification = async () => {
    if (!user) return;

    try {
      await sendEmailVerification(user);
      setSuccessModal({
        isOpen: true,
        title: "Verification Email Sent",
        message: `Verification email sent to ${user.email}. Please check your inbox and click the verification link.`,
      });
    } catch (error) {
      console.error("Error resending verification email:", error);
      setErrorModal({
        isOpen: true,
        message: "Failed to resend verification email. Please try again.",
      });
    }
  };

  // Handle save changes
  const handleSave = async () => {
     if (!user) return;
    
    const hasErrors = Object.values(fieldErrors).some((v) => v && v.length);
    if (hasErrors) {
      // Don't show modal error - field-specific errors are already displayed inline
      // Just prevent saving and let the user see the field errors
      return;
    }

    setIsProfileSaving(true);
    
    // Add a small delay to show loading state
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const userRef = doc(db, "users", user.uid);

    // Merge edited details with existing user details
    const updatedDetails = {
      ...userDetails, // Existing user data
      ...editedDetails, // Only the fields that were edited
    };

    // Only remove email from updated details if it was actually edited
    // This prevents email from disappearing when no changes are made
    if (editedDetails.email !== undefined) {
      delete updatedDetails.email;
    }

    try {
      // Handle mobile number changes (including removal - empty string)
      const hasContactNumberChanged = editedDetails.contactNumber !== undefined && 
                                     editedDetails.contactNumber !== (userDetails.contactNumber || "");
      
      if (hasContactNumberChanged) {
        const newContactNumber = editedDetails.contactNumber || ""; // Handle empty string
        
        // If user is removing mobile (setting to empty), just update both fields
        if (newContactNumber === "") {
          updatedDetails.contactNumber = "";
          updatedDetails.mobile = ""; // Also clear mobile field
        } else {
          // User is adding/changing mobile number
          // Check if mobile number already exists in system
          const mobileQuery = query(
            collection(db, "users"),
            where("mobile", "==", newContactNumber)
          );
          const mobileSnapshot = await getDocs(mobileQuery);
          
          // Check if any user (except current user) has this mobile number
          const existingMobileDoc = mobileSnapshot.docs.find(doc => doc.id !== user.uid);
          
          if (existingMobileDoc) {
            setIsProfileSaving(false);
            setFieldErrors((prev) => ({
              ...prev,
              contactNumber: "This mobile number is already in use by another account"
            }));
            return;
          }
          
          // Require password reauthentication for changing mobile number
          const pwdPhone = await promptForCurrentPassword(
            "Please enter your current password to change your mobile number."
          );
          if (!pwdPhone) {
            setIsProfileSaving(false);
            return;
          }
          const credentialPhone = EmailAuthProvider.credential(
            user.email,
            pwdPhone
          );
          await reauthenticateWithCredential(user, credentialPhone);
          setCurrentPassword("");
          
          // Ensure both contactNumber AND mobile fields are updated
          updatedDetails.contactNumber = newContactNumber;
          updatedDetails.mobile = newContactNumber;
        }
      }

      // Write merged details to Firestore
      await updateDoc(userRef, updatedDetails);

      setUserDetails(updatedDetails); // Update local state with the new data
      setIsEditing(false); // Exit edit mode
      setShowSuccessMessage(true); // Show success message
      // Hide success message after 3 seconds
      setTimeout(() => {
        setShowSuccessMessage(false);
      }, 3000);
    } catch (error) {
      console.error("Save profile error:", error);
      const code = error?.code || "";
      const msg = error?.message || "";

      if (
        code === "auth/wrong-password" ||
        code === "auth/invalid-credential" ||
        /wrong-password|invalid-credential/i.test(msg)
      ) {
        setErrorModal({
          isOpen: true,
          message: "Current Password is Incorrect",
        });
      } else {
        setErrorModal({
          isOpen: true,
          message: "Failed to save profile. " + msg,
        });
      }
    } finally {
      setIsProfileSaving(false);
    }
  };

  // Handle profile picture upload
  const handleImageUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setUploadError("Please select an image file.");
      return;
    }

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Image size must be less than 5MB.");
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    try {
      // Delete old profile picture if it exists
      if (
        profilePictureUrl &&
        profilePictureUrl !== "https://via.placeholder.com/50"
      ) {
        try {
          const oldImageRef = ref(storage, profilePictureUrl);
          await deleteObject(oldImageRef);
        } catch (error) {
          // Old image not found or already deleted
        }
      }

      // Upload new image
      const timestamp = Date.now();
      const fileName = `profile_${user.uid}_${timestamp}.jpg`;
      const imageRef = ref(storage, `profile-pictures/${user.uid}/${fileName}`);

      const snapshot = await uploadBytes(imageRef, file);
      const downloadURL = await getDownloadURL(snapshot.ref);

      // Update user profile in Firestore
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        profilePictureUrl: downloadURL,
      });

      // Update local state
      setProfilePictureUrl(downloadURL);
      setUserDetails((prev) => ({ ...prev, profilePictureUrl: downloadURL }));

      setUploadError(null);

      // Reset the file input to allow re-uploading the same file
      event.target.value = "";
    } catch (error) {
      console.error("Error uploading image:", error);
      setUploadError("Failed to upload image. Please try again.");
      // Reset the file input on error as well
      event.target.value = "";
    } finally {
      setIsUploading(false);
    }
  };

  // Handle drag and drop
  const handleDragOver = (e) => {
    e.preventDefault();
  };

  // Inline validation messages (regex) for the password fields
  const currentPasswordError =
    currentPassword && !/^.{8,}$/.test(currentPassword)
      ? "Current password must be at least 8 characters."
      : "";

  // New password validation includes policy + must differ from current password
  const newPasswordError = (() => {
    if (!newPassword) return "";
    if (newPassword.length < 8)
      return "New password must be at least 8 characters.";
    if (!passwordPattern.test(newPassword))
      return "Include uppercase, lowercase, a number and a special character.";
    if (currentPassword && newPassword === currentPassword)
      return "New password must be different from current password.";
    return "";
  })();

  const confirmPasswordError =
    confirmPassword && newPassword !== confirmPassword
      ? "Passwords do not match."
      : "";

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) {
      const fakeEvent = { target: { files: [file] } };
      handleImageUpload(fakeEvent);
    }
  };

  // Handle image deletion
  const handleImageDelete = async () => {
    if (
      !profilePictureUrl ||
      profilePictureUrl === "https://via.placeholder.com/50"
    )
      return;

    setDeleteModalConfig({ isOpen: true });
  };

  // Confirm image deletion
  const handleConfirmDelete = async () => {
    try {
      // Delete from storage
      const imageRef = ref(storage, profilePictureUrl);
      await deleteObject(imageRef);

      // Update user profile in Firestore
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        profilePictureUrl: null,
      });

      // Update local state
      setProfilePictureUrl(null);
      setUserDetails((prev) => ({ ...prev, profilePictureUrl: null }));

      // Reset the file input to allow re-uploading after deletion
      const fileInput = document.getElementById("profile-image-upload");
      if (fileInput) {
        fileInput.value = "";
      }

      // Close modal
      setDeleteModalConfig({ isOpen: false });
    } catch (error) {
      console.error("Error deleting image:", error);
      setUploadError("Failed to delete image. Please try again.");
      setDeleteModalConfig({ isOpen: false });
    }
  };

  // Close delete confirmation modal
  const closeDeleteModal = () => {
    setDeleteModalConfig({ isOpen: false });
  };

  const boxStylesContent = {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    // height: "100vh",
    backgroundColor: "#FDF9F3",
    // width: "100%"
  };

  const styleTabsContainer = {
    justifyContent: "start",
    alignItems: "center",
    padding: "0 0 20px 0",
    margin: "0 30px",
    width: "calc(100% - 60px)",
    borderBottom: "1px solid rgba(89, 84, 74, .2)",
  };

  const typographyStylesH2 = {
    color: "#C5A572",
  };

   const styleTextSelect = {
    color: "#2C251E",
    fontWeight: "100",
    fontSize: "14px",
    padding: "5px 0",
  };

  // Call this to prompt the user for their current password. Resolves to the password (string) or null if cancelled.
  const promptForCurrentPassword = (
    message = "Enter your current password to proceed."
  ) =>
    new Promise((resolve) => {
      reauthPromiseRef.current = resolve;
      setReauthPassword("");
      setReauthPromptMessage(message);
      setShowReauthModal(true);
    });

  const handleReauthSubmit = (e) => {
    e && e.preventDefault && e.preventDefault();
    if (!reauthPassword) {
      setErrorModal({
        isOpen: true,
        message: "Please enter your current password.",
      });
      return;
    }
    setShowReauthModal(false);
    reauthPromiseRef.current && reauthPromiseRef.current(reauthPassword);
    reauthPromiseRef.current = null;
  };

  const handleReauthCancel = () => {
    setShowReauthModal(false);
    reauthPromiseRef.current && reauthPromiseRef.current(null);
    reauthPromiseRef.current = null;
  };

  // UseEffects
  useEffect(() => {
    // const details = fetchUserDetails(setUserDetails);
    const redirect = redirectIfNotLoggedIn(setShowCustomAlert, navigate);

    // Force refresh user data when component mounts to sync any auth changes
    if (user) {
      fetchUserDetails(user.uid);
    }

    // const notify = notifyFirstUser();
    return () => {
      // details && details();
      redirect && redirect();
      // notify && notify();
    };
  }, [user]);

  // Cleanup countdown interval on unmount
  useEffect(() => {
    return () => {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
      }
    };
  }, []);

  // Periodic check for expired email changes (every 5 minutes)
  useEffect(() => {
    if (
      !userDetails?.emailChangeStatus ||
      userDetails.emailChangeStatus !== "pending"
    ) {
      return;
    }

    const checkExpiration = async () => {
      if (userDetails.emailChangeTimestamp) {
        const now = Date.now();
        const twoDays = 2 * 24 * 60 * 60 * 1000; // 2 days in milliseconds

        if (now - userDetails.emailChangeTimestamp > twoDays) {
          // Update local state to reflect expiration
          setUserDetails((prev) => ({
            ...prev,
            emailChangeStatus: "expired",
            pendingEmailChange: null,
            emailChangeTimestamp: null,
            emailChangeCancellationToken: null,
          }));
        }
      }
    };

    // Check immediately
    checkExpiration();

    // Set up periodic check every 5 minutes
    const interval = setInterval(checkExpiration, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [userDetails?.emailChangeStatus, userDetails?.emailChangeTimestamp]);

  return (
    <div>
      {/* All Content */}
      <Box sx={boxStylesContent}>
        {/*Grids */}
        <Grid
          container
          // rowSpacing={2}
          // columnSpacing={2}
          sx={{
            width: "100%",
            // height: "100vh",
            // backgroundColor: "blue",
            "& .MuiGrid-item": {
              display: "flex",
              justifyContent: "center",
              // backgroundColor: "blue",
            },
          }}
        >
          {/* Main Content */}
          <Grid
            size={{
              xs: 12,
              sm: 12,
              md: 12,
              lg: 12,
              xl: 12,
            }}
            item
            sx={{
              display: "flex",
              flexDirection: "column",
              // boxShadow: "-1px 5px 10px rgba(0,0,0,0.25)",
              height: "calc(100vh - 105px)", // 👈 fills height below the header (adjust 80px if header height changes)
              overflow: "auto",
              mt: "0px",
            }}
          >
            {/* Main Content */}
            <Box
              sx={{
                width: "100%",
                backgroundColor: "#FDF9F3",
                height: "100%",
              }}
            >
              <Stack direction="column" spacing={2}>
                <Box sx={{ width: "100%" }}>
                  <Box sx={{ borderColor: "rgba(89, 84, 74, 0.2)" }}>
                    <Tabs
                      value={value}
                      onChange={handleChange}
                      aria-label="tabs"
                      TabIndicatorProps={{ style: { display: "none" } }}
                      sx={styleTabsContainer}
                    >
                      {[0, 1].map((idx) => (
                        <Tab
                          key={idx}
                          label={`${["Profile", "Security"][idx]}`}
                          {...a11yProps(idx)}
                          disabled={isEditing}
                          sx={{
                            backgroundColor:
                              value === idx
                                ? "rgba(89, 84, 74, 0.2)"
                                : "transparent",
                            color: "#59544A",
                            borderRadius: "10px",
                            padding: "10px 15px",
                            textTransform: "none",
                            fontWeight: value === idx ? 600 : 300,
                            ml: "20px",
                            transition: "all 0.3s",
                            ":hover": {
                              backgroundColor: "rgba(89, 84, 74, 0.6)",
                              color: "#FDF9F3",
                              // fontWeight: 600,
                            },
                            "&.Mui-selected": {
                              color: "#2C251E", // <-- force selected text to black
                            },
                          }}
                        />
                      ))}
                    </Tabs>
                  </Box>
                  <CustomTabPanel value={value} index={0}>
                    <Box
                      sx={{
                        padding: "20px 30px",
                        // target interactive elements explicitly so we don't accidentally block the edit button
                        '&.readonly-mode input, &.readonly-mode textarea, &.readonly-mode select, &.readonly-mode button, &.readonly-mode a, &.readonly-mode .MuiSwitch-root, &.readonly-mode .MuiCheckbox-root, &.readonly-mode .MuiRadio-root, &.readonly-mode .MuiSelect-root, &.readonly-mode .MuiOutlinedInput-root, &.readonly-mode .MuiButtonBase-root': {
                          pointerEvents: 'none',
                          userSelect: 'none',
                        },
                        // allow clicks for elements explicitly marked with .allow-click (and their children)
                        '&.readonly-mode .allow-click, &.readonly-mode .allow-click *': {
                          pointerEvents: 'auto !important',
                          userSelect: 'auto',
                        },
                     }}
                      className={!isEditing ? 'readonly-mode' : ''}
                    >
                      <Stack direction="row" spacing={3}>
                        {/* Profile Picture */}
                        <Box
                          sx={{
                            backgroundColor: "#FEFEFE",
                            boxShadow: "0 2px 5px rgba(0, 0, 0, 0.2)",
                            width: "400px",
                            borderRadius: 3,
                            padding: "30px",
                            textAlign: "center",
                          }}
                        >
                          <Box>
                            <Box
                              sx={{
                                position: "relative",
                                display: "inline-block",
                                marginBottom: "15px",
                              }}
                            >
                              {/* Profile Image */}
                              <Box
                                onDragOver={handleDragOver}
                                onDrop={handleDrop}
                                onClick={() =>
                                  document
                                    .getElementById("profile-image-upload")
                                    .click()
                                }
                                sx={{
                                  borderRadius: "50%",
                                  border: "4px solid #59544A",
                                  boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
                                  overflow: "hidden",
                                  position: "relative",
                                  cursor: "pointer",
                                  height: "200px",
                                  width: "200px",
                                  background: "#000000",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  transition: "all 0.3s ease",
                                }}
                                onMouseEnter={(e) => {
                                  e.target.style.transform = "scale(1.02)";
                                }}
                                onMouseLeave={(e) => {
                                  e.target.style.transform = "scale(1)";
                                }}
                              >
                                {profilePictureUrl ? (
                                  <Box>
                                    <Avatar
                                      alt="Profile"
                                      sx={{
                                        width: "200px",
                                        height: "200px",
                                        border: "3px solid #59544A",
                                      }}
                                      src={
                                        userDetails?.profilePictureUrl
                                          ? userDetails.profilePictureUrl
                                          : user
                                      }
                                    />

                                    <label
                                      // htmlFor="profile-image-upload"
                                      style={{
                                        position: "absolute",
                                        bottom: "0",
                                        right: "0",
                                        background: "#2E2D2D",
                                        color: "white",
                                        border: "none",
                                        // borderRadius: "50px",
                                        width: "100%",
                                        height: "25%",
                                        cursor: isUploading
                                          ? "not-allowed"
                                          : "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        fontSize: "18px",
                                        boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
                                        transition: "all 0.2s ease",
                                        opacity: isUploading ? 0.6 : 1,
                                      }}
                                      title="Upload new profile picture"
                                    >
                                      <Icon src={camera} size="small" />
                                    </label>
                                  </Box>
                                ) : (
                                  <Box
                                    sx={{
                                      backgroundColor: isEditing
                                        ? "rgba(44, 37, 30, .7)"
                                        : "#2C251E",
                                      // borderRadius: "10px",
                                      width: "100%",
                                      height: "100%",
                                      padding: "30px",
                                      alignContent: "center",
                                      textAlign: "center",
                                    }}
                                  >
                                    <Icon src={profile} size="user-image" />

                                    <label
                                      // htmlFor="profile-image-upload"
                                      style={{
                                        position: "absolute",
                                        bottom: "0",
                                        right: "0",
                                        background: "#2E2D2D",
                                        color: "white",
                                        border: "none",
                                        // borderRadius: "50px",
                                        width: "100%",
                                        height: "25%",
                                        cursor: isUploading
                                          ? "not-allowed"
                                          : "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        fontSize: "18px",
                                        boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
                                        transition: "all 0.2s ease",
                                        opacity: isUploading ? 0.6 : 1,
                                      }}
                                      title="Upload new profile picture"
                                    >
                                      <Icon src={camera} size="small" />
                                    </label>
                                  </Box>
                                )}

                                {/* Upload Overlay */}
                                <div
                                  style={{
                                    position: "absolute",
                                    top: 0,
                                    left: 0,
                                    right: 0,
                                    bottom: 0,
                                    background: "rgba(0,0,0,0.7)",
                                    borderRadius: "50%",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    opacity: 0,
                                    transition: "opacity 0.3s ease",
                                    cursor: "pointer",
                                  }}
                                  onMouseEnter={(e) =>
                                    (e.target.style.opacity = 1)
                                  }
                                  onMouseLeave={(e) =>
                                    (e.target.style.opacity = 0)
                                  }
                                >
                                  <span
                                    style={{
                                      color: "white",
                                      fontSize: "16px",
                                      fontWeight: "bold",
                                    }}
                                  >
                                    {isUploading
                                      ? "Uploading..."
                                      : "Click to Upload"}
                                  </span>
                                </div>
                              </Box>

                              {/* Upload Button */}
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleImageUpload}
                                disabled={isUploading}
                                style={{ display: "none" }}
                                id="profile-image-upload"
                                key={`upload-${
                                  profilePictureUrl ? "has-image" : "no-image"
                                }-${Date.now()}`}
                              />

                              {/* Delete Button (always show if image exists) */}
                              {profilePictureUrl &&
                                profilePictureUrl !==
                                  "https://via.placeholder.com/50" && (
                                  <button
                                    onClick={handleImageDelete}
                                    disabled={isUploading}
                                    style={{
                                      position: "absolute",
                                      top: "10px",
                                      right: "10px",
                                      background: "#dc3545",
                                      color: "white",
                                      border: "none",
                                      borderRadius: "50%",
                                      width: "35px",
                                      height: "35px",
                                      cursor: isUploading
                                        ? "not-allowed"
                                        : "pointer",
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      fontSize: "16px",
                                      boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
                                      transition: "all 0.2s ease",
                                      opacity: isUploading ? 0.6 : 1,
                                    }}
                                    onMouseEnter={(e) => {
                                      if (!isUploading) {
                                        e.target.style.transform = "scale(1.1)";
                                      }
                                    }}
                                    onMouseLeave={(e) => {
                                      e.target.style.transform = "scale(1)";
                                    }}
                                    title="Remove profile picture"
                                  >
                                    ×
                                  </button>
                                )}
                            </Box>

                            <Text
                              variant="headerh2"
                              text={
                                userDetails
                                  ? `${userDetails.firstName} ${userDetails.middleName} ${userDetails.lastName}`
                                  : ""
                              }
                            />

                            <Text
                              variant="body1"
                              text={userDetails ? (userDetails.email || userDetails.pendingEmailChange || "") : ""}
                            />

                            {/* <Text
                              text={userDetails.email}
                              variant="h2"/> */}

                            {/* Upload Instructions */}
                            <div
                              style={{
                                textAlign: "center",
                                margin: "20px 0",
                                padding: "15px",
                                background: "#f8f9fa",
                                borderRadius: "8px",
                                border: "2px dashed #dee2e6",
                              }}
                            >
                              <div
                                style={{
                                  fontSize: "14px",
                                  color: "#666",
                                  marginBottom: "8px",
                                }}
                              >
                                <strong>Profile Picture Upload</strong>
                              </div>

                              <div
                                style={{
                                  fontSize: "12px",
                                  color: "#888",
                                  lineHeight: "1.4",
                                }}
                              >
                                • Click the camera icon or drag & drop an image
                                <br />
                                • Supported formats: JPG, PNG, GIF, or SVG
                                <br />
                                • Max size: 5MB
                                <br />• Recommended: Square image (1:1 ratio)
                              </div>
                            </div>

                            {/* Upload Error */}
                            {uploadError && (
                              <div
                                style={{
                                  textAlign: "center",
                                  color: "#dc3545",
                                  fontSize: "14px",
                                  marginBottom: "15px",
                                  padding: "10px",
                                  background: "#f8d7da",
                                  border: "1px solid #f5c6cb",
                                  borderRadius: "5px",
                                }}
                              >
                                {uploadError}
                              </div>
                            )}

                            {/* Upload Progress */}
                            {isUploading && (
                              <div
                                style={{
                                  textAlign: "center",
                                  marginBottom: "15px",
                                }}
                              >
                                <div
                                  style={{
                                    width: "200px",
                                    height: "4px",
                                    background: "#e9ecef",
                                    borderRadius: "2px",
                                    margin: "0 auto 8px auto",
                                    overflow: "hidden",
                                  }}
                                >
                                  <div
                                    style={{
                                      width: "100%",
                                      height: "100%",
                                      background: "#007BFF",
                                      animation: "pulse 1.5s infinite",
                                    }}
                                  />
                                </div>

                                <span
                                  style={{ fontSize: "12px", color: "#666" }}
                                >
                                  Uploading profile picture...
                                </span>
                              </div>
                            )}
                          </Box>
                        </Box>

                        {/* Personal Information */}
                        <Grid
                          container
                          // rowSpacing={2}
                          // columnSpacing={2}
                          sx={{
                            width: "100%",
                            // height: "100vh",
                            // backgroundColor: "blue",
                            padding: "40px",
                            backgroundColor: "#FEFEFE",
                            boxShadow: "0 2px 5px rgba(0, 0, 0, 0.2)",
                            borderRadius: 3,
                            "& .MuiGrid-item": {
                              display: "flex",
                              justifyContent: "center",
                              // backgroundColor: "blue",
                            },
                          }}
                        >
                          <Text
                            text="Personal Information"
                            variant="headerh2"
                          />

                          <Grid
                            size={{ xs: 12, sm: 12, md: 12, lg: 12, xl: 12 }}
                            item
                          >
                            {/* Personal Details */}
                            <Box
                              sx={{
                                width: "100% - 40px",
                                // backgroundColor: "#81735fff",
                                margin: "20px 0",
                              }}
                            >
                              {/* Profile Information */}
                              {userDetails ? (
                                <div>
                                  {/*Grids */}
                                  <Grid
                                    container
                                    rowSpacing={2}
                                    columnSpacing={3}
                                    sx={{
                                      width: "100%",
                                      // height: "100vh",
                                      // backgroundColor: "blue",
                                      backgroundColor: "#FEFEFE",
                                      // boxShadow: "0 2px 5px rgba(0, 0, 0, 0.2)",
                                      borderRadius: 3,
                                      "& .MuiGrid-item": {
                                        display: "flex",
                                        justifyContent: "center",
                                        // backgroundColor: "blue",
                                      },
                                    }}
                                  >
                                    {/* First Name Container*/}
                                    <Grid
                                      size={{
                                        xs: 4,
                                        sm: 4,
                                        md: 4,
                                        lg: 4,
                                        xl: 4,
                                      }}
                                      item
                                    >
                                      {/* First Name */}
                                      <TextFieldComp
                                        id="firstName"
                                        label="First Name"
                                        type="text"
                                        value={
                                          isEditing
                                            ? editedDetails.firstName ??
                                              userDetails.firstName ??
                                              ""
                                            : userDetails.firstName ?? ""
                                        }
                                        color="primary"
                                        onChange={(e) =>
                                          handleInputChange(
                                            "firstName",
                                            e.target ? e.target.value : e
                                          )
                                        }
                                        state={!isEditing}
                                        special={true}
                                      ></TextFieldComp>            
                                   {fieldErrors.firstName && (
                                     <div style={{ color: "#dc3545", fontSize: 12, marginTop: 6 }}>
                                       {fieldErrors.firstName}
                                     </div>
                                   )}
                                    </Grid>

                                    {/* Middle Name Container*/}
                                    <Grid
                                      size={{
                                        xs: 4,
                                        sm: 4,
                                        md: 4,
                                        lg: 4,
                                        xl: 4,
                                      }}
                                      item
                                    >
                                      {/* Middle Name */}
                                      <TextFieldComp
                                        id="middleName"
                                        label="Middle Name"
                                        type="text"
                                        value={
                                          isEditing
                                            ? editedDetails.middleName ??
                                              userDetails.middleName ??
                                              ""
                                            : userDetails.middleName ?? ""
                                        }
                                        color="primary"
                                        onChange={(e) =>
                                          handleInputChange(
                                            "middleName",
                                            e.target ? e.target.value : e
                                          )
                                        }
                                        state={!isEditing}
                                        special={true}
                                      ></TextFieldComp>
                                      {fieldErrors.middleName && (
                                    <div style={{ color: "#dc3545", fontSize: 12, marginTop: 6 }}>
                                       {fieldErrors.middleName}
                                     </div>
                                   )}
                                    </Grid>

                                    {/* Last Name Container */}
                                    <Grid
                                      size={{
                                        xs: 4,
                                        sm: 4,
                                        md: 4,
                                        lg: 4,
                                        xl: 4,
                                      }}
                                      item
                                    >
                                      {/* Last Name */}
                                      <TextFieldComp
                                        id="lastName"
                                        label="Last Name"
                                        type="text"
                                        value={
                                          isEditing
                                            ? editedDetails.lastName ??
                                              userDetails.lastName ??
                                              ""
                                            : userDetails.lastName ?? ""
                                        }
                                        color="primary"
                                        onChange={(e) =>
                                          handleInputChange(
                                            "lastName",
                                            e.target ? e.target.value : e
                                          )
                                        }
                                        state={!isEditing}
                                        special={true}
                                      ></TextFieldComp>
                                      {fieldErrors.lastName && (
                                     <div style={{ color: "#dc3545", fontSize: 12, marginTop: 6 }}>
                                       {fieldErrors.lastName}
                                     </div>
                                   )}
                                    </Grid>

                                    {/* Email Address Container */}
                                    <Grid
                                      size={{
                                        xs: 8,
                                        sm: 8,
                                        md: 8,
                                        lg: 8,
                                        xl: 8,
                                      }}
                                      item
                                    >
                                      {/* Email Address with independent change functionality */}
                                      <div
                                        style={{
                                          display: "flex",
                                          alignItems: "center",
                                          width: "100%",
                                          position: "relative",
                                        }}
                                      >
                                        <TextFieldComp
                                          id="profile-email-input"
                                          label="Email Address"
                                          type="email"
                                          value={userDetails?.email || ""}
                                          color="primary"
                                          onChange={(e) =>
                                            handleInputChange(
                                              "email",
                                              e.target ? e.target.value : e
                                            )
                                          }
                                          state={true} // Always read-only for email field
                                          special={true}
                                           grayWhenReadOnly={isEditing} // gray it when user clicked Edit
                                          nonClickable={true}               // prevent focus/click even when editing
                                          inputProps={{ readOnly: true }}
                                          // keep space for icon via parent container padding
                                        />
                                        {/* Independent email change button - always visible */}
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setNewEmailInput("");
                                            setEmailChangePassword("");
                                            setEmailValidationErrors({
                                              email: "",
                                              password: "",
                                            });
                                            setShowEmailChangeModal(true);
                                          }}
                                          title={userDetails?.email ? "Change email address" : "Add email address"}
                                          style={{
                                            position: "absolute",
                                            right: "12px",
                                            top: "50%",
                                            transform: "translateY(-50%)",
                                            background: "transparent",
                                            border: "none",
                                            cursor: "pointer",
                                            padding: "6px",
                                            borderRadius: "4px",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            transition: "all 0.2s ease",
                                            zIndex: 10,
                                          }}
                                          onMouseEnter={(e) => {
                                            e.target.style.backgroundColor =
                                              "rgba(0, 123, 255, 0.1)";
                                            e.target.style.transform =
                                              "translateY(-50%) scale(1.1)";
                                          }}
                                          onMouseLeave={(e) => {
                                            e.target.style.backgroundColor =
                                              "transparent";
                                            e.target.style.transform =
                                              "translateY(-50%) scale(1)";
                                          }}
                                        >
                                          <Icon
                                            src={require("../../../../assets/email.png")}
                                            size="small"
                                          />
                                        </button>
                                      </div>

                                      {/* Email Verification Status */}
                                      {/* Only show this if NOT showing pending email change notice */}
                                      {userDetails && userDetails.emailVerified === "No" && !userDetails.pendingEmailChange && (
                                        <div
                                          style={{
                                            marginTop: "8px",
                                            padding: "8px 12px",
                                            backgroundColor: "#fff3cd",
                                            border: "1px solid #ffeaa7",
                                            borderRadius: "4px",
                                            fontSize: "12px",
                                            color: "#856404",
                                          }}
                                        >
                                          <div
                                            style={{
                                              display: "flex",
                                              alignItems: "center",
                                              justifyContent: "space-between",
                                            }}
                                          >
                                            <span>
                                              ⚠️ Email verification required
                                            </span>
                                            <button
                                              onClick={handleResendVerification}
                                              style={{
                                                background: "transparent",
                                                border: "none",
                                                color: "#007BFF",
                                                cursor: "pointer",
                                                fontSize: "12px",
                                                textDecoration: "underline",
                                              }}
                                            >
                                              Resend verification
                                            </button>
                                          </div>
                                        </div>
                                      )}

                                      {/* Pending Email Change Status - Simple Design */}
                                      {/* Show pending email notice if pendingEmailChange exists */}
                                      {userDetails && userDetails.pendingEmailChange && (
                                          <div
                                            style={{
                                              marginTop: "12px",
                                              padding: "16px 20px",
                                              background:
                                                "linear-gradient(135deg, #e3f2fd 0%, #f3e5f5 100%)",
                                              border: "1px solid #bbdefb",
                                              borderRadius: "12px",
                                              boxShadow:
                                                "0 2px 8px rgba(0, 0, 0, 0.08)",
                                              position: "relative",
                                              overflow: "hidden",
                                            }}
                                          >
                                            {/* Decorative background pattern */}
                                            <div
                                              style={{
                                                position: "absolute",
                                                top: "-10px",
                                                right: "-10px",
                                                width: "60px",
                                                height: "60px",
                                                background:
                                                  "rgba(255, 255, 255, 0.3)",
                                                borderRadius: "50%",
                                                zIndex: 0,
                                              }}
                                            />

                                            <div
                                              style={{
                                                position: "relative",
                                                zIndex: 1,
                                              }}
                                            >
                                              {/* Header with icon and status */}
                                              <div
                                                style={{
                                                  display: "flex",
                                                  alignItems: "center",
                                                  marginBottom: "12px",
                                                  gap: "12px",
                                                }}
                                              >
                                                <div
                                                  style={{
                                                    width: "40px",
                                                    height: "40px",
                                                    background:
                                                      "linear-gradient(135deg, #2196f3, #21cbf3)",
                                                    borderRadius: "50%",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    boxShadow:
                                                      "0 2px 6px rgba(33, 150, 243, 0.3)",
                                                  }}
                                                >
                                                  <span
                                                    style={{
                                                      fontSize: "18px",
                                                      color: "white",
                                                    }}
                                                  >
                                                    📧
                                                  </span>
                                                </div>

                                                <div style={{ flex: 1 }}>
                                                  <h4
                                                    style={{
                                                      margin: 0,
                                                      fontSize: "16px",
                                                      fontWeight: "600",
                                                      color: "#1565c0",
                                                      lineHeight: "1.3",
                                                    }}
                                                  >
                                                    Email Change Pending
                                                    Verification
                                                  </h4>
                                                  <p
                                                    style={{
                                                      margin: "4px 0 0 0",
                                                      fontSize: "13px",
                                                      color: "#424242",
                                                      fontWeight: "500",
                                                    }}
                                                  >
                                                    New email:{" "}
                                                    <span
                                                      style={{
                                                        color: "#1976d2",
                                                        fontWeight: "600",
                                                        background:
                                                          "rgba(25, 118, 210, 0.1)",
                                                        padding: "2px 6px",
                                                        borderRadius: "4px",
                                                      }}
                                                    >
                                                      {
                                                        userDetails.pendingEmailChange
                                                      }
                                                    </span>
                                                  </p>
                                                </div>
                                              </div>

                                              {/* Action instruction */}
                                              <div
                                                style={{
                                                  padding: "12px 16px",
                                                  background:
                                                    "rgba(255, 255, 255, 0.7)",
                                                  borderRadius: "8px",
                                                  border:
                                                    "1px solid rgba(33, 150, 243, 0.2)",
                                                }}
                                              >
                                                <div
                                                  style={{
                                                    display: "flex",
                                                    alignItems: "center",
                                                    gap: "8px",
                                                    marginBottom: "8px",
                                                  }}
                                                >
                                                  <div
                                                    style={{
                                                      width: "6px",
                                                      height: "6px",
                                                      background: "#ff9800",
                                                      borderRadius: "50%",
                                                      animation:
                                                        "pulse 2s infinite",
                                                    }}
                                                  />
                                                  <span
                                                    style={{
                                                      fontSize: "14px",
                                                      color: "#424242",
                                                      fontWeight: "500",
                                                    }}
                                                  >
                                                    Check your new email inbox
                                                    and click the verification
                                                    link to complete the change
                                                  </span>
                                                </div>

                                                {/* Firebase expiration note */}
                                                <div
                                                  style={{
                                                    marginTop: "8px",
                                                    padding: "8px 12px",
                                                    backgroundColor:
                                                      "rgba(255, 193, 7, 0.1)",
                                                    border:
                                                      "1px solid rgba(255, 193, 7, 0.3)",
                                                    borderRadius: "6px",
                                                    fontSize: "12px",
                                                    color: "#856404",
                                                  }}
                                                >
                                                  <div
                                                    style={{
                                                      display: "flex",
                                                      alignItems: "center",
                                                      gap: "6px",
                                                      marginBottom: "4px",
                                                    }}
                                                  >
                                                    <span>⚠️</span>
                                                    <strong>Important:</strong>
                                                  </div>
                                                  <div>
                                                    If you change your mind, the
                                                    verification link will
                                                    automatically expire within
                                                    a couple of days.
                                                  </div>
                                                </div>

                                                {/* Action buttons */}
                                                <div
                                                  style={{
                                                    display: "flex",
                                                    justifyContent: "flex-end",
                                                    marginTop: "12px",
                                                  }}
                                                >
                                                  <button
                                                    onClick={
                                                      handleResendEmailChangeVerification
                                                    }
                                                    disabled={
                                                      resendCooldown > 0
                                                    }
                                                    style={{
                                                      background: "transparent",
                                                      border: "none",
                                                      color:
                                                        resendCooldown > 0
                                                          ? "#999"
                                                          : "#1976d2",
                                                      fontSize: "13px",
                                                      fontWeight: "500",
                                                      cursor:
                                                        resendCooldown > 0
                                                          ? "not-allowed"
                                                          : "pointer",
                                                      textDecoration:
                                                        "underline",
                                                      padding: "4px 8px",
                                                      borderRadius: "4px",
                                                      transition:
                                                        "all 0.2s ease",
                                                      opacity:
                                                        resendCooldown > 0
                                                          ? 0.6
                                                          : 1,
                                                    }}
                                                    onMouseEnter={(e) => {
                                                      if (
                                                        resendCooldown === 0
                                                      ) {
                                                        e.target.style.backgroundColor =
                                                          "rgba(25, 118, 210, 0.1)";
                                                        e.target.style.textDecoration =
                                                          "none";
                                                      }
                                                    }}
                                                    onMouseLeave={(e) => {
                                                      if (
                                                        resendCooldown === 0
                                                      ) {
                                                        e.target.style.backgroundColor =
                                                          "transparent";
                                                        e.target.style.textDecoration =
                                                          "underline";
                                                      }
                                                    }}
                                                  >
                                                    {resendCooldown > 0
                                                      ? `Resend (${resendCooldown}s)`
                                                      : "Resend Verification"}
                                                  </button>
                                                </div>
                                              </div>
                                            </div>
                                          </div>
                                        )}
                                    </Grid>

                                    {/* Mobile Number Container */}
                                    <Grid
                                      size={{
                                        xs: 4,
                                        sm: 4,
                                        md: 4,
                                        lg: 4,
                                        xl: 4,
                                      }}
                                      item
                                    >
                                      {/* Mobile Number */}
                                      <TextFieldComp
                                        id="contactNumber"
                                        label="Mobile Number"
                                        type="text"
                                        value={
                                          isEditing
                                            ? editedDetails.contactNumber ??
                                              userDetails.contactNumber ??
                                              "N/A"
                                            : userDetails.contactNumber ?? "N/A"
                                        }
                                        color="primary"
                                        onChange={(e) =>
                                          handleInputChange(
                                            "contactNumber",
                                            e.target ? e.target.value : e
                                          )
                                        }
                                        state={!isEditing}
                                        special={true}
                                      ></TextFieldComp>
                                       {fieldErrors.contactNumber && (
                                       <div style={{ color: "#dc3545", fontSize: 12, marginTop: 6 }}>
                                         {fieldErrors.contactNumber}
                                       </div>
                                     )}
                                    </Grid>

                                    {/* Birthdate Container */}
                                    <Grid
                                      size={{
                                        xs: 3,
                                        sm: 3,
                                        md: 3,
                                        lg: 3,
                                        xl: 3,
                                      }}
                                      item
                                    >
                                      {/* Birthdate */}
                                      <TextFieldComp
                                        id="birthDate"
                                        label="Birthday"
                                        type="text"
                                        value={
                                          userDetails.birthDate
                                            ? formatDateMMDDYYYY(
                                                userDetails.birthDate
                                              )
                                            : "N/A"
                                        }
                                        color="primary"
                                        // onChange={setEmail}
                                        state={true}
                                        // check={noInput}
                                        special={true}
                                        style={{
                                          background: isEditing ? "#f4f4f4" : "#ffffff",
                                          color: isEditing ? "#666" : undefined,
                                        }}
                                        nonClickable={true}               // keep birthday non-clickable even while editing
                                       inputProps={{ readOnly: true }}
                                      ></TextFieldComp>
                                    </Grid>

                                  {/* Civil Status Container */}
                                   <Grid
                                      size={{
                                        xs: 3,
                                        sm: 3,
                                        md: 3,
                                        lg: 3,
                                        xl: 3,
                                      }}
                                      item
                                    >
                                      <Box textAlign="start">
                                        <Stack direction="column" sx={{ minHeight: "72px" }}>
                                          {/* same label style as Birthday / Occupation */}
                                          <Typography
                                            variant="h3"
                                            sx={{
                                              ...styleTextSelect,
                                              padding: "5px 0",
                                              marginBottom: 0,
                                            }}
                                          >
                                            Civil Status
                                          </Typography>

                                          {/* reduce gap so label aligns with other fields */}
                                          <Box sx={{ mt: 0.5 }}>
                                            <TextField
                                              select
                                              fullWidth
                                              value={
                                                isEditing
                                                  ? editedDetails.civilStatus ?? userDetails?.civilStatus ?? "Single"
                                                  : userDetails?.civilStatus ?? "N/A"
                                              }
                                              onChange={(e) =>
                                                handleInputChange("civilStatus", e.target.value)
                                              }
                                              variant="outlined"
                                              disabled={!isEditing}
                                              SelectProps={{ native: false }}
                                              sx={{
                                                fontSize: "14px",
                                                width: "100%",
                                                // match Birthday / Occupation input visuals exactly
                                                "& .MuiOutlinedInput-root": {
                                                  height: "46px",                // same height
                                                  borderRadius: "8px",          // same radius
                                                  backgroundColor: isEditing ? "#ffffff" : "#f4f4f4", // gray when read-only
                                                  boxSizing: "border-box",
                                                },
                                                "& .MuiOutlinedInput-notchedOutline": {
                                                  borderColor: "rgba(197,165,114,0.4)", // same subtle gold border
                                                  borderWidth: "1.5px",
                                                },
                                                // force gold outline even for disabled state
                                                "& .MuiOutlinedInput-root.Mui-disabled .MuiOutlinedInput-notchedOutline": {
                                                  borderColor: "rgba(197,165,114,0.85) !important",
                                                },
                                                "&:hover .MuiOutlinedInput-notchedOutline": {
                                                  borderColor: "rgba(197,165,114,0.7)",
                                                },
                                                // inner padding / vertical centering to match TextFieldComp
                                                "& .MuiSelect-select": {
                                                  padding: "10px 12px",
                                                  height: "100%",
                                                  display: "flex",
                                                  alignItems: "center",
                                                  color: isEditing ? "#2C251E" : "#666666",
                                                  fontSize: "14px",
                                                },
                                                "& .MuiSvgIcon-root": {
                                                  color: "#2C251E",
                                                },
                                              }}
                                            >
                                              <MenuItem value="Single">Single</MenuItem>
                                              <MenuItem value="Married">Married</MenuItem>
                                              <MenuItem value="Widowed">Widowed</MenuItem>
                                              <MenuItem value="Divorced">Divorced</MenuItem>
                                              <MenuItem value="Separated">Separated</MenuItem>
                                            </TextField>
                                          </Box>
                                        </Stack>
                                      </Box>
                                    </Grid>

                                    {/* Occupation Container */}
                                    <Grid
                                      size={{
                                        xs: 6,
                                        sm: 6,
                                        md: 6,
                                        lg: 6,
                                        xl: 6,
                                      }}
                                      item
                                    >
                                      {/* Occupation */}
                                      <TextFieldComp
                                        id="occupation"
                                        label="Occupation"
                                        type="text"
                                        value={
                                          isEditing
                                            ? editedDetails.occupation ??
                                              userDetails.occupation ??
                                              "N/A"
                                            : userDetails.occupation ?? "N/A"
                                        }
                                        color="primary"
                                        onChange={(e) =>
                                          handleInputChange(
                                            "occupation",
                                            e.target ? e.target.value : e
                                          )
                                        }
                                        state={!isEditing}
                                        special={true}
                                      ></TextFieldComp>
                                    </Grid>

                                    {/* Address Container */}
                                    <Grid
                                      size={{
                                        xs: 12,
                                        sm: 12,
                                        md: 12,
                                        lg: 12,
                                        xl: 12,
                                      }}
                                      item
                                    >
                                      {/* Address */}
                                      <TextFieldComp
                                        id="address"
                                        label="Address"
                                        type="text"
                                        value={
                                          isEditing
                                            ? editedDetails.address ??
                                              userDetails.address ??
                                              "N/A"
                                            : userDetails.address ?? "N/A"
                                        }
                                        color="primary"
                                        onChange={(e) =>
                                          handleInputChange(
                                            "address",
                                            e.target ? e.target.value : e
                                          )
                                        }
                                        state={!isEditing}
                                        special={true}
                                      ></TextFieldComp>
                                    </Grid>
                                  </Grid>
                                </div>
                              ) : (
                                <p>Loading profile information...</p>
                              )}
                            </Box>
                          </Grid>

                          {/* Edit Profile Button */}
                          <Grid
                            size={{ xs: 12, sm: 12, md: 12, lg: 12, xl: 12 }}
                            item
                          >
                            {/* Main Content */}
                            <Box
                              sx={{
                                width: "100%",
                                // backgroundColor: "#81735fff",
                              }}
                            >
                              {/* Edit Profile Buttons */}
                              <div
                               className="allow-click"
                               style={{
                                  display: "flex",
                                  justifyContent: "flex-end",
                                  alignItems: "center",
                                  gap: "10px",
                                }}
                              >
                                {isEditing && (
                                  <Button
                                    onClick={handleSave}
                                    disabled={isProfileSaving}
                                    sx={{
                                      background: "#C5A572",
                                      color: "#FDF9F3",
                                      border: "1px solid #C5A572",
                                      padding: "10px 20px",
                                      cursor: isProfileSaving ? "not-allowed" : "pointer",
                                      borderRadius: "5px",
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      gap: "8px",
                                      textTransform: "none",
                                      fontWeight: "bold",
                                      fontSize: "14px",
                                      "&:hover": {
                                        backgroundColor: "#B8955A",
                                        borderColor: "#B8955A",
                                      },
                                      "&:disabled": {
                                        backgroundColor: "#E0D6C3",
                                        borderColor: "#E0D6C3",
                                        color: "#999",
                                      },
                                    }}
                                  >
                                    {isProfileSaving ? (
                                      <>
                                        <CircularProgress size={16} sx={{ color: "#FDF9F3" }} />
                                        <span>Saving...</span>
                                      </>
                                    ) : (
                                      "Save"
                                    )}
                                  </Button>
                                )}

                                <Button
                                  variant={isEditing ? "outlined" : "contained"}
                                  onClick={async () => {
                                    if (isEditing) {
                                      setIsProfileCanceling(true);
                                      // Add a small delay to show loading state
                                      await new Promise(resolve => setTimeout(resolve, 300));
                                      setEditedDetails({}); // Reset edits on cancel
                                      setFieldErrors({ // Clear all field errors on cancel
                                        firstName: "",
                                        middleName: "",
                                        lastName: "",
                                        contactNumber: "",
                                      });
                                      setIsProfileCanceling(false);
                                    } else {
                                      setIsProfileEditing(true);
                                      // Add a small delay to show loading state
                                      await new Promise(resolve => setTimeout(resolve, 300));
                                      setIsProfileEditing(false);
                                    }
                                    setIsEditing(!isEditing);
                                  }}
                                  disabled={isProfileCanceling || isProfileEditing}
                                  sx={{
                                    padding: "10px 20px",
                                    cursor: (isProfileCanceling || isProfileEditing) ? "not-allowed" : "pointer",
                                    borderRadius: "5px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: "8px",
                                    textTransform: "none",
                                    fontWeight: "bold",
                                    fontSize: "14px",
                                    // Outlined variant (Cancel) styling
                                    ...(isEditing && {
                                      color: "#C5A572",
                                      borderColor: "#C5A572",
                                      "&:hover": {
                                        backgroundColor: "#C5A572",
                                        color: "#FDF9F3",
                                        borderColor: "#C5A572",
                                      },
                                      "&:disabled": {
                                        backgroundColor: "transparent",
                                        borderColor: "#E0D6C3",
                                        color: "#999",
                                      },
                                    }),
                                    // Contained variant (Edit Profile) styling
                                    ...(!isEditing && {
                                      backgroundColor: "#C5A572",
                                      color: "#FDF9F3",
                                      "&:hover": {
                                        backgroundColor: "#B8955A",
                                      },
                                      "&:disabled": {
                                        backgroundColor: "#E0D6C3",
                                        color: "#999",
                                      },
                                    }),
                                  }}
                                >
                                  {isProfileCanceling ? (
                                    <>
                                      <CircularProgress size={16} sx={{ color: isEditing ? "#C5A572" : "#FDF9F3" }} />
                                      <span>Canceling...</span>
                                    </>
                                  ) : isProfileEditing ? (
                                    <>
                                      <CircularProgress size={16} sx={{ color: "#C5A572" }} />
                                      <span>Loading...</span>
                                    </>
                                  ) : (
                                    isEditing ? "Cancel" : "Edit Profile"
                                  )}
                                </Button>
                              </div>
                            </Box>
                          </Grid>
                        </Grid>
                      </Stack>

                      {/* Profile Information */}
                      {userDetails ? (
                        <div>
                          {/* Second Row: Civil Status, Birthdate, and Occupation
                                <div
                                  style={{
                                    display: "grid",
                                    gridTemplateColumns: "430px 430px 430px", // Fixed widths for all columns
                                    gap: "20px", // Space between columns
                                    marginBottom: "20px",
                                    alignItems: "start", // Align content to the top
                                  }}
                                >
                                  <div>
                                    <label style={{ marginBottom: "5px", display: "block", textAlign: "left" }}>
                                      <strong>Birthdate:</strong>
                                    </label>
                                    <input
                              type="date"
                              value={
                                isEditing
                                  ? (editedDetails.birthDate !== undefined
                                      ? editedDetails.birthDate
                                      : userDetails.birthDate || "")
                                  : userDetails.birthDate || ""
                              }
                              onChange={(e) => handleInputChange("birthDate", e.target.value)}
                              disabled={!isEditing}
                              style={{
                                width: "100%",
                                height: "35px",
                                padding: "5px",
                                border: "1px solid #ddd",
                                borderRadius: "5px",
                                background: isEditing ? "white" : "#f4f4f4",
                                fontSize: "14px",
                              }}
                            />
                                  </div>
                                </div> */}
                        </div>
                      ) : (
                        <p>Loading profile information...</p>
                      )}
                    </Box>
                  </CustomTabPanel>

                  <CustomTabPanel value={value} index={1}>
                    <Box
                      sx={{
                        padding: "20px 30px",
                      }}>
                      <Grid
                        container
                        // rowSpacing={2}
                        // columnSpacing={2}
                        sx={{
                          width: "100%",
                          // height: "100vh",
                          // backgroundColor: "blue",
                          padding: "40px",
                          backgroundColor: "#FEFEFE",
                          boxShadow: "0 2px 5px rgba(0, 0, 0, 0.2)",
                          borderRadius: 3,
                          "& .MuiGrid-item": {
                            display: "flex",
                            justifyContent: "center",
                            // backgroundColor: "blue",
                          },
                        }}
                      >

                      <Stack
                        direction="row"
                        sx={{
                          alignItems: "center",
                          width: "100%",
                          justifyContent: "space-between"
                        }}>

                        <Stack
                          direction="column"
                          spacing={1}>
                            
                            <Text
                              text="Two-Factor Authentication"
                              variant="headerh2"
                            />

                            <Text
                              text="The codes will additionally protect your account from hacking."
                              variant="body1"
                            />

                        </Stack>

                      </Stack>

                      <Grid
                        size={{ xs: 12, sm: 12, md: 12, lg: 12, xl: 12 }}
                        item
                      >

                      <Stack
                        direction="row"
                        sx={{
                          justifyContent: "space-between",
                          alignItems: "center"
                        }}>
                      
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{
                          mt: 2,
                          alignItems: "center"
                        }}>

                        <Box
                          sx={{
                            boxShadow: "0px 0px 5px 0px rgba(0, 0, 0, 0.25)",
                                    borderRadius: "10px",
                            width: "60px",
                            height: "60px",
                          }}>
                          <Icon
                            src={require("../../../../assets/email.png")}
                            size="large"/>
                        </Box>

                        <Stack
                          direction="column">

                          <Text
                            text="Email"
                            variant="historyService"
                          />

                          <Text
                            text={userDetails?.email || "No email address"}
                            variant="settingsEmail"
                          />

                        </Stack>

                      </Stack>

                      <FormGroup>
                          <FormControlLabel control={<Switch checked={twoFactorEnabled} onChange={() => {
                                const newValue = !twoFactorEnabled;
                                setTwoFactorEnabled(newValue);
                                // If disabling 2FA, clear method selection
                                if (!newValue) {
                                  setTwoFactorMethods([]); // Reset to empty array
                                } else if (newValue && isEmailVerified()) {
                                  // If enabling 2FA and email is verified, automatically set email as method
                                  setTwoFactorMethods(["email"]);
                                } else {
                                  // If enabling 2FA but email is not verified, clear any selected methods
                                  setTwoFactorMethods([]);
                                }
                              }}/>} label={
                                twoFactorEnabled ? "Enabled" : "Disabled"

                              } 
                              
                              />
                        </FormGroup>
                      
                      </Stack>

                        
                    <div>
                      {/* Two-Factor Authentication Section */}
                      <div
                        style={{
                          marginBottom: "30px",
                          padding: "20px",
                          border: "1px solid #ddd",
                          borderRadius: "8px",
                          background: "#f9f9f9",
                        }}
                      >

                        {/* 2FA Method Selection */}
                        {twoFactorEnabled && (
                          <div>
                            {/* Show email verification warning if email is not verified */}
                            {twoFactorEnabled && !isEmailVerified() && (
                              <div
                                style={{
                                  padding: "10px",
                                  backgroundColor: "#fff3cd",
                                  border: "1px solid #ffeaa7",
                                  borderRadius: "5px",
                                  color: "#856404",
                                  fontSize: "14px",
                                  marginBottom: "10px",
                                }}
                              >
                                ⚠️ Please verify your email address to enable Two-Factor Authentication on your account.
                              </div>
                            )}
                            
                            {/* Email is automatically used when 2FA is enabled */}
                            {twoFactorEnabled && isEmailVerified() && (
                              <div
                                style={{
                                  padding: "10px",
                                  border: "1px solid #ddd",
                                  borderRadius: "5px",
                                  background: "#f0f8ff",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "10px",
                                }}
                              >
                                <div style={{ fontSize: "18px" }}>📧</div>
                                <div style={{ flex: 1 }}>
                                  <div
                                    style={{
                                      fontWeight: "bold",
                                      fontSize: "14px",
                                    }}
                                  >
                                    Email
                                  </div>
                                  <div
                                    style={{ fontSize: "12px", color: "#666" }}
                                  >
                                    {userDetails?.email || "No email address"}
                                  </div>
                                </div>
                                {originalTwoFactorMethods.includes("email") && (
                                  <div
                                    style={{
                                      color: "#28a745",
                                      fontWeight: "bold",
                                      fontSize: "12px",
                                      background: "#d4edda",
                                      padding: "4px 8px",
                                      borderRadius: "4px",
                                      border: "1px solid #c3e6cb",
                                    }}
                                  >
                                    ✓ Secured
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Save 2FA Settings Button - Only enabled when changes are made */}
                        <div
                          style={{
                            marginTop: "20px",
                            display: "flex",
                            gap: "12px",
                            justifyContent: "flex-end",
                          }}
                        >
                          <Button
                            type="button"
                            disabled={!has2FAChanges() || is2FASaving || (twoFactorEnabled && !isEmailVerified())}
                            onClick={async () => {
                              if (user) {
                                try {
                                  setIs2FASaving(true);
                                  
                                  // Add a small delay to show loading state
                                  await new Promise(resolve => setTimeout(resolve, 500));
                                  
                                  // If enabling 2FA, automatically use email as method
                                  if (twoFactorEnabled) {
                                    // Automatically set email as the method (it's the only option)
                                    const methodsToUse = isEmailVerified() ? ["email"] : [];
                                    
                                    if (methodsToUse.length === 0) {
                                      setIs2FASaving(false);
                                      return;
                                    }

                                    // Store the pending methods change for verification
                                    setPending2FAMethod(methodsToUse);
                                    // Show 2FA modal for verification - settings will be saved AFTER successful verification
                                    setShow2FAModal(true);
                                    setIs2FASaving(false);
                                  } else {
                                    // If disabling 2FA, clear method selection and save directly
                                    const userRef = doc(db, "users", user.uid);
                                    await updateDoc(userRef, {
                                      twoFactorEnabled: false,
                                      twoFactorMethod: null, // Clear the method when disabling
                                    });

                                    // Update local state - clear method selection
                                    setUserDetails((prev) => ({
                                      ...prev,
                                      twoFactorEnabled: false,
                                      twoFactorMethod: null,
                                    }));

                                    // Clear the method selection in UI
                                    setTwoFactorMethods([]); // Reset to empty array

                                    // Update original values to reflect the new state
                                    setOriginalTwoFactorEnabled(false);
                                    setOriginalTwoFactorMethods([]);

                                    setSuccessModal({
                                      isOpen: true,
                                      title: "Two-Factor Authentication Disabled",
                                      message: `Your account security settings have been updated successfully.`,
                                      verificationMethod: "Disabled",
                                    });

                                    // Force refresh user details to ensure state is in sync
                                    setTimeout(() => {
                                      fetchUserDetails(user.uid);
                                    }, 1000);
                                    setIs2FASaving(false);
                                  }
                                } catch (error) {
                                  console.error(
                                    "Error saving 2FA settings:",
                                    error
                                  );
                                  setErrorModal({
                                    isOpen: true,
                                    message:
                                      "Failed to save Two-Factor Authentication settings. Please try again.",
                                  });
                                  setIs2FASaving(false);
                                }
                              }
                            }}
                            sx={{
                              background: has2FAChanges() && !is2FASaving && !(twoFactorEnabled && !isEmailVerified())
                                ? "#C5A572"
                                : "#E0D6C3",
                              color: has2FAChanges() && !is2FASaving && !(twoFactorEnabled && !isEmailVerified()) ? "#FDF9F3" : "#999",
                              border: "none",
                              padding: "10px 20px",
                              borderRadius: "5px",
                              cursor: has2FAChanges() && !is2FASaving && !(twoFactorEnabled && !isEmailVerified())
                                ? "pointer"
                                : "not-allowed",
                              fontWeight: "bold",
                              opacity: has2FAChanges() && !(twoFactorEnabled && !isEmailVerified()) ? 1 : 0.6,
                              transition: "background-color 0.2s ease",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: "8px",
                              textTransform: "none",
                              "&:hover": {
                                backgroundColor: has2FAChanges() && !is2FASaving && !(twoFactorEnabled && !isEmailVerified()) ? "#B8955A" : "#E0D6C3",
                              },
                            }}
                          >
                            {is2FASaving ? (
                              <>
                                <CircularProgress size={16} sx={{ color: "#FDF9F3" }} />
                                <span>Save Two-Factor Authentication Settings</span>
                              </>
                            ) : (
                              "Save Two-Factor Authentication Settings"
                            )}
                          </Button>
                        </div>
                      </div>
                      {/* New Password and Confirm Password */}
                      <div
                        style={{
                          marginBottom: "30px",
                          padding: "20px",
                          border: "1px solid #ddd",
                          borderRadius: "8px",
                          background: "#f9f9f9",
                        }}
                      >
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();

                            // Check for empty fields first
                            if (!currentPassword.trim()) {
                              setCurrentPasswordAuthError("Current password is required");
                              const el = document.querySelector('input[type="password"]');
                              el && el.focus();
                              return;
                            }

                            if (!newPassword.trim()) {
                              setNewPasswordFieldError("New password is required");
                              const inputs = Array.from(document.querySelectorAll('input[type="password"]'));
                              inputs[1] && inputs[1].focus();
                              return;
                            }

                            if (!confirmPassword.trim()) {
                              setConfirmPasswordFieldError("Please confirm your new password");
                              const inputs = Array.from(document.querySelectorAll('input[type="password"]'));
                              inputs[2] && inputs[2].focus();
                              return;
                            }

                            // Clear any previous errors
                            setCurrentPasswordAuthError("");
                            setNewPasswordFieldError("");
                            setConfirmPasswordFieldError("");

                            // client-side: show inline messages only, do not show modal for validation failures
                            if (
                              currentPasswordError ||
                              newPasswordError ||
                              confirmPasswordError
                            ) {
                              // focus first invalid field (best-effort)
                              if (currentPasswordError) {
                                const el = document.querySelector(
                                  'input[type="password"]'
                                );
                                el && el.focus();
                              } else if (newPasswordError) {
                                const inputs = Array.from(
                                  document.querySelectorAll(
                                    'input[type="password"]'
                                  )
                                );
                                inputs[1] && inputs[1].focus();
                              } else if (confirmPasswordError) {
                                const inputs = Array.from(
                                  document.querySelectorAll(
                                    'input[type="password"]'
                                  )
                                );
                                inputs[2] && inputs[2].focus();
                              }
                              return;
                            }

                            if (!user) {
                              // exceptional: not signed in → keep modal alert for this case
                              setErrorModal({
                                isOpen: true,
                                message: "Not signed in.",
                              });
                              return;
                            }

                            // Attempt reauth + update; Firebase errors are handled below
                            try {
                              setIsPasswordSaving(true);
                              const credential = EmailAuthProvider.credential(
                                user.email,
                                currentPassword
                              );
                              await reauthenticateWithCredential(
                                user,
                                credential
                              );
                              await updatePassword(user, newPassword);

                              setSuccessModal({
                                isOpen: true,
                                title: "Password Updated Successfully",
                                message: "Password updated successfully!",
                              });
                              setNewPassword("");
                              setConfirmPassword("");
                              setCurrentPassword("");
                            } catch (error) {
                              const code = error?.code || "";
                              const msg = error?.message || "";
                              // Map firebase errors to user-friendly messages
                              if (
                                code === "auth/wrong-password" ||
                                code === "auth/invalid-credential" ||
                                /wrong-password|invalid-credential/i.test(msg)
                              ) {
                                // show inline message under current password input instead of modal
                                setCurrentPasswordAuthError(
                                  "Password is incorrect"
                                );
                              } else if (code === "auth/weak-password") {
                                setErrorModal({
                                  isOpen: true,
                                  message:
                                    "New password is too weak. It must meet the password policy.",
                                });
                              } else {
                                setErrorModal({
                                  isOpen: true,
                                  message:
                                    "Failed to update password. " +
                                    (msg || code),
                                });
                              }
                            } finally {
                              setIsPasswordSaving(false);
                            }
                          }}
                          style={{ maxWidth: 400, margin: "0 0 0 0" }}
                        >
                          <div
                            style={{ marginBottom: "15px", textAlign: "left" }}
                          >
                            <label style={{ fontWeight: "bold" }}>
                              Current Password
                            </label>
                            <div style={{ position: "relative" }}>
                              <input
                                type={showCurrentPassword ? "text" : "password"}
                                value={currentPassword}
                                onChange={(e) => {
                                  setCurrentPassword(e.target.value);
                                  setCurrentPasswordAuthError("");
                                }}
                                style={{
                                  width: "100%",
                                  padding: "8px",
                                  border: "1px solid #ddd",
                                  borderRadius: "5px",
                                  marginTop: "5px",
                                }}
                                autoComplete="current-password"
                              />
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setShowCurrentPassword(!showCurrentPassword);
                                }}
                                style={{
                                  position: "absolute",
                                  right: "0",
                                  transform: "translateY(-100%)",
                                  padding: 0,
                                }}
                              >
                                {showCurrentPassword ? (
                                  <VisibilityOutlinedIcon />
                                ) : (
                                  <VisibilityOffOutlinedIcon />
                                )}
                              </button>
                            </div>
                            {currentPasswordAuthError ? (
                              <div
                                style={{
                                  color: "#dc3545",
                                  fontSize: 12,
                                  marginTop: 6,
                                }}
                              >
                                {currentPasswordAuthError}
                              </div>
                            ) : currentPasswordError ? (
                              <div
                                style={{
                                  color: "#dc3545",
                                  fontSize: 12,
                                  marginTop: 6,
                                }}
                              >
                                {currentPasswordError}
                              </div>
                            ) : null}
                          </div>
                          <div
                            style={{ marginBottom: "15px", textAlign: "left" }}
                          >
                            <label style={{ fontWeight: "bold" }}>
                              New Password
                            </label>
                            <div style={{ position: "relative" }}>
                              <input
                                type={showNewPassword ? "text" : "password"}
                                value={newPassword}
                                onChange={(e) => {
                                  setNewPassword(e.target.value);
                                  setNewPasswordFieldError("");
                                }}
                                style={{
                                  width: "100%",
                                  padding: "8px",
                                  border: "1px solid #ddd",
                                  borderRadius: "5px",
                                  marginTop: "5px",
                                }}
                                autoComplete="new-password"
                              />
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setShowNewPassword(!showNewPassword);
                                }}
                                style={{
                                  position: "absolute",
                                  right: "0",
                                  transform: "translateY(-100%)",
                                  padding: 0,
                                }}
                              >
                                {showNewPassword ? (
                                  <VisibilityOutlinedIcon />
                                ) : (
                                  <VisibilityOffOutlinedIcon />
                                )}
                              </button>
                            </div>
                            {(newPasswordError || newPasswordFieldError) && (
                              <div
                                style={{
                                  color: "#dc3545",
                                  fontSize: 12,
                                  marginTop: 6,
                                }}
                              >
                                {newPasswordError || newPasswordFieldError}
                              </div>
                            )}
                          </div>
                          <div
                            style={{ marginBottom: "20px", textAlign: "left" }}
                          >
                            <label style={{ fontWeight: "bold" }}>
                              Confirm Password
                            </label>
                            <div style={{ position: "relative" }}>
                              <input
                                type={showConfirmPassword ? "text" : "password"}
                                value={confirmPassword}
                                onChange={(e) => {
                                  setConfirmPassword(e.target.value);
                                  setConfirmPasswordFieldError("");
                                }}
                                style={{
                                  width: "100%",
                                  padding: "8px",
                                  border: "1px solid #ddd",
                                  borderRadius: "5px",
                                  marginTop: "5px",
                                }}
                                autoComplete="new-password"
                              />
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setShowConfirmPassword(!showConfirmPassword);
                                }}
                                style={{
                                  position: "absolute",
                                  right: "0",
                                  transform: "translateY(-100%)",
                                  padding: 0,
                                }}
                              >
                                {showConfirmPassword ? (
                                  <VisibilityOutlinedIcon />
                                ) : (
                                  <VisibilityOffOutlinedIcon />
                                )}
                              </button>
                            </div>
                            {(confirmPasswordError || confirmPasswordFieldError) && (
                              <div
                                style={{
                                  color: "#dc3545",
                                  fontSize: 12,
                                  marginTop: 6,
                                }}
                              >
                                {confirmPasswordError || confirmPasswordFieldError}
                              </div>
                            )}
                          </div>
                          <div style={{ position: "relative" }}>
                            <Button
                            type="submit"
                              variant="contained"
                              disabled={isPasswordSaving}
                              sx={{
                                width: "100%",
                                height: "40px", // Match input field height
                                padding: "8px 12px", // Match input field padding more precisely
                                border: "1px solid #C5A572",
                              borderRadius: "5px",
                                marginTop: "5px",
                                marginLeft: "0",
                                marginRight: "0",
                                textTransform: "none",
                              fontWeight: "bold",
                                fontSize: "14px",
                                backgroundColor: "#C5A572",
                                color: "#FDF9F3",
                                minHeight: "40px", // Ensure minimum height matches input
                                boxSizing: "border-box", // Include border in width calculation
                                display: "block",
                                "&:hover": {
                                  backgroundColor: "#B8955A",
                                  borderColor: "#B8955A",
                                },
                                "&:disabled": {
                                  backgroundColor: "#E0D6C3",
                                  color: "#999",
                                  borderColor: "#E0D6C3",
                                },
                              }}
                            >
                              {isPasswordSaving ? (
                                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1 }}>
                                  <CircularProgress size={20} sx={{ color: "#FDF9F3" }} />
                                  <span>Saving...</span>
                                </Box>
                              ) : (
                                "Save Changes"
                              )}
                          </Button>
                          </div>
                        </form>
                      </div>
                    </div>
                    </Grid>
                      </Grid>
                    </Box>
                  </CustomTabPanel>
                </Box>
              </Stack>
            </Box>
          </Grid>
        </Grid>
      </Box>

      {/* Success Message */}
      {showSuccessMessage && (
        <Alert
          type="success"
          label="Profile updated successfully!"
          src={require("../../../../assets/check_dark.png")}
          variant="successfullAlert"
        />
      )}

      {/* Alert Message */}
      <AlertComp
        message="Are you sure you want to remove your profile picture?"
        title="Remove Profile Picture?"
        isOpen={deleteModalConfig.isOpen}
        image="info"
        type="remove"
        button="Yes, Remove"
        buttonType={false}
        destination="none"
        onConfirm={handleConfirmDelete}
        onClose={closeDeleteModal}
      />

      {/* 2FA Verification Modal */}
      <TwoFactorModal
        isOpen={show2FAModal}
        onClose={() => {
          setShow2FAModal(false);
          setPending2FAMethod(null); // Reset pending method change
        }}
        onSuccess={async () => {
          setShow2FAModal(false);

          // Save 2FA settings to database AFTER successful verification
          try {
            const userRef = doc(db, "users", user.uid);
            await updateDoc(userRef, {
              twoFactorEnabled: true,
              twoFactorMethod: pending2FAMethod.join(","), // Store multiple methods as comma-separated string
            });

            // Update local state with the verified methods
            setUserDetails((prev) => ({
              ...prev,
              twoFactorEnabled: true,
              twoFactorMethod: pending2FAMethod.join(","),
            }));

            // Update the current methods state to match the saved methods
            setTwoFactorMethods(pending2FAMethod);

            // Update original values to reflect the new state
            setOriginalTwoFactorEnabled(true);
            setOriginalTwoFactorMethods([...pending2FAMethod]);

            const methodText = "Email";
            setSuccessModal({
              isOpen: true,
              title: "Two-Factor Authentication Enabled",
              message: `Your account is now secured with ${methodText} verification.`,
              verificationMethod: methodText,
            });

            // Clear pending method
            setPending2FAMethod(null);

            // Force refresh user details to ensure state is in sync
            setTimeout(() => {
              fetchUserDetails(user.uid);
            }, 1000);
          } catch (error) {
            console.error(
              "Error saving 2FA settings after verification:",
              error
            );
            setErrorModal({
              isOpen: true,
              message:
                "Two-Factor Authentication verification successful, but failed to save settings. Please try again.",
            });
          }
        }}
        userId={user?.uid}
        userDetails={{
          ...userDetails,
          twoFactorMethod: (pending2FAMethod || twoFactorMethods).join(","),
        }}
        methods={pending2FAMethod || twoFactorMethods}
        requireInitialSend={true}
      />

      <Modal
        isOpen={showReauthModal}
        onRequestClose={handleReauthCancel}
        contentLabel="Enter current password"
        style={{
          overlay: {
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          },
          content: {
            position: "relative",
            border: "none",
            borderRadius: "8px",
            padding: "20px",
            maxWidth: "420px",
            width: "90%",
            margin: "0 auto",
            textAlign: "center",
          },
        }}
      >
        <form onSubmit={handleReauthSubmit}>
          <h3 style={{ marginBottom: 12 }}>Confirm Current Password</h3>
          <p style={{ marginBottom: 12, color: "#666" }}>
            {reauthPromptMessage}
          </p>
          <div style={{ marginBottom: 16, textAlign: "left" }}>
            <label style={{ fontWeight: "600", fontSize: 13 }}>
              Current Password
            </label>
            <input
              type="password"
              value={reauthPassword}
              onChange={(e) => setReauthPassword(e.target.value)}
              style={{
                width: "100%",
                padding: "10px",
                marginTop: 6,
                border: "1px solid #ddd",
                borderRadius: 6,
                boxSizing: "border-box",
              }}
              autoFocus
            />
          </div>

          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <button
              type="button"
              onClick={handleReauthCancel}
              style={{
                padding: "8px 14px",
                background: "#6c757d",
                color: "#fff",
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{
                padding: "8px 14px",
                background: "#007BFF",
                color: "#fff",
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
              }}
            >
              Confirm
            </button>
          </div>
        </form>
      </Modal>

      {/* Success Modal */}
      <Dialog
        key={successModal.isOpen ? 'open' : 'closed'}
        open={successModal.isOpen}
        onClose={() => {
          setSuccessModal({
            isOpen: false,
            message: "",
            title: "",
            verificationMethod: "",
          });
        }}
        maxWidth="xs"
        fullWidth={false}
        sx={{
          zIndex: 1300, // Higher than default MUI Dialog z-index
          "& .MuiDialog-paper": {
            width: "auto",
            minWidth: "320px",
            maxWidth: "400px",
          }
        }}
        PaperProps={{
          sx: {
            borderRadius: 2,
            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.12)",
          }
        }}
      >
        <DialogTitle
          sx={{
            textAlign: "center",
            fontSize: "20px",
            fontWeight: 600,
            color: successModal.title === "Two-Factor Authentication Enabled" ? "#28a745" : "#C5A572",
            padding: "20px 20px 6px 20px",
            lineHeight: 1.2,
          }}
        >
          {successModal.title || "Email Verification Required"}
        </DialogTitle>
        
          {successModal.verificationMethod && (
          <DialogContent sx={{ textAlign: "center", padding: "2px 20px 8px 20px" }}>
            <div
              style={{
                color: successModal.verificationMethod === "Disabled" ? "#d32f2f" : "#C5A572",
                fontSize: "14px",
                fontWeight: 500,
                opacity: 0.8,
              }}
            >
              Verification Method: {successModal.verificationMethod}
            </div>
          </DialogContent>
        )}
        
        <DialogActions sx={{ justifyContent: "center", padding: "12px 20px 20px 20px" }}>
          <Button
            onClick={() => {
              setIsOKButtonLoading(true);
              setTimeout(() => {
              setSuccessModal({
                isOpen: false,
                message: "",
                  title: "",
                verificationMethod: "",
                });
                setIsOKButtonLoading(false);
              }, 500);
            }}
            disabled={isOKButtonLoading}
            variant="contained"
            sx={{
              backgroundColor: isOKButtonLoading ? "#E0D6C3" : "#C5A572",
              color: isOKButtonLoading ? "#999" : "#FDF9F3",
              fontWeight: 600,
              padding: "8px 24px",
              borderRadius: 2,
              textTransform: "none",
              fontSize: "14px",
              "&:hover": {
                backgroundColor: isOKButtonLoading ? "#E0D6C3" : "#B8955A",
              },
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
            }}
          >
            {isOKButtonLoading ? (
              <>
                <CircularProgress size={16} sx={{ color: "#999" }} />
                <span>OK</span>
              </>
            ) : (
              "OK"
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Error Modal */}
      <Modal
        isOpen={errorModal.isOpen}
        onRequestClose={() => setErrorModal({ isOpen: false, message: "" })}
        contentLabel="Error"
        style={{
          overlay: {
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          },
          content: {
            position: "relative",
            top: "auto",
            left: "auto",
            right: "auto",
            bottom: "auto",
            border: "none",
            borderRadius: "8px",
            padding: "30px",
            maxWidth: "400px",
            width: "90%",
            margin: "0 auto",
            boxShadow: "0 4px 20px rgba(0, 0, 0, 0.15)",
            textAlign: "center",
          },
        }}
      >
        <div style={{ textAlign: "center" }}>
          <h2
            style={{
              marginBottom: "15px",
              color: "#dc3545",
              fontSize: "24px",
              fontWeight: "bold",
            }}
          >
            Error
          </h2>
          <p
            style={{
              marginBottom: "25px",
              color: "#666",
              fontSize: "16px",
            }}
          >
            {errorModal.message}
          </p>
          <button
            onClick={() => setErrorModal({ isOpen: false, message: "" })}
            style={{
              padding: "12px 30px",
              backgroundColor: "#dc3545",
              color: "white",
              border: "none",
              borderRadius: "4px",
              fontSize: "16px",
              fontWeight: "bold",
              cursor: "pointer",
            }}
          >
            OK
          </button>
        </div>
      </Modal>

      {/* Email Change Modal */}
      <Modal
        isOpen={showEmailChangeModal}
        onRequestClose={handleEmailChangeModalClose}
        contentLabel={userDetails?.email ? "Change Email Address" : "Add Email"}
        style={{
          overlay: {
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          },
          content: {
            position: "relative",
            border: "none",
            borderRadius: "8px",
            padding: "30px",
            maxWidth: "450px",
            width: "90%",
            margin: "0 auto",
            textAlign: "center",
          },
        }}
      >
        <div style={{ textAlign: "center" }}>
          <h3
            style={{
              marginBottom: "20px",
              color: "#2C251E",
              fontSize: "20px",
              fontWeight: "bold",
            }}
          >
            {userDetails?.email ? "Change Email Address" : "Add Email"}
          </h3>

          <div style={{ marginBottom: "20px", textAlign: "left" }}>
            <label
              style={{
                fontWeight: "600",
                fontSize: "14px",
                color: "#2C251E",
                marginBottom: "8px",
                display: "block",
              }}
            >
              {userDetails?.email ? "New Email Address" : "Enter Email Address"}
            </label>
            <input
              type="email"
              value={newEmailInput}
              onChange={(e) => setNewEmailInput(e.target.value)}
              placeholder={userDetails?.email ? "Enter new email address" : "Enter email address"}
              style={{
                width: "100%",
                padding: "12px",
                border: "1px solid #ddd",
                borderRadius: "6px",
                fontSize: "14px",
                boxSizing: "border-box",
              }}
              autoFocus
            />
            {/* Email validation error message */}
            {emailValidationErrors.email && (
              <div
                style={{
                  color: "#dc3545",
                  fontSize: "12px",
                  marginTop: "4px",
                  fontWeight: "500",
                }}
              >
                {emailValidationErrors.email}
              </div>
            )}
          </div>

          <div style={{ marginBottom: "20px", textAlign: "left" }}>
            <label
              style={{
                fontWeight: "600",
                fontSize: "14px",
                color: "#2C251E",
                marginBottom: "8px",
                display: "block",
              }}
            >
              Enter Your Current Password
            </label>
            <input
              type="password"
              value={emailChangePassword}
              onChange={(e) => setEmailChangePassword(e.target.value)}
              placeholder="Enter your current password"
              style={{
                width: "100%",
                padding: "12px",
                border: "1px solid #ddd",
                borderRadius: "6px",
                fontSize: "14px",
                boxSizing: "border-box",
              }}
            />
            {/* Password validation error message */}
            {emailValidationErrors.password && (
              <div
                style={{
                  color: "#dc3545",
                  fontSize: "12px",
                  marginTop: "4px",
                  fontWeight: "500",
                }}
              >
                {emailValidationErrors.password}
              </div>
            )}
          </div>

          <div
            style={{ display: "flex", gap: "12px", justifyContent: "center" }}
          >
            <button
              type="button"
              onClick={handleEmailChangeModalClose}
              style={{
                padding: "10px 20px",
                background: "#6c757d",
                color: "#fff",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: "500",
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleEmailChangeSubmit}
              style={{
                padding: "10px 20px",
                background: "#007BFF",
                color: "#fff",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: "500",
              }}
            >
              {userDetails?.email ? "Change Email" : "Add Email"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Settings;
