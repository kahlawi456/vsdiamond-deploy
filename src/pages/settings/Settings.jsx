import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { db, auth, storage } from "../../backend/firebaseConfig";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import CustomAlert from "../../components/UI/molecules/alert/CustomAlert";
import SplashScreen from "../../components/UI/atoms/splash/SplashScreen"
import {  getAuth,
          signOut,
          updatePassword,
          updateEmail,
          sendEmailVerification,
          onAuthStateChanged } from "firebase/auth"

import TwoFactorModal from "../../components/TwoFactorModal";
import Modal from "react-modal";
import { send2FACode } from "../../services/twoFactorService";

import PropTypes from 'prop-types';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';

// Imports MUI Components
import {  Box,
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
          TextField } from "@mui/material"

// Import Organisms
import Sidebar from "../../components/UI/organisms/sidebar/Sidebar"
import ProfileSettings from "../../components/UI/organisms/settings/ProfileSettings"

// Import Molecules
import Header from "../../components/UI/organisms/header/logged-in/HeaderLoggedIn"

// Import Assets
import profile from "../../assets/user.png"
import camera from "../../assets/camera.png"

// Import Atoms
import Text from "../../components/UI/atoms/text/Text"
import ButtonComp from "../../components/UI/atoms/button/Button"
import TextFieldComp from "../../components/UI/atoms/text-fields/TextFieldComp"
import Icon from "../../components/UI/atoms/icon/Icon"

import { redirectIfNotLoggedIn } from "../../components/functions/redirectIfNotLoggedIn";

function formatDateMMDDYYYY(dateStr) {
  if (!dateStr) return "";
  const [year, month, day] = dateStr.split("-");
  return `${month}-${day}-${year}`;
}

// Add CSS keyframes for animations
const styles = `
  @keyframes pulse {
    0% { opacity: 1; }
    50% { opacity: 0.5; }
    100% { opacity: 1; }
  }
`;

