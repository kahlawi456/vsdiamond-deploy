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
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import Modal from "react-modal";

import { PLACEHOLDERS } from "../../utils/placeholders";

// Import Firebase Systems
import { db } from "../../backend/firebaseConfig";
import { getAuth, signOut, onAuthStateChanged } from "firebase/auth";
import {
  doc,
  getDoc,
  collection,
  updateDoc,
  onSnapshot,
  deleteField,
  getDocs,
  deleteDoc,
} from "firebase/firestore";

// Import Customized Components
import {
  markNotificationAsRead,
  deleteNotification,
  addNotification,
} from "../../components/NotifyComp";
import SplashScreen from "../../components/UI/atoms/splash/SplashScreen";
import ButtonComp from "../../components/UI/atoms/button/Button";
// import {  markNotificationAsRead,
//           deleteNotification,
//           addNotification,
//           //encodeEmail,
// } from "../../components/NotifyComp";

// Import Organisms
import Sidebar from "../../components/UI/organisms/sidebar/Sidebar";
import Header from "../../components/UI/organisms/header/logged-in/HeaderLoggedIn";

// Import Atoms
import Text from "../../components/UI/atoms/text/Text";
import Icon from "../../components/UI/atoms/icon/Icon";
import Fab from "../../components/UI/atoms/fab/Fab";

// Import Molecules
import Notification from "../../components/UI/molecules/notification/Notification";

// Import Functions
import { fetchUserDetails } from "../../components/functions/fetchUserDetails";
import { notifyFirstUser } from "../../components/functions/notifyFirstUser";
import { redirectIfNotLoggedIn } from "../../components/functions/redirectIfNotLoggedIn";
import Select from "../../components/UI/atoms/select/Select";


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
  Drawer,
  IconButton,
  TableContainer,
  Table,
  TableHead,
  TableRow,
  TableCell,
  Paper,
  TableBody,
  TableFooter,
  Tooltip,
  InputLabel,
  MenuItem,
  FormControl,
  Select as Selected,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Pagination,
} from "@mui/material";

import { styled } from "@mui/material/styles";
import { tooltipClasses } from "@mui/material/Tooltip";

// Import Assets
import notification from "../../assets/notification.png";
import calendar from "../../assets/calendar.png";
import clock from "../../assets/clock.png";
import status from "../../assets/status.png";
import check from "../../assets/check.png";
import trash from "../../assets/delete.png";
import appointments from "../../assets/icons/appointment.png";
import money from "../../assets/icons/money.png";
import patients from "../../assets/icons/patients.png";
import pending from "../../assets/icons/pending.png";

import AlertShortMessage from "../../components/UI/molecules/alert/AlertShortMessage";
import TextFieldComp from "../../components/UI/atoms/text-fields/TextField";
import AlertComp from "../../components/UI/molecules/alert/AlertComp";
import Snackbar from "../../components/UI/atoms/snackbar/Snackbar";

/**
 * Dashboard for displaying patient info.
 *
 * @component
 * @param {Object} props - Component props.
 * @param {string} props.patientName - The name of the patient.
 * @param {number} props.age - The age of the patient.
 * @returns {JSX.Element} The rendered dashboard.
 */

function formatDateMMDDYYYY(dateStr) {
  if (!dateStr) return "";
  const [year, month, day] = dateStr.split("-");
  return `${month}-${day}-${year}`;
}

function formatDateLong(dateStr) {
  if (!dateStr) return "";
  const [year, month, day] = dateStr.split("-");
  const date = new Date(year, month - 1, day);
  const monthNames = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"];
  return `${monthNames[date.getMonth()]} ${day}, ${year}`;
}


function formatDuration(minutes) {
  if (minutes === null || minutes === undefined || minutes === "") return "N/A";
  const m = Number(minutes);
  if (isNaN(m)) return `${minutes} minutes`;
  if (m < 60) return `${m} minute${m !== 1 ? "s" : ""}`;
  const hours = Math.floor(m / 60);
  const mins = m % 60;
  if (mins === 0) return `${hours} hour${hours !== 1 ? "s" : ""}`;
  return `${hours} hour${hours !== 1 ? "s" : ""} and ${mins} minute${mins !== 1 ? "s" : ""}`;
}

const CustomWidthTooltip = styled(({ className, ...props }) => (
  <Tooltip {...props} classes={{ popper: className }} />
))({
  [`& .${tooltipClasses.tooltip}`]: {
    maxWidth: 200,
    padding: "10px",
    fontSize: "12px",
  },
});

const CustomWidthTooltipHistory = styled(({ className, ...props }) => (
  <Tooltip {...props} classes={{ popper: className }} />
))({
  [`& .${tooltipClasses.tooltip}`]: {
    maxWidth: 200,
    padding: "10px",
    fontSize: "12px",
  },
});

const Dashboard = () => {
  const navigate = useNavigate();
  const auth = getAuth();

  // Government ID options for dropdown
  const governmentIdOptions = [
    { id: 1, name: "Philippine Identification Card (PhilSys ID / National ID)" },
    { id: 2, name: "Philippine Passport" },
    { id: 3, name: "Driver's License (LTO)" },
    { id: 4, name: "Unified Multi-Purpose Identification Card (UMID)" },
    { id: 5, name: "Social Security System Identification Card (SSS ID)" },
    { id: 6, name: "Government Service Insurance System Electronic Card (GSIS eCard / GSIS ID)" },
    { id: 7, name: "Professional Regulation Commission Identification Card (PRC ID)" },
    { id: 8, name: "Philippine Postal Identification Card (Postal ID)" },
    { id: 9, name: "Voter's Identification Card / Voter's Certification (Commission on Elections or COMELEC)" },
    { id: 10, name: "National Bureau of Investigation Clearance (NBI Clearance)" },
    { id: 11, name: "Police Clearance Certificate" },
    { id: 12, name: "Senior Citizen Identification Card (Senior Citizen ID)" },
    { id: 13, name: "Person with Disability Identification Card (PWD ID)" },
    { id: 14, name: "Overseas Workers Welfare Administration Identification Card (OWWA ID / OWWA eCard)" },
    { id: 15, name: "Overseas Filipino Worker Identification Card (OFW ID)" },
    { id: 16, name: "Seafarer's Identification and Record Book (SIRB / Seaman's Book)" },
    { id: 17, name: "Alien Certificate of Registration Identity Card (ACR I-Card)" },
    { id: 18, name: "Firearms License Identification Card (Philippine National Police or PNP Firearms ID)" },
    { id: 19, name: "Armed Forces of the Philippines Identification Card (AFP ID)" },
    { id: 20, name: "Philippine Veterans Affairs Office Identification Card (PVAO ID)" },
    { id: 21, name: "Barangay Identification Card (Barangay ID)" },
    { id: 22, name: "Philippine Health Insurance Corporation Identification Card (PhilHealth ID)" },
    { id: 23, name: "Taxpayer Identification Number Identification Card (TIN ID / BIR ID)" },
    { id: 24, name: "Student Identification Card (Student ID)" },
    { id: 25, name: "Employee Identification Card (Employee ID)" }
  ];

  // Authentication state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [userDataLoading, setUserDataLoading] = useState(true); // Track if user data is fully loaded

  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  // pending appointments modal state
  const [showPendingModal, setShowPendingModal] = useState(false);
  const [pendingAppointments, setPendingAppointments] = useState([]);
  const [pendingModalShown, setPendingModalShown] = useState(false);
  const [currentUserUid, setCurrentUserUid] = useState(null);
  const [totalPendingAppointments, setTotalPendingAppointments] = useState(0);
  const [pendingRangeType, setPendingRangeType] = useState("30");

  // widget states
  const [totalAppointments, setTotalAppointments] = useState(0);
  const [totalIncome, setTotalIncome] = useState(0);
  const [newPatients, setNewPatients] = useState(0);
  const [returningPatients, setReturningPatients] = useState(0);
  const [popularServices, setPopularServices] = useState([]);
  const [appointmentsDaysRange, setAppointmentsDaysRange] = useState(30);
  const [incomeDaysRange, setIncomeDaysRange] = useState(30);
  const [patientsDaysRange, setPatientsDaysRange] = useState(30);
  const [latestDaysRange, setLatestDaysRange] = useState(30);
  const [popularDaysRange, setPopularDaysRange] = useState(30);
  const [appointmentsRangeType, setAppointmentsRangeType] = useState("30");
  const [incomeRangeType, setIncomeRangeType] = useState("30");
  const [patientsRangeType, setPatientsRangeType] = useState("30");
  const [latestRangeType, setLatestRangeType] = useState("30");
  const [popularRangeType, setPopularRangeType] = useState("30");
  const [widgetsTotalAppointments, setWidgetsTotalAppointments] =
    React.useState("");

  const handleChangeSelect = (event) => {
    setWidgetsTotalAppointments(event.target.value);
  };

  // Handler to read notification button result
  const handleNotificationToggle = (result) => {
    setShowNotifications((prev) => !prev);
  };

  const formatDentistName = (dentistName) => {
    if (!dentistName) return "N/A";
    // Remove (Owner) and (Associate) from dentist names
    return dentistName.replace(/\s*\(Owner\)|\s*\(Associate\)/g, "");
  };

  const [treatmentHistory, setTreatmentHistory] = useState([]);
  const [nextAppointment, setNextAppointment] = useState(null);
  const [latestPatientAppointments, setLatestPatientAppointments] = useState(
    []
  );
  const [latestAppointments, setLatestAppointments] = useState([]);
  const [selectedServices, setSelectedServices] = useState([]);
  const [userDetails, setUserDetails] = useState(null);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const NOTIFICATIONS_PAGE_SIZE = 10;
  const [notifPage, setNotifPage] = useState(1);
  // reset to page 1 when modal opens
  useEffect(() => {
    if (showNotificationsModal) setNotifPage(1);
  }, [showNotificationsModal]);
  
  const [showAppointmentModal, setShowAppointmentModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(null);
  const [showCancelAppointmentModal, setShowCancelAppointmentModal] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [isAddInsuranceLoading, setIsAddInsuranceLoading] = useState(false);
  const [isSaveInsuranceLoading, setIsSaveInsuranceLoading] = useState(false);
  const [isCancelInsuranceLoading, setIsCancelInsuranceLoading] = useState(false);
  const [isCancelAppointmentLoading, setIsCancelAppointmentLoading] = useState(false);
  const [isKeepAppointmentLoading, setIsKeepAppointmentLoading] = useState(false);
  const [isCancelAppointmentButtonLoading, setIsCancelAppointmentButtonLoading] = useState(false);
  const [hasInsurance, setHasInsurance] = useState(false);
  const [treatmentHistoryLoading, setTreatmentHistoryLoading] = useState(true);
  const [insuranceDetails, setInsuranceDetails] = useState({
    provider: "",
    policyNumber: "",
    groupNumber: "",
    relationship: "",
  });
  const [insuranceMessage, setInsuranceMessage] = useState("");

  const [showCustomAlert, setShowCustomAlert] = useState(false);
  const [showInsuranceAlert, setShowInsuranceAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [alertTitle, setAlertTitle] = useState("");
  const [alertImage, setAlertImage] = useState("");
    const [user, setCurrentUser] = useState(null);
  const [alertButton, setAlertButton] = useState("");
  const [alertButtonType, setAlertButtonType] = useState("false");
  const [alertLink, setAlertLink] = useState("");

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [snack, setSnack] = useState(false);
  const [message, setMessage] = useState("");

  const [iconSrc, setIconSrc] = useState(
    require("../../assets/icons/help.png")
  );
  const [iconSrcHistory, setIconSrcHistory] = useState(
    require("../../assets/icons/help.png")
  );

  // Calculate unread notifications count (excluding welcome notifications)
  const unreadCount = notifications.filter(
    (notification) => 
      !notification.read &&
      !(notification.message.toLowerCase().includes('welcome') &&
        notification.message.toLowerCase().includes('first notification'))
  ).length;
  // const unreadCount = 100;

  // Function to fetch completed appointments (treatment history)

  /**
   *
   * @param {string} uid - The user fetch completed appointments
   * @description Fetches the complete  appointment
   */
  const fetchCompletedAppointments = (uid) => {
    // Get all appointment documents (dates)
    const appointmentsRef = collection(db, "appointments");

    onSnapshot(
      appointmentsRef,
      (snapshot) => {
        let completedAppointments = [];

        snapshot.forEach((dateDoc) => {
          const dateData = dateDoc.data();

          // Iterate through all appointments for this date
          Object.entries(dateData).forEach(([appointmentId, appointment]) => {
            // Check if this appointment belongs to the current user and is completed
            if (
              (appointment.patientId === uid || appointment.id === uid) &&
              appointment.status === "Completed"
            ) {
              // Ensure the appointment has all required fields
              const processedAppointment = {
                id: appointmentId,
                ...appointment,
                // Ensure services is always an array
                services: Array.isArray(appointment.services)
                  ? appointment.services
                  : [appointment.services || "Service"],
              };
              completedAppointments.push(processedAppointment);
            }
          });
        });

        // Sort by date and limit to the latest 3
        const sortedAppointments = completedAppointments.sort(
          (a, b) => new Date(b.date) - new Date(a.date)
        );
        setTreatmentHistory(sortedAppointments.slice(0, 3));
        setTreatmentHistoryLoading(false);
      },
      (error) => {
        console.error("Dashboard: Error fetching appointments:", error);
        setTreatmentHistory([]);
        setTreatmentHistoryLoading(false);
      }
    );
  };

  const fetchLatestPatientAppointments = (uid) => {
    // Only fetch if user is authenticated
    if (!uid) {
      return;
    }

    // Get all appointment documents (dates)
    const appointmentsRef = collection(db, "appointments");

    onSnapshot(
      appointmentsRef,
      (snapshot) => {
        let upcomingAppointments = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0); // Set to start of day for accurate comparison

        snapshot.forEach((dateDoc) => {
          const dateData = dateDoc.data();
          // Iterate through all appointments for this date
          Object.entries(dateData).forEach(([appointmentId, appointment]) => {
            const appointmentDate = new Date(appointment.date);
            appointmentDate.setHours(0, 0, 0, 0); // Set to start of day for accurate comparison

            if (
              appointment.patientId === uid &&
              (appointment.status === "Pending" ||
                appointment.status === "Approved" ||
                appointment.status === "Confirmed") &&
              appointmentDate >= today // Only include future or today's appointments
            ) {
              upcomingAppointments.push({ id: appointmentId, ...appointment });
            }
          });
        });

       // Sort by date descending (latest on top) and limit to the top 3
       const sortedAppointments = upcomingAppointments
          .sort((a, b) => parseAppointmentDateTime(a) - parseAppointmentDateTime(b))
          .slice(0, 3);

        setLatestPatientAppointments(sortedAppointments);
      },
      (error) => {
        console.error("Dashboard: Error fetching latest appointments:", error);
        setLatestPatientAppointments([]);
        // Don't show error to user if it's a permission error during redirect
        if (error.code !== "permission-denied") {
          console.error("Failed to fetch latest patient appointments");
        }
      }
    );
  };

  // Mark notification as read
  /**
   * Marks a notification as read.
   * @param {string} notificationId - The notification ID.
   */
  const handleMarkAsRead = (notificationId) => {
    if (!auth.currentUser || !notificationId) return;
    markNotificationAsRead(auth.currentUser, notificationId);
    setNotifications((prevNotifications) =>
      prevNotifications.map((notification) =>
        notification.id === notificationId
          ? { ...notification, read: true }
          : notification
      )
    );
  };

  // Function to handle appointment actions
  /**
   * Handles appointment actions (view, modify, etc).
   * @param {object} appointment - The appointment object.
   * @param {string} action - The action to perform.
   */
  const handleAppointmentAction = (appointment, action) => {
    setSelectedAppointment(appointment);
    setDropdownOpen(null);

    if (action === "view") {
      setHasInsurance(false);
      setInsuranceDetails(
        appointment.insuranceDetails || {
          name: "",
          companyName: "",
          contactNumber: "",
          hmoCard: "",
          hmoAccountNumber: "",
          validGovernmentID: "",
          validGovernmentIDNumber: "",
          birthdate: "",
          relationship: "",
        }
      );
      setShowAppointmentModal(true);
    }
  };

  // Function to update appointment insurance information
  /**
   * Updates insurance information for an appointment.
   * @param {object} updatedDetails - The updated insurance details.
   */
  const updateAppointmentInsurance = async (updatedDetails) => {
    if (!selectedAppointment) return;

    try {
      // Update the appointment in the correct date-based structure
      const appointmentRef = doc(db, "appointments", selectedAppointment.date);
      const updateData = {
        [`${selectedAppointment.id}.hasInsurance`]:
          updatedDetails?.hasInsurance || false,
        [`${selectedAppointment.id}.insuranceDetails`]:
          updatedDetails?.hasInsurance ? updatedDetails : null,
      };

      await updateDoc(appointmentRef, updateData);
      // Do NOT close the modal or clear selectedAppointment here
      // setShowAppointmentModal(false);
      // setSelectedAppointment(null);
      // UI update and message logic remains
    } catch (error) {
      console.error("Error updating appointment:", error);
      alert("Failed to update appointment. Please try again.");
    }
  };

  /**
   * Formats a time string to 12-hour format with AM/PM.
   * @param {string} timeStr - The time string to format.
   * @returns {string} The formatted time.
   */
  // Function to toggle dropdown
  const toggleDropdown = (appointmentId) => {
    setDropdownOpen(dropdownOpen === appointmentId ? null : appointmentId);
  };

  /**
   * Formats a time string to 12-hour format with AM/PM.
   * @param {string} timeStr - The time string to format.
   * @returns {string} The formatted time.
   */
  function formatTimeConsistent(timeStr) {
    if (!timeStr) return "N/A";
    // If it's already in 12-hour format with AM/PM, return as is
    if (timeStr.includes("AM") || timeStr.includes("PM")) {
      return timeStr;
    }
    // If it's in 24-hour format, convert to 12-hour
    if (timeStr.includes(":")) {
      const [hours, minutes] = timeStr.split(":");
      const hour = parseInt(hours, 10);
      const ampm = hour >= 12 ? "PM" : "AM";
      const displayHour = hour % 12 || 12;
      const displayMinutes = minutes.padStart(2, "0");
      return `${displayHour}:${displayMinutes} ${ampm}`;
    }
    return timeStr;
  }

  // MASTER Authentication and Data Listener - Consolidated from 7 separate listeners
  useEffect(() => {
    let unsubscribeNotifications = null;
    let unsubscribeCompletedAppointments = null;
    let unsubscribeNextAppointment = null;
    
    // Track when both data sources are loaded
    let treatmentHistoryLoaded = false;
    let appointmentsLoaded = false;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Always clear previous user data and show loading state on auth change
        // This prevents showing stale data from previous sessions
        const previousUid = currentUserUid;
        
        // Clear all data immediately when user changes or on first load
        if (previousUid !== user.uid || !previousUid) {
          setUserDetails(null);
          setNextAppointment(null);
          setLatestPatientAppointments([]);
          setTreatmentHistory([]);
        }
        
        // Always set loading to true until we confirm current user's data is loaded
        setUserDataLoading(true);
        setTreatmentHistoryLoading(true);
        
        // Reset loading trackers for new user
        treatmentHistoryLoaded = false;
        appointmentsLoaded = false;
        
        // Set authentication state
        setIsAuthenticated(true);
        setAuthLoading(false);
        
        // Store current UID to verify data belongs to this user
        const currentUid = user.uid;
        setCurrentUserUid(currentUid);
        
        // Check session for modal state
        const shown = sessionStorage.getItem(`pendingModalShown_${user.uid}`) === "true";
        setPendingModalShown(shown);
        
        // Fetch user details
        fetchUserDetails(setUserDetails);
        notifyFirstUser();
        
        // Fetch latest patient appointments
        fetchLatestPatientAppointments(user.uid);
        
        // Fetch user details for sidebar
        const userRef = doc(db, "users", user.uid);
        const snapshot = await getDoc(userRef);
        if (snapshot.exists()) {
          const userData = snapshot.data();
          if (userData.userType === "DentistOwner" || userData.role === "DentistOwner") {
            setUserDetails(userData);
          }
        }
        
        // Fetch treatment history and next appointment with proper cleanup
        const appointmentsRef = collection(db, "appointments");

        // Completed appointments listener
        unsubscribeCompletedAppointments = onSnapshot(
          appointmentsRef,
          async (snapshot) => {
            let completedAppointments = [];

            // Collect completed appointments first
            const appointmentsToProcess = [];
            snapshot.forEach((dateDoc) => {
              const dateData = dateDoc.data();
              Object.entries(dateData).forEach(
                ([appointmentId, appointment]) => {
                  if (
                    (appointment.patientId === user.uid ||
                      appointment.id === user.uid) &&
                    appointment.status === "Completed"
                  ) {
                    appointmentsToProcess.push({
                      id: appointmentId,
                      ...appointment,
                      services: Array.isArray(appointment.services)
                        ? appointment.services
                        : [appointment.services || "Service"],
                    });
                  }
                }
              );
            });

            // Fetch dentist profile pictures for completed appointments
            const appointmentsWithDentistInfo = await Promise.all(
              appointmentsToProcess.map(async (appointment) => {
                if (appointment.dentistId) {
                  try {
                    const dentistRef = doc(db, "users", appointment.dentistId);
                    const dentistSnapshot = await getDoc(dentistRef);
                    if (dentistSnapshot.exists()) {
                      const dentistData = dentistSnapshot.data();
                      return {
                        ...appointment,
                        dentistProfilePicture:
                          dentistData.profilePictureUrl || null,
                      };
                    }
                  } catch (error) {
                    console.error(
                      "Error fetching dentist profile for completed appointment:",
                      error
                    );
                  }
                }
                return appointment;
              })
            );

            const sortedAppointments = appointmentsWithDentistInfo.sort(
              (a, b) => new Date(b.date) - new Date(a.date)
            );
            // Verify data belongs to current user before setting
            const appointmentsForUser = sortedAppointments.filter(appt => 
              appt.patientId === currentUid || appt.userId === currentUid
            );
            setTreatmentHistory(appointmentsForUser.slice(0, 3));
            treatmentHistoryLoaded = true;
            
            // Only set loading to false when BOTH data sources are loaded
            if (appointmentsLoaded && auth.currentUser?.uid === currentUid) {
              setTimeout(() => {
                if (auth.currentUser?.uid === currentUid) {
                  setTreatmentHistoryLoading(false);
                  setUserDataLoading(false);
                }
              }, 100);
            }
            // Keep treatmentHistoryLoading true if appointments aren't loaded yet
          },
          (error) => {
            console.error("Dashboard: Error fetching appointments:", error);
            setTreatmentHistory([]);
            treatmentHistoryLoaded = true;
            
            // Only set loading to false when BOTH data sources are loaded (even on error)
            if (appointmentsLoaded && auth.currentUser?.uid === currentUid) {
              setTimeout(() => {
                if (auth.currentUser?.uid === currentUid) {
                  setTreatmentHistoryLoading(false);
                  setUserDataLoading(false);
                }
              }, 100);
            }
            // Keep treatmentHistoryLoading true if appointments aren't loaded yet
          }
        );

        // Next appointment listener
        unsubscribeNextAppointment = onSnapshot(
          appointmentsRef,
          async (snapshot) => {
            let upcomingAppointments = [];
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            // Collect appointments first
            const appointmentsToProcess = [];
            snapshot.forEach((dateDoc) => {
              const dateData = dateDoc.data();
              Object.entries(dateData).forEach(
                ([appointmentId, appointment]) => {
                  const appointmentDate = new Date(appointment.date);
                  appointmentDate.setHours(0, 0, 0, 0);
                  if (
                    (appointment.patientId === user.uid ||
                      appointment.id === user.uid) &&
                    (appointment.status === "Scheduled" ||
                      appointment.status === "Pending" ||
                      appointment.status === "Confirmed") &&
                    appointmentDate >= today
                  ) {
                    appointmentsToProcess.push({
                      id: appointmentId,
                      ...appointment,
                    });
                  }
                }
              );
            });

            // Fetch dentist profile pictures for each appointment
            const appointmentsWithDentistInfo = await Promise.all(
              appointmentsToProcess.map(async (appointment) => {
                if (appointment.dentistId) {
                  try {
                    const dentistRef = doc(db, "users", appointment.dentistId);
                    const dentistSnapshot = await getDoc(dentistRef);
                    if (dentistSnapshot.exists()) {
                      const dentistData = dentistSnapshot.data();
                      return {
                        ...appointment,
                        dentistProfilePicture:
                          dentistData.profilePictureUrl || null,
                      };
                    }
                  } catch (error) {
                    console.error("Error fetching dentist profile:", error);
                  }
                }
                return appointment;
              })
            );

           // Sort descending so the latest date appears on top
            const sortedUpcoming = appointmentsWithDentistInfo.sort(
            (a, b) => parseAppointmentDateTime(a) - parseAppointmentDateTime(b)
           );
            // Verify appointments belong to current user before setting
            const userAppointments = sortedUpcoming.filter(appt => 
              appt.patientId === currentUid || appt.userId === currentUid
            );
            
            setNextAppointment(userAppointments[0] || null);
            setLatestPatientAppointments(userAppointments);
            appointmentsLoaded = true;
            
            // Check if both data sources are loaded and set loading states to false
            if (treatmentHistoryLoaded && auth.currentUser?.uid === currentUid) {
              setTimeout(() => {
                if (auth.currentUser?.uid === currentUid) {
                  setTreatmentHistoryLoading(false);
                  setUserDataLoading(false);
                }
              }, 100);
            }
          }
        );

        // Notifications listener
        const notificationsRef = collection(
          db,
          "notifications",
          user.uid,
          "userNotifications"
        );
        unsubscribeNotifications = onSnapshot(
          notificationsRef,
          (snapshot) => {
            const fetchedNotifications = [];
            snapshot.forEach((doc) => {
              fetchedNotifications.push({
                id: doc.id,
                ...doc.data(),
              });
            });
            setNotifications(fetchedNotifications);
          },
          (error) => {
            // Silently handle permission errors during sign-out
            if (error.code === "permission-denied") {
              console.log("Notifications listener stopped due to sign-out");
              return;
            }
            console.error("Error fetching notifications:", error);
          }
        );
      } else {
        // User signed out - reset all state
        setIsAuthenticated(false);
        setAuthLoading(false);
        setTreatmentHistoryLoading(true);
        setTreatmentHistory([]);
        setNextAppointment(null);
        setLatestPatientAppointments([]);
        setNotifications([]);
        setUserDetails(null);
        setCurrentUserUid(null);
        setPendingModalShown(false);
        
        // Clear session storage
        if (currentUserUid) {
          sessionStorage.removeItem(`pendingModalShown_${currentUserUid}`);
        }
        
        // Redirect to sign-in if not authenticated
        redirectIfNotLoggedIn(setShowCustomAlert, navigate);
        
        // Unsubscribe from all listeners if active
        if (unsubscribeNotifications) {
          unsubscribeNotifications();
          unsubscribeNotifications = null;
        }
        if (unsubscribeCompletedAppointments) {
          unsubscribeCompletedAppointments();
          unsubscribeCompletedAppointments = null;
        }
        if (unsubscribeNextAppointment) {
          unsubscribeNextAppointment();
          unsubscribeNextAppointment = null;
        }
      }
    });

    return () => {
      unsubscribe();
      if (unsubscribeNotifications) {
        unsubscribeNotifications();
      }
      if (unsubscribeCompletedAppointments) {
        unsubscribeCompletedAppointments();
      }
      if (unsubscribeNextAppointment) {
        unsubscribeNextAppointment();
      }
    };
  }, [auth, navigate]);

  function parseAppointmentDateTime(appt) {
  // date source: appt.date or appt._dateKey (YYYY-MM-DD)
  const dateStr = appt.date || appt._dateKey || "";
  const dateParts = String(dateStr).split("-");
  let year = 1970, month = 1, day = 1;
  if (dateParts.length === 3) {
    year = Number(dateParts[0]) || year;
    month = Number(dateParts[1]) || month;
    day = Number(dateParts[2]) || day;
  } else {
    const parsed = new Date(dateStr);
    if (!isNaN(parsed)) {
      year = parsed.getFullYear();
      month = parsed.getMonth() + 1;
      day = parsed.getDate();
    }
  }

  // time source: startTime, time, or empty
  const timeStrRaw = String(appt.startTime || appt.time || "").trim();
  // take first part if it's a range "08:00 - 09:00"
  const timeStr = timeStrRaw.includes("-")
    ? timeStrRaw.split("-")[0].trim()
    : timeStrRaw;

  // parse time (supports "HH:mm", "H:mm AM/PM", "H AM/PM", "HHmm")
  let hours = 0, minutes = 0;
  if (timeStr) {
    const ampmMatch = /(\d{1,2}):?(\d{0,2})\s*(AM|PM)/i.exec(timeStr);
    if (ampmMatch) {
      hours = parseInt(ampmMatch[1], 10) || 0;
      minutes = parseInt(ampmMatch[2] || "0", 10) || 0;
      const isPM = /PM/i.test(ampmMatch[3]);
      if (isPM && hours < 12) hours += 12;
      if (!isPM && hours === 12) hours = 0;
    } else {
      const hhmm = /(\d{1,2}):(\d{2})/.exec(timeStr);
      if (hhmm) {
        hours = parseInt(hhmm[1], 10) || 0;
        minutes = parseInt(hhmm[2], 10) || 0;
      } else {
        const numeric = /^\d{1,4}$/.exec(timeStr.replace(/:/g, ""));
        if (numeric) {
          const s = numeric[0];
          if (s.length <= 2) {
            hours = parseInt(s, 10) || 0;
            minutes = 0;
          } else {
            hours = parseInt(s.slice(0, s.length - 2), 10) || 0;
            minutes = parseInt(s.slice(-2), 10) || 0;
          }
        }
      }
    }
  }

  const dt = new Date(year, (month || 1) - 1, day || 1, hours || 0, minutes || 0, 0, 0);
  return dt;
}

