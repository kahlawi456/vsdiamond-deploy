import React, { useState, useEffect, useRef } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { db, auth } from "../../backend/firebaseConfig";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, setDoc, onSnapshot, getDoc, collection, getDocs, updateDoc, deleteField } from "firebase/firestore";
import Modal from "react-modal";
import { Link, useNavigate } from "react-router-dom";
import ServicesList from "../../components/ServicesList";
import PatientInsuranceForm from "./PatientInsuranceForm";
import { addNotification } from "../../components/NotifyComp";
import { PLACEHOLDERS } from "../../utils/placeholders"; 
import { redirectIfNotLoggedIn } from "../../components/functions/redirectIfNotLoggedIn";

// Imports MUI Components
import { 
  Box,
  Button,
  Stack,
  Typography,
  Grid,
  Accordion,
  AccordionSummary,
  AccordionDetails, 
  Divider,
  AvatarGroup,
  Avatar,
  Pagination,
  Tooltip,
  Select,
  MenuItem,
  InputLabel,
  FormControl,
  ListItemText,
  Checkbox,
  OutlinedInput,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  ListSubheader,
  Badge 
} from "@mui/material"
import ExpandMoreIcon from "@mui/icons-material/ExpandMore"
import CloseIcon from "@mui/icons-material/Close"
import CheckIcon from "@mui/icons-material/Check";
import { StaticDatePicker } from '@mui/x-date-pickers/StaticDatePicker';
import dayjs from 'dayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DemoContainer, DemoItem } from '@mui/x-date-pickers/internals/demo';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { PickersDay } from '@mui/x-date-pickers/PickersDay';
import { DayCalendarSkeleton } from '@mui/x-date-pickers/DayCalendarSkeleton';
import Drawer from '@mui/material/Drawer';
import { useTheme } from "@mui/material/styles";
import SplashScreen from "../../components/UI/atoms/splash/SplashScreen";

  
import Header from "../../components/UI/organisms/header/logged-in/HeaderLoggedIn"
import Text from "../../components/UI/atoms/text/Text";
import Icon from "../../components/UI/atoms/icon/Icon";
import AlertShortMessage from "../../components/UI/molecules/alert/AlertShortMessage";

import "./styles.css"
import ButtonComp from "../../components/UI/atoms/button/Button";
import { hover } from "framer-motion";

Modal.setAppElement("#root");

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

function formatContactInfo(userDetails) {
  if (!userDetails) return "";
  
  // If both email and contact number are provided, show email (priority)
  if (userDetails.email && userDetails.contactNumber) {
    return userDetails.email;
  }
  
  // If only email is provided, show email
  if (userDetails.email) {
    return userDetails.email;
  }
  
  // If only contact number is provided, format it in Philippine format
  if (userDetails.contactNumber) {
    const contact = userDetails.contactNumber.toString();
    // Convert 09XXXXXXXXX to 0962-233-9466 format
    if (contact.length === 11 && contact.startsWith('09')) {
      return `${contact.slice(0, 4)}-${contact.slice(4, 7)}-${contact.slice(7)}`;
    }
    return contact; // Return as-is if format is unexpected
  }
  
  return "No contact info";
}

const ITEM_HEIGHT = 48;
const ITEM_PADDING_TOP = 8;
const MenuProps = {
  PaperProps: {
    style: {
      maxHeight: ITEM_HEIGHT * 4.5 + ITEM_PADDING_TOP,
      width: 250,
    },
  },
};

const names = [
  'Oliver Hansen',
  'Van Henry',
  'April Tucker',
  'Ralph Hubbard',
  'Omar Alexander',
  'Carlos Abbott',
  'Miriam Wagner',
  'Bradley Wilkerson',
  'Virginia Andrews',
  'Kelly Snyder',
];

const sports = [
  'Football',
  'Soccer',
  'Basketball',
  'Food',
];

// Default services list (fallback)
export const servicesList = [
  // BASIC SERVICES
  { name: "Oral Prophylaxis (Cleaning)", price: "₱1,000-3,000", category: "Basic Services" },
  { name: "Temporary Filling (pasta)", price: "₱900", category: "Basic Services" },
  { name: "Permanent Filling", price: "₱1,000/surface", category: "Basic Services" },
  { name: "Fluoride Treatment", price: "₱1,500", category: "Basic Services" },
  { name: "Consultation", price: "₱500", category: "Basic Services" },

  // DENTURE (POSTISO)
  { name: "Partial Denture (acrylic)", price: "starts at ₱5,000", category: "Denture" },
  { name: "Partial Denture (flexible)", price: "₱10,000/quadrant", category: "Denture" },
  { name: "Full Denture (acrylic)", price: "₱15,000/arch", category: "Denture" },
  { name: "Full Denture (high impact)", price: "₱25,000/arch", category: "Denture" },
  { name: "Full Denture (DG-CRYL)", price: "₱25,000/arch", category: "Denture" },
  { name: "Reline (pahugot)", price: "₱2,500", category: "Denture Repair" },
  { name: "Rebase (replace whole base sa postiso)", price: "₱4,000", category: "Denture Repair" },

  // EXTRACTION & SURGERY
  { name: "Simple tooth extraction", price: "₱1,500/tooth", category: "Extraction & Surgery" },
  { name: "Complicated Extraction", price: "₱2,000-3,500/tooth", category: "Extraction & Surgery" },
  { name: "Erupted Wisdom Tooth", price: "₱10,000-20,000/tooth", category: "Extraction & Surgery" },
  { name: "Gingivectomy", price: "₱2,500/area, ₱10,000/arch", category: "Extraction & Surgery" },
  { name: "Operculectomy", price: "₱2,500-5,000", category: "Extraction & Surgery" },

  // ORTHODONTICS (BRACES)
  { name: "Conventional/standard", price: "₱65,000-95,000", category: "Orthodontics" },
  { name: "Conventional ceramic", price: "₱80,000", category: "Orthodontics" },
  { name: "Self Ligating Braces", price: "₱90,000-95,000", category: "Orthodontics" },
  { name: "Q Aligner (mild)", price: "₱170,000", category: "Orthodontics" },
  { name: "Q Aligner (moderate)", price: "₱200,000", category: "Orthodontics" },
  { name: "Q Aligner (severe)", price: "₱220,000", category: "Orthodontics" },
  { name: "Bracket/Buccal Tube", price: "₱1,500", category: "Orthodontics" },
  { name: "Replacement (recement)", price: "₱800", category: "Orthodontics" },
  { name: "Replacement (bracket)", price: "₱500/bracket", category: "Orthodontics" },
  { name: "Removal of brackets", price: "₱1,500/arch", category: "Orthodontics" },

  // COSMETIC
  { name: "Composite Veneers", price: "₱4,500/tooth", category: "Cosmetic" },
  { name: "Emax Veneer/Crown", price: "₱16,000/tooth", category: "Cosmetic" },
  { name: "Zirconia Veneer/Crown", price: "₱16,000/tooth", category: "Cosmetic" },
  { name: "Porcelain fused to metal", price: "₱10,000/tooth", category: "Cosmetic" },
  { name: "Porcelain fused to zirconia", price: "₱16,000/tooth", category: "Cosmetic" },
  { name: "Acrylic Crown (plastic)", price: "₱6,000/tooth", category: "Cosmetic" },
  { name: "Cosmetic per side", price: "₱3,500/side", category: "Cosmetic" },

  // RETAINER
  { name: "Essix", price: "₱6,500/arch", category: "Retainer" },
  { name: "Hawley's", price: "₱6,500/arch", category: "Retainer" },
  { name: "Lingual Retainer", price: "₱6,500/arch", category: "Retainer" },

  // TMD TREATMENT
  { name: "EF", price: "₱30,000 (mild case)", category: "TMD Treatment" },
  { name: "SPLINT", price: "₱15,000", category: "TMD Treatment" },
  { name: "Teeth Whitening", price: "₱12,000", category: "TMD Treatment" },
];




function getRandomNumber(min, max) {
  return Math.round(Math.random() * (max - min) + min);
}

const initialValue = dayjs('2022-04-17');


function fakeFetch(date, { signal }) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      const daysInMonth = date.daysInMonth();
      const daysToHighlight = [1, 2, 3].map(() => getRandomNumber(1, daysInMonth));

      resolve({ daysToHighlight });
    }, 500);

    signal.onabort = () => {
      clearTimeout(timeout);
      reject(new DOMException('aborted', 'AbortError'));
    };
  });
}