// Inject styles into document head
if (typeof document !== 'undefined') {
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
    'aria-controls': `simple-tabpanel-${index}`,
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
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [twoFactorMethods, setTwoFactorMethods] = useState([]); // Array of selected methods: ["email"], ["sms"], ["email", "sms"], or []

  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [profilePictureUrl, setProfilePictureUrl] =  useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [pending2FAMethod, setPending2FAMethod] = useState(null); // Track pending method change

  const [showCustomAlert, setShowCustomAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [alertTitle, setAlertTitle] = useState("")
  const [alertImage, setAlertImage] = useState("");
  const [alertButton, setAlertButton] = useState("")
  const [alertButtonType, setAlertButtonType] = useState("false")
  const [alertLink, setAlertLink] = useState("")

  // Original 2FA settings for comparison
  const [originalTwoFactorEnabled, setOriginalTwoFactorEnabled] = useState(false);
  const [originalTwoFactorMethods, setOriginalTwoFactorMethods] = useState([]);

  // Success/Error modals
  const [successModal, setSuccessModal] = useState({ isOpen: false, message: '', verificationMethod: '' });
  const [errorModal, setErrorModal] = useState({ isOpen: false, message: '' });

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
    isOpen: false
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
              if (userData.twoFactorMethod.includes(',')) {
                const methods = userData.twoFactorMethod.split(',').filter(m => m.trim());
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
      // User document not found - user was removed, sign out and redirect
      console.error("User details not found.");
      try {
        await signOut(auth);
      } catch (error) {
        console.error('Error signing out removed user:', error);
      }
      navigate('/unauthorized', {
        state: {
          from: '/settings',
          message: 'Your account has been removed.'
        },
        replace: true
      });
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
  const handleInputChange = (field, value) => {
    setEditedDetails((prevDetails) => ({
      ...prevDetails,
      [field]: value,
    }));
  };
  // Handle save changes
const handleSave = async () => {
  if (user) {
    try {
      const userRef = doc(db, "users", user.uid);
      
      // Check if email or mobile were changed
      const emailChanged = editedDetails.email && editedDetails.email !== userDetails.email;
      const mobileChanged = editedDetails.contactNumber && editedDetails.contactNumber !== userDetails.contactNumber;
      
      // Handle email update with authEmail sync
      if (emailChanged) {
        const newEmail = editedDetails.email;
        
        // Update Firebase Auth email
        await updateEmail(user, newEmail);
        await sendEmailVerification(user);
        
        // Update Firestore with new email and reset emailVerified
        await updateDoc(userRef, {
          email: newEmail,
          authEmail: newEmail,
          emailVerified: "No",
          emailChangeStatus: "pending",
          emailChangeTimestamp: Date.now()
        });
        
        // Show success message
        setShowSuccessMessage(true);
        setTimeout(() => {
          setShowSuccessMessage(false);
        }, 3000);
        
        // Update local state
        setUserDetails(prev => ({
          ...prev,
          email: newEmail,
          authEmail: newEmail,
          emailVerified: "No"
        }));
      }
      
      // Handle mobile update (update only in Firestore, not Firebase Auth)
      if (mobileChanged) {
        await updateDoc(userRef, {
          contactNumber: editedDetails.contactNumber,
          mobile: editedDetails.contactNumber
        });
        
        setUserDetails(prev => ({
          ...prev,
          contactNumber: editedDetails.contactNumber,
          mobile: editedDetails.contactNumber
        }));
      }
      
      // Handle other field updates (excluding email and mobile)
      const otherFields = { ...editedDetails };
      if (emailChanged) {
        delete otherFields.email;
      }
      if (mobileChanged) {
        delete otherFields.contactNumber;
        delete otherFields.mobile;
      }
      
      // Update other fields
      if (Object.keys(otherFields).length > 0) {
        await updateDoc(userRef, otherFields);
        setUserDetails(prev => ({ ...prev, ...otherFields }));
      }
      
      setIsEditing(false);
      
      if (!emailChanged && !mobileChanged) {
        setShowSuccessMessage(true);
        setTimeout(() => {
          setShowSuccessMessage(false);
        }, 3000);
      }
      
    } catch (error) {
      console.error("Error updating profile:", error);
      setErrorModal({ isOpen: true, message: error.message || "Failed to update profile. Please try again." });
    }
  }
};

  // Handle profile picture upload
const handleImageUpload = async (event) => {
  const file = event.target.files[0];
  if (!file) return;

  // Validate file type
  if (!file.type.startsWith('image/')) {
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
    if (profilePictureUrl && profilePictureUrl !== "https://via.placeholder.com/50") {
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
      profilePictureUrl: downloadURL
    });

    // Update local state
    setProfilePictureUrl(downloadURL);
    setUserDetails(prev => ({ ...prev, profilePictureUrl: downloadURL }));
    
    setUploadError(null);
    
    // Reset the file input to allow re-uploading the same file
    event.target.value = '';
  } catch (error) {
    console.error("Error uploading image:", error);
    setUploadError("Failed to upload image. Please try again.");
    // Reset the file input on error as well
    event.target.value = '';
  } finally {
    setIsUploading(false);
  }
};

// Handle drag and drop
const handleDragOver = (e) => {
  e.preventDefault();
};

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
  if (!profilePictureUrl || profilePictureUrl === "https://via.placeholder.com/50") return;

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
      profilePictureUrl: null
    });

    // Update local state
    setProfilePictureUrl(null);
    setUserDetails(prev => ({ ...prev, profilePictureUrl: null }));
    
    // Reset the file input to allow re-uploading after deletion
    const fileInput = document.getElementById('profile-image-upload');
    if (fileInput) {
      fileInput.value = '';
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
    height: "100vh",
    backgroundColor: "#FDF9F3",
    // width: "100%"
  }

  const styleTabsContainer = {
    justifyContent: "start",
    alignItems: "center",
    padding: "0 0 20px 0",
    margin: "0 30px",
    width: "calc(100% - 60px)",
    borderBottom: "1px solid rgba(89, 84, 74, .2)",
  }

  const typographyStylesH2 = {
    color: "#C5A572",
  }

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

  // Force refresh user data when user changes (e.g., after sign-in with new email)
  useEffect(() => {
    if (user && user.uid) {
      // Add a small delay to ensure Firebase Auth is fully loaded
      const timeoutId = setTimeout(() => {
        fetchUserDetails(user.uid);
      }, 100);
      
      return () => clearTimeout(timeoutId);
    }
  }, [user?.uid, user?.email]);

  return (
    <div>
      {/* All Content */}
      <Box 
        sx={boxStylesContent}>

        {/* Sidebar */}
        <Sidebar
          fName={userDetails?.firstName}
          lName={userDetails?.lastName}
          email={userDetails?.email}/>

          {/*Grids */}
          <Grid
            container
            // rowSpacing={2}
            // columnSpacing={2}
            sx={{
              width: "100%",
              height: "100vh",
              // backgroundColor: "blue",
              "& .MuiGrid-item": {
                display: "flex",
                justifyContent: "center",
                // backgroundColor: "blue",
              },
            }}>

            {/* Main Content */}
            <Grid 
              size={{ 
                xs: 12, 
                sm: 12, 
                md: 12, 
                lg: 12, 
                xl: 12 
              }} 
              item
            >

              {/* Main Content */}
              <Box
                sx={{
                  width: "100%",
                  backgroundColor: "#FDF9F3",
                  height: "100%",
                }}>

                <Stack
                  direction="column"
                  spacing={2}>

                  <Header
                    page="Settings"
                    count={1}/>

                  <ProfileSettings/>

                </Stack>

              </Box>

            </Grid>

          </Grid>  

      </Box>

      <SplashScreen
        message={alertMessage}
        title={alertTitle}
        isOpen={showCustomAlert}
        image={alertImage}
        button={alertButton}
        buttonType={alertButtonType}
        destination={alertLink}
        onClose={() => setShowCustomAlert(false)}/>

          
    </div>
  );
};

export default Settings;