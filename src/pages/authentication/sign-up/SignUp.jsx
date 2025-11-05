import React, { useState, useEffect } from "react";
import app from "../../../backend/firebaseConfig";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { getFirestore, doc, setDoc, deleteDoc, getDocs, getDoc } from "firebase/firestore";
import {
  getAuth,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  fetchSignInMethodsForEmail,
  signOut,
  deleteUser,
} from "firebase/auth";
import { query, where, collection as firestoreCollection } from "firebase/firestore";

import Snackbar from "../../../components/UI/atoms/snackbar/Snackbar";
import CustomAlert from "../../../components/UI/molecules/alert/CustomAlert";


// Import Assets
import stars from "../../../assets/stars.png";
import back from "../../../assets/back.png";
import logo from "../../../assets/logo.png";

// Imports MUI Components
import { 
  Box, 
  Button, 
  Stack, 
  Typography, 
  Grid, 
  CircularProgress,
  Dialog,
  DialogContent,
  FormControl,
  MenuItem,
  Select as Selected
} from "@mui/material";
import { Email, CheckCircle, Close } from "@mui/icons-material";

// Import Atoms
import TextFieldComp from "../../../components/UI/atoms/text-fields/TextField";
import Icon from "../../../components/UI/atoms/icon/Icon";
import Text from "../../../components/UI/atoms/text/Text";

// Function to sync new dentist with existing closed dates
const syncDentistWithClosedDates = async (db, dentistUid) => {
  try {
    // Fetch existing closed dates
    const closedDaysRef = doc(db, "closedDays", "closedDates");
    const closedDaysSnap = await getDoc(closedDaysRef);
    
    if (!closedDaysSnap.exists()) return;
    
    const closedDates = closedDaysSnap.data().dates || [];
    if (closedDates.length === 0) return;
    
    // Generate all time slots for the day (9 AM - 6 PM, 30-minute intervals)
    const allTimeSlots = [];
    for (let hour = 9; hour < 18; hour++) {
      for (let minutes = 0; minutes < 60; minutes += 30) {
        const startMinutes = hour * 60 + minutes;
        const endMinutes = startMinutes + 30;
        
        // Skip if the slot would go beyond 6 PM
        if (endMinutes > 18 * 60) {
          continue;
        }
        
        const startHours = Math.floor(startMinutes / 60);
        const startMins = startMinutes % 60;
        const startAmpm = startHours >= 12 ? 'PM' : 'AM';
        const startDisplayHours = startHours % 12 || 12;
        const startTimeStr = `${startDisplayHours}:${startMins.toString().padStart(2, '0')} ${startAmpm}`;
        
        const endHours = Math.floor(endMinutes / 60);
        const endMins = endMinutes % 60;
        const endAmpm = endHours >= 12 ? 'PM' : 'AM';
        const endDisplayHours = endHours % 12 || 12;
        const endTimeStr = `${endDisplayHours}:${endMins.toString().padStart(2, '0')} ${endAmpm}`;
        
        allTimeSlots.push(`${startTimeStr} - ${endTimeStr}`);
      }
    }
    
    // For each closed date, add this dentist's unavailable slots
    for (const dateStr of closedDates) {
      const timeSlotsRef = doc(db, "unavailableTimeSlots", dateStr);
      await setDoc(timeSlotsRef, {
        [dentistUid]: allTimeSlots
      }, { merge: true });
    }
    
    console.log(`Synced dentist ${dentistUid} with ${closedDates.length} closed dates`);
  } catch (error) {
    console.error('Error syncing dentist with closed dates:', error);
  }
};