const PatientAppointmentBooking = () => {
  const [currentUser, setCurrentUser] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());

  const requestAbortController = React.useRef(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [highlightedDays, setHighlightedDays] = React.useState([1, 2, 15]);
  
  const [selectedDateAppointment, setSelectedDateAppointment] = useState(dayjs());
  const [showBookingSummary, setShowBookingSummary] = useState(false);
  
  // Sync selectedDate with selectedDateAppointment
  useEffect(() => {
    if (selectedDateAppointment) {
      setSelectedDate(selectedDateAppointment.toDate());
    }
  }, [selectedDateAppointment]);
  
  // Custom onChange handler to prevent past date selection but allow navigation
  const handleDateChange = (date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Only set the date if it's not in the past
    if (date >= today) {
      setSelectedDate(date);
      setSelectedDateAppointment(dayjs(date));
    }
  };
  const [selectedServices, setSelectedServices] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [bookingStatus, setBookingStatus] = useState("");
  const [selectedTimeSlot, setSelectedTimeSlot] = useState(null);
  const [dentists, setDentists] = useState([]);
  const [closedDays, setClosedDays] = useState([]);
  const [unavailableTimeSlots, setUnavailableTimeSlots] = useState([]);
  const [selectedDentist, setSelectedDentist] = useState(null);
  const [timeSlots, setTimeSlots] = useState([]);
  const [showInsuranceModal, setShowInsuranceModal] = useState(false);
  const [insuranceAgreement, setInsuranceAgreement] = useState(false);
  const [insuranceChoice, setInsuranceChoice] = useState(null);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [termsAgreement, setTermsAgreement] = useState(false);
  const [showInsuranceForm, setShowInsuranceForm] = useState(false);
  const [userDetails, setUserDetails] = useState(null);
  const [tempInsuranceDetails, setTempInsuranceDetails] = useState(null); // New state for temporary insurance details
  const [isBookingLoading, setIsBookingLoading] = useState(false);
  const [isYesButtonLoading, setIsYesButtonLoading] = useState(false);
  const [isNoButtonLoading, setIsNoButtonLoading] = useState(false);
  const [isProceedButtonLoading, setIsProceedButtonLoading] = useState(false);
  const [isTermsAgreeLoading, setIsTermsAgreeLoading] = useState(false);

  const [showCustomAlert, setShowCustomAlert] = useState(false);
  const [showInsuranceAlert, setShowInsuranceAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [alertTitle, setAlertTitle] = useState("");
  const [alertImage, setAlertImage] = useState("");
  const [alertButton, setAlertButton] = useState("");
  const [alertButtonType, setAlertButtonType] = useState("false");
  const [alertLink, setAlertLink] = useState("");

  const navigate = useNavigate();

  const [accOpen, setAccOpen] = useState({
    dentist: true,
    service: true,
    date: true,
    time: true,
  });
  const toggleAcc = (key) => (_e, isExpanded) =>
    setAccOpen((prev) => ({ ...prev, [key]: isExpanded }));
  
  // Ref to track logout state to prevent race conditions
  const isLoggingOut = useRef(false);

  // MASTER auth listener - consolidated
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user ? user : null);
      
      if (user) {
        // Reset logout flag when user logs back in
        isLoggingOut.current = false;
        
        // Fetch user details for sidebar
        const userRef = doc(db, "users", user.uid);
        const snapshot = await getDoc(userRef);
        if (snapshot.exists()) {
          const userData = snapshot.data();
          if (userData.userType === "Patient" || userData.role === "Patient") {
            setUserDetails({ id: user.uid, ...userData });
          }
        } else {
          // User document not found - user was removed, sign out and redirect
          try {
            await signOut(auth);
          } catch (error) {
            console.error('Error signing out removed user:', error);
          }
          // ProtectedRoute should handle the redirect, but just in case
          navigate('/unauthorized', { replace: true });
        }
      } else {
        // User logged out, clear user details
        setUserDetails(null);
      }
    });
    return () => unsubscribe();
  }, []);

  // Fetch closed days on component mount with real-time updates
  useEffect(() => {
    const unsubscribe = fetchClosedDays();
    
    // Cleanup function to unsubscribe when component unmounts
    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, []);

  // State to store unsubscribe functions
  const [unsubscribers, setUnsubscribers] = useState([]);

  // Real-time cleanup of past appointments
  useEffect(() => {
    if (!currentUser) return;
    
    const appointmentsCollection = collection(db, "appointments");
    
    const unsubscribe = onSnapshot(appointmentsCollection, async (snapshot) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Set to start of today
      const todayStr = today.toISOString().split('T')[0]; // Format: YYYY-MM-DD
      
      // Check for past appointments and clean them up in real-time
      const appointmentsToDelete = {};
      snapshot.forEach((docSnapshot) => {
        const dateStr = docSnapshot.id;
        
        // Skip if the date is today or in the future
        if (dateStr >= todayStr) {
          return;
        }
        
        const data = docSnapshot.data();
        if (!data || Object.keys(data).length === 0) {
          return;
        }
        
        // Find past appointments with Pending or Confirmed status
        Object.entries(data).forEach(([appointmentId, appointment]) => {
          if (appointment && (appointment.status === "Pending" || appointment.status === "Confirmed" || 
              appointment.status === "pending" || appointment.status === "confirmed")) {
            if (!appointmentsToDelete[dateStr]) {
              appointmentsToDelete[dateStr] = [];
            }
            appointmentsToDelete[dateStr].push(appointmentId);
          }
        });
      });
      
      // Delete past appointments if any were found
      if (Object.keys(appointmentsToDelete).length > 0) {
        for (const [dateStr, appointmentIds] of Object.entries(appointmentsToDelete)) {
          const dateDocRef = doc(db, "appointments", dateStr);
          const updates = {};
          appointmentIds.forEach(appointmentId => {
            updates[appointmentId] = deleteField();
          });
          
          try {
            await updateDoc(dateDocRef, updates);
            console.log(`Real-time cleanup: Deleted ${appointmentIds.length} past appointment(s) from ${dateStr}`);
          } catch (error) {
            console.error(`Error deleting past appointments from ${dateStr}:`, error);
          }
        }
      }
    });

    return () => unsubscribe();
  }, [currentUser]);

  // Fetch appointments for the selected date
  useEffect(() => {
    if (!selectedDateAppointment || !currentUser) return;
    
    const unsubscribe = fetchAppointmentsForMonth();
    if (unsubscribe) {
      setUnsubscribers(prev => [...prev, unsubscribe]);
    }
    
    return () => {
      if (unsubscribe) {
        unsubscribe();
        setUnsubscribers(prev => prev.filter(u => u !== unsubscribe));
      }
    };
  }, [selectedDateAppointment, currentUser]);

  useEffect(() => {
    const redirect = redirectIfNotLoggedIn(setShowCustomAlert);
    return () => {
      redirect && redirect();
    };
  }, []);

  // Fetch dentists
  useEffect(() => {
    if (!currentUser) return;
    
    const unsubscribe = fetchDentists();
    if (unsubscribe) {
      setUnsubscribers(prev => [...prev, unsubscribe]);
    }
    
    return () => {
      if (unsubscribe) {
        unsubscribe();
        setUnsubscribers(prev => prev.filter(u => u !== unsubscribe));
      }
    };
  }, [currentUser]);

  // Don't set first dentist as default - let user select

  // Fetch appointments for the selected date
  // Fetch appointments for the entire month (for calendar badges)
  const fetchAppointmentsForMonth = () => {
    if (!selectedDateAppointment || !currentUser) return null;
    
    const currentDate = selectedDateAppointment.toDate();
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    // Get start and end of month
    const startOfMonth = new Date(year, month, 1);
    const endOfMonth = new Date(year, month + 1, 0);
    
    // Calculate the first visible day on the calendar (might be from previous month)
    const firstVisibleDay = new Date(startOfMonth);
    const dayOfWeek = startOfMonth.getDay(); // 0 = Sunday, 6 = Saturday
    firstVisibleDay.setDate(startOfMonth.getDate() - dayOfWeek);
    
    // Calculate the last visible day on the calendar (might be from next month)
    const lastVisibleDay = new Date(endOfMonth);
    const lastDayOfWeek = endOfMonth.getDay();
    const daysToAdd = lastDayOfWeek === 6 ? 0 : 6 - lastDayOfWeek;
    lastVisibleDay.setDate(endOfMonth.getDate() + daysToAdd);
    
    const unsubscribes = [];
    
    // Fetch appointments for each visible day on the calendar
    const currentDay = new Date(firstVisibleDay);
    while (currentDay <= lastVisibleDay) {
      const formattedDate = new Date(
        currentDay.getTime() - currentDay.getTimezoneOffset() * 60000
      )
        .toISOString()
        .split("T")[0];

    const appointmentsRef = doc(db, "appointments", formattedDate);
    
    let isActive = true; // Track if listener is still active
    
    const unsubscribe = onSnapshot(
      appointmentsRef, 
      (snapshot) => {
        if (!currentUser || !isActive) return;
      
        try {
          const data = snapshot.data();
          const fetched = data
            ? Object.entries(data).map(([id, value]) => ({ 
                id, 
                ...value,
                date: formattedDate, // Ensure date is set
                uid: value.patientId || value.uid,
                email: value.patientEmail || value.email
              }))
            : [];
          
          // Use a more reliable state update approach
          setAppointments(prev => {
            if (!isActive) return prev; // Don't update if unmounting
            
            // Create a new array without appointments for this date
            const withoutThisDate = prev.filter(appt => appt.date !== formattedDate);
            // Add the new appointments for this date
            const updated = [...withoutThisDate, ...fetched];
            
            return updated;
          });
        } catch (error) {
          if (isActive) {
            console.error(`Error fetching appointments for ${formattedDate}:`, error);
          }
        }
      }, 
      (error) => {
        if (currentUser && !isLoggingOut.current && isActive) {
          console.error(`Error in appointments listener for ${formattedDate}:`, error);
        }
      }
    );
      
    unsubscribes.push(() => {
      isActive = false; // Mark as inactive before unsubscribing
      unsubscribe();
    });
    
    // Move to next day
    currentDay.setDate(currentDay.getDate() + 1);
    }
    
    return () => {
      unsubscribes.forEach(unsub => unsub());
    };
  };

  // Removed: Duplicate listener - user details now handled in master listener above

  // Cleanup effect when component unmounts
  useEffect(() => {
    return () => {
      // Clean up all listeners when component unmounts
      unsubscribers.forEach(unsubscribe => {
        if (unsubscribe) {
          unsubscribe();
        }
      });
    };
  }, [unsubscribers]);

  // Fetch unavailable time slots when selectedDate changes with real-time updates
  useEffect(() => {
    if (!selectedDateAppointment || !selectedDentist) return;
    
    const year = selectedDateAppointment.toDate().getFullYear();
    const month = String(selectedDateAppointment.toDate().getMonth() + 1).padStart(2, '0');
    const day = String(selectedDateAppointment.toDate().getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    // If the date is in closedDays, mark all time slots as unavailable
    if (closedDays.includes(dateStr)) {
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
      setUnavailableTimeSlots(allTimeSlots);
      return; // Exit early, don't set up listener
    }
    
    // Find the dentist ID
    const dentist = dentists.find(d => d.name === selectedDentist);
    if (!dentist) return;
    
    const timeSlotsRef = doc(db, "unavailableTimeSlots", dateStr);
    let isActive = true; // Track if listener is still active
    
    const unsubscribe = onSnapshot(
      timeSlotsRef, 
      (snapshot) => {
        if (!isActive) return;
        
        if (snapshot.exists()) {
          const data = snapshot.data();
          const dentistSlots = data[dentist.id] || [];
          if (isActive) {
            setUnavailableTimeSlots(dentistSlots);
          }
        } else {
          if (isActive) {
            setUnavailableTimeSlots([]);
          }
        }
      }, 
      (error) => {
        if (isActive) {
          console.error("Error listening to unavailable time slots:", error);
          setUnavailableTimeSlots([]);
        }
      }
    );
    
    return () => {
      isActive = false;
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [selectedDateAppointment, selectedDentist, dentists, closedDays]);

  // Update time slots when dependencies change
  useEffect(() => {
    const updateTimeSlots = async () => {
      if (selectedDateAppointment && appointments.length >= 0 && dentists.length > 0) {
        const slots = await generateTimeSlots();
        setTimeSlots(slots);
      }
    };
    
    updateTimeSlots();
  }, [selectedDateAppointment, appointments, dentists, selectedDentist, unavailableTimeSlots]);

  // Fetch dentists from Firebase
  const fetchDentists = () => {
    if (!currentUser) return null;
    
    const usersRef = collection(db, "users");
    
    const unsubscribe = onSnapshot(usersRef, (snapshot) => {
      // Check if user is still authenticated before processing
      if (!currentUser) {
        return;
      }
      
      const allDentists = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        // Include all dentists regardless of email verification status
        // (they can sign in with mobile number even if email is not verified)
        if (data.userType === "DentistOwner" || data.role === "DentistOwner") {
          allDentists.push({
            id: doc.id,
            name: `Dr. ${data.firstName} ${data.lastName}`,
          });
        } else if (data.userType === "AssociateDentist" || data.role === "AssociateDentist") {
          allDentists.push({
            id: doc.id,
            name: `Dr. ${data.firstName} ${data.lastName}`,
          });
        }
      });
      
      // Sort dentists by role first (DentistOwner first), then alphabetically by name
      allDentists.sort((a, b) => {
        // Get the role from the original data by finding the dentist in the snapshot
        let roleA = 2, roleB = 2; // Default to 2 for unknown roles
        
        snapshot.forEach((doc) => {
          const data = doc.data();
          if (doc.id === a.id) {
            if (data.userType === "DentistOwner" || data.role === "DentistOwner") {
              roleA = 0;
            } else if (data.userType === "AssociateDentist" || data.role === "AssociateDentist") {
              roleA = 1;
            }
          }
          if (doc.id === b.id) {
            if (data.userType === "DentistOwner" || data.role === "DentistOwner") {
              roleB = 0;
            } else if (data.userType === "AssociateDentist" || data.role === "AssociateDentist") {
              roleB = 1;
            }
          }
        });
        
        if (roleA !== roleB) {
          return roleA - roleB;
        }
        
        // If roles are the same, sort alphabetically by name
        return a.name.toLowerCase().localeCompare(b.name.toLowerCase());
      });
      
      setDentists(allDentists);
    }, (error) => {
      // Only log error if user is still authenticated and not logging out
      if (currentUser && !isLoggingOut.current) {
        console.error("Error fetching dentists:", error);
        setDentists([]);
      }
    });
    
    return unsubscribe;
  };

  const toggleService = (service) => {
    setSelectedServices((prevSelected) =>
      prevSelected.includes(service)
        ? prevSelected.filter((s) => s !== service)
        : [...prevSelected, service]
    );
  };

  // Convert time string to minutes (handles both 12-hour and 24-hour formats)
  const timeToMinutes = (timeStr) => {
    if (!timeStr) return 0;
    
    // If in 12-hour format (H:MM AM/PM), convert to 24-hour first
    if (timeStr.match(/^\d{1,2}:\d{2}\s?(AM|PM)$/i)) {
      const [time, period] = timeStr.split(/\s?(AM|PM)$/i);
      const [hours, minutes] = time.split(':').map(Number);
      let hour24 = hours;
      
      if (period.toUpperCase() === 'PM' && hour24 !== 12) {
        hour24 += 12;
      } else if (period.toUpperCase() === 'AM' && hour24 === 12) {
        hour24 = 0;
      }
      
      return hour24 * 60 + minutes;
    }
    
    // If in 24-hour format (HH:MM), convert directly
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
  };

  // Convert minutes to time string
  const minutesToTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  };

  const formatTime = (minutes) => {
    const hours24 = Math.floor(minutes / 60);
    const mins = minutes % 60;
    const date = new Date(0, 0, 0, hours24, mins, 0);
    let hours = date.getHours();
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    if (hours === 0) hours = 12;
    const formattedMinutes = mins < 10 ? `0${mins}` : mins;
    return `${hours}:${formattedMinutes} ${ampm}`;
  };

  // Updated: Generate time slots for the selected dentist (with merged appointment blocks like ManageAppointment.jsx)
  const generateTimeSlots = async () => {
    const officeStartTime = 9 * 60; // 9:00 AM in minutes
    const officeEndTime = 18 * 60; // 6:00 PM in minutes
    const slotInterval = 30; // 30-minute intervals
    const slots = [];

    if (!selectedDentist) {
      // If no dentist selected, show empty slots
      for (let currentTime = officeStartTime; currentTime < officeEndTime; currentTime += slotInterval) {
        const end = currentTime + slotInterval;
        const startHours = Math.floor(currentTime / 60);
        const startMinutes = currentTime % 60;
        const startAmpm = startHours >= 12 ? 'PM' : 'AM';
        const startDisplayHours = startHours % 12 || 12;
        const startTimeStr = `${startDisplayHours}:${startMinutes.toString().padStart(2, '0')} ${startAmpm}`;
        
        const endHours = Math.floor(end / 60);
        const endMinutes = end % 60;
        const endAmpm = endHours >= 12 ? 'PM' : 'AM';
        const endDisplayHours = endHours % 12 || 12;
        const endTimeStr = `${endDisplayHours}:${endMinutes.toString().padStart(2, '0')} ${endAmpm}`;
        
        const timeStr = `${startTimeStr} - ${endTimeStr}`;
        
        slots.push({
          id: `${currentTime}-${end}`,
          start: currentTime,
          end: end,
          timeStr: timeStr,
          display: timeStr,
          isAvailable: false,
          isUnavailable: false,
          slotStatus: "no-dentist",
          appointment: null
        });
      }
      return slots;
    }

    const year = selectedDateAppointment.toDate().getFullYear();
    const month = String(selectedDateAppointment.toDate().getMonth() + 1).padStart(2, '0');
    const day = String(selectedDateAppointment.toDate().getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    // Get dentist object
    const dentist = dentists.find(d => d.name === selectedDentist);
    if (!dentist) return slots;
    
    // Filter appointments for this date and dentist
    const dentistAppointments = appointments.filter(appointment => {
      if (appointment.date !== dateStr) return false;
      
      // Skip cancelled appointments
      if (appointment.status === "Cancelled" || appointment.status === "cancelled") {
        return false;
      }
      
      // Filter by dentist
      if (appointment.dentistId) {
        return appointment.dentistId === dentist.id;
      } else {
        return appointment.dentist === selectedDentist;
      }
    });
    
    // Sort appointments by start time
    const sortedAppointments = [...dentistAppointments].sort((a, b) => {
      const aStart = timeToMinutes(a.startTime || a.time);
      const bStart = timeToMinutes(b.startTime || b.time);
      return aStart - bStart;
    });
    
    // Create appointment slots with their actual durations
    const appointmentSlots = [];
    sortedAppointments.forEach(appointment => {
      const apptStart = timeToMinutes(appointment.startTime || appointment.time);
      const apptEnd = apptStart + (appointment.duration || 30);
      
      // Convert times to display format
      const startHours = Math.floor(apptStart / 60);
      const startMinutes = apptStart % 60;
      const startAmpm = startHours >= 12 ? 'PM' : 'AM';
      const startDisplayHours = startHours % 12 || 12;
      const startTimeStr = `${startDisplayHours}:${startMinutes.toString().padStart(2, '0')} ${startAmpm}`;
      
      const endHours = Math.floor(apptEnd / 60);
      const endMinutes = apptEnd % 60;
      const endAmpm = endHours >= 12 ? 'PM' : 'AM';
      const endDisplayHours = endHours % 12 || 12;
      const endTimeStr = `${endDisplayHours}:${endMinutes.toString().padStart(2, '0')} ${endAmpm}`;
      
      const timeStr = `${startTimeStr} - ${endTimeStr}`;
      
      // Check if this is the current user's appointment
      const isUserAppointment = currentUser && 
        (appointment.uid === currentUser.uid || appointment.patientId === currentUser.uid);
      
      appointmentSlots.push({
        start: apptStart,
        end: apptEnd,
        timeStr,
        appointment,
        isUserAppointment
      });
    });
    
    // Sort appointment slots by start time
    appointmentSlots.sort((a, b) => a.start - b.start);
    
    // Step 1: Calculate overall busy periods (merge ALL appointments to find true busy time)
    const overallBusyPeriods = [];
    let busyPeriod = null;
    
    appointmentSlots.forEach(slot => {
      if (!busyPeriod) {
        busyPeriod = { start: slot.start, end: slot.end };
      } else if (slot.start <= busyPeriod.end) {
        // Overlaps with current busy period, extend it
        busyPeriod.end = Math.max(busyPeriod.end, slot.end);
      } else {
        // No overlap, save current period and start new one
        overallBusyPeriods.push(busyPeriod);
        busyPeriod = { start: slot.start, end: slot.end };
      }
    });
    
    if (busyPeriod) {
      overallBusyPeriods.push(busyPeriod);
    }
    
    // Step 2: Create display blocks (separate user appointments, merge others)
    const mergedBlocks = [];
    let currentBlock = null;
    
    appointmentSlots.forEach(slot => {
      // If this is the current user's appointment, treat it separately
      if (slot.isUserAppointment) {
        // Finalize current block if exists
        if (currentBlock) {
          mergedBlocks.push(currentBlock);
          currentBlock = null;
        }
        
        // Find which overall busy period this user appointment belongs to
        const parentBusyPeriod = overallBusyPeriods.find(period => 
          slot.start >= period.start && slot.start < period.end
        );
        
        // Add user's appointment as its own block, but track the overall end time
        mergedBlocks.push({
          start: slot.start,
          end: slot.end,
          overallEndTime: parentBusyPeriod ? parentBusyPeriod.end : slot.end,
          appointments: [slot],
          isUserAppointment: true
        });
      } else {
        // For other appointments, merge overlapping ones
        if (!currentBlock) {
          currentBlock = {
            start: slot.start,
            end: slot.end,
            appointments: [slot],
            isUserAppointment: false
          };
        } else if (slot.start <= currentBlock.end) {
          // This slot overlaps with the current block, extend it
          currentBlock.end = Math.max(currentBlock.end, slot.end);
          currentBlock.appointments.push(slot);
        } else {
          // No overlap, finalize current block and start new one
          mergedBlocks.push(currentBlock);
          currentBlock = {
            start: slot.start,
            end: slot.end,
            appointments: [slot],
            isUserAppointment: false
          };
        }
      }
    });
    
    // Don't forget the last block
    if (currentBlock) {
      mergedBlocks.push(currentBlock);
    }
    
    // Add overallEndTime to non-user blocks
    mergedBlocks.forEach(block => {
      if (!block.isUserAppointment && !block.overallEndTime) {
        block.overallEndTime = block.end;
      }
    });
    
    // Now create time slots from merged blocks
    let currentTime = officeStartTime;
    
    mergedBlocks.forEach((block, blockIndex) => {
      // Add available slots before this block
      while (currentTime < block.start) {
        const end = Math.min(currentTime + slotInterval, block.start);
        const slotDuration = end - currentTime;
        
        const startHours = Math.floor(currentTime / 60);
        const startMinutes = currentTime % 60;
        const startAmpm = startHours >= 12 ? 'PM' : 'AM';
        const startDisplayHours = startHours % 12 || 12;
        const startTimeStr = `${startDisplayHours}:${startMinutes.toString().padStart(2, '0')} ${startAmpm}`;
        
        const endHours = Math.floor(end / 60);
        const endMinutes = end % 60;
        const endAmpm = endHours >= 12 ? 'PM' : 'AM';
        const endDisplayHours = endHours % 12 || 12;
        const endTimeStr = `${endDisplayHours}:${endMinutes.toString().padStart(2, '0')} ${endAmpm}`;
        
        const timeStr = `${startTimeStr} - ${endTimeStr}`;
        
        // Check if this available slot is marked as unavailable by dentist
        const isDentistUnavailable = unavailableTimeSlots.includes(timeStr);
        
        // Only add slot if it's at least 30 minutes (skip partial slots between appointments)
        // This prevents showing unavailable gaps like "11:10 AM - 11:30 AM" (20 min) between appointments
        if (slotDuration >= 30) {
          slots.push({
            id: `${currentTime}-${end}`,
            start: currentTime,
            end: end,
            timeStr: timeStr,
            display: timeStr,
            isAvailable: !isDentistUnavailable,
            isUnavailable: isDentistUnavailable,
            slotStatus: isDentistUnavailable ? "unavailable" : "available",
            appointment: null
          });
        }
        
        currentTime = end;
      }
      
      // Add the merged appointment block (or individual user appointment)
      const blockStartHours = Math.floor(block.start / 60);
      const blockStartMinutes = block.start % 60;
      const blockStartAmpm = blockStartHours >= 12 ? 'PM' : 'AM';
      const blockStartDisplayHours = blockStartHours % 12 || 12;
      const blockStartTimeStr = `${blockStartDisplayHours}:${blockStartMinutes.toString().padStart(2, '0')} ${blockStartAmpm}`;
      
      const blockEndHours = Math.floor(block.end / 60);
      const blockEndMinutes = block.end % 60;
      const blockEndAmpm = blockEndHours >= 12 ? 'PM' : 'AM';
      const blockEndDisplayHours = blockEndHours % 12 || 12;
      const blockEndTimeStr = `${blockEndDisplayHours}:${blockEndMinutes.toString().padStart(2, '0')} ${blockEndAmpm}`;
      
      const blockTimeStr = `${blockStartTimeStr} - ${blockEndTimeStr}`;
      
      // Use the first appointment in the block for display
      const displayAppointment = block.appointments[0].appointment;
      const isUserAppointment = block.isUserAppointment;
      
      slots.push({
        id: `${block.start}-${block.end}`,
        start: block.start,
        end: block.end,
        timeStr: blockTimeStr,
        display: blockTimeStr,
        isAvailable: false,
        isUnavailable: false,
        slotStatus: isUserAppointment ? "your" : "reserved",
        appointment: displayAppointment
      });
      
      // Move currentTime to the overall end time (respects merged appointments)
      // This ensures available slots appear after ALL overlapping appointments
      currentTime = block.overallEndTime || block.end;
    });
    
    // Add remaining available slots after the last appointment
    while (currentTime < officeEndTime) {
      const end = Math.min(currentTime + slotInterval, officeEndTime);
      const slotDuration = end - currentTime;
      
      const startHours = Math.floor(currentTime / 60);
      const startMinutes = currentTime % 60;
      const startAmpm = startHours >= 12 ? 'PM' : 'AM';
      const startDisplayHours = startHours % 12 || 12;
      const startTimeStr = `${startDisplayHours}:${startMinutes.toString().padStart(2, '0')} ${startAmpm}`;
      
      const endHours = Math.floor(end / 60);
      const endMinutes = end % 60;
      const endAmpm = endHours >= 12 ? 'PM' : 'AM';
      const endDisplayHours = endHours % 12 || 12;
      const endTimeStr = `${endDisplayHours}:${endMinutes.toString().padStart(2, '0')} ${endAmpm}`;
      
      const timeStr = `${startTimeStr} - ${endTimeStr}`;
      
      // Check if this available slot is marked as unavailable by dentist
      const isDentistUnavailable = unavailableTimeSlots.includes(timeStr);
      
      // Check if this is the last possible slot (ends at office closing time)
      const isLastSlot = end >= officeEndTime;
      
      // Only add slot if: it's full 30 minutes OR it's the last slot of the day
      // Skip slots less than 30 minutes that are NOT the last slot (clinic accommodates last slot even if < 30 min)
      if (slotDuration >= 30 || isLastSlot) {
        slots.push({
          id: `${currentTime}-${end}`,
          start: currentTime,
          end: end,
          timeStr: timeStr,
          display: timeStr,
          isAvailable: !isDentistUnavailable,
          isUnavailable: isDentistUnavailable,
          slotStatus: isDentistUnavailable ? "unavailable" : "available",
          appointment: null
        });
      }
      
      currentTime = end;
    }

    return slots;
  };

  // Fetch closed days from Firebase with real-time updates
  const fetchClosedDays = () => {
    try {
      const closedDaysRef = doc(db, "closedDays", "closedDates");
      let isActive = true; // Track if listener is still active
      
      const unsubscribe = onSnapshot(
        closedDaysRef, 
        (doc) => {
          if (!isActive) return;
          
          if (doc.exists()) {
            setClosedDays(doc.data().dates || []);
          } else {
            setClosedDays([]);
          }
        }, 
        (error) => {
          if (isActive) {
            console.error("Error listening to closed days:", error);
          }
        }
      );
      
      // Return cleanup function
      return () => {
        isActive = false;
        unsubscribe();
      };
    } catch (error) {
      console.error("Error setting up closed days listener:", error);
      return null;
    }
  };

  // Fetch dentist-specific unavailable time slots
  const fetchDentistUnavailableTimeSlots = async (date, dentistId) => {
    if (!date || !dentistId) return [];
    
    try {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      
      const timeSlotsRef = doc(db, "unavailableTimeSlots", dateStr);
      const timeSlotsSnap = await getDoc(timeSlotsRef);
      if (timeSlotsSnap.exists()) {
        const data = timeSlotsSnap.data();
        return data[dentistId] || [];
      } else {
        return [];
      }
    } catch (error) {
      console.error("Error fetching dentist unavailable time slots:", error);
      return [];
    }
  };

  // Function to disable past dates and closed days in calendar
  const tileDisabled = ({ date, view }) => {
    // Only disable tiles in month view, not navigation controls
    if (view !== 'month') {
      return false;
    }
    
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Set to start of day
    
    // Check if date is in the past
    if (date < today) {
      return true;
    }
    
    // Check if date is marked as closed - use local date formatting
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    return closedDays.includes(dateStr);
  };

  // Get appointment counts for a specific date (only for current user)
  const getUserAppointmentCountsForDate = (date) => {
    if (!date || !currentUser) return { pending: 0, confirmed: 0, completed: 0 };
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    // Filter appointments for this specific date that belong to the current user
    const userDateAppointments = appointments.filter(appointment => {
      const appointmentDate = appointment.date;
      const belongsToUser = appointment.uid === currentUser.uid || appointment.patientId === currentUser.uid;
      return appointmentDate === dateStr && belongsToUser;
    });
    
    const counts = { pending: 0, confirmed: 0, completed: 0 };
    userDateAppointments.forEach(appointment => {
      if (appointment.status === "Pending" || appointment.status === "New" || appointment.status === "pending" || appointment.status === "new") {
        counts.pending++;
      } else if (appointment.status === "Confirmed" || appointment.status === "confirmed") {
        counts.confirmed++;
      } else if (appointment.status === "Completed" || appointment.status === "completed") {
        counts.completed++;
      }
    });
    
    return counts;
  };


function ServerDay(props) {
  const { day, outsideCurrentMonth, ...other } = props;

  // Get appointment counts for this day
  const appointmentCounts = getUserAppointmentCountsForDate(day.toDate());
  const hasAppointments =
    appointmentCounts.pending > 0 ||
    appointmentCounts.confirmed > 0 ||
    appointmentCounts.completed > 0;

  return (
    <div style={{ position: "relative", display: "inline-flex" }}>
      <PickersDay {...other} outsideCurrentMonth={outsideCurrentMonth} day={day} />

      {hasAppointments && (
        <div
          style={{
            position: "absolute",
            top: "4px",
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            gap: "2px",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 10,
            pointerEvents: "none",
          }}
        >
          {/* Confirmed badge (green) */}
          {appointmentCounts.confirmed > 0 && (
            <div
              style={{
              width: "5px",
              height: "5px",
              borderRadius: "50%",
              backgroundColor: "#80cd97ff",
              border: "1px solid #59544A"
            }}
            />
          )}

          {/* Pending badge (orange) */}
          {appointmentCounts.pending > 0 && (
            <div
              style={{
              width: "6px",
              height: "6px",
              borderRadius: "50%",
              backgroundColor: "#ffd48eff",
              border: "1px solid #59544A"
            }}
            />
          )}
        </div>
      )}
    </div>
  );
}


  // Render calendar tile with appointment badges (only for current user's appointments)
  const renderCalendarTile = (date, view) => {
    if (view !== 'month') {
      return null;
    }
    
    const appointmentCounts = getUserAppointmentCountsForDate(date);
    const hasAppointments = appointmentCounts.pending > 0 || appointmentCounts.confirmed > 0 || appointmentCounts.completed > 0;
    
    
    if (!hasAppointments) {
      return null;
    }
    
    return (
      <div style={{ 
        position: 'absolute', 
        top: '2px', 
        left: '50%', 
        transform: 'translateX(-50%)', 
        display: 'flex', 
        gap: '3px',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
        pointerEvents: 'none'
      }}>
        {appointmentCounts.confirmed > 0 && (
          <div style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: '#4CAF50',
            border: '1px solid white',
            boxShadow: '0 1px 3px rgba(0,0,0,0.6)'
          }} />
        )}
        {appointmentCounts.pending > 0 && (
          <div style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: '#FFA500',
            border: '1px solid white',
            boxShadow: '0 1px 3px rgba(0,0,0,0.6)'
          }} />
        )}
      </div>
    );
  };

  // Updated: Allow booking if a slot is available, even if no dentist is selected
  const handleAppointmentSubmit = async () => {
    if (!selectedDateAppointment || selectedServices.length === 0 || !selectedTimeSlot) {
      setBookingStatus("Please select a date, services, and time slot.");
      return;
    }

    // Check if selected date is in the past
    const today = dayjs().startOf('day');
    const selectedDateStart = selectedDateAppointment.startOf('day');
    
    if (selectedDateStart.isBefore(today)) {
      setBookingStatus("Cannot book appointments on past dates.");
      return;
    }

    setIsBookingLoading(true);
    
    // Add a small delay to show loading state
    await new Promise(resolve => setTimeout(resolve, 500));
    
    setShowInsuranceModal(true);
    setIsBookingLoading(false);
  };

  const confirmInsuranceAndSubmit = async (insuranceStatus) => {
    if (insuranceStatus && !insuranceAgreement) {
      // Don't proceed if they have insurance but haven't agreed
      return;
    }

    setIsProceedButtonLoading(true);
    
    // Add a small delay to show loading state
    await new Promise(resolve => setTimeout(resolve, 500));
    
    setShowInsuranceModal(false);
    setInsuranceAgreement(false); // Reset for next time

    // If they have insurance, show insurance form first
    if (insuranceChoice) {
      setShowInsuranceForm(true);
    } else {
      // If no insurance, show terms and conditions modal directly
      setShowTermsModal(true);
    }
    
    setIsProceedButtonLoading(false);
  };

  const handleInsuranceChoice = async (choice) => {
    if (choice === true) {
      setIsYesButtonLoading(true);
      // Add a small delay to show loading state
      await new Promise(resolve => setTimeout(resolve, 500));
      setIsYesButtonLoading(false);
    } else {
      setIsNoButtonLoading(true);
      // Add a small delay to show loading state
      await new Promise(resolve => setTimeout(resolve, 500));
      setIsNoButtonLoading(false);
    }
    
    setInsuranceChoice(choice);
    if (choice === false) {
      // If they choose "No", they can proceed immediately
      setInsuranceAgreement(true);
    } else {
      // If they choose "Yes", they need to read and agree
      setInsuranceAgreement(false);
    }
  };

  const handleInsuranceFormSubmit = (insuranceDetails) => {
    setShowInsuranceForm(false);
    // Store insurance details temporarily and show terms modal
    setTempInsuranceDetails(insuranceDetails);
    setShowTermsModal(true);
  };

  const handleTermsAgreement = async () => {
    if (!termsAgreement) {
      return; // Don't proceed without agreement
    }

    setIsTermsAgreeLoading(true);
    
    // Add a small delay to show loading state
    await new Promise(resolve => setTimeout(resolve, 500));
    
    setShowTermsModal(false);
    setTermsAgreement(false); // Reset for next time

    // Now proceed with the actual appointment submission
    if (insuranceChoice && tempInsuranceDetails) {
      submitAppointment(true, tempInsuranceDetails);
      setTempInsuranceDetails(null); // Clear temporary storage
    } else {
      submitAppointment(false);
    }
    
    // Reset insurance choice after submission
    setInsuranceChoice(null);
    
    setIsTermsAgreeLoading(false);
  };

  // Updated: Assign a random available dentist if none selected
  const submitAppointment = async (hasInsurance, insuranceDetails = null) => {
    
    const formattedDate = new Date(
      selectedDateAppointment.toDate().getTime() - selectedDateAppointment.toDate().getTimezoneOffset() * 60000
    )
      .toISOString()
      .split("T")[0];

    // Use a unique ID for each appointment
    const appointmentId = `${currentUser.uid}_${Date.now()}`;

    let assignedDentist = selectedDentist;
    if (!assignedDentist || assignedDentist === "") {
      setBookingStatus("Please select a dentist.");
        return;
    }

    // Patient bookings always use fixed 30-minute duration
    const fixedDuration = 30; // Fixed 30 minutes for all patient bookings
    const endTimeMinutes = selectedTimeSlot.start + fixedDuration;
    const endTime = formatTime(endTimeMinutes);

    // Find the correct dentist object to ensure proper name and ID
    const dentistObj = dentists.find(d => d.name === assignedDentist);
    if (!dentistObj) {
      setBookingStatus("Error: Selected dentist not found.");
      return;
    }

    // Enhanced appointment data with industry best practices
    const appointmentData = {
      // Core appointment details
      appointmentId: appointmentId,
      patientId: currentUser.uid,
      patientEmail: currentUser.email,
      patientName: userDetails ? `${userDetails.firstName} ${userDetails.lastName}` : "Unknown",
      
      // Appointment scheduling
      date: formattedDate,
      duration: fixedDuration, // Fixed 30 minutes for all patient bookings
      startTime: formatTime(selectedTimeSlot.start),
      endTime: endTime,
      
      // Services and provider
      services: selectedServices,
      dentist: dentistObj.name, // Use the correct dentist name from the dentist object
      dentistId: dentistObj.id, // Use the correct dentist ID
      
      // Status and metadata
      status: "Pending",
      
      // Insurance information
      hasInsurance: hasInsurance,
      insuranceDetails: hasInsurance ? insuranceDetails : null
    };

    try {
      // Save to appointments collection with date-based structure
      const appointmentRef = doc(db, "appointments", formattedDate);
      await setDoc(appointmentRef, {
        [appointmentId]: appointmentData
      }, { merge: true });

      // Update patient's user document with insurance information
      const patientRef = doc(db, "users", currentUser.uid);
      
      if (hasInsurance && insuranceDetails) {
        await setDoc(patientRef, {
          hasInsurance: true,
          insuranceDetails: insuranceDetails
        }, { merge: true });
      } else {
        // Update to indicate no insurance
        await setDoc(patientRef, {
          hasInsurance: false,
          insuranceDetails: null
        }, { merge: true });
      }

      // --- Notify all personnel (DentistOwner, AssociateDentist, and ClinicStaff) ---
      const usersRef = collection(db, "users");
      const usersSnapshot = await getDocs(usersRef);
      const patientName = userDetails ? `${userDetails.firstName} ${userDetails.lastName}` : "A patient";
      
      // Format date as "October 31, 2025"
      const formattedDateLong = formatDateLong(formattedDate);
      
      // Format start and end times separately
      const startTime = selectedTimeSlot ? formatTime(selectedTimeSlot.start) : "N/A";
      const endTime = selectedTimeSlot ? formatTime(selectedTimeSlot.end) : "N/A";
      
      // Format insurance information
      const insuranceText = hasInsurance ? (insuranceDetails?.companyName || "Yes") : "None";
      
      usersSnapshot.forEach((docu) => {
        const data = docu.data();
        if (
          (data.userType === "DentistOwner" || data.role === "DentistOwner" ||
          data.userType === "AssociateDentist" || data.role === "AssociateDentist" ||
          data.userType === "ClinicStaff" || data.role === "ClinicStaff") &&
          (data.emailVerified === "Yes" || data.emailVerified === true)
        ) {
          addNotification(
            docu.id,
            `${patientName} booked an appointment on ${formattedDateLong}, from ${startTime} to ${endTime}.\nInsurance: ${insuranceText}\nStatus: Pending`
          );
        }
      });
      // ---------------------------------------------------------------

      setBookingStatus("Appointment booked successfully!");
      
      // Notify the patient about their successful booking
      // Reuse formattedDateLong, startTime, and endTime that were already declared above
      const insuranceTextPatient = hasInsurance ? (insuranceDetails?.companyName || "Yes") : "None";
      const patientNotificationMessage = `Your appointment on ${formattedDateLong}, from ${startTime} to ${endTime} has been booked! The appointment status is currently pending while our clinic team verifies your booking. We'll notify you once it's confirmed, so please check your appointment status from time to time.\nInsurance: ${insuranceTextPatient}`;
      addNotification(currentUser.uid, patientNotificationMessage);
      
      setSelectedServices([]);
      setSelectedTimeSlot(null);
      // Keep selectedDentist so user can see their appointment in the time table
      
    } catch (error) {
      console.error("Error booking appointment:", error);
      setBookingStatus(`Error booking appointment: ${error.message}`);
    }
  };

  // Handle logout
  const handleLogout = () => {
    // Set logout flag immediately to prevent race conditions
    isLoggingOut.current = true;
    
    // Clean up all listeners before signing out
    unsubscribers.forEach(unsubscribe => {
      if (unsubscribe) {
        unsubscribe();
      }
    });
    setUnsubscribers([]);
    
    // Clear state immediately to prevent race conditions
    setCurrentUser(null);
    setAppointments([]);
    setDentists([]);
    setUserDetails(null);
    
    signOut(auth).then(() => {
      navigate("/", { replace: true });
    });
  };