function parseNotificationDate(notif) {
  if (!notif) return new Date(0);
  const ts = notif.createdAt || notif.date || notif.timestamp || notif.timeStamp;
  if (!ts) return new Date(0);

  if (typeof ts.toDate === "function") {
    try { return ts.toDate(); } catch (e) { }
  }

  if (typeof ts === "object" && ts.seconds) {
    return new Date(ts.seconds * 1000);
  }

  if (typeof ts === "number") {
    return ts > 1e12 ? new Date(ts) : new Date(ts * 1000);
  }

  try {
    const d = new Date(String(ts));
    if (!isNaN(d)) return d;
  } catch (e) {}

  return new Date(0);
}

function formatNotificationDate(notif) {
  const dt = parseNotificationDate(notif);
  if (!dt || isNaN(dt.getTime())) return "";
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  const yyyy = dt.getFullYear();
  return `${mm}-${dd}-${yyyy}`;
}

function formatNotificationTime(notif) {
  const dt = parseNotificationDate(notif);
  if (!dt || isNaN(dt.getTime())) return "";
  return dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function normalizeMessageDates(msg) {
  if (!msg) return msg;
  return String(msg).replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, (_m, y, mo, d) => `${mo}-${d}-${y}`);
}

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownOpen && !event.target.closest(".dropdown-container")) {
        setDropdownOpen(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [dropdownOpen]);

  // Removed: Duplicate listener - now handled in master listener above

  // Removed: Duplicate listener - now handled in master listener above
  // Removed: Duplicate listener - notifications now handled in master listener above

  // Removed: Duplicate listener - user details now handled in master listener above

  // Removed: Duplicate listener - modal state now handled in master listener above

  // --- Fetch pending appointments for the next 3 days and show modal after sign in ---
  useEffect(() => {
    if (!currentUserUid || pendingModalShown) return;

    const fetchPending = async () => {
      const today = new Date();
      const next3Days = [];
      for (let i = 0; i < 3; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() + i);
        const yyyy = date.getFullYear();
        const mm = String(date.getMonth() + 1).padStart(2, "0");
        const dd = String(date.getDate()).padStart(2, "0");
        next3Days.push(`${yyyy}-${mm}-${dd}`);
      }

      let allPending = [];
      for (const dateStr of next3Days) {
        try {
          const apptDoc = await getDoc(doc(db, "appointments", dateStr));
          if (apptDoc.exists()) {
            const data = apptDoc.data();
            Object.entries(data).forEach(([id, appt]) => {
              if (appt.status === "Pending" || appt.status === "New") {
                allPending.push({
                  ...appt,
                  id,
                  date: dateStr,
                });
              }
            });
          }
        } catch (err) {
          // ignore missing docs
        }
      }
      setPendingAppointments(allPending);
      if (allPending.length > 0) {
        setShowPendingModal(true);
        setPendingModalShown(true);
        sessionStorage.setItem(`pendingModalShown_${currentUserUid}`, "true");
      }
    };

    fetchPending();
  }, [currentUserUid, pendingModalShown, db]);

  // When modal is closed, keep it closed until next sign-in
  const handleClosePendingModal = () => {
    setShowPendingModal(false);
    setPendingModalShown(true);
    if (currentUserUid) {
      sessionStorage.setItem(`pendingModalShown_${currentUserUid}`, "true");
    }
  };

  // Delete notification
  const handleDeleteNotification = (notificationId) => {
    if (!auth.currentUser || !notificationId) return;
    deleteNotification(auth.currentUser, notificationId);
    setNotifications((prevNotifications) =>
      prevNotifications.filter(
        (notification) => notification.id !== notificationId
      )
    );
  };

  const handleDeleteAllNotifications = () => {
    if (!auth.currentUser) return;
    notifications
      .filter(notification => 
        !(notification.message.toLowerCase().includes('welcome') &&
          notification.message.toLowerCase().includes('first notification'))
      )
      .forEach((notification) => {
      deleteNotification(auth.currentUser, notification.id);
    });
    // Update local state to remove non-welcome notifications
    setNotifications(notifications.filter(notification => 
      notification.message.toLowerCase().includes('welcome') &&
      notification.message.toLowerCase().includes('first notification')
    ));
  };

  // Handler for opening cancel appointment modal
  const handleCancelAppointment = async () => {
    setIsCancelAppointmentButtonLoading(true);
    
    // Add a small delay to show loading state
    await new Promise(resolve => setTimeout(resolve, 500));
    
    setShowCancelAppointmentModal(true);
    setShowAppointmentModal(false);
    
    setIsCancelAppointmentButtonLoading(false);
  };

  // Handler for going back to appointment details modal
  const handleGoBackToAppointment = async () => {
    setIsKeepAppointmentLoading(true);
    
    // Add a small delay to show loading state
    await new Promise(resolve => setTimeout(resolve, 500));
    
    setShowCancelAppointmentModal(false);
    setShowAppointmentModal(true);
    setCancelReason("");
    setIsKeepAppointmentLoading(false);
  };

  // Handler for confirming appointment cancellation
  const handleConfirmCancelAppointment = async () => {
    setIsCancelAppointmentLoading(true);
    
    try {
      // Add a small delay to show loading state
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      if (!selectedAppointment?.id) {
        console.error('No appointment ID found');
        setIsCancelAppointmentLoading(false);
        return;
      }

      // Delete the appointment from Firestore using the correct structure
      // Appointments are stored as: appointments/{date} -> {appointmentId: appointmentData}
      const appointmentDate = selectedAppointment.date;
      const appointmentRef = doc(db, 'appointments', appointmentDate);
      
      // Use updateDoc with deleteField to remove the specific appointment
      await updateDoc(appointmentRef, {
        [selectedAppointment.id]: deleteField()
      });
      
      console.log('Appointment cancelled successfully:', selectedAppointment.id);
      
      // --- Send notifications to clinic personnel and patient ---
      const usersRef = collection(db, "users");
      const usersSnapshot = await getDocs(usersRef);
      
      // Format appointment details for notifications
      const formattedDateLong = formatDateLong(selectedAppointment.date);
      const startTime = selectedAppointment.startTime || selectedAppointment.time;
      const endTime = selectedAppointment.endTime;
      const patientName = selectedAppointment.patientName || "Unknown Patient";
      
      // Format times consistently
      const formattedStartTime = formatTimeConsistent(startTime);
      const formattedEndTime = endTime ? formatTimeConsistent(endTime) : null;
      const timeRange = formattedEndTime ? `${formattedStartTime} to ${formattedEndTime}` : formattedStartTime;
      
      // Format reason text - always show reason, use N/A if not provided
      const reasonText = cancelReason ? ` Reason: ${cancelReason}` : " Reason: N/A";
      
      // Notify clinic personnel (DentistOwner, AssociateDentist, ClinicStaff)
      usersSnapshot.forEach((docu) => {
        const data = docu.data();
        if (
          data.userType === "DentistOwner" || data.role === "DentistOwner" ||
          data.userType === "AssociateDentist" || data.role === "AssociateDentist" ||
          data.userType === "ClinicStaff" || data.role === "ClinicStaff"
        ) {
          const clinicNotificationMessage = `The appointment for ${patientName} on ${formattedDateLong}, from ${timeRange} has been cancelled.${reasonText}`;
          addNotification(docu.id, clinicNotificationMessage);
        }
      });
      
      // Notify the patient
      if (selectedAppointment.patientId) {
        const patientNotificationMessage = `Your appointment on ${formattedDateLong}, from ${timeRange} has been cancelled.${reasonText}`;
        addNotification(selectedAppointment.patientId, patientNotificationMessage);
      }
      // ---------------------------------------------------------------
      
      // Update the UI by removing the appointment from the local state
      setLatestPatientAppointments(prev => 
        prev.filter(appointment => appointment.id !== selectedAppointment.id)
      );
      
      // Also update latestAppointments if it exists there
      setLatestAppointments(prev => 
        prev.filter(appointment => appointment.id !== selectedAppointment.id)
      );
      
      // Close modals and reset state
      setShowCancelAppointmentModal(false);
      setShowAppointmentModal(false);
      setCancelReason("");
      setSelectedAppointment(null);
      
      // Show success message
      setMessage("Appointment cancelled successfully");
      setSnack(true);
      
    } catch (error) {
      console.error('Error cancelling appointment:', error);
      
      // Show error message
      setMessage("Failed to cancel appointment. Please try again.");
      setSnack(true);
      
    } finally {
      setIsCancelAppointmentLoading(false);
    }
  };

  // Handler for adding insurance with loading state
  const handleAddInsurance = async () => {
    setIsAddInsuranceLoading(true);
    
    // Add a small delay to show loading state
    await new Promise(resolve => setTimeout(resolve, 500));
    
    setHasInsurance(true);
    setIsAddInsuranceLoading(false);
  };

  // Handler for saving insurance with loading state
  const handleSaveInsurance = async (e) => {
    e.preventDefault();
    setIsSaveInsuranceLoading(true);
    
    // Add a small delay to show loading state
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Update appointment insurance logic here
    updateAppointmentInsurance({
      ...insuranceDetails,
      hasInsurance: true,
    });
    setHasInsurance(false);
    setSelectedAppointment((prev) => ({
      ...prev,
      hasInsurance: true,
      insuranceDetails: { ...insuranceDetails },
    }));
    setMessage("Insurance Added Successfully");
    setSnack(true);
    
    // --- Send notifications to clinic personnel and patient ---
    if (selectedAppointment) {
      // Format date as "October 31, 2025"
      const formattedDateLong = formatDateLong(selectedAppointment.date);
      
      // Format time (from X to Y)
      const startTime = selectedAppointment.startTime || selectedAppointment.time;
      const endTime = selectedAppointment.endTime;
      const formattedStartTime = formatTimeConsistent(startTime);
      const formattedEndTime = endTime ? formatTimeConsistent(endTime) : null;
      const timeRange = formattedEndTime ? `${formattedStartTime} to ${formattedEndTime}` : formattedStartTime;
      
      // Get insurance company name
      const insuranceCompany = insuranceDetails?.companyName || "Unknown";
      
      // Get patient name
      const patientName = selectedAppointment.patientName || selectedAppointment.patientDisplay || "A patient";
      
      // Get appointment status
      const appointmentStatus = selectedAppointment.status || "Pending";
      
      // Notify clinic personnel (DentistOwner, AssociateDentist, ClinicStaff)
      const usersRef = collection(db, "users");
      const usersSnapshot = await getDocs(usersRef);
      
      usersSnapshot.forEach((docu) => {
        const data = docu.data();
        if (
          (data.userType === "DentistOwner" || data.role === "DentistOwner" ||
          data.userType === "AssociateDentist" || data.role === "AssociateDentist" ||
          data.userType === "ClinicStaff" || data.role === "ClinicStaff") &&
          (data.emailVerified === "Yes" || data.emailVerified === true)
        ) {
          const clinicNotificationMessage = `The appointment for ${patientName} on ${formattedDateLong}, from ${timeRange} has been updated to include insurance information.\nInsurance: ${insuranceCompany}\nStatus: ${appointmentStatus}`;
          addNotification(docu.id, clinicNotificationMessage);
        }
      });
      
      // Notify the patient
      if (selectedAppointment.patientId) {
        const patientNotificationMessage = `Your appointment on ${formattedDateLong}, from ${timeRange} has been updated to include your insurance information.\nInsurance: ${insuranceCompany}\nStatus: ${appointmentStatus}`;
        addNotification(selectedAppointment.patientId, patientNotificationMessage);
      }
    }
    // ---------------------------------------------------------------
    
    setIsSaveInsuranceLoading(false);
  };

  // Handler for canceling insurance with loading state
  const handleCancelInsurance = async () => {
    setIsCancelInsuranceLoading(true);
    
    // Add a small delay to show loading state
    await new Promise(resolve => setTimeout(resolve, 500));
    
    setHasInsurance(false);
    setInsuranceDetails(
      selectedAppointment.insuranceDetails || {
        name: "",
        companyName: "",
        contactNumber: "",
        hmoCard: "",
        hmoAccountNumber: "",
        validGovernmentID: "",
        validGovernmentIDNumber: "",
        birthdate: "",
        relationship: "",
      }
    );
    
    setIsCancelInsuranceLoading(false);
  };

  // Helper to format time as AM/PM
  function formatTime12hr(timeStr) {
    if (!timeStr) return "";
    // If already contains AM/PM, just return trimmed
    if (/am|pm/i.test(timeStr)) return timeStr.trim();
    // Handles "HH:mm" or "HH:mm:ss"
    const [hour, minute] = timeStr.split(":");
    let h = parseInt(hour, 10);
    const m = minute ? minute.padStart(2, "0") : "00";
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
  }

  function formatDateMMDDYYYY(dateInput) {
  if (!dateInput) return "";
  // If already a Date object
  if (dateInput instanceof Date && !isNaN(dateInput)) {
    const mm = String(dateInput.getMonth() + 1).padStart(2, "0");
    const dd = String(dateInput.getDate()).padStart(2, "0");
    const yyyy = dateInput.getFullYear();
    return `${mm}-${dd}-${yyyy}`;
  }
  // If string "YYYY-MM-DD"
  if (typeof dateInput === "string") {
    const s = dateInput.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      const [year, month, day] = s.split("-");
      return `${month}-${day}-${year}`;
    }
    
    const parsed = new Date(s);
    if (!isNaN(parsed)) {
      const mm = String(parsed.getMonth() + 1).padStart(2, "0");
      const dd = String(parsed.getDate()).padStart(2, "0");
      const yyyy = parsed.getFullYear();
      return `${mm}-${dd}-${yyyy}`;
    }
  }
  return "";
}

  // In fetchAppointments, use each widget's days range for its own data
  useEffect(() => {
    // Only fetch data if user is authenticated
    if (!isAuthenticated) {
      return;
    }

    const fetchAppointments = async () => {
      try {
        const appointmentsRef = collection(db, "appointments");
        const dateDocs = await getDocs(appointmentsRef);

        let allAppointments = [];
        let patientAppointmentCounts = {};
        let serviceCounts = {};

        for (const dateDoc of dateDocs.docs) {
          const dateKey = dateDoc.id;
          const appointmentsObj = dateDoc.data();
          for (const apptId in appointmentsObj) {
            const appt = appointmentsObj[apptId];
            appt._dateKey = dateKey;
            appt._id = apptId;
            allAppointments.push(appt);

            if (appt.patientId) {
              patientAppointmentCounts[appt.patientId] =
                (patientAppointmentCounts[appt.patientId] || 0) + 1;
            }

            if (Array.isArray(appt.services)) {
              appt.services.forEach((service) => {
                let serviceName =
                  typeof service === "object" && service.name
                    ? service.name
                    : service;
                if (serviceName) {
                  serviceCounts[serviceName] =
                    (serviceCounts[serviceName] || 0) + 1;
                }
              });
            } else if (typeof appt.services === "string") {
              appt.services
                .split(",")
                .map((s) => s.trim())
                .forEach((service) => {
                  if (service)
                    serviceCounts[service] = (serviceCounts[service] || 0) + 1;
                });
            }
          }
        }

        // Helper to get appointments in range
        const getAppointmentsInRange = (rangeType) => {
          const now = new Date();
          now.setHours(0, 0, 0, 0);

          if (rangeType === "7") {
            const daysAgo = new Date(now);
            daysAgo.setDate(now.getDate() - 6);
            daysAgo.setHours(0, 0, 0, 0);
            return allAppointments.filter((appt) => {
              const apptDate = new Date(appt._dateKey);
              apptDate.setHours(0, 0, 0, 0);
              return apptDate >= daysAgo && apptDate <= now;
            });
          }
          if (rangeType === "30") {
            const daysAgo = new Date(now);
            daysAgo.setDate(now.getDate() - 29);
            daysAgo.setHours(0, 0, 0, 0);
            return allAppointments.filter((appt) => {
              const apptDate = new Date(appt._dateKey);
              apptDate.setHours(0, 0, 0, 0);
              return apptDate >= daysAgo && apptDate <= now;
            });
          }
          if (rangeType === "365") {
            const yearAgo = new Date(now);
            yearAgo.setFullYear(now.getFullYear() - 1);
            yearAgo.setHours(0, 0, 0, 0);
            return allAppointments.filter((appt) => {
              const apptDate = new Date(appt._dateKey);
              apptDate.setHours(0, 0, 0, 0);
              return apptDate >= yearAgo && apptDate <= now;
            });
          }
          if (rangeType === "all") {
            return allAppointments;
          }
          return [];
        };
        // Total Appointments
        setTotalAppointments(
          getAppointmentsInRange(appointmentsRangeType).length
        );

        // Total Income
        const getAppointmentRevenue = (appt) => {
          if (appt.totalBill !== undefined) return Number(appt.totalBill) || 0;
          if (appt.bill !== undefined) return Number(appt.bill) || 0;
          return Number(appt.totalFee) || 0;
        };
        const income = getAppointmentsInRange(incomeRangeType).reduce(
          (sum, appt) => sum + getAppointmentRevenue(appt),
          0
        );
        setTotalIncome(income);

        // New vs Returning Patients
        let newCount = 0,
          returningCount = 0;
        const patientCounts = {};
        getAppointmentsInRange(patientsRangeType).forEach((appt) => {
          if (appt.patientId) {
            patientCounts[appt.patientId] =
              (patientCounts[appt.patientId] || 0) + 1;
          }
        });
        Object.values(patientCounts).forEach((count) => {
          if (count === 1) newCount++;
          else if (count > 1) returningCount++;
        });
        setNewPatients(newCount);
        setReturningPatients(returningCount);

        // Latest appointments (last 3, sorted by date and time)
        const extractStartTime = (a) => {
          if (!a) return "00:00";
          if (a.startTime) return String(a.startTime).trim();
          if (a.time) {
            const t = String(a.time);
            return t.includes("-") ? t.split("-")[0].trim() : t.trim();
          }
          return "00:00";
        };

        const timeStringToMinutes = (s) => {
          if (!s) return 0;
          const str = String(s).trim();
          const ampm = /(\d{1,2}):?(\d{0,2})\s*(AM|PM)/i.exec(str);
          if (ampm) {
            let hh = parseInt(ampm[1], 10) || 0;
            const mm = parseInt(ampm[2] || "0", 10) || 0;
            const isPM = /PM/i.test(ampm[3]);
            if (isPM && hh < 12) hh += 12;
            if (!isPM && hh === 12) hh = 0;
            return hh * 60 + mm;
          }
          const twentyFour = /(\d{1,2}):(\d{2})/.exec(str);
          if (twentyFour) {
            const hh = parseInt(twentyFour[1], 10) || 0;
            const mm = parseInt(twentyFour[2], 10) || 0;
            return hh * 60 + mm;
          }
          return 0;
        };

        const appointmentToDate = (appt) => {
          if (!appt || !appt._dateKey) return new Date(0);
          const start = extractStartTime(appt) || "00:00";
          const [hh, mm] = (() => {
            const mins = timeStringToMinutes(start);
            return [Math.floor(mins / 60), mins % 60];
          })();
          const [y, m, d] = appt._dateKey.split("-").map((v) => Number(v));
         const dt = new Date(y, (m || 1) - 1, d || 1);
          dt.setHours(hh || 0, mm || 0, 0, 0);
          return dt;
        };

        const now = new Date();
        now.setHours(0, 0, 0, 0);
        let rangeStart = new Date(0);
        if (latestRangeType === "7") {
          rangeStart = new Date(now);
          rangeStart.setDate(now.getDate() - 6);
        } else if (latestRangeType === "30") {
         rangeStart = new Date(now);
          rangeStart.setDate(now.getDate() - 29);
        } else if (latestRangeType === "365") {
          rangeStart = new Date(now);
          rangeStart.setFullYear(now.getFullYear() - 1);
        } else if (latestRangeType === "all") {
          rangeStart = new Date(0);
        }
        // include any appointment whose date >= rangeStart (allow future dates)
        const inRange = allAppointments.filter((appt) => {
          if (!appt || !appt._dateKey) return false;
          const apptDate = new Date(appt._dateKey);
          apptDate.setHours(0, 0, 0, 0);
          return apptDate >= rangeStart;
        });

        const filtered = inRange.filter(
          (a) =>
            a &&
           ["pending", "confirmed"].includes(String(a.status || "").toLowerCase())
        );

        const sortedLatest = [...filtered]
          .map((a) => ({ raw: a, dateTime: appointmentToDate(a) }))
          .sort((x, y) => x.dateTime - y.dateTime) // oldest first
          .slice(0, 3)
          .map(({ raw }) => {
            const start = extractStartTime(raw);
            let timeDisplay = "";
            if (raw.startTime && raw.endTime) {
              timeDisplay = `${formatTime12hr(raw.startTime)} - ${formatTime12hr(
                raw.endTime
             )}`;
            } else if (start) {
              timeDisplay = formatTime12hr(start);
            }
            return {
              name: raw.patientName || raw.patientEmail || "Unknown",
              service: Array.isArray(raw.services)
                ? raw.services
                    .map((s) => (typeof s === "object" && s.name ? s.name : s))
                    .join(", ")
                : raw.services,
              time: timeDisplay,
              status: raw.status || "Pending",
              _dateKey: raw._dateKey,
              _id: raw._id || raw.id,
              // add display date in MM-DD-YYYY for UI
              displayDate: formatDateMMDDYYYY(raw._dateKey || raw.date || ""),
            };
          });
        setLatestAppointments(sortedLatest);

        

        // Popular services (top 3 in range)
        const filteredServiceCounts = {};
        getAppointmentsInRange(popularRangeType).forEach((appt) => {
          if (Array.isArray(appt.services)) {
            appt.services.forEach((service) => {
              let serviceName =
                typeof service === "object" && service.name
                  ? service.name
                  : service;
              if (serviceName) {
                filteredServiceCounts[serviceName] =
                  (filteredServiceCounts[serviceName] || 0) + 1;
              }
            });
          } else if (typeof appt.services === "string") {
            appt.services
              .split(",")
              .map((s) => s.trim())
              .forEach((service) => {
                if (service)
                  filteredServiceCounts[service] =
                    (filteredServiceCounts[service] || 0) + 1;
              });
          }
        });
        const popular = Object.entries(filteredServiceCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([name, count]) => ({ name, count }));
        setPopularServices(popular);
      } catch (error) {
        console.error("Error fetching appointments:", error);
        // Don't show error to user if it's a permission error during redirect
        if (error.code !== "permission-denied") {
          console.error("Failed to fetch appointments data");
        }
      }
    };

    fetchAppointments();
  }, [
    db,
    appointmentsRangeType,
    incomeRangeType,
    patientsRangeType,
    latestRangeType,
    popularRangeType,
    isAuthenticated,
  ]);

  useEffect(() => {
    // Only fetch data if user is authenticated
    if (!isAuthenticated) {
      return;
    }

    const fetchAppointments = async () => {
      try {
        const appointmentsRef = collection(db, "appointments");
        const dateDocs = await getDocs(appointmentsRef);

        let allAppointments = [];
        let patientAppointmentCounts = {};

        for (const dateDoc of dateDocs.docs) {
          const dateKey = dateDoc.id;
          const appointmentsObj = dateDoc.data();
          for (const apptId in appointmentsObj) {
            const appt = appointmentsObj[apptId];
            appt._dateKey = dateKey;
            appt._id = apptId;
            allAppointments.push(appt);

            if (appt.patientId) {
              patientAppointmentCounts[appt.patientId] =
                (patientAppointmentCounts[appt.patientId] || 0) + 1;
            }
          }
        }

        // Helper to get appointments in range
        const getAppointmentsInRange = (rangeType) => {
          const now = new Date();
          now.setHours(0, 0, 0, 0);

          if (rangeType === "7") {
            const daysAgo = new Date(now);
            daysAgo.setDate(now.getDate() - 6);
            daysAgo.setHours(0, 0, 0, 0);
            return allAppointments.filter((appt) => {
              const apptDate = new Date(appt._dateKey);
              apptDate.setHours(0, 0, 0, 0);
              return apptDate >= daysAgo && apptDate <= now;
            });
          }
          if (rangeType === "30") {
            const daysAgo = new Date(now);
            daysAgo.setDate(now.getDate() - 29);
            daysAgo.setHours(0, 0, 0, 0);
            return allAppointments.filter((appt) => {
              const apptDate = new Date(appt._dateKey);
              apptDate.setHours(0, 0, 0, 0);
              return apptDate >= daysAgo && apptDate <= now;
            });
          }
          if (rangeType === "365") {
            const yearAgo = new Date(now);
            yearAgo.setFullYear(now.getFullYear() - 1);
            yearAgo.setHours(0, 0, 0, 0);
            return allAppointments.filter((appt) => {
              const apptDate = new Date(appt._dateKey);
              apptDate.setHours(0, 0, 0, 0);
              return apptDate >= yearAgo && apptDate <= now;
            });
          }
          if (rangeType === "all") {
            return allAppointments;
          }
          return [];
        };


        // Popular Services (top 3)
        const serviceCounts = {};
        allAppointments.forEach((appt) => {
          if (Array.isArray(appt.services)) {
            appt.services.forEach((service) => {
              let serviceName =
                typeof service === "object" && service.name
                  ? service.name
                  : service;
              if (serviceName) {
                serviceCounts[serviceName] =
                  (serviceCounts[serviceName] || 0) + 1;
              }
            });
          } else if (typeof appt.services === "string") {
            appt.services
              .split(",")
              .map((s) => s.trim())
              .forEach((service) => {
                if (service)
                  serviceCounts[service] = (serviceCounts[service] || 0) + 1;
              });
          }
        });
        const popular = Object.entries(serviceCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([name, count]) => ({ name, count }));
        setPopularServices(popular);

        // Total Appointments
        setTotalAppointments(
          getAppointmentsInRange(appointmentsRangeType).length
        );

        // Total Pending Appointments
        setTotalPendingAppointments(
          getAppointmentsInRange(pendingRangeType).filter(
            (appt) => appt.status === "Pending" || appt.status === "New"
          ).length
        );

        // New vs Returning Patients
        let newCount = 0,
          returningCount = 0;
        const patientCounts = {};
        getAppointmentsInRange(patientsRangeType).forEach((appt) => {
          if (appt.patientId) {
            patientCounts[appt.patientId] =
              (patientCounts[appt.patientId] || 0) + 1;
          }
        });
        Object.values(patientCounts).forEach((count) => {
          if (count === 1) newCount++;
          else if (count > 1) returningCount++;
        });
        setNewPatients(newCount);
        setReturningPatients(returningCount);
      } catch (error) {
        console.error("Error fetching appointments:", error);
        // Don't show error to user if it's a permission error during redirect
        if (error.code !== "permission-denied") {
          console.error("Failed to fetch appointments data");
        }
      }
    };

    fetchAppointments();
  }, [
    appointmentsRangeType,
    pendingRangeType,
    patientsRangeType,
    isAuthenticated,
  ]);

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

  // Close delete confirmation modal
  const closeInsuranceModal = () => {
    setShowInsuranceAlert({ isOpen: false });
  };

  const boxStylesContent = {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    height: "100vh",
    backgroundColor: "#FDF9F3",
    // width: "100%"
  };

  const stackStylesButtons = {
    padding: "20px 0",
    textAlign: "start",
    marginLeft: "20px",
    // backgroundColor: "blue",
    "@media (max-width: 900px)": {
      textAlign: "center",
      marginLeft: "0",
      alignItems: "center",
    },
  };

  const buttonStyleSignOut = {
    color: "#FDF9F3",
    backgroundColor: "#2E2D2D",
    // backgroundColor: "brown",
    fontSize: "14px",
    width: "100%",
    borderRadius: "50px",
    justifyContent: "start",
    padding: "10px 15px",
    textTransform: "none",
    "&:hover": {
      color: "#FFFFFF",
      backgroundColor: "rgba(253, 249, 243, .1)",
    },
  };

  const typographyStylesTitleH2 = {
    color: "#2C251E",
    // border: "1px solid black",
    fontSize: "24px",
    padding: "15px 10px",
  };

  // Styling for the text field label
  const styleText = {
    color: "#2C251E",
    fontWeight: "600",
    fontSize: "14px",
    padding: "5px 0",
    alignContent: "center",
  };

  // Styling for the text field label
  const styleTextSelect = {
    color: "#2C251E",
    fontWeight: "100",
    fontSize: "14px",
    padding: "5px 0",
  };

  // Insurance companies list
  const insuranceCompanies = [
    "Intellicare (Your Intelligent Health Choice)",
    "MediCard",
    "MaxiCare (Live Your Best Life)",
    "AVEGA",
    "flexicare",
    "InLife (Insulare Health Care)",
    "HMI (Health Maintenance, Inc.)",
    "Lacson & Lacson (Insurance Brokers, Inc.)",
    "ValuCare (Healthcare You Can Count On)",
    "PhilCare (Healthcare Made Smarter)",
    "ASIANLIFE & GENERAL ASSURANCE CORPORATION",
    "EastWest Healthcare (Securing a Healthy Horizon)",
    "COCOLIFE HEALTHCARE",
    "KAISER INTERNATIONAL (Health Group, Inc.)",
    "eTiQa Insurance",
    "Life & Health (HMP Incorporated)",
    "DNC (Dental Network Company)",
    "Health Partners Dental Access, Inc.",
    "Getwell Health Systems",
    "GENERAL"
  ];

  const styleTextShow = {
    color: "#2C251E",
    fontWeight: "600",
    fontSize: "14px",
    padding: "5px 0",
    alignContent: "center",
    display: hasInsurance ? "flex" : "none",
  };

  const styleInsuranceLabel = {
    color: "#2C251E",
    fontWeight: "300",
    fontSize: "14px",
    padding: "5px 0",
    opacity: "0.6",
  };

  const styleInsuranceText = {
    color: "#2C251E",
    fontWeight: "300",
    fontSize: "14px",
    padding: "5px 0",
  };

  // Show loading state while checking authentication
  if (authLoading) {
    return <SplashScreen isOpen={true} />;
  }

  // Show nothing if not authenticated (redirect will happen)
  if (!isAuthenticated) {
    return null;
  }

  // Skip email verification check - ProtectedRoute already handles this

  return (
    <div>
      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
      {/* All Content */}
      <Box sx={boxStylesContent}>
        {/* Sidebar */}
        <Box
          display={{
            xs: "none",
            sm: "none",
            md: "block",
            lg: "block",
            xl: "block",
          }}>
        <Sidebar
          fName={userDetails?.firstName}
          lName={userDetails?.lastName}
          email={userDetails?.email}
        />
        </Box>

        <Box
          sx={{
            display: {
              xs: "block",
              sm: "block",
              md: "none",
              lg: "none",
              xl: "none",
            }
          }}
        >
        <Fab
          label="Schedule Appointment"
          place="top-end"
          destination="/patient-appointment-booking"
          src={require("../../assets/icons/new_appointment.png")}
          open={false}/>
        </Box>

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
          >
            {/* Main Content */}
            <Box
              sx={{
                width: "100%",
                height: "100%",
                backgroundColor: "#FDF9F3",
                // backgroundColor: "#f8f5ef",
              }}
            >
              <Stack direction="column">
                {/* Header Container */}
                <Header
                  count={3}
                  page="Dashboard"
                  setShowNotifications={setShowNotifications}
                  unreadCount={unreadCount}
                  showNotifications={showNotifications}
                  notifications={notifications}
                  setNotifications={setNotifications}
                  setShowNotificationsModal={setShowNotificationsModal}
                />

                {/* Widgets Container*/}
                <Box
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    // boxShadow: "-1px 5px 10px rgba(0,0,0,0.25)",
                    height: "calc(100vh - 110px)", // 👈 fills height below the header (adjust 80px if header height changes)
                    overflow: "auto",
                    mt: "0px",
                    // padding: "0px"
                  }}
                >
                  {/* Top Widgets */}
                  <Grid
                    container
                    spacing={2}
                    sx={{
                      width: "100%",
                      padding: "20px",
                      paddingBottom: "10px",
                      // backgroundColor: "blue",
                      "& .MuiGrid-item": {
                        display: "flex",
                        justifyContent: "center",
                        // backgroundColor: "blue",
                      },
                    }}
                  >
                    {/* Next Appointment && Total Appointments*/}
                    <Grid size={{ xs: 12, sm: 12, md: 12, lg: 6, xl: 4 }} item>
                      <Box
                        p={2}
                        border="1px solid #0000010ff"
                        backgroundColor="#fefefe"
                        sx={{
                          // padding: "5px 0",
                          borderRadius: "16px",
                          border: "1px solid rgba(89, 84, 74, .20)",
                        }}
                      >
                        <CardContent
                          sx={{
                            padding: {
                              xs: "5px",
                              sm: "5px",
                              md: "20px",
                              lg: "20px",
                              xl: "20px"
                            }
                          }}
                        >
                          <Stack
                            direction="row"
                            sx={{
                              // backgroundColor: "aqua",
                              justifyContent: "space-between",
                              alignContent: "center",

                              position: "relative",
                              alignItems: "center",
                            }}
                          >
                            <Stack
                              direction="row"
                              sx={{
                                alignContent: "center",
                                alignItems: "center",
                                // backgroundColor: "mediumaquamarine",
                                textAlign: "center",
                                justifyItems: "center",
                              }}
                            >
                              <Icon
                                src={
                                  userDetails?.role === "Patient"
                                    ? calendar
                                    : appointments
                                }
                                size="small"
                              />

                              <Text
                                text={
                                  userDetails?.role === "Patient"
                                    ? "Next Appointment"
                                    : "Total Appointments"
                                }
                                variant="h3Header"
                              />
                            </Stack>

                            {nextAppointment && (
                              <div
                                className="dropdown-container"
                                style={{
                                  position: "absolute",
                                  // background: "rgba(0, 0, 0, 0.1)",
                                  right: "0",
                                }}
                              >
                                <Box>
                                  <Button
                                    disableRipple
                                    onClick={() =>
                                      toggleDropdown(
                                        `next-${nextAppointment.id}`
                                      )
                                    }
                                    sx={{
                                      // background: "rgba(0, 0, 0, 0.1)",
                                      cursor: "pointer",
                                      fontSize: "18px",
                                      color: "black",
                                      padding: "2px",
                                      ":hover": {
                                        background: "rgba(0, 0, 0, 0.1)",
                                      },
                                    }}
                                  >
                                    ⋮
                                  </Button>

                                  {dropdownOpen ===
                                    `next-${nextAppointment.id}` && (
                                    <div>
                                      <Box
                                        sx={{
                                          position: "absolute",
                                          right: "0",
                                          background: "white",
                                          border: "1px solid #ddd",
                                          borderRadius: "5px",
                                          boxShadow:
                                            "0 2px 5px rgba(0, 0, 0, 0.2)",
                                          zIndex: 1000,
                                          minWidth: "120px",
                                        }}
                                      >
                                        <Button
                                          onMouseEnter={(e) =>
                                            (e.target.style.background =
                                              "#f5f5f5")
                                          }
                                          onMouseLeave={(e) =>
                                            (e.target.style.background =
                                              "transparent")
                                          }
                                          onClick={() =>
                                            handleAppointmentAction(
                                              nextAppointment,
                                              "view"
                                            )
                                          }
                                          disableRipple
                                          sx={{
                                            width: "100%",
                                            padding: "8px 12px",
                                            border: "none",
                                            background: "transparent",
                                            cursor: "pointer",
                                            textAlign: "left",
                                            fontSize: "14px",
                                            color: "black",
                                            textTransform: "none",
                                          }}
                                        >
                                          View Details
                                        </Button>
                                      </Box>
                                    </div>
                                  )}
                                </Box>
                              </div>
                            )}

                            {userDetails?.role !== "Patient" && (
                              <FormControl
                                sx={{
                                  maxWidth: "100px",
                                  minWidth: "100px",
                                }}
                              >
                                <Selected
                                  labelId="simple-select-label"
                                  id="simple-select"
                                  value={appointmentsRangeType}
                                  onChange={(e) =>
                                    setAppointmentsRangeType(e.target.value)
                                  }
                                  sx={{
                                    maxWidth: "150px",
                                    fontSize: "14px",
                                    "& .MuiSelect-select": {
                                      padding: "10px 15px",
                                      color: "#2C251E",
                                    },
                                    "& .MuiOutlinedInput-notchedOutline": {
                                      border:
                                        "1.5px solid rgba(197,165,114,0.6)",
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
                                  <MenuItem value="7">7 days</MenuItem>
                                  <MenuItem value="30">30 days</MenuItem>
                                  <MenuItem value="365">1 year</MenuItem>
                                  <MenuItem value="all">All time</MenuItem>
                                </Selected>
                              </FormControl>
                            )}
                          </Stack>

                          {userDetails?.role !== "Patient" ? (
                            <Typography
                              variant="h2"
                              sx={{
                                padding: "15px 10px",
                                fontSize: "24px",
                                // backgroundColor: "aqua",
                              }}
                            >
                              {userDataLoading ? (
                                <CircularProgress size={24} sx={{ color: "#C5A572" }} />
                              ) : totalAppointments ? (
                                totalAppointments
                              ) : (
                                "No appointments"
                              )}
                            </Typography>
                          ) : (
                            <Typography
                              variant="h2"
                              sx={{
                                padding: "15px 10px",
                                fontSize: "24px",
                              }}
                            >
                              {userDataLoading ? (
                                <CircularProgress size={24} sx={{ color: "#C5A572" }} />
                              ) : nextAppointment ? (
                                formatDateMMDDYYYY(nextAppointment.date)
                              ) : (
                                "No appointments"
                              )}
                            </Typography>
                          )}
                        </CardContent>
                      </Box>
                    </Grid>

                    {/* Treatment Duration && Total Income && Pending Appointments*/}
                    <Grid size={{ xs: 12, sm: 12, md: 12, lg: 6, xl: 4 }} item>
                      <Box
                        p={2}
                        border="1px solid #0000010ff"
                        backgroundColor="#fefefe"
                        sx={{
                          // padding: "5px 0",
                          borderRadius: "16px",
                          border: "1px solid rgba(89, 84, 74, .20)",
                        }}
                      >
                        <CardContent
                          sx={{
                            padding: "20px",
                          }}
                        >
                          <Stack
                            direction="row"
                            sx={{
                              // backgroundColor: "aqua",
                              justifyContent: "space-between",
                              position: "relative",
                              alignItems: "center",
                            }}
                          >
                            <Stack
                              direction="row"
                              sx={{
                                width: "100%",
                                justifyContent:
                                  userDetails?.role === "Patient"
                                    ? "space-between"
                                    : null,
                                alignContent: "center",
                                alignItems: "center",
                                // backgroundColor: "mediumaquamarine",
                                textAlign: "center",
                                justifyItems: "center",
                              }}
                            >
                              {userDetails?.role === "DentistOwner" ? (
                                <>
                                  <Icon src={money} size="small" />
                                </>
                              ) : userDetails?.role === "AssociateDentist" ? (
                                <>
                                  <Icon src={pending} size="small" />
                                </>
                              ) : userDetails?.role === "ClinicStaff" ? (
                                <>
                                  <Icon src={pending} size="small" />
                                </>
                              ) : null}

                              <Text
                                text={
                                  userDetails?.role === "Patient"
                                    ? "Treatment Duration"
                                    : userDetails?.role === "DentistOwner"
                                    ? "Total Income"
                                    : (userDetails?.role === "AssociateDentist" || userDetails?.role === "ClinicStaff")
                                    ? "Pending Appointments"
                                    : "Total Appointments"
                                }
                                variant="h3Header"
                              />

                              {userDetails?.role === "Patient" && (
                                <Icon src={clock} size="small" />
                              )}
                            </Stack>

                            {userDetails?.role === "DentistOwner" && (
                              <FormControl
                                sx={{
                                  maxWidth: "100px",
                                  minWidth: "100px",
                                }}
                              >
                                <Selected
                                  labelId="demo-simple-select-label"
                                  id="demo-simple-select"
                                  value={incomeRangeType}
                                  onChange={(e) =>
                                    setIncomeRangeType(e.target.value)
                                  }
                                  sx={{
                                    maxWidth: "150px",
                                    fontSize: "14px",
                                    "& .MuiSelect-select": {
                                      padding: "10px 15px",
                                      color: "#2C251E",
                                    },
                                    "& .MuiOutlinedInput-notchedOutline": {
                                      border:
                                        "1.5px solid rgba(197,165,114,0.6)",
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
                                  <MenuItem value="7">7 days</MenuItem>
                                  <MenuItem value="30">30 days</MenuItem>
                                  <MenuItem value="365">1 year</MenuItem>
                                  <MenuItem value="all">All time</MenuItem>
                                </Selected>
                              </FormControl>
                            )}

                            {userDetails?.role === "ClinicStaff" ? (
                              <FormControl
                                sx={{
                                  maxWidth: "100px",
                                  minWidth: "100px",
                                }}
                              >
                                <Selected
                                  labelId="demo-simple-select-label"
                                  id="demo-simple-select"
                                  value={pendingRangeType}
                                  onChange={(e) =>
                                    setPendingRangeType(e.target.value)
                                  }
                                  sx={{
                                    maxWidth: "150px",
                                    fontSize: "14px",
                                    "& .MuiSelect-select": {
                                      padding: "10px 15px",
                                      color: "#2C251E",
                                    },
                                    "& .MuiOutlinedInput-notchedOutline": {
                                      border:
                                        "1.5px solid rgba(197,165,114,0.6)",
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
                                  <MenuItem value="7">7 days</MenuItem>
                                  <MenuItem value="30">30 days</MenuItem>
                                  <MenuItem value="365">1 year</MenuItem>
                                  <MenuItem value="all">All time</MenuItem>
                                </Selected>
                              </FormControl>
                            ) : userDetails?.role === "AssociateDentist" ? (
                              <FormControl
                                sx={{
                                  maxWidth: "100px",
                                  minWidth: "100px",
                                }}
                              >
                                <Selected
                                  labelId="demo-simple-select-label"
                                  id="demo-simple-select"
                                  value={pendingRangeType}
                                  onChange={(e) =>
                                    setPendingRangeType(e.target.value)
                                  }
                                  sx={{
                                    maxWidth: "150px",
                                    fontSize: "14px",
                                    "& .MuiSelect-select": {
                                      padding: "10px 15px",
                                      color: "#2C251E",
                                    },
                                    "& .MuiOutlinedInput-notchedOutline": {
                                      border:
                                        "1.5px solid rgba(197,165,114,0.6)",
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
                                  <MenuItem value="7">7 days</MenuItem>
                                  <MenuItem value="30">30 days</MenuItem>
                                  <MenuItem value="365">1 year</MenuItem>
                                  <MenuItem value="all">All time</MenuItem>
                                </Selected>
                              </FormControl>
                            ) : null}
                          </Stack>

                          {userDetails?.role === "DentistOwner" ? (
                            <Typography
                              variant="h2"
                              sx={{
                                padding: "15px 10px",
                                fontSize: "24px",
                                // backgroundColor: "aqua",
                              }}
                            >
                              {totalIncome
                                ? totalIncome.toLocaleString(undefined, {
                                    minimumFractionDigits: 2,
                                  })
                                : "No income"}
                            </Typography>
                          ) : userDetails?.role === "ClinicStaff" ||
                            userDetails?.role === "AssociateDentist" ? (
                            <Typography
                              variant="h2"
                              sx={{
                                padding: "15px 10px",
                                fontSize: "24px",
                                // backgroundColor: "aqua",
                              }}
                            >
                              {totalPendingAppointments}
                            </Typography>
                          ) : (
                            <Typography
                              variant="h2"
                              sx={{
                                padding: "15px 10px",
                                fontSize: "24px",
                              }}
                            >
                              {userDataLoading ? (
                                <CircularProgress size={24} sx={{ color: "#C5A572" }} />
                              ) : nextAppointment && nextAppointment.duration ? (
                                formatDuration(nextAppointment.duration)
                              ) : (
                                "No duration available"
                              )}
                            </Typography>
                          )}
                        </CardContent>
                      </Box>
                    </Grid>

                    {/* Treatment Status && Total Patients*/}
                    <Grid size={{ xs: 12, sm: 12, md: 12, lg: 12, xl: 4 }} item>
                      <Box
                        p={2}
                        border="1px solid #0000010ff"
                        backgroundColor="#fefefe"
                        sx={{
                          // padding: "5px 0",
                          borderRadius: "16px",
                          border: "1px solid rgba(89, 84, 74, .20)",
                        }}
                      >
                        <CardContent
                          sx={{
                            padding:
                              !newPatients && !returningPatients
                                ? "20px"
                                : "15px",
                          }}
                        >
                          <Stack
                            direction="row"
                            sx={{
                              // backgroundColor: "aqua",
                              justifyContent: "space-between",
                              position: "relative",
                              alignItems: "center",
                            }}
                          >
                            <Stack
                              direction="row"
                              sx={{
                                width: "100%",
                                justifyContent:
                                  userDetails?.role === "Patient"
                                    ? "space-between"
                                    : null,
                                alignContent: "center",
                                alignItems: "center",
                                // backgroundColor: "mediumaquamarine",
                                textAlign: "center",
                                justifyItems: "center",
                              }}
                            >
                              {userDetails?.role !== "Patient" && (
                                <Icon src={patients} size="small" />
                              )}

                              <Text
                                text={
                                  userDetails?.role === "Patient"
                                    ? "Treatment Status"
                                    : "Total Patients"
                                }
                                variant="h3Header"
                              />

                              {userDetails?.role === "Patient" && (
                                <Icon src={status} size="small" />
                              )}
                            </Stack>

                            {userDetails?.role !== "Patient" && (
                              <FormControl
                                sx={{
                                  maxWidth: "100px",
                                  minWidth: "100px",
                                }}
                              >
                                <Selected
                                  labelId="demo-simple-select-label"
                                  id="demo-simple-select"
                                  value={patientsRangeType}
                                  onChange={(e) =>
                                    setPatientsRangeType(e.target.value)
                                  }
                                  sx={{
                                    maxWidth: "150px",
                                    fontSize: "14px",
                                    "& .MuiSelect-select": {
                                      padding: "10px 15px",
                                      color: "#2C251E",
                                    },
                                    "& .MuiOutlinedInput-notchedOutline": {
                                      border:
                                        "1.5px solid rgba(197,165,114,0.6)",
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
                                  <MenuItem value="7">7 days</MenuItem>
                                  <MenuItem value="30">30 days</MenuItem>
                                  <MenuItem value="365">1 year</MenuItem>
                                  <MenuItem value="all">All time</MenuItem>
                                </Selected>
                              </FormControl>
                            )}
                          </Stack>

                          {userDetails?.role !== "Patient" ? (
                            <>
                              {newPatients || returningPatients ? (
                                <Box
                                  sx={{
                                    borderLeft: "2px solid black",
                                    borderRight: "2px solid black",
                                  }}
                                >
                                  <Stack direction="row" width="100%">
                                    <Stack
                                      direction="column"
                                      sx={{
                                        width:
                                          newPatients /
                                          (returningPatients + newPatients),
                                        minWidth: "35px",
                                        borderRight: "2px solid black",
                                        padding: "0 8px",
                                        overflowX: "hidden",
                                        transition: "width 0.5s",
                                      }}
                                    >
                                      <Typography
                                        variant="h2"
                                        sx={{
                                          padding: "2px 0",
                                          fontSize: "17px",
                                          // backgroundColor: "aqua",
                                        }}
                                      >
                                        {newPatients}
                                      </Typography>
                                      <Typography
                                        variant="h2"
                                        sx={{
                                          padding: "2px 0",
                                          fontSize: "17px",
                                          fontWeight: 100,
                                          // backgroundColor: "aqua",
                                        }}
                                      >
                                        New
                                      </Typography>
                                      <Box
                                        sx={{
                                          height: "15px",
                                          backgroundColor: "#C5A572",
                                        }}
                                      ></Box>
                                    </Stack>

                                    <Stack
                                      direction="column"
                                      sx={{
                                        width:
                                          returningPatients /
                                          (returningPatients + newPatients),
                                        minWidth: "52px",
                                        padding: "0 8px",
                                        overflowX: "hidden",
                                        transition: "width 0.5s",
                                      }}
                                    >
                                      <Typography
                                        variant="h2"
                                        sx={{
                                          padding: "2px 0",
                                          fontSize: "17px",
                                        }}
                                      >
                                        {returningPatients}
                                      </Typography>
                                      <Typography
                                        variant="h2"
                                        sx={{
                                          padding: "2px 0",
                                          fontSize: "17px",
                                          fontWeight: 100,
                                        }}
                                      >
                                        {returningPatients /
                                          (returningPatients + newPatients) <
                                        0.3
                                          ? "Return"
                                          : "Returning"}
                                      </Typography>
                                      <Box
                                        sx={{
                                          height: "15px",
                                          backgroundColor: "#C5A572",
                                        }}
                                      ></Box>
                                    </Stack>
                                  </Stack>
                                </Box>
                              ) : (
                                <>
                                  <Typography
                                    variant="h2"
                                    sx={{
                                      padding:
                                        newPatients && returningPatients
                                          ? "15px 10px"
                                          : "16.5px 10px",
                                      fontSize: "24px",
                                    }}
                                  >
                                    No patients.
                                  </Typography>
                                </>
                              )}
                            </>
                          ) : (
                            <Box sx={{ padding: "15px 10px", display: "flex", alignItems: "center" }}>
                              {userDataLoading ? (
                                <CircularProgress size={24} sx={{ color: "#C5A572" }} />
                              ) : (
                                <Typography
                                  variant="h2"
                                  sx={{
                                    fontSize: "24px",
                                    color:
                                      nextAppointment?.status === "Confirmed"
                                        ? "#558363"
                                        : nextAppointment?.status === "Pending"
                                        ? "#AD8C60"
                                        : "#2C251E",
                                  }}
                                >
                                  {nextAppointment ? nextAppointment.status : "No status available"}
                                </Typography>
                              )}
                            </Box>
                          )}
                        </CardContent>
                      </Box>
                    </Grid>
                  </Grid>

                  {/* Bottom Widgets */}
                  <Grid
                    container
                    spacing={2}
                    sx={{
                      padding: "20px",
                      paddingTop: "10px",
                      // backgroundColor: "blue",
                      "& .MuiGrid-item": {
                        display: "flex",
                        justifyContent: "center",
                        // backgroundColor: "blue",
                      },
                    }}
                  >
                    {/* Upcoming Appointments && Latest Appointments*/}
                    <Grid size={{ xs: 12, sm: 12, md: 12, lg: 12, xl: 6 }} item>
                      <Box
                        p={2}
                        border="1px solid #0000010ff"
                        backgroundColor="#fefefe"
                        sx={{
                          // padding: "5px 0",
                          borderRadius: "16px",
                          border: "1px solid rgba(89, 84, 74, .20)",
                          height: "525px",           // fixed to match Treatment History
                          boxSizing: "border-box",
                        }}
                      >
                        <CardContent
                          sx={{
                            padding: "20px",
                            height: "100%",          // ensure content fills outer fixed height
                            boxSizing: "border-box",
                            display: "flex",
                            flexDirection: "column",
                          }}
                        >
                          <Stack
                            direction="row"
                            sx={{
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}
                          >
                            <Typography
                              gutterBottom
                              variant="h3"
                              component="div"
                              sx={{
                                fontWeight: "600",
                                padding: "15px 10px",
                                fontSize: "24px",
                                marginBottom: "0px",
                              }}
                            >
                              {userDetails?.role !== "Patient"
                                ? "Latest Appointments"
                                : "Upcoming Appointments"}
                            </Typography>

                            <CustomWidthTooltip
                              title={
                                userDetails?.role !== "Patient"
                                  ? "The top three latest appointments booked."
                                  : "All your upcoming appointments."
                              }
                              placement="top-end"
                              arrow
                              sx={{
                                maxWidth: 200,
                              }}
                            >
                              <Box
                                onMouseEnter={() =>
                                  setIconSrc(
                                    require("../../assets/icons/help_dark.png")
                                  )
                                }
                                onMouseLeave={() =>
                                  setIconSrc(
                                    require("../../assets/icons/help.png")
                                  )
                                }
                                sx={{
                                  width: "40px",
                                  height: "40px",
                                }}
                              >
                                <Icon src={iconSrc} size="small" />
                              </Box>
                            </CustomWidthTooltip>
                          </Stack>

                          {/* Text */}
                          {userDetails?.role === "Patient" ? (
                            <>
                              {userDataLoading ? (
                                <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", height: "200px" }}>
                                  <CircularProgress sx={{ color: "#C5A572" }} />
                                </Box>
                              ) : latestPatientAppointments.length === 0 ? (
                                <p>
                                  {userDetails?.role !== "Patient"
                                    ? "No latest appointments available."
                                    : "No recent appointments available."}
                                </p>
                              ) : (
                                // Containers
                                <Box sx={{ flex: 1, overflowY: "auto", height: "435px", pr: 2, boxSizing: "border-box" }}>
                                  {latestPatientAppointments.map(
                                    (appointment, idx) => {
                                      return (
                                              <Tooltip
                                                title={appointment?.status}
                                                placement="right"
                                                arrow
                                              >
                                        <List
                                          key={idx}
                                          sx={{
                                            width: "100%",
                                            marginTop: "10px",
                                            display: "flex",
                                            flexDirection: "column",
                                            gap: "16px",
                                          }}
                                        >
                                          {/* Appointments */}
                                          <ListItem
                                            sx={{
                                              // border: "1px solid rgba(0, 0, 0, 0.12)",
                                              backgroundColor: "#FDF9F3",
                                              boxShadow:
                                                "0px 2px 5px rgba(0, 0, 0, 0.15)",
                                              borderRadius: "8px",
                                              padding: "20px",
                                            }}
                                          >
                                            {/* Icon */}
                                            <ListItemIcon>
                                              <ListItemAvatar>
                                                <Avatar
                                                  sx={{
                                                    backgroundColor: "#2C251E",
                                                  }}
                                                >
                                                  <img
                                                    src={
                                                      appointment?.status === "Confirmed" ? require("../../assets/icons/ok.png") : require("../../assets/clock.png")
                                                    }
                                                    alt="logo"
                                                    className="dashboard-icons"
                                                  />
                                                </Avatar>
                                              </ListItemAvatar>
                                            </ListItemIcon>
                                            
                                            <Stack
                                              direction={{
                                                xs: "column",
                                                sm: "row",
                                                md: "row",
                                                lg: "row",
                                                xl: "row",
                                              }}
                                              width="100%"
                                              justifyContent="space-between"
                                              >
                                              {/* Left Text  */}
                                              <ListItemText
                                                // Primary Text
                                                primary={
                                                  <Typography
                                                    sx={{
                                                      fontSize: "17px",
                                                      color: "#2C251E",
                                                      fontWeight: "600",
                                                    }}
                                                  >
                                                    {userDetails?.role !==
                                                    "Patient" ? (
                                                      <>{appointment.name}</>
                                                    ) : (
                                                      <>
                                                        {(() => {
                                                          const servicesArr =
                                                            Array.isArray(
                                                              appointment.services
                                                            )
                                                              ? appointment.services.map(
                                                                  (service) =>
                                                                    typeof service ===
                                                                      "object" &&
                                                                    service.name
                                                                      ? service.name
                                                                      : service
                                                                )
                                                              : [
                                                                  appointment.services ||
                                                                    "Service",
                                                                ];
                                                          const servicesStr =
                                                            servicesArr.join(
                                                              ", "
                                                            );
                                                          if (
                                                            servicesStr.length >=
                                                            25
                                                          ) {
                                                            const firstCommaIdx =
                                                              servicesStr.indexOf(
                                                                ","
                                                              );
                                                            if (
                                                              firstCommaIdx !== -1
                                                            ) {
                                                              return (
                                                                servicesStr.slice(
                                                                  0,
                                                                  firstCommaIdx
                                                                ) + ", ..."
                                                              );
                                                            } else {
                                                              return servicesStr.length >
                                                                25
                                                                ? servicesStr.slice(
                                                                    0,
                                                                    15
                                                                  ) + "..."
                                                                : servicesStr;
                                                            }
                                                          }
                                                          return servicesStr;
                                                        })()}
                                                      </>
                                                    )}
                                                  </Typography>
                                                }
                                                // Secondary Text
                                                secondary={
                                                  <Typography
                                                    sx={{
                                                      fontSize: "14px",
                                                      color: "#59544A",
                                                    }}
                                                  >
                                                    {appointment.dentist}
                                                  </Typography>
                                                }
                                              />

                                              {/* Right Text */}
                                              <ListItemText
                                                primary={
                                                  <Typography
                                                    sx={{
                                                      fontWeight: "600",
                                                      fontSize: "17px",
                                                      textAlign: {
                                                        xs: "start",
                                                        sm: "end",
                                                        md: "end",
                                                        lg: "end",
                                                        xl: "end",
                                                      },
                                                      color: "#2C251E",
                                                    }}
                                                  >
                                                    {formatDateMMDDYYYY(appointment.date)}
                                                  </Typography>
                                                }
                                                secondary={
                                                  <Typography
                                                    sx={{
                                                      fontSize: "14px",
                                                      color: "#59544A",
                                                      textAlign: {
                                                        xs: "start",
                                                        sm: "end",
                                                        md: "end",
                                                        lg: "end",
                                                        xl: "end",
                                                      },
                                                    }}
                                                  >
                                                    {formatTime12hr(
                                                    appointment.startTime ||
                                                      appointment.time ||
                                                      ""
                                                  ) || "N/A"}
                                                  </Typography>
                                                }
                                              />
                                            </Stack>


                                              {/* Icon */}
                                              <ListItemIcon
                                                sx={{ marginLeft: "10px" }}
                                              >
                                                <ListItemAvatar>
                                                  <Avatar
                                                    sx={{
                                                      backgroundColor:
                                                        "transparent",
                                                      color: "#2C251E",
                                                    }}
                                                  >
                                                    <div
                                                      className="dropdown-container"
                                                      style={{
                                                        position: "relative",
                                                        // background: "rgba(0, 0, 0, 0.1)",
                                                        right: "0",
                                                      }}
                                                    >
                                                      <Box>
                                                        <Button
                                                          disableRipple
                                                          onClick={() =>
                                                            toggleDropdown(
                                                              appointment.id
                                                            )
                                                          }
                                                          sx={{
                                                            // background: "rgba(0, 0, 0, 0.1)",
                                                            cursor: "pointer",
                                                            fontSize: "18px",
                                                            color: "black",
                                                            padding: "5px",
                                                            ":hover": {
                                                              background:
                                                                "rgba(0, 0, 0, 0.1)",
                                                            },
                                                          }}
                                                        >
                                                          ⋮
                                                        </Button>

                                                        {dropdownOpen ===
                                                          appointment.id && (
                                                          <div>
                                                            <Box
                                                              sx={{
                                                                position:
                                                                  "absolute",
                                                                right: "0",
                                                                background:
                                                                  "white",
                                                                border:
                                                                  "1px solid #ddd",
                                                                borderRadius:
                                                                  "5px",
                                                                boxShadow:
                                                                  "0 2px 5px rgba(0, 0, 0, 0.2)",
                                                                zIndex: 1000,
                                                                minWidth: "120px",
                                                              }}
                                                            >
                                                              <Button
                                                                onMouseEnter={(
                                                                  e
                                                                ) =>
                                                                  (e.target.style.background =
                                                                    "#f5f5f5")
                                                                }
                                                                onMouseLeave={(
                                                                  e
                                                                ) =>
                                                                  (e.target.style.background =
                                                                    "transparent")
                                                                }
                                                                onClick={() =>
                                                                  handleAppointmentAction(
                                                                    appointment,
                                                                    "view"
                                                                  )
                                                                }
                                                                disableRipple
                                                                sx={{
                                                                  width: "100%",
                                                                  padding:
                                                                    "8px 12px",
                                                                  border: "none",
                                                                  background:
                                                                    "transparent",
                                                                  cursor:
                                                                    "pointer",
                                                                  textAlign:
                                                                    "left",
                                                                  fontSize:
                                                                    "14px",
                                                                  color: "black",
                                                                  textTransform:
                                                                    "none",
                                                                }}
                                                              >
                                                                View Details
                                                              </Button>
                                                            </Box>
                                                          </div>
                                                        )}
                                                      </Box>
                                                    </div>
                                                  </Avatar>
                                                </ListItemAvatar>
                                              </ListItemIcon>

                                            {/* Details Menu */}
                                            <div
                                              className="dropdown-container"
                                              style={{
                                                position: "relative",
                                                // background: "rgba(0, 0, 0, 0.1)",
                                                right: "30px",
                                                top: "25px",
                                              }}
                                            >
                                              <Box>
                                                {dropdownOpen ===
                                                  appointment.id && (
                                                  <div>
                                                    <Box
                                                      sx={{
                                                        position: "absolute",
                                                        right: "0",
                                                        background: "white",
                                                        border:
                                                          "1px solid #ddd",
                                                        borderRadius: "5px",
                                                        boxShadow:
                                                          "0 2px 5px rgba(0, 0, 0, 0.2)",
                                                        zIndex: 1000,
                                                        minWidth: "120px",
                                                      }}
                                                    >
                                                      <Button
                                                        onMouseEnter={(e) =>
                                                          (e.target.style.background =
                                                            "#f5f5f5")
                                                        }
                                                        onMouseLeave={(e) =>
                                                          (e.target.style.background =
                                                            "transparent")
                                                        }
                                                        onClick={() =>
                                                          handleAppointmentAction(
                                                            appointment,
                                                            "view"
                                                          )
                                                        }
                                                        disableRipple
                                                        sx={{
                                                          width: "100%",
                                                          padding: "8px 12px",
                                                          border: "none",
                                                          background:
                                                            "transparent",
                                                          cursor: "pointer",
                                                          textAlign: "left",
                                                          fontSize: "14px",
                                                          color: "black",
                                                          textTransform: "none",
                                                        }}
                                                      >
                                                        View Details
                                                      </Button>
                                                    </Box>
                                                  </div>
                                                )}
                                              </Box>
                                            </div>
                                          </ListItem>
                                        </List>
                                        </Tooltip>
                                      );
                                    }
                                  )}
                                </Box>
                              )}
                            </>
                          ) : (
                            <>
                              {userDataLoading ? (
                                <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", height: "200px" }}>
                                  <CircularProgress sx={{ color: "#C5A572" }} />
                                </Box>
                              ) : latestAppointments.length === 0 ? (
                                <p>
                                  {userDetails?.role !== "Patient"
                                    ? "No latest appointments available."
                                    : "No recent appointments available."}
                                </p>
                              ) : (
                                // Containers
                                <Box sx={{ flex: 1, overflowY: "auto", height: { xs: "auto", md: "300px" }, pr: 2, boxSizing: "border-box" }}>
                                  {latestAppointments.map(
                                    (appointment, idx) => {
                                      return (
                                        <List
                                          key={idx}
                                          sx={{
                                            width: "100%",
                                            marginTop: "6px",
                                            display: "flex",
                                            minHeight: { xs: "52px", md: "60px" },
                                            flexDirection: "column",
                                            gap: "8px",
                                          }}
                                        >
                                          {/* Appointments */}
                                          <ListItem
                                            sx={{
                                              backgroundColor: "#FDF9F3",
                                              boxShadow:
                                                "0px 2px 5px rgba(0, 0, 0, 0.15)",
                                              borderRadius: "8px",
                                              padding: "20px", // match latest appointments card padding
                                              height: { xs: "80px", md: "105px" },        // fixed card height to match appointments
                                              display: "flex",
                                              alignItems: "center",
                                              justifyContent: "space-between",
                                            }}
                                          >
                                            {/* Icon */}
                                            <ListItemIcon>
                                              <ListItemAvatar>
                                                <Avatar
                                                  sx={{
                                                    backgroundColor: "#2C251E",
                                                  }}
                                                >
                                                  <img
                                                    src={clock}
                                                    alt="logo"
                                                    className="dashboard-icons"
                                                  />
                                                </Avatar>
                                              </ListItemAvatar>
                                            </ListItemIcon>

                                            {/* Left Text  */}
                                            <ListItemText
                                              // Primary Text
                                              primary={
                                                <Typography
                                                  sx={{
                                                    fontSize: "17px",
                                                    color: "#2C251E",
                                                    fontWeight: "600",
                                                  }}
                                                >
                                                  {appointment.name}
                                                </Typography>
                                              }
                                              // Secondary Text
                                              secondary={
                                                <>
                                                  <Typography
                                                    sx={{
                                                      fontSize: "14px",
                                                      color: "#59544A",
                                                    }}
                                                  >
                                                    {(() => {
                                                      const servicesArr =
                                                        Array.isArray(
                                                          appointment.service
                                                        )
                                                          ? appointment.service.map(
                                                              (service) =>
                                                                typeof service ===
                                                                  "object" &&
                                                                service.name
                                                                  ? service.name
                                                                  : service
                                                            )
                                                          : [
                                                              appointment.service ||
                                                                "Service",
                                                            ];
                                                      const servicesStr =
                                                        servicesArr.join(", ");
                                                      if (
                                                        servicesStr.length >= 25
                                                      ) {
                                                        const firstCommaIdx =
                                                          servicesStr.indexOf(
                                                            ","
                                                          );
                                                        if (
                                                          firstCommaIdx !== -1
                                                        ) {
                                                          return (
                                                            servicesStr.slice(
                                                              0,
                                                              firstCommaIdx
                                                            ) + ", ..."
                                                          );
                                                        } else {
                                                          return servicesStr.length >
                                                            25
                                                            ? servicesStr.slice(
                                                                0,
                                                                17
                                                              ) + "..."
                                                            : servicesStr;
                                                        }
                                                      }
                                                      return servicesStr;
                                                    })()}
                                                  </Typography>
                                                  <Typography
                                                    sx={{
                                                      fontSize: "12px",
                                                      color: "#888",
                                                      marginTop: "4px",
                                                    }}
                                                  >
                                                    {appointment.displayDate ||
                                                      formatDateMMDDYYYY(
                                                        appointment._dateKey ||
                                                          appointment.date ||
                                                          ""
                                                      )}
                                                  </Typography>
                                                </>
                                              }
                                            />

                                            {/* Right Text */}
                                            <ListItemText
                                              primary={
                                                <Typography
                                                  sx={{
                                                    fontWeight: "600",
                                                    fontSize: "17px",
                                                    textAlign: "end",
                                                    color:
                                                      appointment?.status ===
                                                      "Confirmed"
                                                        ? "#558363"
                                                        : appointment?.status ===
                                                          "Pending"
                                                        ? "#AD8C60"
                                                        : "#2C251E",
                                                  }}
                                                >
                                                  {appointment.status}
                                                </Typography>
                                              }
                                              secondary={
                                                <Typography
                                                    sx={{
                                                      fontSize: "14px",
                                                      color: "#59544A",
                                                      textAlign: "end",
                                                    }}
                                                  >
                                                    {formatTime12hr(
                                                      appointment.time || ""
                                                    ) || "N/A"}
                                                  </Typography>
                                              }
                                            />
                                          </ListItem>
                                        </List>
                                      );
                                    }
                                  )}
                                </Box>
                              )}
                            </>
                          )}
                        </CardContent>
                      </Box>
                    </Grid>

                    {/* Treatment History && Popular Service */}
                    <Grid size={{ xs: 12, sm: 12, md: 12, lg: 12, xl: 6 }} item>
                      <Box
                        p={2}
                        border="1px solid #0000010ff"
                        height="450px"
                        backgroundColor="#fefefe"
                        sx={{
                          // padding: "5px 0",
                          borderRadius: "16px",
                          border: "1px solid rgba(89, 84, 74, .20)",
                          height: "525px",           // fixed to match Treatment History
                          boxSizing: "border-box",
                        }}
                      >
                        <CardContent
                          sx={{
                            padding: "20px",
                          }}
                        >
                          <Stack
                            direction="row"
                            width="100%"
                            alignItems="center"
                            justifyContent="space-between"
                          >
                            <Typography
                              gutterBottom
                              variant="h3"
                              component="div"
                              sx={{
                                fontWeight: "600",
                                padding: "15px 10px",
                                fontSize: "24px",
                                // backgroundColor: "aqua",
                                marginBottom: "0px",
                              }}
                            >
                              {userDetails?.role !== "Patient"
                                ? "Popular Services"
                                : "Treatment History"}
                            </Typography>

                            <Stack direction="row" spacing={2}>
                              {userDetails?.role !== "Patient" && (
                                <FormControl
                                  sx={{
                                    maxWidth: "100px",
                                    minWidth: "100px",
                                  }}
                                >
                                  <Selected
                                    labelId="demo-simple-select-label"
                                    id="demo-simple-select"
                                    value={popularRangeType}
                                    onChange={(e) =>
                                      setPopularRangeType(e.target.value)
                                    }
                                    sx={{
                                      maxWidth: "150px",
                                      fontSize: "14px",
                                      "& .MuiSelect-select": {
                                        padding: "10px 15px",
                                        color: "#2C251E",
                                      },
                                      "& .MuiOutlinedInput-notchedOutline": {
                                        border:
                                          "1.5px solid rgba(197,165,114,0.6)",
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
                                    <MenuItem value="7">7 days</MenuItem>
                                    <MenuItem value="30">30 days</MenuItem>
                                    <MenuItem value="365">1 year</MenuItem>
                                    <MenuItem value="all">All time</MenuItem>
                                  </Selected>
                                </FormControl>
                              )}

                              <CustomWidthTooltipHistory
                                title={
                                  userDetails?.role !== "Patient"
                                    ? "The top three most popular booked service."
                                    : "The top three latest completed appointment."
                                }
                                placement="top-end"
                                arrow
                                sx={{
                                  maxWidth: 200,
                                }}
                              >
                                <Box
                                  onMouseEnter={() =>
                                    setIconSrcHistory(
                                      require("../../assets/icons/help_dark.png")
                                    )
                                  }
                                  onMouseLeave={() =>
                                    setIconSrcHistory(
                                      require("../../assets/icons/help.png")
                                    )
                                  }
                                  sx={{
                                    width: "40px",
                                    height: "40px",
                                  }}
                                >
                                  <Icon src={iconSrcHistory} size="small" />
                                </Box>
                              </CustomWidthTooltipHistory>
                            </Stack>
                          </Stack>
                          {userDetails?.role === "Patient" ? (
                            <>
                              {/* Text */}
                              {userDataLoading || treatmentHistoryLoading ? (
                                <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", height: "200px" }}>
                                  <CircularProgress sx={{ color: "#C5A572" }} />
                                </Box>
                              ) : treatmentHistory.length === 0 ? (
                                <p>No treatment history available.</p>
                              ) : (
                                // Containers
                                <Box sx={{ flex: 1, overflowY: "auto", height: "435px" }}>
                                  {treatmentHistory.map((appointment) => {
                                    return (
                                      <List
                                        key={appointment.id}
                                        sx={{
                                          width: "100%",
                                          marginTop: "10px",
                                          display: "flex",
                                          flexDirection: "column",
                                          gap: "16px",
                                        }}
                                      >
                                        {/* Appointments */}
                                        <ListItem
                                          sx={{
                                            // border: "1px solid rgba(0, 0, 0, 0.12)",
                                            backgroundColor: "#FDF9F3",
                                            boxShadow:
                                              "0px 2px 5px rgba(0, 0, 0, 0.15)",
                                            borderRadius: "8px",
                                            padding: "20px",
                                          }}
                                        >
                                          {/* Icon */}
                                          <ListItemIcon>
                                            <ListItemAvatar>
                                              <Avatar
                                                sx={{
                                                  backgroundColor: "#558363",
                                                }}
                                              >
                                                <img
                                                  src={check}
                                                  alt="logo"
                                                  className="dashboard-icons"
                                                />
                                              </Avatar>
                                            </ListItemAvatar>
                                          </ListItemIcon>

                                            <Stack
                                              direction={{
                                                xs: "column",
                                                sm: "row",
                                                md: "row",
                                                lg: "row",
                                                xl: "row",
                                              }}
                                              width="100%"
                                              justifyContent="space-between"
                                              >
                                          {/* Left Text  */}
                                          <ListItemText
                                              // Primary Text
                                              primary={
                                                <Typography
                                                  sx={{
                                                    fontSize: "17px",
                                                    color: "#2C251E",
                                                    fontWeight: "600",
                                                  }}
                                                >
                                                  {userDetails?.role !==
                                                  "Patient" ? (
                                                    <>{appointment.name}</>
                                                  ) : (
                                                    <>
                                                      {(() => {
                                                        const servicesArr =
                                                          Array.isArray(
                                                            appointment.services
                                                          )
                                                            ? appointment.services.map(
                                                                (service) =>
                                                                  typeof service ===
                                                                    "object" &&
                                                                  service.name
                                                                    ? service.name
                                                                    : service
                                                              )
                                                            : [
                                                                appointment.services ||
                                                                  "Service",
                                                              ];
                                                        const servicesStr =
                                                          servicesArr.join(
                                                            ", "
                                                          );
                                                        if (
                                                          servicesStr.length >=
                                                          25
                                                        ) {
                                                          const firstCommaIdx =
                                                            servicesStr.indexOf(
                                                              ","
                                                            );
                                                          if (
                                                            firstCommaIdx !== -1
                                                          ) {
                                                            return (
                                                              servicesStr.slice(
                                                                0,
                                                                firstCommaIdx
                                                              ) + ", ..."
                                                            );
                                                          } else {
                                                            return servicesStr.length >
                                                              25
                                                              ? servicesStr.slice(
                                                                  0,
                                                                  17
                                                                ) + "..."
                                                              : servicesStr;
                                                          }
                                                        }
                                                        return servicesStr;
                                                      })()}
                                                    </>
                                                  )}
                                                </Typography>
                                              }
                                             // Secondary Text
                                              secondary={
                                                <Typography
                                                  sx={{
                                                    fontSize: "14px",
                                                    color: "#59544A",
                                                  }}
                                                >
                                                  {appointment.dentist}
                                                </Typography>
                                              }
                                            />

                                          {/* Right Text */}
                                            <ListItemText
                                             primary={
                                               <Typography
                                                  sx={{
                                                    fontWeight: "600",
                                                    fontSize: "17px",
                                                      textAlign: {
                                                        xs: "start",
                                                        sm: "end",
                                                        md: "end",
                                                        lg: "end",
                                                        xl: "end",
                                                      },
                                                    color: "#2C251E",
                                                  }}
                                                >
                                                 {formatDateMMDDYYYY(
                                                    appointment.date ||
                                                      appointment._dateKey
                                                  )}
                                                </Typography>
                                              }
                                              secondary={
                                                <Typography
                                                  sx={{
                                                    fontSize: "14px",
                                                    color: "#59544A",
                                                      textAlign: {
                                                        xs: "start",
                                                        sm: "end",
                                                        md: "end",
                                                        lg: "end",
                                                        xl: "end",
                                                      },
                                                  }}
                                                >
                                                  {formatTime12hr(
                                                    appointment.startTime ||
                                                      appointment.time ||
                                                      ""
                                                  ) || "N/A"}
                                                </Typography>
                                              }
                                            />
                                            </Stack>
                                        </ListItem>
                                      </List>
                                    );
                                  })}
                                </Box>
                              )}
                            </>
                          ) : (
                            <>
                              {/* Text */}
                              {popularServices.length === 0 ? (
                                <p>No service is booked yet.</p>
                              ) : (
                                <Box
                                  sx={{
                                    display: "flex",
                                    flexDirection: "column",
                                    // outer card area keeps its spacing; inner content is forced to the same size
                                    gap: "12px",
                                  }}
                                >
                                  <Box sx={{ flex: 1, overflowY: "auto", height: "100px"}}>
                                    {popularServices.map((service, idx) => {
                                      return (
                                        <List
                                          key={idx}
                                          sx={{
                                            width: "100%",
                                            marginTop: "10px",
                                            display: "flex",
                                            flexDirection: "column",
                                            gap: "16px",
                                          }}
                                        >
                                          {/* Service Card */}
                                          <ListItem
                                            sx={{
                                              backgroundColor: "#FDF9F3",
                                              boxShadow:
                                                "0px 2px 5px rgba(0, 0, 0, 0.15)",
                                              borderRadius: "8px",
                                              padding: "20px", // match latest appointments card padding
                                               minHeight: { xs: "80px", md: "100px" },        // fixed card height to match appointments
                                              display: "flex",
                                              alignItems: "center",
                                              justifyContent: "space-between",
                                            }}
                                          >
                                            {/* Icon */}
                                            <ListItemIcon>
                                              <ListItemAvatar>
                                                <Avatar
                                                  sx={{
                                                    backgroundColor: "#2C251E",
                                                  }}
                                                >
                                                  <img
                                                    src={require("../../assets/tooth.png")}
                                                    alt="logo"
                                                    className="dashboard-icons"
                                                  />
                                                </Avatar>
                                              </ListItemAvatar>
                                            </ListItemIcon>

                                            {/* Left Text  */}
                                            <ListItemText
                                              primary={
                                                <Typography
                                                 sx={{
                                                    fontSize: "17px",
                                                    color: "#2C251E",
                                                   fontWeight: "600",
                                                  }}
                                                >
                                                  {(() => {
                                                    const servicesArr =
                                                      Array.isArray(service.name)
                                                        ? service.name.map(
                                                            (s) =>
                                                              typeof s === "object" &&
                                                              s.name
                                                                ? s.name
                                                                : s
                                                          )
                                                        : [service.name || "Service"];
                                                    const servicesStr =
                                                      servicesArr.join(", ");
                                                    if (servicesStr.length >= 30) {
                                                      const firstCommaIdx =
                                                        servicesStr.indexOf(",");
                                                      if (firstCommaIdx !== -1) {
                                                        return (
                                                          servicesStr.slice(
                                                            0,
                                                            firstCommaIdx
                                                          ) + ", ..."
                                                        );
                                                      } else {
                                                        return servicesStr.length >
                                                          30
                                                          ? servicesStr.slice(
                                                              0,
                                                              17
                                                            ) + "..."
                                                          : servicesStr;
                                                      }
                                                    }
                                                    return servicesStr;
                                                  })()}
                                                </Typography>
                                              }
                                            />

                                            {/* Right Text */}
                                            <ListItemText
                                              primary={
                                                <Typography
                                                  sx={{
                                                    fontSize: "17px",
                                                    color: "#2C251E",
                                                    fontWeight: "300",
                                                    textAlign: "end",
                                                  }}
                                                >
                                                  {service.count}
                                                </Typography>
                                              }
                                            />
                                          </ListItem>
                                        </List>
                                      );
                                    })}
                                  </Box>
                                </Box>
                              )}
                            </>
                          )}
                        </CardContent>
                      </Box>
                    </Grid>
                  </Grid>
                </Box>
              </Stack>
            </Box>
          </Grid>
        </Grid>
      </Box>

      <SplashScreen
        isOpen={showCustomAlert}
        image={alertImage}
        button={alertButton}
        buttonType={alertButtonType}
        destination={alertLink}
        onClose={() => setShowCustomAlert(false)}
      />

      {/* Notifications Modal */}
      <Modal
        isOpen={showNotificationsModal}
        onRequestClose={() => setShowNotificationsModal(false)}
        contentLabel="All Notifications"
                      style={{
                        overlay: {
                          zIndex: 9999,
                          backgroundColor: "rgba(0, 0, 0, 0.7)",
                          display: "flex",
                          justifyContent: "center",
                          alignItems: "center",
                          // padding: "16px",
                        },
                        content: {
                          // inset: "unset",
                          border: "none",
                          borderRadius: "16px",
                          background: "#FEFEFE",
                          padding: "24px",
                          width: "80%",
                          maxHeight: "85vh",
                          overflowY: "auto",
                          display: "flex",
                          flexDirection: "column",
                          // justifyContent: "center",
                          // alignItems: "center",
                          boxShadow: "0 8px 24px rgba(0,0,0,0.25)",
                          // Responsive adjustments
                          transition: "all 0.3s ease",
                          top: "50%",
                          left: "50%",
                          right: "auto",
                          bottom: "auto",
                          // margin: "20px",
                          // // marginRight: "-50%",
                          transform: "translate(-50%, -50%)",
                          // padding: "35px",
                          borderRadius: "20px",
                          maxWidth: "600px",
                          minWidth: "180px",
                          maxHeight: "80vh",
                          overflowY: "auto",
                          display: "flex"
                        },
                      }}
      >
        {/* Close Button */}
        <Box
          sx={{
            display: "flex",
            justifyContent: "end",
            position: "sticky",
            top: 0,
            zIndex: 2,
          }}
        >
          <Button
            disableRipple
            onClick={() => setShowNotificationsModal(false)}
            sx={{
              background: "transparent",
              color: "#C5A572",
              border: "1px solid #C5A572",
              padding: "7px",
              borderRadius: "50%",
              cursor: "pointer",
              minWidth: "36px",
              minHeight: "36px",
              width: "36px",
              height: "36px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              ":hover": {
                background: "#C5A572",
                color: "#FDF9F3",
                borderColor: "#C5A572",
              },
            }}
          >
            X
          </Button>
        </Box>

        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 0, mb: 0 }}>
          {/* Title */}
          <Typography
            gutterBottom
            variant="h3"
            component="div"
            sx={{
              fontWeight: "600",
              padding: { xs: "6px 6px", md: "10px 10px" },
              fontSize: { xs: "18px", md: "24px" },
              marginBottom: "0px",
            }}
          >
            All Notifications
          </Typography>

          <Stack direction="row" spacing={2}>
            <Typography
              onClick={(e) => {
                e.stopPropagation();
                notifications
                  .filter(
                    (notification) =>
                      !(
                        notification.message?.toLowerCase().includes("welcome") &&
                        notification.message?.toLowerCase().includes("first notification")
                      )
                  )
                  .forEach((notification) => {
                    handleMarkAsRead(notification.id);
                  });
              }}
              gutterBottom
              variant="h3"
              component="div"
              sx={{
                cursor: "pointer",
                fontWeight: "300",
                padding: { xs: "6px 6px", md: "10px 10px" },
                fontSize: "13px",
                marginBottom: "0px",
                color: "#2C6785",
                ":hover": {
                  textDecoration: "underline",
                },
              }}
            >
              Mark all as read
            </Typography>

            <Typography
              onClick={(e) => {
                e.stopPropagation();
                handleDeleteAllNotifications();
              }}
              gutterBottom
              variant="h3"
              component="div"
              sx={{
                cursor: "pointer",
                fontWeight: "300",
                padding: { xs: "6px 6px", md: "10px 10px" },
                fontSize: "13px",
                marginBottom: "0px",
                color: "#dc3545",
                ":hover": {
                  textDecoration: "underline",
                },
              }}
            >
              Delete All
            </Typography>
          </Stack>
        </Stack>

        {/* Table Container - scrollable area */}
        <TableContainer
          sx={{
            // keep table scroll inside the modal, allow it to shrink on narrow screens
            maxHeight: "60vh",
            minHeight: { xs: "40vh", md: "400px" },
            width: "100%",
            // remove hard minWidth so it fits narrow viewports (e.g. iPhone 12)
            minWidth: "auto",
            overflowX: "auto",
            borderBottom: "1px solid #585858",
            boxSizing: "border-box",
            // remove top spacing so header sits closer to title
            mt: 0,
            pt: 0,
            // ensure the container fits inside modal padding
            px: { xs: 0, md: 0 },
          }}
        >
          <Table aria-label="simple table" stickyHeader>
            {/* Table Head */}
            <TableHead>
              <TableRow>
                <TableCell
                  sx={{
                    borderBottom: "2px solid rgba(89, 84, 74, 1)",
                    color: "rgba(44, 37, 30, .8)",
                    fontWeight: "600",
                    // responsive: use percentage so small screens can wrap
                    width: { xs: "62%", sm: "60%", md: "58%" },
                    minWidth: { xs: "0px", sm: "160px", md: "300px" },
                    whiteSpace: "nowrap",
                    px: { xs: 1, md: 2 },
                  }}
                >
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Box>Inbox</Box>
                    <Box
                      sx={{
                        backgroundColor: "#9F4223",
                        width: "25px",
                        height: "20px",
                        marginLeft: "8px",
                        borderRadius: "2px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#FEFEFE",
                        fontSize: 12,
                        px: 0.5,
                      }}
                    >
                      {unreadCount}
                    </Box>
                  </Stack>
                </TableCell>

                {/* Right column reserved for date/time/controls */}
                <TableCell
                  sx={{
                    borderBottom: "2px solid rgba(89, 84, 74, 1)",
                    // use remaining percent, keeps date/time aligned right on small screens
                    width: { xs: "38%", sm: "40%", md: "42%" },
                    minWidth: { xs: "0px", sm: "120px", md: "220px" },
                    textAlign: "right",
                    px: { xs: 1, md: 2 },
                  }}
                />
              </TableRow>
            </TableHead>

            <TableBody>
              {(() => {
                const filtered = notifications
                  .filter(
                    (notification) =>
                      !(
                        notification.message?.toLowerCase().includes("welcome") &&
                        notification.message?.toLowerCase().includes("first notification")
                      )
                  )
                  .slice()
                  .sort((a, b) => parseNotificationDate(b) - parseNotificationDate(a));

                if (filtered.length === 0) {
                  return (
                    <TableRow>
                      <TableCell sx={{ borderBottom: "none", px: 2, py: 2, textAlign: "center" }}>
                        "No notifications"
                      </TableCell>
                    </TableRow>
                  );
                }

                const start = (notifPage - 1) * NOTIFICATIONS_PAGE_SIZE;
                const paginated = filtered.slice(start, start + NOTIFICATIONS_PAGE_SIZE);

                return paginated.map((notification) => (
                  <TableRow
                    onClick={() => handleMarkAsRead(notification.id)}
                    key={notification.id}
                    sx={{
                      backgroundColor: notification.read ? "#FEFEFE" : "rgba(46, 45, 45, 0.05)",
                      cursor: "pointer",
                      ":hover": { backgroundColor: "rgba(46, 45, 45, 0.08)" },
                    }}
                  >
                    {/* message cell */}
                    <TableCell
                      sx={{
                        borderBottom: "none",
                        pr: { xs: 2, md: 3 },
                        pl: { xs: 1, md: 2 },
                        py: { xs: 1.5, md: 2.5 },
                        whiteSpace: "normal",
                        textAlign: "justify",
                      }}
                    >
                      {normalizeMessageDates(notification.message)}
                    </TableCell>

                    {/* right column (date / controls) */}
                    <TableCell
                      sx={{
                        borderBottom: "none",
                        px: { xs: 1, md: 2 },
                        py: { xs: 1.5, md: 2.5 },
                        width: { xs: "140px", sm: "220px", md: "260px" },
                        minWidth: { xs: "120px", sm: "160px", md: "220px" },
                      }}
                    >
                      <Stack
                        direction="row"
                        sx={{ justifyContent: "space-between", alignItems: "center" }}
                      >
                        {/* Date (left) */}
                        <Typography sx={{ fontSize: 12, color: "#59544A", display: { xs: "none", sm: "block" } }}>
                          {formatNotificationDate(notification)}
                        </Typography>

                        {/* Time + unread dot + delete (right) */}
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: "110px", justifyContent: "flex-end" }}>
                          <Typography sx={{ fontSize: 12, color: "#59544A", minWidth: "70px", textAlign: "right" }}>
                            {formatNotificationTime(notification)}
                          </Typography>

                          <Box
                            sx={{
                              backgroundColor: notification.read ? "transparent" : "#2C6785",
                              width: "10px",
                              height: "10px",
                              borderRadius: "50px",
                              ml: 1,
                            }}
                          />

                          <IconButton
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteNotification(notification.id);
                            }}
                            sx={{
                              color: "#dc3545",
                              padding: "4px",
                              "&:hover": { backgroundColor: "rgba(220, 53, 69, 0.08)" },
                            }}
                            aria-label="Delete notification"
                          >
                            {/* delete svg */}
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M3 6H5H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              <path d="M8 6V4C8 3.46957 8.21071 2.96086 8.58579 2.58579C8.96086 2.21071 9.46957 2 10 2H14C14.5304 2 15.0391 2.21071 15.4142 2.58579C15.7893 2.96086 16 3.46957 16 4V6M19 6V20C19 20.5304 18.7893 21.0391 18.4142 21.4142C18.0391 21.7893 17.5304 22 17 22H7C6.46957 22 5.96086 21.7893 5.58579 21.4142C5.21071 21.0391 5 20.5304 5 20V6H19Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              <path d="M10 11V17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              <path d="M14 11V17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          </IconButton>
                        </Stack>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ));
              })()}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Pagination fixed below the scrollable table (not part of the scrollable area) */}
        <Box sx={{ display: "flex", justifyContent: "center", padding: { xs: "8px 0", md: "12px 0" }, borderTop: "1px solid rgba(89,84,74,0.08)" }}>
          <Pagination
            count={Math.max(
              1,
              Math.ceil(
                notifications.filter(
                  (notification) =>
                    !(
                      notification.message?.toLowerCase().includes("welcome") &&
                      notification.message?.toLowerCase().includes("first notification")
                    )
                ).length / NOTIFICATIONS_PAGE_SIZE
              )
            )}
            page={notifPage}
            onChange={(e, value) => setNotifPage(value)}
            shape="rounded"
            variant="outlined"
            siblingCount={1}
            boundaryCount={1}
            color="primary"
            sx={{
              "& .MuiPaginationItem-root": {
                fontWeight: 600,
                fontSize: "14px",
                borderRadius: "6px",
                minWidth: "36px",
                minHeight: "36px",
                border: "1px solid #C5A572",
                backgroundColor: "#FEFEFE",
                "&.Mui-selected": {
                  backgroundColor: "#2E2D2D",
                },
              },
            }}
          />
        </Box>
      </Modal>

      {/* Appointment Details Modal */}
      <Modal
        isOpen={showAppointmentModal}
        onRequestClose={() => setShowAppointmentModal(false)}
        contentLabel="Appointment Details"
                      style={{
                        overlay: {
                          zIndex: 9999,
                          backgroundColor: "rgba(0, 0, 0, 0.7)",
                          display: "flex",
                          justifyContent: "center",
                          alignItems: "center",
                          padding: "16px",
                        },
                        content: {
                          // inset: "unset",
                          border: "none",
                          borderRadius: "16px",
                          background: "#FEFEFE",
                          // padding: "24px",
                          width: "75%",
                          maxHeight: "85vh",
                          overflowY: "auto",
                          display: "flex",
                          flexDirection: "column",
                          // justifyContent: "center",
                          // alignItems: "center",
                          boxShadow: "0 8px 24px rgba(0,0,0,0.25)",
                          // Responsive adjustments
                          transition: "all 0.3s ease",
                          top: "50%",
                          left: "50%",
                          right: "auto",
                          bottom: "auto",
                          // margin: "20px",
                          // // marginRight: "-50%",
                          transform: "translate(-50%, -50%)",
                          padding: "35px",
                          borderRadius: "20px",
                          maxWidth: "600px",
                          minWidth: "180px",
                          maxHeight: "80vh",
                          overflowY: "auto",
                          display: "flex"
                        },
                      }}
      >
        {selectedAppointment && (
          <Box 
            className="modal-content"
            style={{
              position: 'relative',
              overflow: 'visible',
              height: '100%',
              maxHeight: '75vh',
            }}
          >
            <Box>
              {/* Close Button */}
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "end",
                }}
              >
                <Button
                  disableRipple
                  onClick={() => setShowAppointmentModal(false)}
                  sx={{
                    background: "none",
                    color: "#C5A572",
                    border: "2px solid #C5A572",
                    padding: "7px",
                    borderRadius: "50px",
                    cursor: "pointer",
                    minWidth: "40px",
                    minHeight: "40px",
                    ":hover": {
                      backgroundColor: "#C5A572",
                      color: "#FDF9F3",
                    },
                  }}
                >
                  X
                </Button>
              </Box>

              {/* Title */}
              <Typography
                gutterBottom
                variant="h3"
                component="div"
                sx={{
                  fontWeight: "600",
                  padding: "10px 10px",
                  fontSize: "24px",
                  // backgroundColor: "aqua",
                  marginBottom: "0px",
                  textAlign: "center",
                }}
              >
                Appointment Details
              </Typography>

              {/* Status */}
              <Stack direction="row">
                {/* Label Status */}
                <Typography
                  gutterBottom
                  variant="h3"
                  component="div"
                  sx={{
                    fontWeight: "600",
                    padding: "15px 0",
                    fontSize: "14px",
                    // backgroundColor: "aqua",
                    marginBottom: "0px",
                  }}
                >
                  Status:
                </Typography>

                {/* Status */}
                <Typography
                  gutterBottom
                  variant="h3"
                  component="div"
                  sx={{
                    fontWeight: "600",
                    padding: "15px 10px",
                    fontSize: "14px",
                    // backgroundColor: "aqua",
                    marginBottom: "0px",
                    color:
                      selectedAppointment?.status === "Confirmed"
                        ? "#558363"
                        : selectedAppointment?.status === "Pending"
                        ? "#AD8C60"
                        : "#2C251E",
                  }}
                >
                  {selectedAppointment.status}
                </Typography>
              </Stack>

              <Divider />

              {/* Detail Container */}
              <Box
                textAlign="start"
                sx={{
                  // display: "none",
                  marginTop: "10px",
                  marginBottom: "20px",
                }}
              >
                {/* TextField Container */}
                <Stack direction="column">
                  {/*Grids */}
                  <Grid
                    container
                    rowSpacing={2}
                    columnSpacing={2}
                    sx={{
                      // backgroundColor: "blue",
                      display: hasInsurance ? "none" : "flex",
                      "& .MuiGrid-item": {
                        // display: "flex",
                        justifyContent: "center",
                        // backgroundColor: "blue",
                      },
                    }}
                  >
                    {/* Dentist */}
                    <Grid size={{ xs: 12, sm: 12, md: 5, lg: 5, xl: 5 }} item>
                      {/* Text */}
                      <Typography variant="h3" sx={styleText}>
                        Dentist
                      </Typography>

                      <TextField
                        // error={Boolean(inputError)}
                        // id={id}
                        // type={type}
                        value={selectedAppointment.dentist}
                        variant="outlined"
                        // required
                        // helperText={errorText}
                        // color={color}
                        FormHelperTextProps={{
                          sx: { color: "error.main" },
                        }}
                        InputProps={{
                          readOnly: true,
                          sx: {
                            borderRadius: "10px",
                            fontSize: "14px",
                            "& .MuiOutlinedInput-notchedOutline": {
                              borderColor: "rgba(197, 165, 114, 0.4)",
                              borderWidth: "2px",
                            },
                            "&:hover .MuiOutlinedInput-notchedOutline": {
                              borderColor: "rgba(197, 165, 114, 0.4)",
                            },
                          },
                        }}
                        // onChange={handleChange}
                        sx={{
                          width: "100%",
                          borderRadius: "10px",
                        }}
                      />
                    </Grid>

                    {/* Date */}
                    <Grid size={{ xs: 12, sm: 4, md: 3, lg: 3, xl: 3 }} item>
                      {/* Text */}
                      <Typography variant="h3" sx={styleText}>
                        Date
                      </Typography>

                      <TextField
                        // error={Boolean(inputError)}
                        // id={id}
                        // type={type}
                        value={selectedAppointment.date}
                        variant="outlined"
                        // required
                        // helperText={errorText}
                        // color={color}
                        FormHelperTextProps={{
                          sx: { color: "error.main" },
                        }}
                        InputProps={{
                          readOnly: true,
                          sx: {
                            borderRadius: "10px",
                            fontSize: "14px",
                            "& .MuiOutlinedInput-notchedOutline": {
                              borderColor: "rgba(197, 165, 114, 0.4)",
                              borderWidth: "2px",
                            },
                            "&:hover .MuiOutlinedInput-notchedOutline": {
                              borderColor: "rgba(197, 165, 114, 0.4)",
                            },
                          },
                        }}
                        // onChange={handleChange}
                        sx={{
                          width: "100%",
                          borderRadius: "10px",
                        }}
                      />
                    </Grid>

                    {/* Time */}
                    <Grid size={{ xs: 6, sm: 4, md: 2, lg: 2, xl: 2 }} item>
                      {/* Text */}
                      <Typography variant="h3" sx={styleText}>
                        Time
                      </Typography>

                      <TextField
                        value={
                          formatTime12hr(
                            selectedAppointment.startTime ||
                              selectedAppointment.time ||
                              ""
                          ) || "N/A"
                        }
                        variant="outlined"
                        FormHelperTextProps={{
                          sx: { color: "error.main" },
                        }}
                        InputProps={{
                          readOnly: true,
                          sx: {
                            borderRadius: "10px",
                            fontSize: "14px",
                            "& .MuiOutlinedInput-notchedOutline": {
                              borderColor: "rgba(197, 165, 114, 0.4)",
                              borderWidth: "2px",
                            },
                            "&:hover .MuiOutlinedInput-notchedOutline": {
                              borderColor: "rgba(197, 165, 114, 0.4)",
                            },
                          },
                        }}
                        sx={{
                          width: "100%",
                          borderRadius: "10px",
                        }}
                      />
                    </Grid>

                    {/* Duration */}
                    <Grid size={{ xs: 6, sm: 4, md: 2, lg: 2, xl: 2 }} item>
                      {/* Text */}
                      <Typography variant="h3" sx={styleText}>
                        Duration
                      </Typography>

                      <TextField
                        // error={Boolean(inputError)}
                        // id={id}
                        // type={type}
                        value={
                          selectedAppointment.duration
                            ? `${selectedAppointment.duration} minutes`
                            : "N/A"
                        }
                        variant="outlined"
                        // required
                        // helperText={errorText}
                        // color={color}
                        FormHelperTextProps={{
                          sx: { color: "error.main" },
                        }}
                        InputProps={{
                          readOnly: true,
                          sx: {
                            borderRadius: "10px",
                            fontSize: "14px",
                            "& .MuiOutlinedInput-notchedOutline": {
                              borderColor: "rgba(197, 165, 114, 0.4)",
                              borderWidth: "2px",
                            },
                            "&:hover .MuiOutlinedInput-notchedOutline": {
                              borderColor: "rgba(197, 165, 114, 0.4)",
                            },
                          },
                        }}
                        // onChange={handleChange}
                        sx={{
                          width: "100%",
                          borderRadius: "10px",
                        }}
                      />
                    </Grid>

                    {/* Services */}
                    <Grid
                      size={{ xs: 12, sm: 12, md: 12, lg: 12, xl: 12 }}
                      item
                    >
                      {/* Text */}
                      <Typography variant="h3" sx={styleText}>
                        Service(s)
                      </Typography>

                      <TextField
                        // error={Boolean(inputError)}
                        // id={id}
                        // type={type}
                        value={
                          Array.isArray(selectedAppointment.services)
                            ? selectedAppointment.services
                                .map((service) =>
                                  typeof service === "object" && service.name
                                    ? service.name
                                    : service
                                )
                                .join(", ")
                            : selectedAppointment.services || "Service"
                        }
                        variant="outlined"
                        // required
                        // helperText={errorText}
                        // color={color}
                        FormHelperTextProps={{
                          sx: { color: "error.main" },
                        }}
                        InputProps={{
                          readOnly: true,
                          sx: {
                            borderRadius: "10px",
                            fontSize: "14px",
                            "& .MuiOutlinedInput-notchedOutline": {
                              borderColor: "rgba(197, 165, 114, 0.4)",
                              borderWidth: "2px",
                            },
                            "&:hover .MuiOutlinedInput-notchedOutline": {
                              borderColor: "rgba(197, 165, 114, 0.4)",
                            },
                          },
                        }}
                        // onChange={handleChange}
                        sx={{
                          width: "100%",
                          borderRadius: "10px",
                        }}
                      ></TextField>
                    </Grid>

                    {/* Insurance Details */}
                    <Grid
                      size={{ xs: 12, sm: 12, md: 12, lg: 12, xl: 12 }}
                      item
                    >
                      <Stack
                        direction="row"
                        sx={{
                          justifyContent: "space-between",
                        }}
                      >
                        {/* Text */}
                        <Typography variant="h3" sx={styleText}>
                          Insurance Details
                        </Typography>

                        {selectedAppointment.hasInsurance ? (
                          <div>
                            {!hasInsurance && (
                              <Box
                                sx={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "end",
                                }}
                              >
                                {/* Tooltip above overlay */}
                                <Tooltip
                                  title="Remove Insurance"
                                  arrow
                                  placement="bottom-end"
                                  PopperProps={{
                                    modifiers: [
                                      {
                                        name: "zIndex",
                                        enabled: true,
                                        phase: "write",
                                        fn: ({ state }) => {
                                          state.styles.popper.zIndex = 99999;
                                        },
                                      },
                                    ],
                                  }}
                                >
                                  <Button
                                    disableRipple
                                    onClick={() => setShowInsuranceAlert(true)} // ✅ now opens AlertComp
                                    sx={{
                                      borderRadius: "8px",
                                      cursor: "pointer",
                                      textTransform: "none",
                                      minWidth: "20px",
                                      minHeight: "20px",
                                      ":hover": { opacity: 0.5 },
                                    }}
                                  >
                                    <img
                                      src={trash}
                                      alt="remove"
                                      className="remove"
                                    />
                                  </Button>
                                </Tooltip>
                              </Box>
                            )}
                          </div>
                        ) : null}
                      </Stack>
                    </Grid>
                  </Grid>

                  {selectedAppointment.hasInsurance ? (
                    <div>
                      {/*Grid */}
                      <Grid
                        container
                        columnSpacing={2}
                        sx={{
                          border: "2px solid rgba(197, 165, 114, 0.4)",
                          borderRadius: "10px",
                          padding: "12px",
                          // backgroundColor: "blue",
                          "& .MuiGrid-item": {
                            display: "flex",
                            justifyContent: "center",
                            // backgroundColor: "blue",
                          },
                        }}
                      >
                        {/* Label Name */}
                        <Grid size={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }} item>
                          {/* Text */}
                          <Typography variant="h3" sx={styleInsuranceLabel}>
                            Name
                          </Typography>
                        </Grid>

                        {/* Input Name */}
                        <Grid size={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }} item>
                          {/* Text */}
                          <Typography variant="h3" sx={styleInsuranceText}>
                            {selectedAppointment.insuranceDetails?.name ||
                              "Not specified"}
                          </Typography>
                        </Grid>

                        {/* Label Mobile Number */}
                        <Grid size={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }} item>
                          {/* Text */}
                          <Typography variant="h3" sx={styleInsuranceLabel}>
                            Mobile Number
                          </Typography>
                        </Grid>

                        {/* Input Mobile Number */}
                        <Grid size={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }} item>
                          {/* Text */}
                          <Typography variant="h3" sx={styleInsuranceText}>
                            {selectedAppointment.insuranceDetails
                              ?.contactNumber || "Not specified"}
                          </Typography>
                        </Grid>

                        {/* Label Insurance Company */}
                        <Grid size={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }} item>
                          {/* Text */}
                          <Typography variant="h3" sx={styleInsuranceLabel}>
                            Insurance Company
                          </Typography>
                        </Grid>

                        {/* Input Insurance Company */}
                        <Grid size={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }} item>
                          {/* Text */}
                          <Typography variant="h3" sx={styleInsuranceText}>
                            {selectedAppointment.insuranceDetails
                              ?.companyName || "Not specified"}
                          </Typography>
                        </Grid>

                        {/* Label Birthdate */}
                        <Grid size={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }} item>
                          {/* Text */}
                          <Typography variant="h3" sx={styleInsuranceLabel}>
                            Birthdate
                          </Typography>
                        </Grid>

                        {/* Input Birthdate */}
                        <Grid size={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }} item>
                          {/* Text */}
                          <Typography variant="h3" sx={styleInsuranceText}>
                            {selectedAppointment.insuranceDetails?.birthdate ||
                              "Not specified"}
                          </Typography>
                        </Grid>

                        {/* Label HMO Card */}
                        <Grid size={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }} item>
                          {/* Text */}
                          <Typography variant="h3" sx={styleInsuranceLabel}>
                            HMO Card
                          </Typography>
                        </Grid>

                        {/* Input HMO Card */}
                        <Grid size={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }} item>
                          {/* Text */}
                          <Typography variant="h3" sx={styleInsuranceText}>
                            {selectedAppointment.insuranceDetails?.hmoCard ||
                              "Not specified"}
                          </Typography>
                        </Grid>

                        {/* Label Valid Govt. ID */}
                        <Grid size={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }} item>
                          {/* Text */}
                          <Typography variant="h3" sx={styleInsuranceLabel}>
                            Valid Govt. ID
                          </Typography>
                        </Grid>

                        {/* Input Valid Govt. ID */}
                        <Grid size={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }} item>
                          {/* Text */}
                          <Typography variant="h3" sx={styleInsuranceText}>
                            {selectedAppointment.insuranceDetails
                              ?.validGovernmentID || "Not specified"}
                          </Typography>
                        </Grid>

                        {/* Label HMO Account No. */}
                        <Grid size={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }} item>
                          {/* Text */}
                          <Typography variant="h3" sx={styleInsuranceLabel}>
                            HMO Account No.
                          </Typography>
                        </Grid>

                        {/* Input HMO Account No. */}
                        <Grid size={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }} item>
                          {/* Text */}
                          <Typography variant="h3" sx={styleInsuranceText}>
                            {selectedAppointment.insuranceDetails
                              ?.hmoAccountNumber || "Not specified"}
                          </Typography>
                        </Grid>

                        {/* Label Valid Govt. ID No. */}
                        <Grid size={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }} item>
                          {/* Text */}
                          <Typography variant="h3" sx={styleInsuranceLabel}>
                            Valid Govt. ID No.
                          </Typography>
                        </Grid>

                        {/* Input Valid Govt. ID No. */}
                        <Grid size={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }} item>
                          {/* Text */}
                          <Typography variant="h3" sx={styleInsuranceText}>
                            {selectedAppointment.insuranceDetails
                              ?.validGovernmentIDNumber || "Not specified"}
                          </Typography>
                        </Grid>

                        {/* Label Beneficiary */}
                        <Grid size={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }} item>
                          {/* Text */}
                          <Typography variant="h3" sx={styleInsuranceLabel}>
                            Beneficiary
                          </Typography>
                        </Grid>

                        {/* Input Beneficiary */}
                        <Grid size={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }} item>
                          {/* Text */}
                          <Typography variant="h3" sx={styleInsuranceText}>
                            {selectedAppointment.insuranceDetails
                              ?.relationship || "Not specified"}
                          </Typography>
                        </Grid>
                      </Grid>

                      {!hasInsurance && (
                        <div>
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              marginTop: "20px",
                              textAlign: "center",
                              justifyContent: "end",
                            }}
                          >
                            <Button
                              disableRipple
                              onClick={() => {
                                setHasInsurance(true);
                                setInsuranceDetails(
                                  selectedAppointment.insuranceDetails || {
                                    name: "",
                                    companyName: "",
                                    contactNumber: "",
                                    hmoCard: "",
                                    hmoAccountNumber: "",
                                    validGovernmentID: "",
                                    validGovernmentIDNumber: "",
                                    birthdate: "",
                                    relationship: "",
                                  }
                                );
                              }}
                              sx={{
                                background: "transparent",
                                color: "#C5A572",
                                border: "2px solid #C5A572",
                                padding: "15px 30px",
                                borderRadius: "8px",
                                cursor: "pointer",
                                minWidth: "40px",
                                minHeight: "40px",
                                textTransform: "none",
                                fontSize: "14px",
                                ":hover": {
                                  backgroundColor: "#C5A572",
                                  color: "#FDF9F3",
                                },
                              }}
                            >
                              Modify Insurance
                            </Button>
                          </Box>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div>
                      {/* Text */}
                      <Typography variant="h3" sx={styleTextShow}>
                        Insurance Details
                      </Typography>

                      <i>
                        <TextField
                          // error={Boolean(inputError)}
                          // id={id}
                          // type={type}
                          value="No Insurance Provided"
                          variant="outlined"
                          // required
                          // helperText={errorText}
                          // color={color}
                          FormHelperTextProps={{
                            sx: { color: "error.main" },
                          }}
                          InputProps={{
                            readOnly: true,
                            sx: {
                              borderRadius: "10px",
                              fontSize: "14px",
                              "& .MuiOutlinedInput-notchedOutline": {
                                borderColor: "rgba(197, 165, 114, 0.4)",
                                borderWidth: "2px",
                              },
                              "&:hover .MuiOutlinedInput-notchedOutline": {
                                borderColor: "rgba(197, 165, 114, 0.4)",
                              },
                            },
                          }}
                          // onChange={handleChange}
                          sx={{
                            width: "100%",
                            borderRadius: "10px",
                          }}
                        ></TextField>
                      </i>

                      <Box
                        sx={{
                          display: "block",
                          alignItems: "end",
                          justifyItems: "end",
                          marginTop: "20px",
                          textAlign: "center",
                          justifyContent: "end",
                        }}
                      >
                        {!hasInsurance && (
                          <div>
                            <Button
                              disableRipple
                              onClick={handleAddInsurance}
                              disabled={isAddInsuranceLoading}
                              variant="outlined"
                              sx={{
                                background: isAddInsuranceLoading ? "#f5f5f5" : "transparent",
                                color: isAddInsuranceLoading ? "#999" : "#C5A572",
                                border: `2px solid ${isAddInsuranceLoading ? "#ddd" : "#C5A572"}`,
                                padding: "15px 30px",
                                borderRadius: "8px",
                                cursor: isAddInsuranceLoading ? "not-allowed" : "pointer",
                                minWidth: "40px",
                                minHeight: "40px",
                                textTransform: "none",
                                fontSize: "14px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "8px",
                                ":hover": {
                                  backgroundColor: isAddInsuranceLoading ? "#f5f5f5" : "#C5A572",
                                  color: isAddInsuranceLoading ? "#999" : "#FDF9F3",
                                },
                                ":disabled": {
                                  backgroundColor: "#f5f5f5",
                                  color: "#999",
                                  borderColor: "#ddd",
                                },
                              }}
                            >
                              {isAddInsuranceLoading ? (
                                <>
                                  <div style={{
                                    width: "16px",
                                    height: "16px",
                                    border: "2px solid #ffffff",
                                    borderTop: "2px solid transparent",
                                    borderRadius: "50%",
                                    animation: "spin 1s linear infinite"
                                  }}></div>
                                  <span>Adding...</span>
                                </>
                              ) : (
                                "Add Insurance"
                              )}
                            </Button>
                          </div>
                        )}
                      </Box>
                    </div>
                  )}

                  {insuranceMessage && (
                    <AlertShortMessage
                      type="success"
                      label={insuranceMessage}
                      variant=""
                      src={require("../../assets/check_dark.png")}
                    />
                  )}

                  {/* Insurance Form (shown only when adding or modifying) */}
                  {hasInsurance && (
                    <form
                      onSubmit={handleSaveInsurance}
                      style={{
                        border: "1px solid #ddd",
                        borderRadius: "5px",
                        padding: "15px",
                        backgroundColor: "#f9f9f9",
                        marginTop: "10px",
                      }}
                    >
                      {/*Grids */}
                      <Grid
                        container
                        rowSpacing={1}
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
                        {/* Name */}
                        <Grid
                          size={{ xs: 12, sm: 12, md: 12, lg: 12, xl: 12 }}
                          item
                        >
                          <TextFieldComp
                            label="Name"
                            type="text"
                            requires={true}
                            value={insuranceDetails.name || ""}
                            maxLength={100}
                            onChange={(e) => {
                              const value = e.target.value;
                              if (/^[a-zA-Z\s]*$/.test(value)) {
                                setInsuranceDetails((details) => ({
                                  ...details,
                                  name: value.replace(/\b\w/g, (char) =>
                                    char.toUpperCase()
                                  ),
                                }));
                              }
                            }}
                          />
                        </Grid>

                        {/* Insurance Company */}
                        <Grid size={{ xs: 12, sm: 6, md: 6, lg: 6, xl: 6 }} item>
                          <div>
                            <Box textAlign="start">
                              <Stack direction="column">
                                <Typography variant="h3" sx={{
                                  color: '#2C251E',
                                  fontWeight: '100',
                                  fontSize: '14px',
                                  padding: '5px 0',
                                }}>
                                  Insurance Company
                                </Typography>
                                <select
                                  required
                            value={insuranceDetails.companyName || ""}
                            onChange={(e) => {
                                setInsuranceDetails((details) => ({
                                  ...details,
                                      companyName: e.target.value,
                                    }));
                                  }}
                                  style={{
                                    width: '100%',
                                    height: '54px',
                                    padding: '12px 16px',
                                    border: '2px solid rgba(197, 165, 114, 0.4)',
                                    borderRadius: '10px',
                                    fontSize: '14px',
                                    backgroundColor: '#fff',
                                    color: '#333',
                                    cursor: 'pointer',
                                    outline: 'none',
                                    transition: 'border-color 0.2s ease',
                                    boxSizing: 'border-box',
                                  }}
                                  onFocus={(e) => {
                                    e.target.style.borderColor = 'rgba(197, 165, 114, 0.8)';
                                  }}
                                  onBlur={(e) => {
                                    e.target.style.borderColor = 'rgba(197, 165, 114, 0.4)';
                                  }}
                                  onMouseEnter={(e) => {
                                    e.target.style.backgroundColor = '#f0f0f0ff';
                                  }}
                                  onMouseLeave={(e) => {
                                    e.target.style.backgroundColor = '#fff';
                                  }}
                                >
                                  <option value="">Select insurance company</option>
                                  {insuranceCompanies.map((company) => (
                                    <option key={company} value={company}>
                                      {company}
                                    </option>
                                  ))}
                                </select>
                              </Stack>
                            </Box>
                          </div>
                        </Grid>

                        {/* Contact Number */}
                        <Grid size={{ xs: 12, sm: 6, md: 6, lg: 6, xl: 6 }} item>
                          <TextFieldComp
                            label="Contact Number"
                            type="text"
                            requires={true}
                            value={insuranceDetails.contactNumber || ""}
                            maxLength={11}
                            onChange={(e) => {
                              const value = e.target.value;
                              if (/^\d*$/.test(value)) {
                                setInsuranceDetails((details) => ({
                                  ...details,
                                  contactNumber: value,
                                }));
                              }
                            }}
                          />
                        </Grid>

                        {/* HMO Card */}
                        <Grid size={{ xs: 12, sm: 6, md: 6, lg: 6, xl: 6 }} item>
                          <TextFieldComp
                            label="HMO Card"
                            type="text"
                            requires={true}
                            value={insuranceDetails.hmoCard || ""}
                            maxLength={15}
                            onChange={(e) => {
                              const value = e.target.value;
                              const regex = /^[a-zA-Z0-9-]+$/;
                              if (value === "" || regex.test(value)) {
                                setInsuranceDetails((details) => ({
                                  ...details,
                                  hmoCard: value,
                                }));
                              }
                            }}
                          />
                        </Grid>

                        {/* HMO Account Number */}
                        <Grid size={{ xs: 12, sm: 6, md: 6, lg: 6, xl: 6 }} item>
                          <TextFieldComp
                            label="HMO Account Number"
                            type="text"
                            requires={true}
                            value={insuranceDetails.hmoAccountNumber || ""}
                            maxLength={15}
                            onChange={(e) => {
                              const value = e.target.value;
                              const regex = /^[0-9-]+$/;
                              if (value === "" || regex.test(value)) {
                                setInsuranceDetails((details) => ({
                                  ...details,
                                  hmoAccountNumber: value,
                                }));
                              }
                            }}
                          />
                        </Grid>

                        {/* Valid Government ID */}
                        <Grid size={{ xs: 12, sm: 6, md: 6, lg: 6, xl: 6 }} item>
                          <div>
                            <Box textAlign="start">
                              <Stack direction="column">
                                <Typography variant="h3" sx={{
                                  color: '#2C251E',
                                  fontWeight: '100',
                                  fontSize: '14px',
                                  padding: '5px 0',
                                }}>
                                  Valid Government ID
                                </Typography>
                              <select
                                required
                            value={insuranceDetails.validGovernmentID || ""}
                            onChange={(e) => {
                                setInsuranceDetails((details) => ({
                                  ...details,
                                    validGovernmentID: e.target.value,
                                  }));
                                }}
                                style={{
                                  width: '100%',
                                  height: '54px',
                                  padding: '12px 16px',
                                  border: '2px solid rgba(197, 165, 114, 0.4)',
                                  borderRadius: '10px',
                                  fontSize: '14px',
                                  backgroundColor: '#fff',
                                  color: '#333',
                                  cursor: 'pointer',
                                  outline: 'none',
                                  transition: 'border-color 0.2s ease',
                                  boxSizing: 'border-box',
                                }}
                                onFocus={(e) => {
                                  e.target.style.borderColor = 'rgba(197, 165, 114, 0.8)';
                                }}
                                onBlur={(e) => {
                                  e.target.style.borderColor = 'rgba(197, 165, 114, 0.4)';
                                }}
                                onMouseEnter={(e) => {
                                  e.target.style.backgroundColor = '#f0f0f0ff';
                                }}
                                onMouseLeave={(e) => {
                                  e.target.style.backgroundColor = '#fff';
                                }}
                              >
                                <option value="">Select government ID type</option>
                                {governmentIdOptions.map((option) => (
                                  <option key={option.id} value={option.name}>
                                    {option.name}
                                  </option>
                                ))}
                              </select>
                            </Stack>
                          </Box>
                          </div>
                        </Grid>

                        {/* Valid Government ID Number */}
                        <Grid size={{ xs: 12, sm: 6, md: 6, lg: 6, xl: 6 }} item>
                          <TextFieldComp
                            label="Valid Government ID Number"
                            type="text"
                            requires={true}
                            value={
                              insuranceDetails.validGovernmentIDNumber || ""
                            }
                            maxLength={50}
                            onChange={(e) => {
                              const value = e.target.value;
                              // Allow all characters including special characters, letters, numbers, spaces, etc.
                              // Government ID numbers can have various formats
                                setInsuranceDetails((details) => ({
                                  ...details,
                                  validGovernmentIDNumber: value,
                                }));
                            }}
                          />
                        </Grid>

                        {/* Birthdate */}
                        <Grid size={{ xs: 12, sm: 6, md: 6, lg: 6, xl: 6 }} item>
                          <TextFieldComp
                            label="Birthdate"
                            type="date"
                            requires={true}
                            value={insuranceDetails.birthdate || ""}
                            maxLength={11}
                            onChange={(e) =>
                              setInsuranceDetails((details) => ({
                                ...details,
                                birthdate: e.target.value,
                              }))
                            }
                          />
                        </Grid>

                        {/* Valid Government ID Number */}
                        <Grid size={{ xs: 12, sm: 6, md: 6, lg: 6, xl: 6 }} item>
                          <div>
                          <Box textAlign="start">
                            {/* TextField Container */}
                            <Stack direction="column">
                              {/* Text */}
                              <Typography variant="h3" sx={styleTextSelect}>
                                Select Beneficiary
                              </Typography>
                              <select
                                required
                                value={insuranceDetails.relationship || ""}
                                onChange={(e) =>
                                  setInsuranceDetails((details) => ({
                                    ...details,
                                    relationship: e.target.value,
                                  }))
                                }
                                style={{
                                  width: '100%',
                                  height: '54px',
                                  padding: '12px 16px',
                                  border: '2px solid rgba(197, 165, 114, 0.4)',
                                  borderRadius: '10px',
                                  fontSize: '14px',
                                  backgroundColor: '#fff',
                                  color: '#333',
                                  cursor: 'pointer',
                                  outline: 'none',
                                  transition: 'border-color 0.2s ease',
                                  boxSizing: 'border-box',
                                }}
                                onFocus={(e) => {
                                  e.target.style.borderColor = 'rgba(197, 165, 114, 0.8)';
                                }}
                                onBlur={(e) => {
                                  e.target.style.borderColor = 'rgba(197, 165, 114, 0.4)';
                                }}
                                onMouseEnter={(e) => {
                                  e.target.style.backgroundColor = '#f0f0f0ff';
                                }}
                                onMouseLeave={(e) => {
                                  e.target.style.backgroundColor = '#fff';
                                }}
                              >
                                <option value="">Select</option>
                                <option value="Principal">Principal</option>
                                <option value="Dependent">Dependent</option>
                              </select>
                            </Stack>
                          </Box>
                          </div>
                        </Grid>
                      </Grid>
                      <div
                        style={{
                          display: "flex",
                          gap: "8px",
                          marginBottom: "10px",
                          alignItems: "center",
                        }}
                      ></div>
                      <div
                        style={{
                          display: "flex",
                          gap: "10px",
                          justifyContent: "flex-end",
                          marginTop: "10px",
                        }}
                      >
                        <Button
                          type="submit"
                          disabled={isCancelInsuranceLoading || isSaveInsuranceLoading}
                          sx={{
                            background: (isCancelInsuranceLoading || isSaveInsuranceLoading) ? "#ccc" : "#C5A572",
                            color: "#FDF9F3",
                            border: "1px solid #C5A572",
                            padding: "8px 16px",
                            borderRadius: "4px",
                            cursor: (isCancelInsuranceLoading || isSaveInsuranceLoading) ? "not-allowed" : "pointer",
                            textTransform: "none",
                            fontSize: "14px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "8px",
                            minWidth: "100px",
                            ":hover": {
                              backgroundColor: (isCancelInsuranceLoading || isSaveInsuranceLoading) ? "#ccc" : "#B8955A",
                            },
                            ":disabled": {
                              backgroundColor: "#ccc",
                              color: "#999",
                              borderColor: "#ccc",
                            },
                          }}
                        >
                          {isSaveInsuranceLoading ? (
                            <>
                              <div style={{
                                width: "14px",
                                height: "14px",
                                border: "2px solid #FDF9F3",
                                borderTop: "2px solid transparent",
                                borderRadius: "50%",
                                animation: "spin 1s linear infinite"
                              }}></div>
                              <span>Saving...</span>
                            </>
                          ) : (
                            "Save"
                          )}
                        </Button>
                        <Button
                          type="button"
                          onClick={handleCancelInsurance}
                          disabled={isCancelInsuranceLoading || isSaveInsuranceLoading}
                          variant="outlined"
                          sx={{
                            background: (isCancelInsuranceLoading || isSaveInsuranceLoading) ? "#f5f5f5" : "transparent",
                            color: (isCancelInsuranceLoading || isSaveInsuranceLoading) ? "#999" : "#C5A572",
                            border: `2px solid ${(isCancelInsuranceLoading || isSaveInsuranceLoading) ? "#ddd" : "#C5A572"}`,
                            padding: "8px 16px",
                            borderRadius: "4px",
                            cursor: (isCancelInsuranceLoading || isSaveInsuranceLoading) ? "not-allowed" : "pointer",
                            textTransform: "none",
                            fontSize: "14px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "8px",
                            minWidth: "100px",
                            ":hover": {
                              backgroundColor: (isCancelInsuranceLoading || isSaveInsuranceLoading) ? "#f5f5f5" : "#C5A572",
                              color: (isCancelInsuranceLoading || isSaveInsuranceLoading) ? "#999" : "#FDF9F3",
                            },
                            ":disabled": {
                              backgroundColor: "#f5f5f5",
                              color: "#999",
                              borderColor: "#ddd",
                            },
                          }}
                        >
                          {isCancelInsuranceLoading ? (
                            <>
                              <div style={{
                                width: "14px",
                                height: "14px",
                                border: "2px solid #C5A572",
                                borderTop: "2px solid transparent",
                                borderRadius: "50%",
                                animation: "spin 1s linear infinite"
                              }}></div>
                              <span>Canceling...</span>
                            </>
                          ) : (
                            "Cancel"
                          )}
                        </Button>
                      </div>
                    </form>
                  )}
                </Stack>
              </Box>

              {/* Cancel Appointment Button */}
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "center",
                  marginTop: "20px",
                  paddingTop: "20px",
                  paddingBottom: "20px",
                  borderTop: "1px solid #e0e0e0",
                }}
              >
                <Button
                  onClick={handleCancelAppointment}
                  disabled={isCancelAppointmentButtonLoading}
                  sx={{
                    background: isCancelAppointmentButtonLoading ? "#ccc" : "#C5A572",
                    color: "#FDF9F3",
                    padding: "12px 24px",
                    borderRadius: "8px",
                    fontSize: "14px",
                    fontWeight: "600",
                    textTransform: "none",
                    minWidth: "150px",
                    border: "1px solid #C5A572",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    cursor: isCancelAppointmentButtonLoading ? "not-allowed" : "pointer",
                    ":hover": {
                      backgroundColor: isCancelAppointmentButtonLoading ? "#ccc" : "#B8955A",
                    },
                    ":disabled": {
                      backgroundColor: "#ccc",
                      color: "#999",
                      borderColor: "#ccc",
                    },
                  }}
                >
                  {isCancelAppointmentButtonLoading ? (
                    <>
                      <div style={{
                        width: "16px",
                        height: "16px",
                        border: "2px solid #FDF9F3",
                        borderTop: "2px solid transparent",
                        borderRadius: "50%",
                        animation: "spin 1s linear infinite"
                      }}></div>
                      <span>Cancel Appointment...</span>
                    </>
                  ) : (
                    "Cancel Appointment"
                  )}
                </Button>
              </Box>
            </Box>
          </Box>
        )}
      </Modal>

      {/* Cancel Appointment Dialog */}
      <Dialog
        open={showCancelAppointmentModal}
        onClose={(event, reason) => {
          // Only allow closing with escape key or close button
          if (reason === 'escapeKeyDown') {
            setShowCancelAppointmentModal(false);
            setCancelReason("");
          }
        }}
        maxWidth="sm"
        fullWidth
        sx={{
          '& .MuiDialog-paper': {
            borderRadius: '16px',
            padding: '0',
            backgroundColor: '#FEFEFE',
            maxHeight: '90vh',
          },
        }}
      >
        <DialogTitle
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '24px 32px 16px 32px',
            borderBottom: '1px solid #e0e0e0',
            position: 'relative',
          }}
        >
          <Typography
            variant="h4"
            sx={{
              fontWeight: '600',
              fontSize: '28px',
              color: '#dc3545',
              marginBottom: '8px',
            }}
          >
            Cancel Appointment
          </Typography>
          <IconButton
            onClick={() => {
              setShowCancelAppointmentModal(false);
              setCancelReason("");
            }}
            sx={{
              position: 'absolute',
              right: '32px',
              color: '#C5A572',
              border: '2px solid #C5A572',
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              '&:hover': {
                backgroundColor: '#C5A572',
                color: '#FDF9F3',
              },
            }}
          >
            ✕
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ padding: '24px 32px' }}>
          {/* Important Warning */}
          <Alert
            severity="warning"
            sx={{
              marginTop: '10px',
              marginBottom: '10px',
              borderRadius: '12px',
              backgroundColor: '#fff3cd',
              border: '1px solid #ffeaa7',
              '& .MuiAlert-icon': {
                color: '#856404',
              },
              '& .MuiAlert-message': {
                color: '#856404',
                fontWeight: '500',
              },
            }}
          >
            <Typography sx={{ fontWeight: '600', marginBottom: '8px' }}>
              Important:
            </Typography>
            <Typography>
              Cancelling your appointment will notify clinic personnel immediately. Please provide a reason for cancellation to help us improve our services.
            </Typography>
          </Alert>

          {/* Appointment Details */}
          <Box
            sx={{
              backgroundColor: '#fff',
              border: '2px solid #e0d6c3',
              borderRadius: '12px',
              padding: '20px',
              marginBottom: '10px',
            }}
          >
            <Typography
              variant="h6"
              sx={{
                fontWeight: '600',
                fontSize: '16px',
                color: '#2C251E',
                marginBottom: '16px',
              }}
            >
              Appointment Details:
            </Typography>
            
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography sx={{ fontWeight: '600', color: '#666' }}>Date:</Typography>
                <Typography>{selectedAppointment?.date || 'N/A'}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography sx={{ fontWeight: '600', color: '#666' }}>Time:</Typography>
                <Typography>{selectedAppointment?.startTime || selectedAppointment?.time || 'N/A'}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography sx={{ fontWeight: '600', color: '#666' }}>Service:</Typography>
                <Typography>
                  {Array.isArray(selectedAppointment?.services)
                    ? selectedAppointment.services
                        .map((service) =>
                          typeof service === "object" && service.name
                            ? service.name
                            : service
                        )
                        .join(", ")
                    : selectedAppointment?.services || "N/A"}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography sx={{ fontWeight: '600', color: '#666' }}>Dentist:</Typography>
                <Typography>{selectedAppointment?.dentist || 'N/A'}</Typography>
              </Box>
            </Box>
          </Box>

          {/* Reason for Cancellation */}
          <Box sx={{ marginBottom: '24px' }}>
            <Typography
              variant="h6"
              sx={{
                fontWeight: '600',
                fontSize: '16px',
                color: '#2C251E',
                marginBottom: '12px',
              }}
            >
              Reason for Cancellation <span style={{ fontWeight: '400' }}>(Optional):</span>
            </Typography>
            
            <TextField
              multiline
              rows={4}
              fullWidth
              placeholder="Please provide a reason for cancelling this appointment..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              inputProps={{ maxLength: 500 }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '8px',
                  backgroundColor: '#fff',
                  '& fieldset': {
                    borderColor: '#ddd',
                  },
                  '&:hover fieldset': {
                    borderColor: '#C5A572',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#C5A572',
                  },
                },
              }}
            />
            
            <Typography
              sx={{
                fontSize: '12px',
                color: '#999',
                marginTop: '4px',
                textAlign: 'right',
              }}
            >
              {cancelReason.length}/500 characters
            </Typography>
          </Box>
        </DialogContent>

        <DialogActions sx={{ padding: '0 32px 24px 32px', justifyContent: 'center', gap: '16px', '& .MuiButton-root': { marginLeft: '0 !important' } }}>
          <Button
            onClick={handleGoBackToAppointment}
            disabled={isKeepAppointmentLoading || isCancelAppointmentLoading}
            variant="outlined"
            sx={{
              background: (isKeepAppointmentLoading || isCancelAppointmentLoading) ? '#f5f5f5' : 'transparent',
              color: (isKeepAppointmentLoading || isCancelAppointmentLoading) ? '#999' : '#C5A572',
              border: `2px solid ${(isKeepAppointmentLoading || isCancelAppointmentLoading) ? '#ddd' : '#C5A572'}`,
              padding: '12px 24px',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              textTransform: 'none',
              minWidth: '140px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              ':hover': {
                backgroundColor: (isKeepAppointmentLoading || isCancelAppointmentLoading) ? '#f5f5f5' : '#C5A572',
                color: (isKeepAppointmentLoading || isCancelAppointmentLoading) ? '#999' : '#FDF9F3',
              },
              ':disabled': {
                backgroundColor: '#f5f5f5',
                color: '#999',
                borderColor: '#ddd',
              },
            }}
          >
            {isKeepAppointmentLoading ? (
              <>
                <div style={{
                  width: '16px',
                  height: '16px',
                  border: '2px solid #C5A572',
                  borderTop: '2px solid transparent',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite'
                }}></div>
                <span>Going Back...</span>
              </>
            ) : (
              'Go Back'
            )}
          </Button>
          
          <Button
            onClick={handleConfirmCancelAppointment}
            disabled={isKeepAppointmentLoading || isCancelAppointmentLoading}
            sx={{
              background: (isKeepAppointmentLoading || isCancelAppointmentLoading) ? '#ccc' : '#C5A572',
              color: '#FDF9F3',
              padding: '12px 24px',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              textTransform: 'none',
              minWidth: '180px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              border: '1px solid #C5A572',
              marginLeft: '0 !important',
              ':hover': {
                backgroundColor: (isKeepAppointmentLoading || isCancelAppointmentLoading) ? '#ccc' : '#B8955A',
              },
              ':disabled': {
                backgroundColor: '#ccc',
                color: '#999',
                borderColor: '#ccc',
              },
            }}
          >
            {isCancelAppointmentLoading ? (
              <>
                <div style={{
                  width: '16px',
                  height: '16px',
                  border: '2px solid #FDF9F3',
                  borderTop: '2px solid transparent',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite'
                }}></div>
                <span>Canceling...</span>
              </>
            ) : (
              'Yes, Cancel Appointment'
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Pending Appointments Modal */}
      <Modal
        isOpen={userDetails?.role !== "Patient" ? showPendingModal : null}
        onRequestClose={handleClosePendingModal}
        contentLabel="Pending Appointments"
        style={{
          overlay: { zIndex: 10000, backgroundColor: "rgba(0, 0, 0, 0.5)" },
          content: {
            top: "50%",
            left: "50%",
            right: "auto",
            bottom: "auto",
            marginRight: "-50%",
            transform: "translate(-50%, -50%)",
            padding: "32px",
            borderRadius: "10px",
            width: "750px",
            maxWidth: "750px",
            maxHeight: "80vh",
            overflowY: "auto",
            zIndex: 10001,
          },
        }}
      >
        <div>
          {/* Close Button */}
          <Box
            sx={{
              display: "flex",
              justifyContent: "end",
            }}
          >
            <Button
              disableRipple
              onClick={handleClosePendingModal}
              sx={{
                background: "none",
                color: "#2C251E",
                border: "1px solid #2C251E",
                padding: "7px",
                borderRadius: "50px",
                cursor: "pointer",
                minWidth: "40px",
                minHeight: "40px",
                ":hover": {
                  background: "rgba(0, 0, 0, 0.1)",
                },
              }}
            >
              X
            </Button>
          </Box>

          {/* Title */}
          <Typography
            gutterBottom
            variant="h3"
            component="div"
            sx={{
              fontWeight: "600",
              padding: "10px 10px",
              fontSize: "24px",
              // backgroundColor: "aqua",
              marginBottom: "10px",
              textAlign: "center",
            }}
          >
            Pending Appointments (Next 3 Days)
          </Typography>

          {pendingAppointments.length === 0 ? (
            <p style={{ textAlign: "center", color: "#888" }}>
              No pending appointments   ext 3 days.
            </p>
          ) : (
            <Box>
              {pendingAppointments.map((appt) => (
                <List
                  key={appt.id + appt.date}
                  sx={{
                    width: "100%",
                    marginTop: "10px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                  }}
                >
                  {/* Appointments */}
                  <ListItem
                    sx={{
                      // border: "1px solid rgba(0, 0, 0, 0.12)",
                      backgroundColor: "#FDF9F3",
                      boxShadow: "0px 2px 5px rgba(0, 0, 0, 0.15)",
                      borderRadius: "8px",
                      padding: "20px",
                    }}
                  >
                    <Stack direction="column">
                      <span>
                        <strong>Date:</strong>{" "}
                        {formatDateMMDDYYYY(appt.date || appt._dateKey)}
                      </span>
                      <span>
                        <strong>Time:</strong>{" "}
                        {formatTime12hr(appt.startTime || appt.time || "") ||
                          "N/A"}
                      </span>
                      <span>
                        <strong>Patient:</strong>{" "}
                        {appt.patientName ||
                          appt.patientEmail ||
                          appt.email ||
                          "N/A"}
                      </span>
                      <span>
                        <strong>Status:</strong> {appt.status}
                      </span>
                      {appt.dentist && (
                        <span>
                          <strong>Dentist:</strong> {appt.dentist}
                        </span>
                      )}
                    </Stack>
                  </ListItem>
                </List>
              ))}
            </Box>
          )}
        </div>
      </Modal>

      {/* Pending Appointments Modal */}
      {/* <Modal
         isOpen={showPendingModal}
         onRequestClose={handleClosePendingModal}
         contentLabel="Pending Appointments"
         style={{
           overlay: { backgroundColor: "rgba(0, 0, 0, 0.5)", zIndex: 1000 },
           content: {
             top: "50%",
             left: "50%",
             right: "auto",
             bottom: "auto",
             marginRight: "-50%",
             transform: "translate(-50%, -50%)",
             padding: "20px",
             borderRadius: "10px",
             width: "600px",
             maxHeight: "80vh",
             overflowY: "auto",
             zIndex: 1001,
             overflow: "hidden",
           },
         }}
       >
           <Alert
                                      type="success"
                                      label="Profile updated successfully!"
                                      src={require("../../assets/approve.png")}
                                      variant="successfullAlert"/>
      </Modal> */}

      {/* Alert Message */}
      <AlertComp
        isOpen={showInsuranceAlert}
        title="Remove Insurance?"
        image="info"
        type="remove"
        button="Yes, Remove"
        buttonType={false}
        destination="none"
        message="Are you sure you want to remove your insurance details?"
        onClose={() => setShowInsuranceAlert(false)}
        onConfirm={async () => {
          // Get insurance company name before removing it
          const insuranceCompany = selectedAppointment?.insuranceDetails?.companyName || "Unknown";
          
          const appointmentRef = doc(
            db,
            "appointments",
            selectedAppointment.date
          );
          await updateDoc(appointmentRef, {
            [`${selectedAppointment.id}.hasInsurance`]: false,
            [`${selectedAppointment.id}.insuranceDetails`]: null,
          });

          setHasInsurance(false);
          setInsuranceDetails({
            name: "",
            companyName: "",
            contactNumber: "",
            hmoCard: "",
            hmoAccountNumber: "",
            validGovernmentID: "",
            validGovernmentIDNumber: "",
            birthdate: "",
            relationship: "",
          });
          setSelectedAppointment((prev) => ({
            ...prev,
            hasInsurance: false,
            insuranceDetails: null,
          }));
          setMessage("Insurance removed Successfully.");
          setShowInsuranceAlert(false);
          setSnack(true);
          
          // --- Send notifications to clinic personnel and patient ---
          if (selectedAppointment) {
            // Format date as "October 31, 2025"
            const formattedDateLong = formatDateLong(selectedAppointment.date);
            
            // Format time (from X to Y)
            const startTime = selectedAppointment.startTime || selectedAppointment.time;
            const endTime = selectedAppointment.endTime;
            const formattedStartTime = formatTimeConsistent(startTime);
            const formattedEndTime = endTime ? formatTimeConsistent(endTime) : null;
            const timeRange = formattedEndTime ? `${formattedStartTime} to ${formattedEndTime}` : formattedStartTime;
            
            // Get patient name
            const patientName = selectedAppointment.patientName || selectedAppointment.patientDisplay || "A patient";
            
            // Get appointment status
            const appointmentStatus = selectedAppointment.status || "Pending";
            
            // Notify clinic personnel (DentistOwner, AssociateDentist, ClinicStaff)
            const usersRef = collection(db, "users");
            const usersSnapshot = await getDocs(usersRef);
            
            usersSnapshot.forEach((docu) => {
              const data = docu.data();
              if (
                (data.userType === "DentistOwner" || data.role === "DentistOwner" ||
                data.userType === "AssociateDentist" || data.role === "AssociateDentist" ||
                data.userType === "ClinicStaff" || data.role === "ClinicStaff") &&
                (data.emailVerified === "Yes" || data.emailVerified === true)
              ) {
                const clinicNotificationMessage = `The appointment for ${patientName} on ${formattedDateLong}, from ${timeRange} has had the insurance ${insuranceCompany} removed.\nInsurance: None\nStatus: ${appointmentStatus}`;
                addNotification(docu.id, clinicNotificationMessage);
              }
            });
            
            // Notify the patient
            if (selectedAppointment.patientId) {
              const patientNotificationMessage = `The insurance ${insuranceCompany} has been removed from your appointment on ${formattedDateLong}, from ${timeRange}`;
              addNotification(selectedAppointment.patientId, patientNotificationMessage);
            }
          }
          // ---------------------------------------------------------------
        }}
      />

      <Snackbar
        open={snack}
        message={message || null}
        background="success"
        onClose={() => setSnack(false)}
      />
    </div>
  );
};

export default Dashboard;