const SignUpPatient = () => {
  // state variables
  const [email, setEmail] = useState("");
  const [userPassword, setUserPassword] = useState("");
  const [userConfirmPassword, setUserConfirmPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [lastName, setLastName] = useState("");
  const [address, setAddress] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [civilStatus, setCivilStatus] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [showVerifyModal, setShowVerifyModal] = useState(false);
    const [isVerified, setIsVerified] = useState(false);
  const [showCustomAlert, setShowCustomAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isMobileOnly, setIsMobileOnly] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendError, setResendError] = useState("");
  const [isCheckingVerification, setIsCheckingVerification] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState("");
  const [redirectCountdown, setRedirectCountdown] = useState(3);

  // Validation error states
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const navigate = useNavigate();
  const location = useLocation();
  const auth = getAuth(app);
  const db = getFirestore(app);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const pendingKey = location.state?.pendingKey || null;
  const pendingType = location.state?.pendingType || null;

  // Auto-calculate age from birthdate
  useEffect(() => {
    if (birthDate) {
      const today = new Date();
      const birth = new Date(birthDate);
      let ageNow = today.getFullYear() - birth.getFullYear();
      const m = today.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
        ageNow--;
      }
      setAge(ageNow >= 0 ? ageNow : "");
    } else {
      setAge("");
    }
  }, [birthDate]);

  // regex pattern for email and password validation
  const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*]).+$/;

  // Validation function
  const validateField = (fieldName, value) => {
    const isPersonnel = pendingType && (pendingType === "DentistOwner" || pendingType === "AssociateDentist" || pendingType === "ClinicStaff");
    
    switch (fieldName) {
      case "email":
        // For personnel: email is required
        if (isPersonnel && !value) return "Email is required";
        // For patients: email is optional, but if provided, must be valid
        if (value && !emailPattern.test(value))
          return "Please enter a valid email address";
        return "";
      case "userPassword":
        if (!value) return "Password is required";
        if (value.length < 8)
          return "Password must be at least 8 characters long";
        if (!passwordPattern.test(value))
          return "Password must contain an uppercase letter, a lowercase letter, a number, and a special character";
        return "";
      case "userConfirmPassword":
        if (!value) return "Confirm Password is required";
        if (value !== userPassword) return "Passwords do not match";
        return "";
      case "firstName":
        if (!value) return "First Name is required";
        return "";
      case "lastName":
        if (!value) return "Last Name is required";
        return "";
      case "address":
        if (!value) return "Address is required";
        return "";
      case "contactNumber":
        // For personnel: mobile is required
        if (isPersonnel && !value) return "Mobile number is required";
        // For everyone: if provided, must be exactly 11 digits
        if (value && value.toString().length !== 11)
          return "Contact number must be exactly 11 digits";
        // Mobile numbers must start with '09'
        if (value && !value.toString().startsWith('09'))
          return "Mobile numbers must start with '09'";
        return "";
      case "birthDate":
        if (!value) return "Birthdate is required";
        if (new Date(value) > new Date())
          return "Birthdate must not be in the future";
        return "";
      case "age":
        if (!value) return "Age is required";
        return "";
      case "gender":
        if (!value) return "Gender is required";
        return "";
      default:
        return "";
    }
  };

  // Handle field blur (when user leaves a field)
  const handleBlur = (fieldName) => {
    setTouched((prev) => ({ ...prev, [fieldName]: true }));
    const value = {
      email,
      userPassword,
      userConfirmPassword,
      firstName,
      lastName,
      address,
      contactNumber,
      birthDate,
      age,
      gender,
    }[fieldName];
    const error = validateField(fieldName, value);
    setErrors((prev) => ({ ...prev, [fieldName]: error }));
  };

  // Handle field change
  const handleFieldChange = (fieldName, value) => {
    // Update the field value
    switch (fieldName) {
      case "email":
        setEmail(value);
        break;
      case "userPassword":
        setUserPassword(value);
        break;
      case "userConfirmPassword":
        setUserConfirmPassword(value);
        break;
      case "firstName":
        setFirstName(value);
        break;
      case "lastName":
        setLastName(value);
        break;
      case "address":
        setAddress(value);
        break;
      case "contactNumber":
        setContactNumber(value);
        break;
      case "birthDate":
        setBirthDate(value);
        break;
      case "age":
        setAge(value);
        break;
      case "gender":
        setGender(value);
        break;
    }

    // Clear error if field is touched and valid
    if (touched[fieldName]) {
      const error = validateField(fieldName, value);
      setErrors((prev) => ({ ...prev, [fieldName]: error }));
    }
  };

  // handleSubmit function to handle the form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Set loading state
    setIsLoading(true);

    // Mark all fields as touched
    const allFields = [
      "email",
      "userPassword",
      "userConfirmPassword",
      "firstName",
      "lastName",
      "address",
      "contactNumber",
      "birthDate",
      "age",
      "gender",
    ];
    const newTouched = {};
    allFields.forEach((field) => (newTouched[field] = true));
    setTouched(newTouched);

    // Validate all fields
    const newErrors = {};
    allFields.forEach((field) => {
      const value = {
        email,
        userPassword,
        userConfirmPassword,
        firstName,
        lastName,
        address,
        contactNumber,
        birthDate,
        age,
        gender,
      }[field];
      newErrors[field] = validateField(field, value);
    });
    setErrors(newErrors);

    // Check if there are any errors
    const hasErrors = Object.values(newErrors).some((error) => error !== "");
    if (hasErrors) {
      setIsLoading(false);
      return;
    }

    // Validate based on user type
    const isPersonnel = pendingType && (pendingType === "DentistOwner" || pendingType === "AssociateDentist" || pendingType === "ClinicStaff");
    
    if (isPersonnel) {
      // Clinic personnel MUST provide BOTH email AND mobile
      if (!email || !contactNumber) {
        setAlertMessage("Clinic personnel must provide both email address and mobile number.");
        setShowCustomAlert(true);
        setIsLoading(false);
        return;
      }
    } else {
      // Patients can provide either email OR mobile (or both)
      if (!email && !contactNumber) {
        setAlertMessage("Please provide either an email address or a mobile number.");
        setShowCustomAlert(true);
        setIsLoading(false);
        return;
      }
    }

    if (contactNumber && contactNumber.toString().length !== 11) {
      setAlertMessage(
        `Invalid contact number. Must not be less than or greater than 11 digits. Contact number only contains ${
          contactNumber.toString().length
        } digits.`
      );
      setShowCustomAlert(true);
      setIsLoading(false);
      return;
    }

    if (contactNumber && !contactNumber.toString().startsWith('09')) {
      setAlertMessage("Invalid mobile number. Mobile numbers must start with '09'.");
      setShowCustomAlert(true);
      setIsLoading(false);
      return;
    }

    if (email && !emailPattern.test(email)) {
      setAlertMessage("Invalid email. Please enter a valid email address.");
      setShowCustomAlert(true);
      setIsLoading(false);
      return;
    }

    if (userPassword.toString().length < 8) {
      setAlertMessage("Password must be at least 8 characters long.");
      setShowCustomAlert(true);
      setIsLoading(false);
      return;
    }
    if (!passwordPattern.test(userPassword)) {
      setAlertMessage(
        "Password must contain an uppercase letter, a lowercase letter, a number, and a special character."
      );
      setShowCustomAlert(true);
      setIsLoading(false);
      return;
    }

    if (userPassword !== userConfirmPassword) {
      setAlertMessage("Passwords do not match.");
      setShowCustomAlert(true);
      setIsLoading(false);
      return;
    }

    try {
      // Check if mobile number is already in use
      if (contactNumber) {
        const mobileQuery = query(
          firestoreCollection(db, "users"),
          where("mobile", "==", contactNumber)
        );
        const mobileSnapshot = await getDocs(mobileQuery);
        
        if (!mobileSnapshot.empty) {
          setAlertMessage("This mobile number is already registered. Please use a different mobile number or sign in.");
          setShowCustomAlert(true);
          setIsLoading(false);
          return;
        }
      }
      
      // Determine authEmail based on email and mobile
      let authEmail = email;
      let shouldSendVerification = true;

      // If no email but has mobile (mobile-only signup)
      if (!email && contactNumber) {
        authEmail = `${contactNumber}@mobileuser.dentalapp.com`;
        shouldSendVerification = false;
      }

      // If both email and mobile, use email
      if (email && contactNumber) {
        authEmail = email;
        shouldSendVerification = true;
      }

      // Check if the auth email is already in use
      const methods = await fetchSignInMethodsForEmail(auth, authEmail);
      if (methods.length > 0) {
        setAlertMessage("This email is already in use. Please use a different email or sign in.");
        setShowCustomAlert(true);
        setIsLoading(false);
        return;
      }

      // Create the user in Firebase Authentication
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        authEmail,
        userPassword
      );
      const user = userCredential.user;

      try {
        // Save the user info in Firestore with retry logic
        const createFirestoreDoc = async (retries = 3) => {
          for (let attempt = 1; attempt <= retries; attempt++) {
            try {
              await setDoc(doc(db, "users", user.uid), {
                uid: user.uid,
                firstName,
                middleName,
                lastName,
                address,
                contactNumber,
                civilStatus,
                birthDate,
                age,
                gender,
                email: email || "",
                mobile: contactNumber || "",
                authEmail: authEmail,
                userType: 
                  pendingType ? pendingType : "Patient",
                role: 
                  pendingType ? pendingType : "Patient",
                emailVerified: shouldSendVerification ? "No" : "MobileOnly",
                createdAt: new Date().toISOString(), // Add timestamp for tracking
              });
              
              console.log("Firestore document created successfully");
              return; // Success, exit retry loop
            } catch (error) {
              console.error(`Firestore document creation attempt ${attempt} failed:`, error);
              
              if (attempt === retries) {
                // All retries failed, throw error
                throw new Error(`Failed to create Firestore document after ${retries} attempts: ${error.message}`);
              }
              
              // Wait before retrying (exponential backoff)
              await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
            }
          }
        };

        // Attempt to create Firestore document with retries
        await createFirestoreDoc();

        // If this is a dentist (DentistOwner or AssociateDentist), sync with existing closed dates
        if (pendingType === "DentistOwner" || pendingType === "AssociateDentist") {
          try {
            await syncDentistWithClosedDates(db, user.uid);
          } catch (syncError) {
            console.error("Error syncing dentist with closed dates:", syncError);
            // Don't fail signup if sync fails, but log it
          }
        }

        // Remove the pendingPersonnel entry if present
        if (pendingKey) {
          try {
            await deleteDoc(doc(db, "pendingPersonnel", pendingKey));
          } catch (deleteError) {
            console.error("Error deleting pendingPersonnel:", deleteError);
            // Don't fail signup if this fails, but log it
          }
        }

        // Only show verification modal if Firestore document was created successfully
        if (shouldSendVerification) {
          setShowVerifyModal(true);
          try {
            await sendEmailVerification(user);
            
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
          } catch (error) {
            console.error("Error sending initial verification email:", error);
            // If initial send fails, don't set cooldown - let user try resend immediately
            // The error will be handled by the resend handler if user clicks resend
          }
        } else {
          // Mobile-only users: skip verification modal and go to dashboard
          setIsMobileOnly(true);
          setIsLoading(false);
          navigate("/dashboard", { replace: true });
          return;
        }

      } catch (firestoreError) {
        // If Firestore document creation failed, clean up the Auth user
        console.error("Failed to create Firestore document:", firestoreError);
        
        try {
          // Attempt to delete the Firebase Auth user to maintain consistency
          await deleteUser(user);
          console.log("Cleaned up Firebase Auth user due to Firestore creation failure");
        } catch (deleteAuthError) {
          console.error("Failed to delete Auth user during cleanup:", deleteAuthError);
          // If we can't delete the Auth user, at least sign them out
          try {
            await signOut(auth);
          } catch (signOutError) {
            console.error("Failed to sign out during cleanup:", signOutError);
          }
        }
        
        // Re-throw error to be caught by outer catch block
        throw new Error(`Failed to create user account. Please try again. ${firestoreError.message}`);
      }
    } catch (error) {
      // Handle errors
      setIsLoading(false);
      if (error.code === "auth/email-already-in-use") {
        setAlertMessage(
          "This email is already in use. Please use a different email or sign in."
        );
        setShowCustomAlert(true);
      } else {
        console.error("Error during registration:", error);
        setAlertMessage(
          "An error occurred during registration. Please try again."
        );
        setShowCustomAlert(true);
      }
    }
  };

  // Poll for verification status
  useEffect(() => {
    let interval;
    if (showVerifyModal) {
      interval = setInterval(async () => {
        if (!auth.currentUser) {
          clearInterval(interval);
          return;
        }
        await auth.currentUser.reload();
        if (auth.currentUser && auth.currentUser.emailVerified) {
          setIsVerified(true);
          // Update emailVerified to Yes in Firestore
          if (auth.currentUser && auth.currentUser.uid) {
            await setDoc(
              doc(db, "users", auth.currentUser.uid),
              { emailVerified: "Yes" },
              { merge: true }
            );
          }
          clearInterval(interval);
          
          // Start countdown timer
          let countdown = 3;
          setRedirectCountdown(countdown);
          const countdownInterval = setInterval(() => {
            countdown--;
            setRedirectCountdown(countdown);
            if (countdown <= 0) {
              clearInterval(countdownInterval);
              navigate("/dashboard");
            }
          }, 1000);
        }
      }, 2000); // check every 2 seconds
    }
    return () => clearInterval(interval);
  }, [showVerifyModal, auth, navigate]);

  // Handle resend verification email
  const handleResendVerification = async () => {
    if (!auth.currentUser || resendCooldown > 0) return;

    setIsResending(true);
    setResendError("");
    
    // Set cooldown to 60 seconds (always 60s)
    setResendCooldown(60);
    
    // Start cooldown timer immediately
    const timer = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    
    try {
      await sendEmailVerification(auth.currentUser);
      setResendSuccess(true);
      setTimeout(() => setResendSuccess(false), 3000);
    } catch (error) {
      console.error("Error sending verification email:", error);
      
      // Handle Firebase rate limiting errors - still use 60s cooldown
      if (error.code === "auth/too-many-requests") {
        // Keep the 60s cooldown that's already running
        setResendError("Too many requests. Please wait before trying again.");
        setTimeout(() => setResendError(""), 4000);
      } else {
        // Clear cooldown for other errors
        clearInterval(timer);
        setResendCooldown(0);
        setResendError("Failed to send verification email. Please try again.");
        setTimeout(() => setResendError(""), 4000);
      }
    } finally {
      setIsResending(false);
    }
  };

  const handleSignInWithMobile = async () => {
    try {
      // Sign out the current user if they're authenticated
      if (auth.currentUser) {
        await signOut(auth);
      }
      // Navigate to sign-in page
      navigate('/sign-in');
    } catch (error) {
      console.error("Error signing out:", error);
      // Still navigate to sign-in even if sign out fails
      navigate('/sign-in');
    }
  };

  // Handle verification status check
  const handleCheckVerification = async () => {
    setIsCheckingVerification(true);
    setVerificationStatus("");
    
    try {
      if (auth.currentUser) {
        await auth.currentUser.reload();
        if (auth.currentUser.emailVerified) {
          setIsVerified(true);
          // Update emailVerified to Yes in Firestore
          await setDoc(
            doc(db, "users", auth.currentUser.uid),
            { emailVerified: "Yes" },
            { merge: true }
          );
          
          // Start countdown timer
          let countdown = 3;
          setRedirectCountdown(countdown);
          const countdownInterval = setInterval(() => {
            countdown--;
            setRedirectCountdown(countdown);
            if (countdown <= 0) {
              clearInterval(countdownInterval);
              navigate("/dashboard");
            }
          }, 1000);
        } else {
          setVerificationStatus("Your email is not yet verified. Please check your inbox and click the verification link.");
          setTimeout(() => setVerificationStatus(""), 5000);
        }
      }
    } catch (error) {
      console.error("Error checking verification:", error);
      setVerificationStatus("Unable to check verification status. Please try again.");
      setTimeout(() => setVerificationStatus(""), 5000);
    } finally {
      setIsCheckingVerification(false);
    }
  };

  // Styling
  const buttonStylesContainedDark = {
    color: "#FDF9F3",
    backgroundColor: "#C5A572",
    fontSize: "14px",
    borderRadius: "50px",
    padding: "15px 30px",
    textTransform: "none",
    width: "100%",
    "&:hover": {
      color: "#FFFFFF",
      backgroundColor: "#8F7049",
    },
  };

  // Styling for the text field label
  const styleTextSelect = {
    color: "#2C251E",
    fontWeight: "100",
    fontSize: "14px",
    padding: "5px 0",
  };

  return (
    <div>
      {/* Head Section */}
      <head>
        <title>VSDiamond Dental Clinic - Sign Up</title>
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
        }}
      >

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
            overflow: "auto",
            height: "100%",
            padding: "15px",
            margin: "0 20px",
            // border: "1px solid black",
            // background-color: "cadetblue",
            backgroundColor: "#FEFEFE",
            boxShadow: "0 0 1px 0.1px #2E2D2D",
            borderRadius: 3,
            zIndex: "1",
          }}
        >
          {/* All Wrapper */}
          <Stack
            direction="column"
            sx={{
              height: "100%",
              justifyContent: "space-between",
              // border: "1px solid black",
            }}
          >
            {/* Header Container */}
            <Box
              sx={{
                display: "flex",
                // border: "1px solid black",
              }}
            >
              {/* Link to Home Page*/}
              <Link
                to="/#"
                className="links"
                style={{
                  textDecoration: "none",
                }}
              >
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
                  }}
                >
                  {/* Image */}
                  <img
                    src={back}
                    alt="home"
                    className="back-text"
                    style={{
                      transition: "filter 0.2s, width 0.2s, height 0.2s",
                    }}
                  />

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
                    }}
                  >
                    Home
                  </Typography>
                </Box>
              </Link>
            </Box>

            {/* Body Container */}
            <Box
              sx={{
                justifyItems: "center",
                // border: "1px solid black"
              }}
            >
              {/* Logo Container */}
              <Box>
                <img src={logo} alt="logo" className="logos" />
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
                }}
              >
                Create an Account
              </Typography>


              {/* Forms Container */}
              <Stack
                spacing={4}
                sx={{
                  // backgroundColor: "aqua",
                  width: "90%",
                  textAlign: "center",
                  marginTop: "20px",
                }}
              >
                <form onSubmit={handleSubmit} style={{ width: "100%" }}>
                  {/*Grids */}
                  <Grid
                    container
                    rowSpacing={2}
                    columnSpacing={2}
                    sx={{
                      // backgroundColor: "blue",
                      display: "flex",
                      "& .MuiGrid-item": {
                        // display: "flex",
                        justifyContent: "center",
                        // backgroundColor: "blue",
                      },
                    }}
                  >
                    {/* Email Address */}
                    <Grid size={{ xs: 12, sm: 4, md: 4, lg: 4, xl: 4 }} item>
                      <TextFieldComp
                        label="Email Address"
                        type="email"
                        requires={pendingType && pendingType !== "Patient"}
                        value={email || ""}
                        maxLength={100}
                        onChange={(e) =>
                          handleFieldChange("email", e.target.value)
                        }
                        onBlur={() => handleBlur("email")}
                        error={touched.email && errors.email}
                        helperText={touched.email && errors.email}
                      />
                    </Grid>

                    {/* Password */}
                    <Grid size={{ xs: 12, sm: 4, md: 4, lg: 4, xl: 4 }} item>
                      <TextFieldComp
                        label="Password"
                        type={showPassword ? "text" : "password"}
                        requires={true}
                        value={userPassword || ""}
                        maxLength={100}
                        onChange={(e) =>
                          handleFieldChange("userPassword", e.target.value)
                        }
                        onBlur={() => handleBlur("userPassword")}
                        error={touched.userPassword && errors.userPassword}
                        helperText={touched.userPassword && errors.userPassword}
                        showPasswordToggle={true}
                        showPassword={showPassword}
                        onTogglePassword={() => setShowPassword(!showPassword)}
                      />
                    </Grid>

                    {/* Confirm Password */}
                    <Grid size={{ xs: 12, sm: 4, md: 4, lg: 4, xl: 4 }} item>
                      <TextFieldComp
                        label="Confirm Password"
                        type={showConfirmPassword ? "text" : "password"}
                        requires={true}
                        value={userConfirmPassword || ""}
                        maxLength={100}
                        onChange={(e) =>
                          handleFieldChange(
                            "userConfirmPassword",
                            e.target.value
                          )
                        }
                        onBlur={() => handleBlur("userConfirmPassword")}
                        showPasswordToggle={true}
                        showPassword={showConfirmPassword}
                        onTogglePassword={() => setShowConfirmPassword(!showConfirmPassword)}
                        error={touched.userConfirmPassword && errors.userConfirmPassword}
                        helperText={touched.userConfirmPassword && errors.userConfirmPassword}
                      />
                    </Grid>

                    {/* First Name */}
                    <Grid size={{ xs: 12, sm: 4, md: 4, lg: 4, xl: 4 }} item>
                      <TextFieldComp
                        label="First Name"
                        type="text"
                        requires={true}
                        value={firstName || ""}
                        maxLength={100}
                        onChange={(e) =>
                          handleFieldChange("firstName", e.target.value)
                        }
                        onBlur={() => handleBlur("firstName")}
                        error={touched.firstName && errors.firstName}
                        helperText={touched.firstName && errors.firstName}
                      />
                    </Grid>

                    {/* Middle Name */}
                    <Grid size={{ xs: 12, sm: 4, md: 4, lg: 4, xl: 4 }} item>
                      <TextFieldComp
                        label="Middle Name"
                        type="text"
                        requires={false}
                        value={middleName || ""}
                        maxLength={100}
                        onChange={(e) => setMiddleName(e.target.value)}
                      />
                    </Grid>

                    {/* Last Name */}
                    <Grid size={{ xs: 12, sm: 4, md: 4, lg: 4, xl: 4 }} item>
                      <TextFieldComp
                        label="Last Name"
                        type="text"
                        requires={true}
                        value={lastName || ""}
                        maxLength={100}
                        onChange={(e) =>
                          handleFieldChange("lastName", e.target.value)
                        }
                        onBlur={() => handleBlur("lastName")}
                        error={touched.lastName && errors.lastName}
                        helperText={touched.lastName && errors.lastName}
                      />
                    </Grid>

                    {/* Mobile Number */}
                    <Grid size={{ xs: 12, sm: 4, md: 4, lg: 4, xl: 4 }} item>
                      <TextFieldComp
                        label="Mobile Number"
                        type="text"
                        requires={pendingType && pendingType !== "Patient"}
                        value={contactNumber || ""}
                        maxLength={11}
                        onChange={(e) => {
                          const value = e.target.value
                            .replace(/\D/g, "")
                            .slice(0, 11);
                          handleFieldChange("contactNumber", value);
                        }}
                        onBlur={() => handleBlur("contactNumber")}
                        error={touched.contactNumber && errors.contactNumber}
                        helperText={touched.contactNumber && errors.contactNumber}
                      />
                    </Grid>

                    {/* Address */}
                    <Grid size={{ xs: 12, sm: 8, md: 8, lg: 8, xl: 8 }} item>
                      <TextFieldComp
                        label="Address"
                        type="text"
                        requires={true}
                        value={address || ""}
                        maxLength={100}
                        onChange={(e) =>
                          handleFieldChange("address", e.target.value)
                        }
                        onBlur={() => handleBlur("address")}
                        error={touched.address && errors.address}
                        helperText={touched.address && errors.address}
                      />
                    </Grid>

                    {/* Civil Status */}
                    <Grid size={{ xs: 12, sm: 6, md: 6, lg: 6, xl: 6 }} item>
                      <Box textAlign="start">
                        {/* TextField Container */}
                        <Stack direction="column">
                          {/* Text */}
                          <Typography variant="h3" sx={styleTextSelect}>
                            Civil Status
                          </Typography>

                          <FormControl
                                  sx={{
                                    minWidth: "100px",
                                    height: "53px"
                                  }}
                                >
                                  <Selected
                                    maxWidth
                                    labelId="demo-simple-select-label"
                                    id="demo-simple-select"
                                    value={civilStatus}
                                    onChange={(e) => 
                                      setCivilStatus(e.target.value)
                                    }
                                    sx={{
                                      height: "53px",
                                      // maxWidth: "100%",
                                      fontSize: "14px",
                                      "& .MuiSelect-select": {
                                        padding: "10px 15px",
                                        color: "#2C251E",
                                      },
                                      "& .MuiOutlinedInput-notchedOutline": {
                                        border:
                                          "2px solid rgba(197,165,114,0.4)",
                                        borderRadius: "8px",
                                      },
                                      "&:hover .MuiOutlinedInput-notchedOutline":
                                        {
                                          borderColor: "rgba(197,165,114,0.9)",
                                        },
                                      "&.Mui-focused .MuiOutlinedInput-notchedOutline":
                                        {
                                          borderColor: "rgba(197,165,114,1)",
                                        },
                                      "& .MuiSvgIcon-root": {
                                        color: "#2C251E",
                                      },
                                    }}
                                    MenuProps={{
                                      PaperProps: {
                                        sx: {
                                          backgroundColor: "#FEFEFE",
                                          color: "#2C251E",
                                          borderRadius: "10px",
                                          marginTop: "10px",
                                          border:
                                            "1.5px solid rgba(197,165,114,0.6)",

                                          "& .MuiMenuItem-root": {
                                            fontSize: "14px",
                                            borderRadius: "6px",
                                            "&:hover": {
                                              backgroundColor:
                                                "rgba(197,165,114,0.2)",
                                            },
                                          },

                                          "& .MuiMenuItem-root.Mui-selected, & .MuiMenuItem-root.Mui-selected:hover":
                                            {
                                              backgroundColor:
                                                "rgba(44,37,30,0.9) !important",
                                              color: "#FEFEFE !important",
                                              borderRadius: "0px !important",
                                              "& .MuiListItemButton-root": {
                                                borderRadius: "0px !important",
                                              },
                                            },

                                          "& .MuiList-root .Mui-selected": {
                                            borderRadius: "0px !important",
                                          },

                                          "& .MuiMenuItem-root:first-of-type": {
                                            borderTopLeftRadius: "6px",
                                            borderTopRightRadius: "6px",
                                          },

                                          "& .MuiMenuItem-root:last-of-type": {
                                            borderBottomLeftRadius: "6px",
                                            borderBottomRightRadius: "6px",
                                          },
                                        },
                                      },
                                    }}
                                  >
                                    <MenuItem value="Single">Single</MenuItem>
                                    <MenuItem value="Married">Married</MenuItem>
                                    <MenuItem value="Widowed">Widowed</MenuItem>
                                    <MenuItem value="Divorced">Divorced</MenuItem>
                                    <MenuItem value="Separated">Separated</MenuItem>
                                  </Selected>
                                </FormControl>
                        </Stack>
                      </Box>
                    </Grid>

                    {/* Gender */}
                    <Grid size={{ xs: 12, sm: 6, md: 6, lg: 6, xl: 6 }} item>
                      <Box textAlign="start">
                        {/* TextField Container */}
                        <Stack direction="column">
                          {/* Text */}
                          <Typography variant="h3" sx={styleTextSelect}>
                            Gender
                          </Typography>
                          <FormControl
                                  sx={{
                                    minWidth: "100px",
                                    height: "53px"
                                  }}
                                >
                                  <Selected
                                    maxWidth
                                    labelId="demo-simple-select-label"
                                    id="demo-simple-select"
                                    value={gender}
                                    onChange={(e) =>
                                      handleFieldChange("gender", e.target.value)
                                    }
                                    onBlur={() => handleBlur("gender")}
                                    sx={{
                                      height: "53px",
                                      // maxWidth: "100%",
                                      fontSize: "14px",
                                      "& .MuiSelect-select": {
                                        padding: "10px 15px",
                                        color: "#2C251E",
                                      },
                                      "& .MuiOutlinedInput-notchedOutline": {
                                        border:
                                          "2px solid rgba(197,165,114,0.4)",
                                        borderRadius: "8px",
                                      },
                                      "&:hover .MuiOutlinedInput-notchedOutline":
                                        {
                                          borderColor: "rgba(197,165,114,0.9)",
                                        },
                                      "&.Mui-focused .MuiOutlinedInput-notchedOutline":
                                        {
                                          borderColor: "rgba(197,165,114,1)",
                                        },
                                      "& .MuiSvgIcon-root": {
                                        color: "#2C251E",
                                      },
                                    }}
                                    MenuProps={{
                                      PaperProps: {
                                        sx: {
                                          backgroundColor: "#FEFEFE",
                                          color: "#2C251E",
                                          borderRadius: "10px",
                                          marginTop: "10px",
                                          border:
                                            "1.5px solid rgba(197,165,114,0.6)",

                                          "& .MuiMenuItem-root": {
                                            fontSize: "14px",
                                            borderRadius: "6px",
                                            "&:hover": {
                                              backgroundColor:
                                                "rgba(197,165,114,0.2)",
                                            },
                                          },

                                          "& .MuiMenuItem-root.Mui-selected, & .MuiMenuItem-root.Mui-selected:hover":
                                            {
                                              backgroundColor:
                                                "rgba(44,37,30,0.9) !important",
                                              color: "#FEFEFE !important",
                                              borderRadius: "0px !important",
                                              "& .MuiListItemButton-root": {
                                                borderRadius: "0px !important",
                                              },
                                            },

                                          "& .MuiList-root .Mui-selected": {
                                            borderRadius: "0px !important",
                                          },

                                          "& .MuiMenuItem-root:first-of-type": {
                                            borderTopLeftRadius: "6px",
                                            borderTopRightRadius: "6px",
                                          },

                                          "& .MuiMenuItem-root:last-of-type": {
                                            borderBottomLeftRadius: "6px",
                                            borderBottomRightRadius: "6px",
                                          },
                                        },
                                      },
                                    }}
                                  >
                                    <MenuItem value="Male">Male</MenuItem>
                                    <MenuItem value="Female">Female</MenuItem>
                                    <MenuItem value="Other">Other</MenuItem>
                                  </Selected>
                                </FormControl>
                        </Stack>
                      </Box>
                    </Grid>

                    {/* Birthdate */}
                    <Grid size={{ xs: 8, sm: 8, md: 8, lg: 8, xl: 8 }} item>
                      <Box textAlign="start">
                        <Stack direction="column">
                          <Typography variant="h3" sx={styleTextSelect}>
                            Birthdate
                          </Typography>
                          <input
                            type="date"
                            value={birthDate || ""}
                            max={new Date().toISOString().split("T")[0]}
                            onInput={(e) => {
                              // Ensure year doesn't exceed 4 digits
                              const value = e.target.value;
                              const parts = value.split('-');
                              if (parts[0] && parts[0].length > 4) {
                                e.target.value = parts[0].slice(0, 4) + (parts[1] ? '-' + parts[1] : '') + (parts[2] ? '-' + parts[2] : '');
                              }
                            }}
                            onChange={(e) => {
                              const value = e.target.value;
                              handleFieldChange("birthDate", value);
                              // Clear error immediately if valid
                              if (value && new Date(value) <= new Date()) {
                                setErrors((prev) => ({ ...prev, birthDate: "" }));
                              }
                            }}
                            style={{
                              width: '100%',
                              height: '54px',
                              padding: '10px 15px',
                              border: (errors.birthDate && touched.birthDate) 
                                ? '2px solid #f44336' 
                                : '2px solid rgba(197, 165, 114, 0.4)',
                              borderRadius: '10px',
                              fontSize: '14px',
                              backgroundColor: '#fff',
                              color: '#2C251E',
                              outline: 'none',
                              boxSizing: 'border-box',
                            }}
                            onFocus={(e) => {
                              e.target.style.borderColor = 'rgba(197, 165, 114, 0.8)';
                            }}
                            onBlur={(e) => {
                              e.target.style.borderColor = (errors.birthDate && touched.birthDate) 
                                ? '#f44336' 
                                : 'rgba(197, 165, 114, 0.4)';
                              handleBlur("birthDate");
                            }}
                          />
                          {touched.birthDate && errors.birthDate && (
                            <Typography sx={{ color: '#f44336', fontSize: '12px', marginTop: '4px' }}>
                              {errors.birthDate}
                            </Typography>
                          )}
                        </Stack>
                      </Box>
                    </Grid>

                    {/* Age */}
                    <Grid size={{ xs: 4, sm: 4, md: 4, lg: 4, xl: 4 }} item>
                      <TextFieldComp
                        label="Age"
                        type="text"
                        requires={true}
                        value={age ? String(age) : ""}
                        maxLength={999}
                        onChange={(e) => {}}
                        onBlur={() => handleBlur("age")}
                        error={touched.age && errors.age}
                        helperText={touched.age && errors.age}
                        state={true}
                        nonClickable={true}
                      />
                    </Grid>

                    <Button
                      type="submit"
                      variant="contained"
                      disabled={isLoading}
                      sx={{
                        width: "100%",
                        background: isLoading ? "#8F7049" : "#C5A572",
                        color: "#fff",
                        fontWeight: 600,
                        fontSize: 18,
                        border: "none",
                        borderRadius: 24,
                        padding: "12px 0",
                        marginTop: 8,
                        cursor: isLoading ? "not-allowed" : "pointer",
                        transition: "background 0.2s",
                        textTransform: "none",
                        "&:hover": {
                          backgroundColor: isLoading ? "#8F7049" : "#8F7049",
                        },
                        "&:disabled": {
                          backgroundColor: "#8F7049",
                          color: "#fff",
                        },
                      }}
                    >
                      {isLoading ? (
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                          <CircularProgress size={20} sx={{ color: "#fff" }} />
                          <span>Creating Account...</span>
                        </Box>
                      ) : (
                        "Get Started →"
                      )}
                    </Button>
                  </Grid>
                </form>
              </Stack>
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
                  margin: "20px",
                  textDecoration: "none",
                  "&:hover .back-text": {
                    width: "30px",
                    height: "30px",
                  },
                  "&:hover .home-text": {
                    fontSize: "16px",
                  },
                }}
              >
                {/* Text */}
                <Typography
                  variant="h3"
                  sx={{
                    color: "#2C251E",
                    fontWeight: "300",
                    fontSize: "14px",
                  }}
                >
                  Already have an account?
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
                  }}
                >
                  {/* Link  */}
                  <Link to="/sign-in" className="link">
                    Sign In
                  </Link>
                </Button>
              </Box>
            </Box>
          </Stack>
        </Box>
      </Box>

      <CustomAlert
        message={alertMessage}
        isOpen={showCustomAlert}
        onClose={() => setShowCustomAlert(false)}
      />

      <Dialog
        open={showVerifyModal}
        maxWidth="xs"
        PaperProps={{
          sx: {
            padding: "20px",
            borderRadius: 2,
            backgroundColor: "#FEFEFE",
            minWidth: "200px",
          }
        }}
        BackdropProps={{
          sx: {
            backgroundColor: "rgba(0, 0, 0, 0.6)",
          }
        }}
      >
        <DialogContent 
          sx={{
            justifyContent: "center",
            textAlign: "center",
            alignContent: "center",
            justifyItems: "center",
            padding: "20px",}}
          >
            {!isVerified ? (
              <Box
                sx={{
                  width: "60px",
                  height: "60px",
                  backgroundColor: "rgba(46, 45, 45, 0.1)",
                  borderRadius: "150px",
                  padding: "20px",
                }}
              >
                <Icon
                  src={require("../../../assets/icons/mail.png")}
                  size="large"/> 
              </Box>
            ) : (
              <Box
                sx={{
                  width: "60px",
                  height: "60px",
                  backgroundColor: "rgba(46, 45, 45, 0.1)",
                  borderRadius: "150px",
                  padding: "20px",
                }}
              >
                <Icon
                  src={require("../../../assets/approve.png")}
                  size="large"/> 
              </Box>
            )}

            <Box
              sx={{
                mt: "20px"
              }}>
              <Text
                text={!isVerified ? "Verify Your Email" : "Email Verified!"}
                variant={!isVerified ? "headerh2" : "success"}/>
            </Box>

            {!isVerified ? (
              <Stack 
                spacing={3} 
                alignItems="center"
                sx={{
                  mt: "20px"
                }}
              >
                <Box>
                  <Typography
                    variant="signUpModalText"
                  >
                    Please check your email inbox at 
                    <Typography
                      variant="signUpModalText"
                      sx={{

                        padding: "0 4px",
                        fontWeight: "600"
                      }}
                    >
                      {email}
                    </Typography>
                    and click on the provided link to verify your email. If you didn't receive the email,
                    <Typography
                      onClick={handleResendVerification}
                      // disabled={isResending || resendCooldown > 0}
                      variant={ resendCooldown ? "signUpModalResendDisabled" : "signUpModalResend"}
                      sx={{
                        textDecoration: "underline",
                        cursor: "pointer"
                      }}
                    >
                      {isResending ? (
                          "sending..."
                      ) : resendCooldown > 0 ? (
                        `resend in ${resendCooldown}s`
                      ) : (
                        "click here to resend."
                      )}
                    </Typography>
                  </Typography>
                </Box>

                {/* "Already verified?" text and Sign-in button */}
                <Typography
                  sx={{
                    color: "#2C251E",
                    fontSize: "14px",
                    fontWeight: "400",
                    marginTop: "20px",
                  }}
                >
                  Already verified?
                </Typography>

                <Button
                  variant="contained"
                  onClick={async () => {
                    // Sign out the user first before navigating to sign-in
                    // This ensures they're not automatically signed in when they reach sign-in page
                    try {
                      if (auth.currentUser) {
                        await signOut(auth);
                      }
                    } catch (error) {
                      console.error("Error signing out:", error);
                    }
                    navigate("/sign-in");
                  }}
                  sx={{
                    color: "#FDF9F3",
                    backgroundColor: "#C5A572",
                    fontSize: "14px",
                    borderRadius: "50px",
                    padding: "12px 30px",
                    width: "100%",
                    maxWidth: "280px",
                    textTransform: "none",
                    "&:hover": {
                      backgroundColor: "#8F7049",
                    },
                  }}
                >
                  Sign-in
                </Button>

                {/* Show "or" and mobile sign-in option if user has mobile number */}
                {contactNumber && (
                  <>
                    <Typography
                      sx={{
                        color: "#666",
                        fontSize: "14px",
                        margin: "0 !important",
                        padding: "0 !important"
                      }}
                    >
                      or
                    </Typography>

                    <Button
                      variant="outlined"
                      onClick={handleSignInWithMobile}
                      sx={{
                        color: "#C5A572",
                        borderColor: "#C5A572",
                        fontSize: "14px",
                        borderRadius: "50px",
                        padding: "12px 30px",
                        width: "100%",
                        maxWidth: "280px",
                        textTransform: "none",
                        marginTop: "4px !important",
                        "&:hover": {
                          backgroundColor: "rgba(197, 165, 114, 0.1)",
                          borderColor: "#8F7049",
                        },
                      }}
                    >
                      Sign-in as {contactNumber}
                    </Button>
                  </>
                )}

                <Box
                  sx={{
                    textDecoration: "none",
                    display: "flex",
                    flexDirection: "row",
                    ":hover": {
                      opacity: 0.5
                    }
                  }}
                >

                  <Link 
                    to={"/#"} 
                    className="link"
                  >
                    <Stack
                      direction="row"
                      spacing={0}
                      sx={{
                        alignItems: "center",
                          display: "flex",
                          flexDirection: "row",
                          textDecoration: "none"
                      }}
                    >
                      <Icon
                        src={require("../../../assets/back.png")}
                        size="small"/>
                      
                      <Typography 
                        variant="h2"
                        sx={{
                          color: "#2C251E",
                          fontSize: "14px",
                          fontWeight: "300",
                          padding: "15px 0",
                          // border: "1px solid aqua",
                          textDecoration: "none"
                        }}
                      >
                        Back to Home
                      </Typography>

                    </Stack>
                  </Link>
                </Box>

              </Stack>
            ) : (
              <Box 
                sx={{ 
                  textAlign: "center" 
                }}
              >

                <Box
                  sx={{
                    pt: "10px",
                    pb: "25px"
                  }}
                >
                  <Text
                    text="Your email has been successfully verified!"
                    variant="signUpModalText"/>
                </Box>
                
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1 }}>
                  <CircularProgress size={16} sx={{ color: "#558363" }} />
                  <Typography
                    variant="success"
                    sx={{
                      color: "#558363",
                      fontWeight: 500,
                      fontSize: "13px",
                    }}
                  >
                    Redirecting in {redirectCountdown} seconds...
                  </Typography>
                </Box>
              </Box>
            )}
        </DialogContent>
      </Dialog>

      <Snackbar
        open={verificationStatus || resendError}
        message={verificationStatus || resendError || null}
        background="error"
      />

      <Snackbar
        open={resendSuccess}
        message={"Verification email sent successfully!" || null}
        background="success"
      />

    </div>
  );
};

export default SignUpPatient;