const [personName, setPersonName] = React.useState([]);
const [sportsName, setSportsName] = React.useState([]);

  const handleChangeName = (event) => {
    const {
      target: { value },
    } = event;
    setPersonName(
      // On autofill we get a stringified value.
      typeof value === 'string' ? value.split(',') : value,
    );
  };

const fetchHighlightedDays = (date) => {
    const controller = new AbortController();
    fakeFetch(date, {
      signal: controller.signal,
    })
      .then(({ daysToHighlight }) => {
        setHighlightedDays(daysToHighlight);
        setIsLoading(false);
      })
      .catch((error) => {
        // ignore the error if it's caused by `controller.abort`
        if (error.name !== 'AbortError') {
          throw error;
        }
      });

    requestAbortController.current = controller;
  };

  React.useEffect(() => {
    fetchHighlightedDays(initialValue);
    // abort request on unmount
    return () => requestAbortController.current?.abort();
  }, []);

  const handleMonthChange = (date) => {
    if (requestAbortController.current) {
      // make sure that you are aborting useless requests
      // because it is possible to switch between months pretty quickly
      requestAbortController.current.abort();
    }

    setIsLoading(true);
    setHighlightedDays([]);
    fetchHighlightedDays(date);
    
    // Update selectedDateAppointment to trigger appointment fetching for the new month
    setSelectedDateAppointment(date);
  };

const [open, setOpen] = React.useState(false);

  const toggleDrawer = (newOpen) => () => {
    setOpen(newOpen);
  };
  const [showTooltip, setShowTooltip] = React.useState(true);

  const handleTooltipClose = () => {
    setShowTooltip(false);
  };

  const tooltipContent = (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1,
      }}
    >
      <Typography variant="body3">
        Review Details
      </Typography>
      <IconButton
        size="small"
        onClick={handleTooltipClose}
        sx={{
          color: "#FEFEFE",
          padding: "2px",
          "&:hover": { opacity: 0.8 },
        }}
      >
        <CloseIcon fontSize="small" />
      </IconButton>
    </Box>
  );

  const boxStylesContent = {
    width: "100%",
    maxWidth: "1740px",
    margin: "0 auto",
    display: "flex",
    alignItems: "center",
    flexDirection: "column",
    justifyContent: "space-between",
    backgroundColor: "mediumaquamarine",
    height: "calc(100vh - 61px)",
    backgroundColor: {
      xs : "#FEFEFE",
      sm : "#FDF9F3",
      md : "#FDF9F3",
      lg : "#FDF9F3",
      xl : "#FDF9F3"
    },
    // width: "100%"
  }

  const boxStylesWrapper = {  
    // width: "100%",
    backgroundColor: "#FDF9F3",
    justifyContent: "center",
    alignItems: "center",
  }

  // Styling for the text field label
  const styleText = {
    color: '#2C251E',
    fontWeight: '100',
    fontSize: '14px',
    padding: '5px 0',
  };

  const accordionStylesFaqs = {
    margin: "10px auto",
    width: "100%",
    transition:"0.2s ease-in-out",
    backgroundColor: "transparent",
    "&:hover": {
        // padding: "10px 10px",
        backgroundColor: "transparent",
    },               
  }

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
      <Box
        sx={boxStylesWrapper}
      >

        {/* Header Container */}
        <Header
          count={1}
          page="Appointment Page"
        />
                  
      {/* All Content */}
      <Box 
        sx={boxStylesContent}>

          {/* Main Grids */}
          <Grid
            container
            rowSpacing={4}
            columnSpacing={6}
            sx={{
              // backgroundColor: "mediumaquamarine",
            justifyContent: "end",
            justifyItems: "center",
            alignItems: "center",
            alignContent: "center",
              width: "100%",
              height: "100vh",
              overflow: "auto",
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
                  height: "100%",
                  // backgroundColor: "#FDF9F3",
                  // backgroundColor: "#a0844dff",
                }}>

                {/* Grid Main Content */}
                <Grid
                  container
                  sx={{
                    width: "100%",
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
              sx={{
                display: "flex",
                flexDirection: "column",
              // boxShadow: "-1px 5px 10px rgba(0,0,0,0.25)",
                height: "calc(100vh - 61px)", // 👈 fills height below the header (adjust 80px if header height changes)
                overflow: "auto",
                mt: "0px",
                maxHeight: "calc(100vh - 61px)",
              }}
            >

              <Box
                sx={{
                  background: "#FEFEFE",
                  overflow: "auto",
                  // margin: "30px",
                  boxShadow: {
                    xs : "none",
                    sm : "0 4px 20px rgba(0,0,0,0.30)",
                    md : "0 4px 20px rgba(0,0,0,0.30)",
                    lg : "0 4px 20px rgba(0,0,0,0.30)",
                    xl : "0 4px 20px rgba(0,0,0,0.30)",
                  },
                  // border: "1px solid black",
                  margin: {
                    xs : 0,
                    sm : "40px",
                    md : "40px",
                    lg : "40px",
                    xl : "40px",
                  },
                  borderRadius: {
                    xs : 0,
                    sm : "15px",
                    md : "15px",
                    lg : "15px",
                    xl : "15px",
                  },
                  minHeight: 0,

                  display: "flex",
                  flexDirection: "column",
                  padding:  {
                    xs : "20px",
                    sm : "20px 30px",
                    md : "20px 30px",
                    lg : "20px 30px",
                    xl : "20px 30px",
                  },
                }}
              >
                  {/* Title */}
                  <Box
                    sx={{
                    // background: "#905656ff",
                      padding: {
                        xs : "10px 0",
                        sm : "10px",
                        md : "10px",
                        lg : "10px",
                        xl : "10px",
                      },
                      justifyItems: "center",
                      textAlign: "center"
                    }}>
                      

                  <Text
                    text="Book an Appointment"
                    variant="h2"/>
                    
                  </Box>

                  <Stack
                    direction="row"
                    // spacing={5}
                    justifyContent={{
                      xs: "center",
                      sm: "center",
                      md: "center",
                      lg: "end",
                      xl: "end",
                    }}
                    gap={{
                      xs: 1,
                      sm: 2,
                      md: 1,
                      lg: 3,
                      xl: 3,
                    }}
                    width="calc(100% - 40px)"
                    display="flex"
                    flexWrap="wrap"
                    margin="10px 20px"
                  >

                    {/* Confirmed */}
                    <Stack
                      direction="row"
                      sx={{
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: "#2E2D2D",
                        borderRadius: "20px"
                      }}>
                        
                        <Icon
                          src={require("../../assets/approve.png")}
                          size="small"/>
                      <Text
                        text="Confirmed"
                        variant="appointmentLabels"/>

                    </Stack>

                    {/* Pending */}
                    <Stack
                      direction="row"
                      sx={{
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: "#2E2D2D",
                        borderRadius: "20px"
                      }}>
                        
                        <Icon
                          src={require("../../assets/clock_variant2.png")}
                          size="small"/>
                      <Text
                        text="Pending"
                        variant="appointmentLabels"/>

                    </Stack>

                    {/* Reserved */}
                    <Stack
                      direction="row"
                      sx={{
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: "#2E2D2D",
                        borderRadius: "20px"
                      }}>
                        
                        <Icon
                          src={require("../../assets/icons/removed.png")}
                          size="small"/>
                      <Text
                        text="Reserved"
                        variant="appointmentLabels"/>

                    </Stack>

                    {/* Completed */}
                    <Stack
                      direction="row"
                      sx={{
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: "#2E2D2D",
                        borderRadius: "20px"
                      }}>
                        
                        <Icon
                          src={require("../../assets/icons/complete.png")}
                          size="small"/>
                      <Text
                        text="Completed"
                        variant="appointmentLabels"/>

                    </Stack>

                    {/* Unavailable */}
                    <Stack
                      direction="row"
                      sx={{
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: "#2E2D2D",
                        borderRadius: "20px"
                      }}>
                        
                        <Icon
                          src={require("../../assets/icons/cancel_light.png")}
                          size="unavailable"/>
                          
                      <Text
                        text="Unavailable"
                        variant="appointmentLabels"/>

                    </Stack>

                  </Stack>
                
                <Box
                  display={{
                    xs : "block",
                    sm : "block",
                    md : "none",
                    lg : "none",
                    xl : "none"
                  }}>
                <Divider/>

                </Box>
                

          {/* Content Split */}
          <Grid
            container
            rowSpacing={{
              xs: 0,
              sm: 0,
              md: 3,
              lg: 3,
              xl: 3,
            }}
            columnSpacing={3}
            sx={{
              width: "100%",
              // backgroundColor: "mediumaquamarine",
              overflowY: {
                xs: "auto",
              sm: "auto",
              md: "hidden",
              lg: "hidden",
              xl: "hidden",
              },
              justifyContent: "end",
              "& .MuiGrid-item": {
                display: "flex",
                justifyContent: "center",
                // backgroundColor: "blue",
              },
            }}>


            {/* XS SM Size Dentist Split */}
            <Grid 
              size={{ 
                xs: 12,
              }}
              display={{
                xs: "flex",
                sm: "flex",
                md: "none",
                lg: "none",
                xl: "none",
              }} 
              position="sticky"
              item
              sx={{
                  paddingY: 1,
              }}
            ><Stack
                direction="column"
                width="100%">
                  <Typography 
                    sx={{ 
                      fontWeight: "600",
                      fontSize: "17px",
                      color: "#2C251E"
                    }}
                  >
                    Step 1
                  </Typography>
                  <Accordion
                    elevation={0}
                    expanded={accOpen.dentist}
                    onChange={toggleAcc("dentist")}
                    sx={accordionStylesFaqs}
                  >
                <AccordionSummary
                  id="dentist-accordion"
                  aria-controls="accordion-content"
                  expandIcon={<ExpandMoreIcon />}
                  sx={{
                    borderRadius: "10px",
                    background: "linear-gradient(to right, #8B7355 0%, #C7A76C 100%)",
                    borderBottom:
                      "1px solid rgba(88, 85, 78, 0.4)",
                  }}
                >
                  <Typography 
                    sx={{ 
                      fontWeight: "normal",
                      fontSize: "16px",
                      color: "#FDF9F3"
                    }}
                  >
                    Select a Dentist
                  </Typography>
                </AccordionSummary>
                <AccordionDetails
                  sx={{
                    padding: "10px 0",
                    ":hover" : {
                      // backgroundColor: "#FEFEFE"
                    }
                  }}>

              <Box textAlign="start" sx={{
                width: "100%",
              }}>
                          <FormControl
                            fullWidth
                                  sx={{
                                    minWidth: "100px",
                                    height: "53px"
                                  }}
                                >
                                  <Select
                                    displayEmpty
                                    maxWidth
                                    labelId="dentistSelect"
                                    id="dentistSelect"
                                    value={selectedDentist || ""}
                                    onChange={(e) => {
                        setSelectedDentist(e.target.value || null);
                        setSelectedTimeSlot(null);
                      }}
                                    sx={{
                                      height: "53px",
                                      // maxWidth: "100%",
                                      fontSize: "14px",
                                      "& .MuiSelect-select": {
                                        padding: "10px 15px",
                                        color: selectedDentist ? "#2C251E" : "rgba(44, 37, 30, 0.6)",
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
                                          maxHeight: "200px",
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
                                    <MenuItem value="" disabled>
      Select a Dentist
    </MenuItem>
                                    {dentists.map((dentist) => (
                                      <MenuItem key={dentist.id} value={dentist.name}>
                                        {dentist.name}
                                      </MenuItem>
                                    ))}
                                  </Select>
                                </FormControl>
            
              </Box>

                      </AccordionDetails>

              </Accordion>
              </Stack>

            </Grid>

            {/* XS SM Size Service Split */}
            <Grid 
              size={{ 
                xs: 12,
              }}
              display={{
                xs: "flex",
                sm: "flex",
                md: "none",
                lg: "none",
                xl: "none",
              }} 
              item
              sx={{
                  paddingY: 1,
              }}
            ><Stack
                direction="column"
                width="100%">
                  <Typography 
                    sx={{ 
                      fontWeight: "600",
                      fontSize: "17px",
                      color: "#2C251E"
                    }}
                  >
                    Step 2
                  </Typography>
                  <Accordion
                    elevation={0}
                    expanded={accOpen.service}
                    onChange={toggleAcc("service")}
                    sx={accordionStylesFaqs}
                  >
                <AccordionSummary
                  id="service-accordion"
                  aria-controls="accordion-content"
                  expandIcon={<ExpandMoreIcon />}
                  sx={{
                    borderRadius: "10px",
                    background: "linear-gradient(to right, #8B7355 0%, #C7A76C 100%)",
                    borderBottom:
                      "1px solid rgba(88, 85, 78, 0.4)",
                  }}
                >
                  <Typography 
                    sx={{ 
                      fontWeight: "normal",
                      fontSize: "16px",
                      color: "#FDF9F3"
                    }}
                  >
                    Select Service(s)
                  </Typography>
                </AccordionSummary>
                <AccordionDetails
                  sx={{
                    padding: "10px 0",
                    ":hover" : {
                      // backgroundColor: "#FEFEFE"
                    }
                  }}>

              <Box textAlign="start" sx={{
                width: "100%",
              }}>
<FormControl fullWidth>
  <Select
    multiple
    displayEmpty
    value={selectedServices}
    onChange={(e) => setSelectedServices(e.target.value)}
    input={<OutlinedInput />}
    renderValue={(selected) => {
      if (selected.length === 0) {
        return "Select Service(s)";
      }
      return `${selected.length} item${selected.length > 1 ? "s" : ""} selected`;
    }}
    sx={{
      height: "53px",
      fontSize: "14px",
      "& .MuiSelect-select": {
        padding: "10px 15px",
        display: "flex",
        flexWrap: "wrap",
        gap: "4px",
        color: selectedServices.length
          ? "#2C251E"
          : "rgba(44, 37, 30, 0.6)",
      },
      "& .MuiOutlinedInput-notchedOutline": {
        border: "2px solid rgba(197,165,114,0.4)",
        borderRadius: "8px",
      },
      "&:hover .MuiOutlinedInput-notchedOutline": {
        borderColor: "rgba(197,165,114,0.9)",
      },
      "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
        borderColor: "rgba(197,165,114,1)",
      },
      "& .MuiSvgIcon-root": {
        color: "#2C251E",
      },
    }}
    MenuProps={{
      PaperProps: {
        sx: {
          maxHeight: "300px",
          backgroundColor: "#FEFEFE",
          color: "#2C251E",
          borderRadius: "10px",
          marginTop: "10px",
          border: "1.5px solid rgba(197,165,114,0.6)",

          "& .MuiMenuItem-root": {
            fontSize: "14px",
            borderRadius: "6px",
            "&:hover": {
              backgroundColor: "rgba(197,165,114,0.2)",
            },
          },

          "& .MuiMenuItem-root.Mui-selected, & .MuiMenuItem-root.Mui-selected:hover": {
            backgroundColor: "rgba(44,37,30,0.9) !important",
            color: "#FEFEFE !important",
            borderRadius: "0px !important",
            "& .MuiListItemText-primary": {
              color: "#FEFEFE !important",
            },
            "& .MuiTypography-root": {
              color: "#FEFEFE !important",
            },
            "& .MuiSvgIcon-root": {
              color: "#FEFEFE !important",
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
    <MenuItem disabled>Select Service(s)</MenuItem>

{servicesList
  .slice() // make a shallow copy
  .sort((a, b) => a.name.localeCompare(b.name)) // 🟢 sort alphabetically by name
  .map((service) => {
    const isSelected = selectedServices.includes(service.name);

    return (
      <MenuItem key={service.name} value={service.name}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            width: "100%",
            alignItems: "center",
          }}
        >
          <ListItemText
            primary={service.name}
            primaryTypographyProps={{
              fontSize: 14,
              sx: { color: isSelected ? "#FEFEFE" : "#2C251E" },
            }}
          />
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Typography
              variant="body2"
              sx={{
                color: isSelected ? "#FEFEFE" : "#59544A",
                fontWeight: 500,
                fontSize: "13px",
                opacity: isSelected ? 0.8 : 1,
              }}
            >
              {service.price}
            </Typography>
            {isSelected && (
              <CheckIcon
                fontSize="small"
                sx={{
                  color: "#FEFEFE",
                  ml: 0.5,
                  opacity: 0.6,
                }}
              />
            )}
          </Box>
        </Box>
      </MenuItem>
    );
  })}
  </Select>
</FormControl>
              
              </Box>

                      </AccordionDetails>

              </Accordion>
              </Stack>

            </Grid>

            {/* XS SM Size Calendar Split */}
            <Grid 
              size={{ 
                xs: 12,
              }}
              display={{
                xs: "flex",
                sm: "flex",
                md: "none",
                lg: "none",
                xl: "none",
              }} 
              item
              sx={{
                  paddingY: 1,
              }}
            >
              <Stack
                direction="column"
                width="100%">
                  <Typography 
                    sx={{ 
                      fontWeight: "600",
                      fontSize: "17px",
                      color: "#2C251E"
                    }}
                  >
                    Step 3
                  </Typography>
                <Accordion
                  elevation={0}
                  expanded={accOpen.date}
                  onChange={toggleAcc("date")}
                  sx={accordionStylesFaqs}
                >
                <AccordionSummary
                  id="date-accordion"
                  aria-controls="accordion-content"
                  expandIcon={<ExpandMoreIcon />}
                  sx={{
                    borderRadius: "10px",
                    
                    background: "linear-gradient(to right, #8B7355 0%, #C7A76C 100%)",
                    borderBottom:
                      "1px solid rgba(88, 85, 78, 0.4)",
                    "&:hover": {
                    // padding: "10px 10px",
                    // backgroundColor:
                    //   "rgba(190, 52, 52, 1)",
                    },
                  }}
                >
                  <Typography 
                    sx={{ 
                      // fontWeight: expanded === "date" ? "bold" : "normal",
                      fontSize: "16px",
                      color: "#FEFEFE"
                    }}
                  >
                    Select Date
                  </Typography>
                </AccordionSummary>
                <AccordionDetails
                  sx={{
                    padding: "10px 0",
                    justifyContent: "center",
                    justifyItems: "center",
                    ":hover" : {
                      // backgroundColor: "#FEFEFE"
                    }
                  }}
                >
                  <Box textAlign="start" sx={{
                    // width: "100%",
                  }}>
                  <LocalizationProvider dateAdapter={AdapterDayjs}>
                      <StaticDatePicker
                        value={selectedDateAppointment}
                        onChange={setSelectedDateAppointment}
                        minDate={dayjs()}
                        maxDate={null}
                        allowPartialRange={false}
                        tileDisabled={tileDisabled}
                        tileContent={({ date, view }) => renderCalendarTile(date, view)}
                        loading={isLoading}
                        showDaysOutsideCurrentMonth={true}
                        onMonthChange={handleMonthChange}
                        renderLoading={() => <DayCalendarSkeleton />}
                        slots={{
                          day: ServerDay,
                        }}
                        slotProps={{
                          layout: {
                            sx: {
                              borderRadius: 2,
                              boxShadow: "0px 0.5px 10px .6px rgba(46, 45, 45, .6)",
                              // margin: "20px",
                              p: 2,
                            },
                          },
                          toolbar: {
                            sx: {
                              display: "none",
                            },
                          },
                          actionBar: {
                            actions: [] 
                          },
                          day: {
                            highlightedDays,
                            sx: {
                              '&.Mui-disabled': {
                                backgroundColor: 'rgba(46, 45, 45, .1)', 
                                opacity: 1, 
                                color: 'white', 
                              },
                            },
                          },
                        }}
                      />
                    </LocalizationProvider>
                  </Box>


                </AccordionDetails>

              </Accordion>
              </Stack>

            </Grid>

            {/* XS SM Size Time Slot Split */}
            <Grid 
              size={{ 
                xs: 12,
              }}
              display={{
                xs: "flex",
                sm: "flex",
                md: "none",
                lg: "none",
                xl: "none",
              }} 
              item
              sx={{
                  paddingY: 1,
              }}
            >
              <Stack
                direction="column"
                width="100%">
                  <Typography 
                    sx={{ 
                      fontWeight: "600",
                      fontSize: "17px",
                      color: "#2C251E"
                    }}
                  >
                    Step 4
                  </Typography>
                  <Accordion
                    elevation={0}
                    expanded={accOpen.time}
                    onChange={toggleAcc("time")}
                    sx={accordionStylesFaqs}
                  >
                <AccordionSummary
                  id="date-accordion"
                  aria-controls="accordion-content"
                  expandIcon={<ExpandMoreIcon />}
                  sx={{
                    borderRadius: "10px",
                    
                    background: "linear-gradient(to right, #8B7355 0%, #C7A76C 100%)",
                    borderBottom:
                      "1px solid rgba(88, 85, 78, 0.4)",
                    "&:hover": {
                    // padding: "10px 10px",
                    // backgroundColor:
                    //   "rgba(190, 52, 52, 1)",
                    },
                  }}
                >
                  <Typography 
                    sx={{ 
                      // fontWeight: expanded === "date" ? "bold" : "normal",
                      fontSize: "16px",
                      color: "#FEFEFE"
                    }}
                  >
                    Select Time Slot
                  </Typography>
                </AccordionSummary>
                <AccordionDetails
                  sx={{
                    padding: "10px 0",
                    justifyContent: "center",
                    justifyItems: "center",
                    ":hover" : {
                      // backgroundColor: "#FEFEFE"
                    }
                  }}>

          <Grid
            container
            // rowSpacing={2}
            // columnSpacing={2}
            sx={{
              width: "100%",
              // height: "100vh",
              // backgroundColor: "blue",
              justifyContent: "end",
              "& .MuiGrid-item": {
                display: "flex",
                justifyContent: "center",
                // backgroundColor: "blue",
              },
            }}>

            {/* Time Slot */}
            <Grid 
              size={{ 
                xs: 12, 
                sm: 12, 
                md: 12, 
                lg: 12, 
                xl: 12 
              }} 
              item
              sx={{
                // backgroundColor: "mediumaquamarine",
              // height: "calc(100% - 50px)",
              }}
            >
              <Box 
                sx={{
                  background: "white",
                  borderRadius: "12px",
                  boxShadow: "0 0.5px 10px rgba(46, 45, 45, 0.6)",
                  overflow: "hidden",
                  height: "550px",
                }}
              >
              
                <Box
                  sx={{
                    background: "#C5A572",
                    color: "white",
                    padding: "20px",
                    justifyContent: "center",
                    textAlign: "center",
                    borderBottom: "2px solid rgba(46, 45, 45, .8)",
                    fontSize: "16px",
                    fontWeight: "600",
                    letterSpacing: 0.4
                  }}
                >
                  {(() => {
                    const dateStr = selectedDateAppointment.toDate().toLocaleDateString('en-US', { 
                      month: 'long', 
                      day: 'numeric', 
                      year: 'numeric' 
                    });
                    const dayStr = selectedDateAppointment.toDate().toLocaleDateString('en-US', { weekday: 'long' });
                    const dentistName = selectedDentist && selectedDentist !== "" ? selectedDentist : "Doctor";
                    return `Date: ${dateStr} (${dayStr}) | Dentist: ${dentistName}`;
                  })()}
                </Box>
              
              <Box 
                sx={{ 
                  // padding: "20px", 
                  maxHeight: "88%", 
                  overflowY: !selectedDentist || selectedDentist === "" ? "none" : "auto" 
                }}
              >

                {/* Time Slots */}
                 {!selectedDentist || selectedDentist === "" ? (
                    timeSlots.map((slot, index) => {
                     return (
                       <Box 
                         key={index} 
                         sx={{
                           display: "flex",
                           alignItems: "center",
                           borderBottom: "1px solid #585858",
                           background: "white",
                           opacity: "0.3",
                           cursor: "default",
                           transition: "all 0.2s ease",
                           minHeight: "44px",
                         }}
                       >
                        <Text
                          text={slot.display}
                          variant="historyDateTime"/>
                       </Box>
                     );
                 })
                 ) : (
                   timeSlots.map((slot, index) => {
                     // Use appointment information from the slot object
                     const appointmentForSlot = slot.appointment;

                     // Determine if this is the current user's appointment
                     const isUserAppointment = appointmentForSlot && currentUser && 
                       (appointmentForSlot.uid === currentUser.uid || appointmentForSlot.patientId === currentUser.uid);

                     // Determine appointment status for styling
                     const appointmentStatus = appointmentForSlot ? appointmentForSlot.status : null;
                     const isPending = isUserAppointment && appointmentStatus === "Pending";
                     const isConfirmed = isUserAppointment && appointmentStatus === "Confirmed";
                     const isCompleted = isUserAppointment && appointmentStatus === "Completed";

                     // Determine background and border colors
                     let backgroundColor = "#FEFEFE";
                     let borderRadius = "0px";

                     if (selectedTimeSlot && selectedTimeSlot.id === slot.id) {
                       backgroundColor = "#DBEAFE";
                     } else if (isCompleted) {
                       backgroundColor = "rgba(44, 103, 133, .9)";
                     } else if (isPending) {
                       backgroundColor = "#b4996cff"
                     } else if (isConfirmed) {
                       backgroundColor = "#43674eff";
                     } else if (appointmentForSlot && !isUserAppointment) {
                       backgroundColor = "#2E2D2D";
                     } else if (slot.isUnavailable) {
                       backgroundColor = "rgba(46, 45, 45, 0.2)";
                     }

                     return (
                       <Box 
                         key={index} 
                         sx={{
                           display: "flex",
                           alignItems: "center",
                           borderBottom: "1px solid #585858",
                           background: backgroundColor,
                           borderRadius: borderRadius,
                           cursor: slot.isAvailable && !slot.isUnavailable ? "pointer" : slot.isUnavailable ? "not-allowed" : 
                           "default",
                           transition: "all 0.2s ease",
                           minHeight: "44px",
                           pr: "20px",
                           '&:hover': {
                              backgroundColor:
                                isCompleted ? "rgba(44, 103, 133, .9)" : 
                                selectedTimeSlot === slot ? "#DBEAFE" : 
                                slot.isAvailable && !slot.isUnavailable ? "rgba(89, 84, 74, 0.5)" :
                                isConfirmed ? "#43674eff" :
                                isPending ? "#b4996cff" : 
                                slot.isUnavailable ? "rgba(46, 45, 45, 0.2)" : 
                                appointmentForSlot ? "#2E2D2D" : 
                                '#FEFEFE',
                              color: '#FDF9F3',
                            },
                         }}
                         onClick={() => {
                           if (slot.isAvailable && !slot.isUnavailable) {
                             // Toggle selection: if clicking the same slot, deselect it
                             if (selectedTimeSlot && selectedTimeSlot.id === slot.id) {
                               setSelectedTimeSlot(null);
                             } else {
                               setSelectedTimeSlot(slot);
                             }
                           }
                         }}
                       >
                        <Box
                          sx={{
                            opacity:
                              slot.isUnavailable ? 0.3 : null
                          }}>
                          <Text
                            text={slot.display}
                            variant={
                              selectedTimeSlot === slot ? "historyDateTime" : appointmentForSlot ? "timeSlotReserved" :
                              "historyDateTime"}/>
                        </Box>
                          
                         <div style={{ 
                           flex: 1, 
                           fontSize: "14px",
                           color: slot.isUnavailable ? "#999" : "#666",
                           textAlign: "center"
                         }}>
                           {appointmentForSlot ? (
                             isUserAppointment ? (
                              <Text
                                text={appointmentForSlot.patientName || appointmentForSlot.patientDisplay || "Appointment"}
                                variant="timeSlotReserved"/>
                             ) : (
                                <Text
                                  text="Reserved"
                                  variant="timeSlotReserved"/>
                             )
                           ) : (
                             <span style={{ color: "#4CAF50", fontWeight: "bold" }}></span>
                           )}
                         </div>
                        
                         <Box 
                          sx={{ 
                           fontSize: "14px",
                           textAlign: "center",
                           opacity:
                              slot.isUnavailable ? 0.5 : null
                          }}
                         >
                           {isCompleted ? (
                             <Icon
                              src={require("../../assets/icons/complete.png")}
                              size="small"/>
                           ) : isConfirmed ? (
                            <Icon
                              src={require("../../assets/approve.png")}
                              size="small"/>
                           ) : isPending ? (
                             <Icon
                               src={require("../../assets/icons/clock_filled.png")}
                               size="small"/>
                           ) : slot.slotStatus === "reserved" ? (
                             <Icon
                                src={require("../../assets/icons/removed.png")}
                                size="small"/>
                           ) : slot.isUnavailable ? (
                             <Icon
                              src={require("../../assets/icons/cancel_light.png")}
                              size="unavailable"/>
                           ) : (null)}
                         </Box>
                       </Box>
                     );
                 })
                 )}
              </Box>
            </Box>

                  </Grid>

                  </Grid>

                      </AccordionDetails>

              </Accordion>
              </Stack>

            </Grid>

            {/* XS SM Size Button Split */}
            <Grid 
              size={{ 
                xs: 12,
              }}
              display={{
                xs: "flex",
                sm: "flex",
                md: "none",
                lg: "none",
                xl: "none",
              }} 
              item
              sx={{
                  paddingY: 1,
                  justifyContent: "center"
              }}
            >


                  <ButtonComp
                    variant="contained"
                    noElevate={true}
                    noRipple={true}
                    label={
                      isBookingLoading ? (
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                          <CircularProgress size={20} sx={{ color: "#FDF9F3" }} />
                          <span>Booking Appointment</span>
                        </Box>
                      ) : "Review Details"
                    }
                    color="light"
                    paddings="default"
                    background="default"
                    font="default"
                    weight="default"
                    transform="default"
                    radius="special"
                    selected={true}
                    keys={false}
                    hoverTextColor="default"
                    hoverBackground="default"
                    hoverBorder="none"
                    noRead={!selectedDateAppointment || selectedServices.length === 0 || !selectedTimeSlot || isBookingLoading}
                    type="default"
                    justify="default"
                    destination="none"
                    open={true}
                    buttonId="scheduleAppointment"
                    clickPass={() => setShowBookingSummary(true)}/>

            </Grid>

          {/* Content Split */}
          <Grid
            container
            rowSpacing={{
              xs: 0,
              sm: 0,
              md: 3,
              lg: 3,
              xl: 3,
            }}
            columnSpacing={3}
            sx={{
              padding: "0 20px",
              width: "100%",
              // backgroundColor: "mediumaquamarine",
              overflowY: "auto",
              justifyContent: "end",
              "& .MuiGrid-item": {
                display: "flex",
                justifyContent: "center",
                // backgroundColor: "blue",
              },
            }}>


            {/* Left Split */}
            <Grid 
              size={{ 
                xs: 6, 
                sm: 6, 
                md: 6, 
                lg: 6, 
                xl: 6 
              }} 
              item
              sx={{
              }}
            >


              {/* Selects & Calendar & Summary*/}
              <Grid
                container
                rowSpacing={2}
                columnSpacing={2}
                display={{
                  xs: "none",
                  sm: "none",
                  md: "flex",
                  lg: "flex",
                  xl: "flex",
                }} 
                sx={{
                  // mt: "40px",
                  width: "100%",
                  // backgroundColor: "mediumaquamarine",
                  justifyContent: "center",
                  "& .MuiGrid-item": {
                    display: "flex",
                    justifyContent: "center",
                    // backgroundColor: "blue",
                  },
                }}>

              {/* Dentist Select */}
            <Grid 
              size={{ 
                xs: 6, 
                sm: 6, 
                md: 6, 
                lg: 6, 
                xl: 6 
              }} 
              item
              sx={{
                // backgroundColor: "maroon" 
                // padding: "0 20px"
              }}
            >

              <Box textAlign="start" sx={{width: "100%", }}>
                <Stack direction="column">
                  {/* Text */}
                  <Typography variant="h3" sx={styleText}>
                    Select a Dentist
                  </Typography>
              
                          <FormControl
                            fullWidth
                                  sx={{
                                    minWidth: "100px",
                                    height: "53px"
                                  }}
                                >
                                  <Select
                                    displayEmpty
                                    maxWidth
                                    labelId="dentistSelect"
                                    id="dentistSelect"
                                    value={selectedDentist || ""}
                                    onChange={(e) => {
                        setSelectedDentist(e.target.value || null);
                        setSelectedTimeSlot(null);
                      }}
                                    sx={{
                                      height: "53px",
                                      // maxWidth: "100%",
                                      fontSize: "14px",
                                      "& .MuiSelect-select": {
                                        padding: "10px 15px",
                                        color: selectedDentist ? "#2C251E" : "rgba(44, 37, 30, 0.6)",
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
                                          maxHeight: "200px",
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
                                    <MenuItem value="" disabled>
      Select a Dentist
    </MenuItem>
                                    {dentists.map((dentist) => (
                                      <MenuItem key={dentist.id} value={dentist.name}>
                                        {dentist.name}
                                      </MenuItem>
                                    ))}
                                  </Select>
                                </FormControl>
              
              </Stack>
              </Box>

            </Grid>

            {/* Service Select */}
            <Grid 
              size={{ 
                xs: 6, 
                sm: 6, 
                md: 6, 
                lg: 6, 
                xl: 6 
              }} 
              item
              sx={{ 
                // backgroundColor: "aquamarine" 
                // padding: "0 20px"
              }}
            >

              <Box textAlign="start" sx={{width: "100%"}}>
                <Stack direction="column">
                  {/* Text */}
                  <Typography variant="h3" sx={styleText}>
                    Select Service(s)
                  </Typography>
<FormControl fullWidth>
  <Select
    multiple
    displayEmpty
    value={selectedServices}
    onChange={(e) => setSelectedServices(e.target.value)}
    input={<OutlinedInput />}
    renderValue={(selected) => {
      if (selected.length === 0) {
        return "Select Service(s)";
      }
      return `${selected.length} item${selected.length > 1 ? "s" : ""} selected`;
    }}
    sx={{
      height: "53px",
      fontSize: "14px",
      "& .MuiSelect-select": {
        padding: "10px 15px",
        display: "flex",
        flexWrap: "wrap",
        gap: "4px",
        color: selectedServices.length
          ? "#2C251E"
          : "rgba(44, 37, 30, 0.6)",
      },
      "& .MuiOutlinedInput-notchedOutline": {
        border: "2px solid rgba(197,165,114,0.4)",
        borderRadius: "8px",
      },
      "&:hover .MuiOutlinedInput-notchedOutline": {
        borderColor: "rgba(197,165,114,0.9)",
      },
      "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
        borderColor: "rgba(197,165,114,1)",
      },
      "& .MuiSvgIcon-root": {
        color: "#2C251E",
      },
    }}
    MenuProps={{
      PaperProps: {
        sx: {
          maxHeight: "300px",
          backgroundColor: "#FEFEFE",
          color: "#2C251E",
          borderRadius: "10px",
          marginTop: "10px",
          border: "1.5px solid rgba(197,165,114,0.6)",

          "& .MuiMenuItem-root": {
            fontSize: "14px",
            borderRadius: "6px",
            "&:hover": {
              backgroundColor: "rgba(197,165,114,0.2)",
            },
          },

          "& .MuiMenuItem-root.Mui-selected, & .MuiMenuItem-root.Mui-selected:hover": {
            backgroundColor: "rgba(44,37,30,0.9) !important",
            color: "#FEFEFE !important",
            borderRadius: "0px !important",
            "& .MuiListItemText-primary": {
              color: "#FEFEFE !important",
            },
            "& .MuiTypography-root": {
              color: "#FEFEFE !important",
            },
            "& .MuiSvgIcon-root": {
              color: "#FEFEFE !important",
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
    <MenuItem disabled>Select Service(s)</MenuItem>

{servicesList
  .slice() // make a shallow copy
  .sort((a, b) => a.name.localeCompare(b.name)) // 🟢 sort alphabetically by name
  .map((service) => {
    const isSelected = selectedServices.includes(service.name);

    return (
      <MenuItem key={service.name} value={service.name}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            width: "100%",
            alignItems: "center",
          }}
        >
          <ListItemText
            primary={service.name}
            primaryTypographyProps={{
              fontSize: 14,
              sx: { color: isSelected ? "#FEFEFE" : "#2C251E" },
            }}
          />
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Typography
              variant="body2"
              sx={{
                color: isSelected ? "#FEFEFE" : "#59544A",
                fontWeight: 500,
                fontSize: "13px",
                opacity: isSelected ? 0.8 : 1,
              }}
            >
              {service.price}
            </Typography>
            {isSelected && (
              <CheckIcon
                fontSize="small"
                sx={{
                  color: "#FEFEFE",
                  ml: 0.5,
                  opacity: 0.6,
                }}
              />
            )}
          </Box>
        </Box>
      </MenuItem>
    );
  })}
  </Select>
</FormControl>
              
              </Stack>
              </Box>


            </Grid>

              <Box>
                  <LocalizationProvider dateAdapter={AdapterDayjs}>
                      <StaticDatePicker
                        value={selectedDateAppointment}
                        onChange={setSelectedDateAppointment}
                        minDate={dayjs()}
                        maxDate={null}
                        allowPartialRange={false}
                        tileDisabled={tileDisabled}
                        tileContent={({ date, view }) => renderCalendarTile(date, view)}
                        loading={isLoading}
                        showDaysOutsideCurrentMonth={true}
                        onMonthChange={handleMonthChange}
                        renderLoading={() => <DayCalendarSkeleton />}
                        slots={{
                          day: ServerDay,
                        }}
                        slotProps={{
                          layout: {
                            sx: {
                              borderRadius: 2,
                              boxShadow: "0px 0.5px 10px .6px rgba(46, 45, 45, .6)",
                              // margin: "20px",
                              p: 2,
                            },
                          },
                          toolbar: {
                            sx: {
                              display: "none",
                            },
                          },
                          actionBar: {
                            actions: [] 
                          },
                          day: {
                            highlightedDays,
                            sx: {
                              '&.Mui-disabled': {
                                backgroundColor: 'rgba(46, 45, 45, .1)', 
                                opacity: 1, 
                                color: 'white', 
                              },
                            },
                          },
                        }}
                      />
                    </LocalizationProvider>
              </Box> 


              {/* Dentist Select */}
            <Grid 
              size={{ 
                xs: 12, 
                sm: 12, 
                md: 12, 
                lg: 12, 
                xl: 12 
              }} 
              item
              sx={{
                justifyItems: "center",
              }}
            >

                  <ButtonComp
                    variant="contained"
                    noElevate={true}
                    noRipple={true}
                    label={
                      isBookingLoading ? (
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                          <CircularProgress size={20} sx={{ color: "#FDF9F3" }} />
                          <span>Booking Appointment</span>
                        </Box>
                      ) : "Review Details"
                    }
                    color="light"
                    paddings="default"
                    background="default"
                    font="default"
                    weight="default"
                    transform="default"
                    radius="special"
                    selected={true}
                    keys={false}
                    hoverTextColor="default"
                    hoverBackground="default"
                    hoverBorder="none"
                    noRead={!selectedDateAppointment || selectedServices.length === 0 || !selectedTimeSlot || isBookingLoading}
                    type="default"
                    justify="default"
                    destination="none"
                    open={true}
                    buttonId="scheduleAppointment"
                    clickPass={() => setShowBookingSummary(true)}/>
                    
            </Grid>


          </Grid>

        </Grid>

            {/* Right Split */}
            <Grid 
              size={{ 
                xs: 6, 
                sm: 6, 
                md: 6, 
                lg: 6, 
                xl: 6 
              }}
              display={{
                xs: "none",
                sm: "none",
                md: "block",
                lg: "block",
                xl: "block",
              }} 
              item
              sx={{
                height: "600px"
              }}
            >
                {/* Legends & Time Slot*/}
          <Grid
            container
            // rowSpacing={2}
            // columnSpacing={2}
            sx={{
              width: "100%",
              // backgroundColor: "blue",
              justifyContent: "end",
              "& .MuiGrid-item": {
                display: "flex",
                justifyContent: "center",
                // backgroundColor: "blue",
              },
            }}>

            {/* Time Slot */}
            <Grid 
              size={{ 
                xs: 12, 
                sm: 12, 
                md: 12, 
                lg: 12, 
                xl: 12 
              }} 
              item
              sx={{
                // backgroundColor: "mediumaquamarine",
              // height: "calc(100% - 50px)",
              }}
            >
              <Box 
                sx={{
                  background: "white",
                  borderRadius: "12px",
                  boxShadow: "0 0.5px 10px rgba(46, 45, 45, 0.6)",
                  overflow: "hidden",
                  height: "550px",
                }}
              >
              
                <Box
                  sx={{
                    background: "#C5A572",
                    color: "white",
                    padding: "20px",
                    justifyContent: "center",
                    textAlign: "center",
                    borderBottom: "2px solid rgba(46, 45, 45, .8)",
                    fontSize: "16px",
                    fontWeight: "600",
                    letterSpacing: 0.4
                  }}
                >
                  {(() => {
                    const dateStr = selectedDateAppointment.toDate().toLocaleDateString('en-US', { 
                      month: 'long', 
                      day: 'numeric', 
                      year: 'numeric' 
                    });
                    const dayStr = selectedDateAppointment.toDate().toLocaleDateString('en-US', { weekday: 'long' });
                    const dentistName = selectedDentist && selectedDentist !== "" ? selectedDentist : "Doctor";
                    return `Date: ${dateStr} (${dayStr}) | Dentist: ${dentistName}`;
                  })()}
                </Box>
              
              <Box 
                sx={{ 
                  // padding: "20px", 
                  maxHeight: "88%", 
                  overflowY: !selectedDentist || selectedDentist === "" ? "none" : "auto" 
                }}
              >

                {/* Time Slots */}
                 {!selectedDentist || selectedDentist === "" ? (
                    timeSlots.map((slot, index) => {
                     return (
                       <Box 
                         key={index} 
                         sx={{
                           display: "flex",
                           alignItems: "center",
                           borderBottom: "1px solid #585858",
                           background: "white",
                           opacity: "0.3",
                           cursor: "default",
                           transition: "all 0.2s ease",
                           minHeight: "44px",
                         }}
                       >
                        <Text
                          text={slot.display}
                          variant="historyDateTime"/>
                       </Box>
                     );
                 })
                 ) : (
                   timeSlots.map((slot, index) => {
                     // Use appointment information from the slot object
                     const appointmentForSlot = slot.appointment;

                     // Determine if this is the current user's appointment
                     const isUserAppointment = appointmentForSlot && currentUser && 
                       (appointmentForSlot.uid === currentUser.uid || appointmentForSlot.patientId === currentUser.uid);

                     // Determine appointment status for styling
                     const appointmentStatus = appointmentForSlot ? appointmentForSlot.status : null;
                     const isPending = isUserAppointment && appointmentStatus === "Pending";
                     const isConfirmed = isUserAppointment && appointmentStatus === "Confirmed";
                     const isCompleted = isUserAppointment && appointmentStatus === "Completed";

                     // Determine background and border colors
                     let backgroundColor = "#FEFEFE";
                     let borderRadius = "0px";

                     if (selectedTimeSlot && selectedTimeSlot.id === slot.id) {
                       backgroundColor = "#DBEAFE";
                     } else if (isCompleted) {
                       backgroundColor = "rgba(44, 103, 133, .9)";
                     } else if (isPending) {
                       backgroundColor = "#b4996cff"
                     } else if (isConfirmed) {
                       backgroundColor = "#43674eff";
                     } else if (appointmentForSlot && !isUserAppointment) {
                       backgroundColor = "#2E2D2D";
                     } else if (slot.isUnavailable) {
                       backgroundColor = "rgba(46, 45, 45, 0.2)";
                     }

                     return (
                       <Box 
                         key={index} 
                         sx={{
                           display: "flex",
                           alignItems: "center",
                           borderBottom: "1px solid #585858",
                           background: backgroundColor,
                           borderRadius: borderRadius,
                           cursor: slot.isAvailable && !slot.isUnavailable ? "pointer" : slot.isUnavailable ? "not-allowed" : 
                           "default",
                           transition: "all 0.2s ease",
                           minHeight: "44px",
                           pr: "20px",
                           '&:hover': {
                              backgroundColor:
                                isCompleted ? "rgba(44, 103, 133, .9)" : 
                                selectedTimeSlot === slot ? "#DBEAFE" : 
                                slot.isAvailable && !slot.isUnavailable ? "rgba(89, 84, 74, 0.5)" :
                                isConfirmed ? "#43674eff" :
                                isPending ? "#b4996cff" : 
                                slot.isUnavailable ? "rgba(46, 45, 45, 0.2)" : 
                                appointmentForSlot ? "#2E2D2D" : 
                                '#FEFEFE',
                              color: '#FDF9F3',
                            },
                         }}
                         onClick={() => {
                           if (slot.isAvailable && !slot.isUnavailable) {
                             // Toggle selection: if clicking the same slot, deselect it
                             if (selectedTimeSlot && selectedTimeSlot.id === slot.id) {
                               setSelectedTimeSlot(null);
                             } else {
                               setSelectedTimeSlot(slot);
                             }
                           }
                         }}
                       >
                        <Box
                          sx={{
                            opacity:
                              slot.isUnavailable ? 0.3 : null
                          }}>
                          <Text
                            text={slot.display}
                            variant={
                              selectedTimeSlot === slot ? "historyDateTime" : appointmentForSlot ? "timeSlotReserved" :
                              "historyDateTime"}/>
                        </Box>
                          
                         <div style={{ 
                           flex: 1, 
                           fontSize: "14px",
                           color: slot.isUnavailable ? "#999" : "#666",
                           textAlign: "center"
                         }}>
                           {appointmentForSlot ? (
                             isUserAppointment ? (
                              <Text
                                text={appointmentForSlot.patientName || appointmentForSlot.patientDisplay || "Appointment"}
                                variant="timeSlotReserved"/>
                             ) : (
                                <Text
                                  text="Reserved"
                                  variant="timeSlotReserved"/>
                             )
                           ) : (
                             <span style={{ color: "#4CAF50", fontWeight: "bold" }}></span>
                           )}
                         </div>
                        
                         <Box 
                          sx={{ 
                           fontSize: "14px",
                           textAlign: "center",
                           opacity:
                              slot.isUnavailable ? 0.5 : null
                          }}
                         >
                           {isCompleted ? (
                             <Icon
                              src={require("../../assets/icons/complete.png")}
                              size="small"/>
                           ) : isConfirmed ? (
                            <Icon
                              src={require("../../assets/approve.png")}
                              size="small"/>
                           ) : isPending ? (
                             <Icon
                               src={require("../../assets/icons/clock_filled.png")}
                               size="small"/>
                           ) : slot.slotStatus === "reserved" ? (
                             <Icon
                                src={require("../../assets/icons/removed.png")}
                                size="small"/>
                           ) : slot.isUnavailable ? (
                             <Icon
                              src={require("../../assets/icons/cancel_light.png")}
                              size="unavailable"/>
                           ) : (null)}
                         </Box>
                       </Box>
                     );
                 })
                 )}
              </Box>
            </Box>

                  </Grid>


                  </Grid>
          </Grid>
            </Grid>

          

</Grid>

      
        
      
                </Box>

            </Grid>

                  </Grid>


              </Box>

            </Grid>

          </Grid>


      </Box>
      </Box>

      <Tooltip
        title={!showTooltip ? "Review Details" : null}
        placement="left"
        arrow
      >

      <Tooltip
        title={tooltipContent}
        placement="top-end"
        arrow
        open={showTooltip}
        onClose={handleTooltipClose}
        disableFocusListener
        disableHoverListener
        disableTouchListener
      >
      <Button 
        onClick={toggleDrawer(true)}
        sx={{
            position: 'fixed',
            right: 0,
            top: "50%",
            bottom: "auto",
            transform: "translate(0, -50%)",
            backgroundColor: "#2E2D2D",
            boxShadow: "0 0 8px rgba(0, 0, 0, 0.6)",
            borderTopLeftRadius: "50%",
            borderBottomLeftRadius: "50%",
            ":hover": {
              backgroundColor: "rgba(46, 45, 45, 0.9)",
            }
        }}
      >
        <Icon
          src={require("../../assets/icons/details.png")}
          size="large"/>
      </Button>
      </Tooltip>
      </Tooltip>

<Drawer
  anchor="right"
  open={open}
  onClose={toggleDrawer(false)}
  ModalProps={{
    BackdropProps: { sx: { backgroundColor: 'transparent' } },
  }}
  PaperProps={{
    sx: {
      height: 300,
      width: 350,
      top: 'auto',
      bottom: 0,
      borderTopLeftRadius: 12,
      borderTopRightRadius: 12,
      position: 'fixed',
      right: 0,
      boxShadow: '0px 0px 15px rgba(0,0,0,0.3)',
      display: 'flex',              // NEW: make the paper a column flex-box
      flexDirection: 'column',
      overflow: 'hidden',           // NEW: contain inner scrolling to content only
    },
  }}
>
  {/* container for header + content */}
  <Box sx={{ background: 'white', height: '100%', display: 'flex', flexDirection: 'column' }}>
    
    {/* Sticky header */}
    <Box
      sx={{
        color: 'white',
        p: '15px 20px',
        backgroundColor: '#C5A572',
        borderBottom: '1px solid #e9ecef',
        fontSize: '15px',
        fontWeight: 600,
        position: 'sticky',   // NEW
        top: 0,               // NEW
        zIndex: 1,            // NEW: keep above scrolling content
      }}
    >
      <Typography
        sx={{
          fontWeight: 'bold',
          fontSize: '16px',
          color: '#FDF9F3',
          letterSpacing: 0.5,
        }}
      >
        Review Appointment Details
      </Typography>
    </Box>

    {/* Scrollable content */}
    <Box sx={{ flex: 1, overflowY: 'auto', p: 2 }}>
      <Stack direction="column" spacing={2}>
        {/* -- Date row -- */}
        <Stack
          padding="5px 10px"
          border="1px solid rgba(46, 45, 45, .2)"
          borderRadius="8px"
          direction="row"
          justifyContent="space-between"
        >
          <Typography
            gutterBottom
            variant="h3"
            component="div"
            sx={{ fontWeight: 600, padding: '10px 0', fontSize: '14px', marginBottom: 0 }}
          >
            Date
          </Typography>
          <Typography
            gutterBottom
            variant="h3"
            component="div"
            sx={{ fontWeight: 500, padding: '10px 0', fontSize: '14px', marginBottom: 0 }}
          >
            {selectedDateAppointment
              ? selectedDateAppointment.format('ddd, MMM D, YYYY')
              : 'No date selected'}
          </Typography>
        </Stack>

        {/* -- Dentist row -- */}
        <Stack
          padding="5px 10px"
          border="1px solid rgba(46, 45, 45, .2)"
          borderRadius="8px"
          direction="row"
          justifyContent="space-between"
        >
          <Typography
            gutterBottom
            variant="h3"
            component="div"
            sx={{ fontWeight: 600, padding: '10px 0', fontSize: '14px', marginBottom: 0 }}
          >
            Dentist
          </Typography>
          <Typography
            gutterBottom
            variant="h3"
            component="div"
            sx={{
              fontWeight: selectedDentist ? 'normal' : 'bold',
              padding: '10px 0',
              fontSize: '14px',
              color: selectedDentist && selectedDentist !== '' ? '#2C251E' : '#9F4223',
              marginBottom: 0,
            }}
          >
            {selectedDentist && selectedDentist !== '' ? selectedDentist : 'Select a dentist'}
          </Typography>
        </Stack>

        {/* -- Time row -- */}
        <Stack
          padding="5px 10px"
          border="1px solid rgba(46, 45, 45, .2)"
          borderRadius="8px"
          direction="row"
          justifyContent="space-between"
        >
          <Typography
            gutterBottom
            variant="h3"
            component="div"
            sx={{ fontWeight: 600, padding: '10px 0', fontSize: '14px', marginBottom: 0 }}
          >
            Time
          </Typography>
          <Typography
            gutterBottom
            variant="h3"
            component="div"
            sx={{
              fontWeight: selectedTimeSlot ? 'normal' : 'bold',
              padding: '10px 0',
              fontSize: '14px',
              marginBottom: 0,
              color: selectedTimeSlot ? '#2C251E' : '#9F4223',
            }}
          >
            {selectedTimeSlot ? selectedTimeSlot.display : 'Select time slot'}
          </Typography>
        </Stack>

        {/* -- Services row -- */}
        <Stack
          padding="5px 10px"
          border="1px solid rgba(46, 45, 45, .2)"
          borderRadius="8px"
          direction={selectedServices.length > 0 ? 'column' : 'row'}
          justifyContent="space-between"
        >
          <Typography
            gutterBottom
            variant="h3"
            component="div"
            sx={{ fontWeight: 600, padding: '10px 0', fontSize: '14px', marginBottom: 0 }}
          >
            Services
          </Typography>

          <Box
            display="flex"
            flexWrap="wrap"
            gap="8px"
            sx={{
              maxWidth: '100%',
              maxHeight: 150,
              overflowY: 'auto',
            }}
          >
            {selectedServices.length > 0 ? (
              selectedServices.map((service) => (
                <span
                  key={service}
                  style={{
                    padding: '6px 10px',
                    backgroundColor: '#F4F1EC',
                    borderRadius: '8px',
                    fontSize: '14px',
                    border: '1px solid rgba(197,165,114,0.4)',
                    color: '#2C251E',
                    display: 'inline-flex',
                    alignItems: 'center',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {service}
                </span>
              ))
            ) : (
              <Typography
                gutterBottom
                variant="h3"
                component="div"
                sx={{
                  fontWeight: 'bold',
                  padding: '10px 0',
                  fontSize: '14px',
                  marginBottom: 0,
                  color: '#9F4223',
                }}
              >
                Select a Service(s)
              </Typography>
            )}
          </Box>
        </Stack>
      </Stack>
    </Box>
  </Box>
</Drawer>


                {bookingStatus && (
                  <AlertShortMessage
                    type={bookingStatus.includes("success") ? "success" : "error"}
                    label={bookingStatus}
                    src={bookingStatus.includes("success") ? require("../../assets/check_dark.png") : require("../../assets/caution.png")}
                    />
                )}

      {/* Insurance Confirmation Dialog */}
      <Dialog
        open={showInsuranceModal}
        onClose={(event, reason) => {
          // Only allow closing with escape key or close button
          if (reason === 'escapeKeyDown') {
            setShowInsuranceModal(false);
            setInsuranceAgreement(false);
            setInsuranceChoice(null);
          }
        }}
        maxWidth="sm"
        fullWidth
        sx={{
          '& .MuiDialog-paper': {
            borderRadius: '16px',
            padding: '0',
            backgroundColor: '#FEFEFE',
          },
        }}
      >
        <DialogTitle
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '24px 32px 16px 32px',
            borderBottom: '1px solid #e0e0e0',
          }}
        >
          <Typography
            variant="h4"
            sx={{
              fontWeight: '600',
              fontSize: '24px',
              color: '#2C251E',
              textAlign: 'center',
              flex: 1,
            }}
          >
            Do you have insurance?
          </Typography>
          <IconButton
            onClick={() => {
              setShowInsuranceModal(false);
              setInsuranceAgreement(false);
              setInsuranceChoice(null);
            }}
            sx={{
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
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ padding: '0 32px 10px 32px' }}>
          {/* Insurance Choice Buttons */}
          <Box sx={{ display: 'flex', justifyContent: 'center', gap: '20px', marginTop: '20px', marginBottom: '20px' }}>
            <Button
              onClick={() => handleInsuranceChoice(true)}
              disabled={isYesButtonLoading || isNoButtonLoading}
              sx={{
                background: insuranceChoice === true ? '#4CAF50' : '#e8f5e8',
                color: insuranceChoice === true ? 'white' : '#4CAF50',
                border: '2px solid #4CAF50',
                padding: '12px 32px',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: '600',
                minWidth: '120px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                textTransform: 'none',
                '&:hover': {
                  background: insuranceChoice === true ? '#45a049' : '#d4edda',
                },
                '&:disabled': {
                  background: '#e9ecef',
                  color: '#6c757d',
                  border: '2px solid #e9ecef',
                },
              }}
            >
              {isYesButtonLoading ? (
                <>
                  <CircularProgress size={16} sx={{ color: insuranceChoice === true ? 'white' : '#4CAF50' }} />
                  <span>Yes</span>
                </>
              ) : (
                'Yes'
              )}
            </Button>
            
            <Button
              onClick={() => handleInsuranceChoice(false)}
              disabled={isYesButtonLoading || isNoButtonLoading}
              sx={{
                background: insuranceChoice === false ? '#F44336' : '#ffebee',
                color: insuranceChoice === false ? 'white' : '#F44336',
                border: '2px solid #F44336',
                padding: '12px 32px',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: '600',
                minWidth: '120px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                textTransform: 'none',
                '&:hover': {
                  background: insuranceChoice === false ? '#d32f2f' : '#ffcdd2',
                },
                '&:disabled': {
                  background: '#e9ecef',
                  color: '#6c757d',
                  border: '2px solid #e9ecef',
                },
              }}
            >
              {isNoButtonLoading ? (
                <>
                  <CircularProgress size={16} sx={{ color: insuranceChoice === false ? 'white' : '#F44336' }} />
                  <span>No</span>
                </>
              ) : (
                'No'
              )}
            </Button>
          </Box>

          {/* Conditional Content */}
          {insuranceChoice === true && (
            <>
              {/* Important Information Box */}
              <Box
                sx={{
                  marginBottom: '20px',
                  maxHeight: '300px',
                  overflowY: 'auto',
                  background: '#fffbe6',
                  border: '2px solid #c7a76c',
                  borderRadius: '12px',
                  padding: '20px',
                  fontSize: '15px',
                  color: '#23201A',
                }}
              >
                <Typography
                  sx={{
                    fontWeight: 'bold',
                    color: '#d32f2f',
                    fontSize: '16px',
                    marginBottom: '16px',
                    textAlign: 'center',
                    borderBottom: '2px solid #c7a76c',
                    paddingBottom: '8px',
                  }}
                >
                  ⚠️ IMPORTANT: PLEASE READ CAREFULLY ⚠️
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: '12px', lineHeight: '1.5' }}>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                    <Typography sx={{ color: '#4CAF50', fontSize: '18px' }}>✓</Typography>
                    <Typography>We will first verify your dental coverage with your provider before we can schedule an appointment.</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                    <Typography sx={{ color: '#4CAF50', fontSize: '18px' }}>✓</Typography>
                    <Typography>Please note that the verification process from your HMO provider <strong>MAY TAKE A WHILE</strong> as we need to coordinate with the insurance hotline.</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                    <Typography sx={{ color: '#4CAF50', fontSize: '18px' }}>✓</Typography>
                    <Typography>If you have time constraints on the day of your appointment, and/or if you are in a hurry to get your verification, we kindly recommend rescheduling to avoid any inconvenience.</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                    <Typography sx={{ color: '#4CAF50', fontSize: '18px' }}>✓</Typography>
                    <Typography>Always bring your HMO PHYSICAL/DIGITAL CARD and VALID ID on the day of appointment.</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                    <Typography sx={{ color: '#4CAF50', fontSize: '18px' }}>✓</Typography>
                    <Typography>Please be advised that extra fees may apply if the procedure is not covered by your health card.</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                    <Typography sx={{ color: '#4CAF50', fontSize: '18px' }}>✓</Typography>
                    <Typography>ICP Fee (incl. isolation gown): <strong>200 pesos per patient</strong></Typography>
                  </Box>
                </Box>
              </Box>

              {/* Agreement Checkbox */}
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
            
                  padding: '16px',
                  background: '#f0f0f0',
                  borderRadius: '8px',
                  border: '1px solid #ddd',
                }}
              >
                <input
                  type="checkbox"
                  id="insuranceAgreement"
                  checked={insuranceAgreement}
                  onChange={(e) => setInsuranceAgreement(e.target.checked)}
                  style={{
                    width: '20px',
                    height: '20px',
                    cursor: 'pointer',
                  }}
                />
                <label
                  htmlFor="insuranceAgreement"
                  style={{
                    cursor: 'pointer',
                    fontSize: '15px',
                    color: '#333',
                    fontWeight: '500',
                  }}
                >
                  I have read and understood the insurance verification process and agree to proceed
                </label>
              </Box>
            </>
          )}

          {insuranceChoice === false && (
            <Box
              sx={{
                padding: '20px',
                background: '#f5f5f5',
                border: '1px solid #ddd',
                borderRadius: '8px',
                textAlign: 'center',
                color: '#666',
                fontSize: '15px',
              }}
            >
              Please ignore this if you don't have insurance. You can proceed with your appointment booking.
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ padding: '10px 32px 20px 32px', justifyContent: 'center' }}>
          {insuranceChoice === null ? null : (
            <Button
              onClick={() => confirmInsuranceAndSubmit(insuranceChoice)}
              disabled={(insuranceChoice === true && !insuranceAgreement) || isProceedButtonLoading}
              sx={{
                background: ((insuranceChoice === true && !insuranceAgreement) || isProceedButtonLoading) ? '#ccc' : '#C5A572',
                color: 'white',
                border: 'none',
                padding: '14px 32px',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: '600',
                minWidth: '200px',
                textTransform: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                '&:hover': {
                  backgroundColor: ((insuranceChoice === true && !insuranceAgreement) || isProceedButtonLoading) ? '#ccc' : '#B8955A',
                },
                '&:disabled': {
                  backgroundColor: '#ccc',
                  color: '#999',
                },
              }}
            >
              {isProceedButtonLoading ? (
                <>
                  <CircularProgress size={16} sx={{ color: 'white' }} />
                  <span>{insuranceChoice === true ? 'Proceeding...' : 'Proceeding...'}</span>
                </>
              ) : (
                insuranceChoice === true ? 'Proceed with Insurance' : 'Proceed without Insurance'
              )}
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Terms and Conditions Dialog */}
      <Dialog
        open={showTermsModal}
        onClose={(event, reason) => {
          // Only allow closing with escape key or close button
          if (reason === 'escapeKeyDown') {
            setShowTermsModal(false);
            setTermsAgreement(false);
          }
        }}
        maxWidth="md"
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
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '24px 32px 16px 32px',
            borderBottom: '1px solid #e0e0e0',
          }}
        >
          <Box sx={{ flex: 1, textAlign: 'center' }}>
            <Typography
              variant="h4"
              sx={{
                fontWeight: '600',
                fontSize: '28px',
                color: '#2C251E',
                marginBottom: '8px',
              }}
            >
              Terms and Conditions
            </Typography>
            <Typography
              sx={{
                fontSize: '16px',
                color: '#666',
                fontStyle: 'italic',
              }}
            >
              By booking an appointment with VSDIAMOND Dental Clinic, you agree to the following:
            </Typography>
          </Box>
          <IconButton
            onClick={() => {
              setShowTermsModal(false);
              setTermsAgreement(false);
            }}
            sx={{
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
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ padding: '20px 32px 20px 32px' }}>
          {/* Terms Content */}
          <Box
            sx={{
              marginTop: '20px',
              marginBottom: '20px',
              maxHeight: '300px',
              overflowY: 'auto',
              background: '#fff',
              border: '2px solid #e0d6c3',
              borderRadius: '12px',
              padding: '24px',
              fontSize: '15px',
              color: '#333',
              lineHeight: '1.6',
            }}
          >
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <Box
                  sx={{
                    background: '#bfa15a',
                    color: 'white',
                    borderRadius: '50%',
                    width: '24px',
                    height: '24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    flexShrink: 0,
                  }}
                >
                  1
                </Box>
                <Typography>
                  <strong>Appointments & Cancellations</strong> – Please cancel or reschedule at least 24 hours before your appointment.
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <Box
                  sx={{
                    background: '#bfa15a',
                    color: 'white',
                    borderRadius: '50%',
                    width: '24px',
                    height: '24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    flexShrink: 0,
                  }}
                >
                  2
                </Box>
                <Typography>
                  <strong>Appointment Delays</strong> – You agree to wait or reschedule if the previous patient's appointment takes longer than expected due to unexpected delays or procedures requiring more time.
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <Box
                  sx={{
                    background: '#bfa15a',
                    color: 'white',
                    borderRadius: '50%',
                    width: '24px',
                    height: '24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    flexShrink: 0,
                  }}
                >
                  3
                </Box>
                <Typography>
                  <strong>Treatment Consent</strong> – You consent to the proposed dental procedures and authorize our dental team to make necessary adjustments during treatment in your best interest.
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <Box
                  sx={{
                    background: '#bfa15a',
                    color: 'white',
                    borderRadius: '50%',
                    width: '24px',
                    height: '24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    flexShrink: 0,
                  }}
                >
                  4
                </Box>
                <Typography>
                  <strong>Payments</strong> – All fees are due at the time of service. You are responsible for any charges not covered by insurance.
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <Box
                  sx={{
                    background: '#bfa15a',
                    color: 'white',
                    borderRadius: '50%',
                    width: '24px',
                    height: '24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    flexShrink: 0,
                  }}
                >
                  5
                </Box>
                <Typography>
                  <strong>Post-Treatment Care</strong> – Follow all aftercare instructions provided. The clinic is not liable for complications resulting from failure to follow them.
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <Box
                  sx={{
                    background: '#bfa15a',
                    color: 'white',
                    borderRadius: '50%',
                    width: '24px',
                    height: '24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    flexShrink: 0,
                  }}
                >
                  6
                </Box>
                <Typography>
                  <strong>Limitation of Liability</strong> – The clinic is not responsible for issues arising from undisclosed medical conditions, failure to follow instructions, or factors beyond our control.
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <Box
                  sx={{
                    background: '#bfa15a',
                    color: 'white',
                    borderRadius: '50%',
                    width: '24px',
                    height: '24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    flexShrink: 0,
                  }}
                >
                  7
                </Box>
                <Typography>
                  <strong>Privacy</strong> – Your personal and medical information will be handled in accordance with our Privacy Policy.
                </Typography>
              </Box>
            </Box>
          </Box>

          {/* Agreement Checkbox */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '20px',
              background: '#f0f0f0',
              borderRadius: '8px',
              border: '1px solid #ddd',
            }}
          >
            <input
              type="checkbox"
              id="termsAgreement"
              checked={termsAgreement}
              onChange={(e) => setTermsAgreement(e.target.checked)}
              style={{
                width: '20px',
                height: '20px',
                cursor: 'pointer',
              }}
            />
            <label
              htmlFor="termsAgreement"
              style={{
                cursor: 'pointer',
                fontSize: '15px',
                color: '#333',
                fontWeight: '500',
              }}
            >
              I have read, understood, and agree to the Terms and Conditions above
            </label>
          </Box>
        </DialogContent>

        <DialogActions sx={{ padding: '0 32px 20px 32px', justifyContent: 'center' }}>
          <Button
            onClick={handleTermsAgreement}
            disabled={!termsAgreement || isTermsAgreeLoading}
            sx={{
              background: (!termsAgreement || isTermsAgreeLoading) ? '#ccc' : '#C5A572',
              color: 'white',
              border: 'none',
              padding: '14px 32px',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: '600',
              minWidth: '200px',
              textTransform: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              '&:hover': {
                backgroundColor: (!termsAgreement || isTermsAgreeLoading) ? '#ccc' : '#B8955A',
              },
              '&:disabled': {
                backgroundColor: '#ccc',
                color: '#999',
              },
            }}
          >
            {isTermsAgreeLoading ? (
              <>
                <div style={{
                  width: '16px',
                  height: '16px',
                  border: '2px solid #ffffff',
                  borderTop: '2px solid transparent',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite'
                }}></div>
                <span>Processing...</span>
              </>
            ) : (
              !termsAgreement ? 'Click "Agree"' : 'I Agree & Continue'
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Insurance Form Dialog */}
      <Dialog
        open={showInsuranceForm}
        onClose={(event, reason) => {
          // Only allow closing with escape key or close button
          if (reason === 'escapeKeyDown') {
            setShowInsuranceForm(false);
          }
        }}
        maxWidth="md"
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
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '24px 32px 16px 32px',
            borderBottom: '1px solid #e0e0e0',
          }}
        >
          <Box sx={{ flex: 1, textAlign: 'center' }}>
            <Typography
              variant="h4"
              sx={{
                fontWeight: '600',
                fontSize: '28px',
                color: '#2C251E',
                marginBottom: '8px',
              }}
            >
              Insurance Information
            </Typography>
            <Typography
              sx={{
                fontSize: '16px',
                color: '#666',
                fontStyle: 'italic',
              }}
            >
              Please provide your insurance details to help us verify coverage
            </Typography>
          </Box>
          <IconButton
            onClick={() => setShowInsuranceForm(false)}
            sx={{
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
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ padding: '32px' }}>
          <PatientInsuranceForm
            onSubmit={handleInsuranceFormSubmit}
            onClose={() => {
              setShowInsuranceForm(false);
              setShowInsuranceModal(true);
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Appointment Details Modal */}
      <Modal
        isOpen={showBookingSummary}
        onRequestClose={() => setShowBookingSummary(false)}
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
            onClick={() => setShowBookingSummary(false)}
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

              <Box 
                sx={{
                  color: "white",
                  padding: "16px 0",
                  borderBottom: "1px solid #e9ecef",
                  fontSize: "15px",
                  fontWeight: "600",
                  textAlign: "center"
                }}
              >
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
                Review Appointment Details
              </Typography>
              </Box>
              
              <Box sx={{ padding: "24px" }}>
                {/* Summary Items */}
                <Box style={{ marginBottom: "24px", fontSize: "14px", lineHeight: "1.6" }}>
                  <Box style={{ marginBottom: "12px" }}>

                <Stack
                  direction="column"
                  spacing={2}>

                  <Stack
                    padding="5px 10px"
                    border="1px solid rgba(46, 45, 45, .2)"
                    borderRadius="8px"
                    direction="row"
                    justifyContent="space-between">
                  <Typography
                    gutterBottom
                    variant="h3"
                    component="div"
                    sx={{
                      fontWeight: "600",
                      padding: "15px 0",
                      fontSize: "17px",
                      // backgroundColor: "aqua",
                      marginBottom: "0px",
                    }}
                  >
                    Date
                  </Typography>
                  <Typography
                    gutterBottom
                    variant="h3"
                    component="div"
                    sx={{
                      fontWeight: "500",
                      padding: "15px 0",
                      fontSize: "17px",
                      // backgroundColor: "aqua",
                      marginBottom: "0px",
                    }}
                  >
                    {selectedDateAppointment 
                          ? selectedDateAppointment.format("ddd, MMM D, YYYY") 
                          : "No date selected"}
                  </Typography>
                  </Stack>

                  <Stack
                    padding="5px 10px"
                    border="1px solid rgba(46, 45, 45, .2)"
                    borderRadius="8px"
                    direction="row"
                    justifyContent="space-between">
                  <Typography
                    gutterBottom
                    variant="h3"
                    component="div"
                    sx={{
                      fontWeight: "600",
                      padding: "15px 0",
                      fontSize: "17px",
                      // backgroundColor: "aqua",
                      marginBottom: "0px",
                    }}
                  >
                    Dentist
                  </Typography>
                  <Typography
                    gutterBottom
                    variant="h3"
                    component="div"
                    sx={{
                      fontWeight: "500",
                      padding: "15px 0",
                      fontSize: "17px",
                      // backgroundColor: "aqua",
                      marginBottom: "0px",
                    }}
                  >
                    {selectedDentist && selectedDentist !== "" ? selectedDentist : "Select a dentist"}
                  </Typography>
                  </Stack>

                  <Stack
                    padding="5px 10px"
                    border="1px solid rgba(46, 45, 45, .2)"
                    borderRadius="8px"
                    direction="row"
                    justifyContent="space-between">
                  <Typography
                    gutterBottom
                    variant="h3"
                    component="div"
                    sx={{
                      fontWeight: "600",
                      padding: "15px 0",
                      fontSize: "17px",
                      // backgroundColor: "aqua",
                      marginBottom: "0px",
                    }}
                  >
                    Time
                  </Typography>
                  <Typography
                    gutterBottom
                    variant="h3"
                    component="div"
                    sx={{
                      fontWeight: "500",
                      padding: "15px 0",
                      fontSize: "17px",
                      // backgroundColor: "aqua",
                      marginBottom: "0px",
                    }}
                  >
                    {selectedTimeSlot ? selectedTimeSlot.display : "Select time slot"}
                  </Typography>
                  </Stack>

                  <Stack
                    padding="5px 10px"
                    border="1px solid rgba(46, 45, 45, .2)"
                    borderRadius="8px"
                    // maxHeight="200px"
                    // overflowY="auto"
                    direction="column">
                  <Typography
                    gutterBottom
                    variant="h3"
                    component="div"
                    sx={{
                      fontWeight: "600",
                      padding: "15px 0",
                      fontSize: "17px",
                      // backgroundColor: "aqua",
                      marginBottom: "0px",
                    }}
                  >
                    Services
                  </Typography>

<Box
  display="flex"
  flexWrap="wrap"
  gap="8px"
  sx={{
    maxWidth: "100%",
    maxHeight: "150px",
    overflowY: "auto",
    // paddingTop: "4px",
  }}
>
  {selectedServices.length > 0 ? (
    selectedServices.map((service) => (
      <span
        key={service}
        style={{
          padding: "6px 10px",
          backgroundColor: "#F4F1EC",
          borderRadius: "8px",
          fontSize: "14px",
          border: "1px solid rgba(197,165,114,0.4)",
          color: "#2C251E",
          display: "inline-flex",
          alignItems: "center",
          whiteSpace: "nowrap",
        }}
      >
        {service}
      </span>
    ))
  ) : (
    <span style={{ color: "#adb5bd", fontSize: "13px" }}>
      Select services
    </span>
  )}
</Box>


                  </Stack>
                  
                </Stack>
                  </Box>
                </Box>

                  <ButtonComp
                    variant="contained"
                    noElevate={true}
                    noRipple={true}
                    label={
                      isBookingLoading ? (
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                          <CircularProgress size={20} sx={{ color: "#FDF9F3" }} />
                          <span>Book Appointment</span>
                        </Box>
                      ) : "Book Appointment"
                    }
                    color="light"
                    paddings="default"
                    background="default"
                    font="default"
                    weight="default"
                    transform="default"
                    radius="special"
                    selected={true}
                    noRead={!selectedDateAppointment || selectedServices.length === 0 || !selectedTimeSlot || isBookingLoading}
                    keys={false}
                    hoverTextColor="default"
                    hoverBackground="default"
                    hoverBorder="none"
                    type="default"
                    justify="default"
                    destination="none"
                    open={true}
                    buttonId="scheduleAppointment"
                    clickPass={() => {
                      handleAppointmentSubmit();
                      setShowBookingSummary(false);
                    }}/>

              </Box>

      </Modal>

      <SplashScreen
        isOpen={showCustomAlert}
      />

    </div>
  );
};

export default PatientAppointmentBooking;