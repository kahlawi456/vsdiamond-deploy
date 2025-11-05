import React, { useState, useEffect, useRef } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { db, auth } from "../../backend/firebaseConfig";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, setDoc, onSnapshot, getDoc, collection, getDocs } from "firebase/firestore";
import Modal from "react-modal";
import { Link, useNavigate } from "react-router-dom";
import ServicesList from "../../components/ServicesList";
import PatientInsuranceForm from "./PatientInsuranceForm";
import { addNotification } from "../../components/NotifyComp";
import { PLACEHOLDERS } from "../../utils/placeholders"; 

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

  
import Header from "../../components/UI/organisms/header/logged-in/HeaderLoggedIn"
import Text from "../../components/UI/atoms/text/Text";
import Icon from "../../components/UI/atoms/icon/Icon";
import AlertShortMessage from "../../components/UI/molecules/alert/AlertShortMessage";

import "./styles.css"
import ButtonComp from "../../components/UI/atoms/button/Button";

Modal.setAppElement("#root");

function formatDateMMDDYYYY(dateStr) {
  if (!dateStr) return "";
  const [year, month, day] = dateStr.split("-");
  return `${month}-${day}-${year}`;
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
  const navigate = useNavigate();

  // Initialization states
  const [expanded, setExpanded] = useState(false)

  // Function to handle accordion expansion
  const handleChange = (isExpanded, panel) => {
    setExpanded(isExpanded ? panel : false)
  }
  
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
  }, [selectedDateAppointment, selectedDentist, dentists]);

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
        // Only include dentists who have verified their email
        if (data.emailVerified === "Yes" || data.emailVerified === true) {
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

  // Updated: Generate time slots for the selected dentist (simplified approach like ManageAppointment.jsx)
  const generateTimeSlots = async () => {
    const officeStartTime = 9 * 60; // 9:00 AM in minutes
    const officeEndTime = 18 * 60; // 6:00 PM in minutes
    const slotInterval = 30; // 30-minute intervals
    const slots = [];

    // Generate all possible time slots
    for (let currentTime = officeStartTime; currentTime < officeEndTime; currentTime += slotInterval) {
      const end = currentTime + slotInterval;
      
      // Convert start time to 12-hour format with AM/PM
      const startHours = Math.floor(currentTime / 60);
      const startMinutes = currentTime % 60;
      const startAmpm = startHours >= 12 ? 'PM' : 'AM';
      const startDisplayHours = startHours % 12 || 12;
      const startTimeStr = `${startDisplayHours}:${startMinutes.toString().padStart(2, '0')} ${startAmpm}`;
      
      // Convert end time to 12-hour format with AM/PM
      const endHours = Math.floor(end / 60);
      const endMinutes = end % 60;
      const endAmpm = endHours >= 12 ? 'PM' : 'AM';
      const endDisplayHours = endHours % 12 || 12;
      const endTimeStr = `${endDisplayHours}:${endMinutes.toString().padStart(2, '0')} ${endAmpm}`;
      
      // Create full slot range string
      const timeStr = `${startTimeStr} - ${endTimeStr}`;
      
      // Check if this slot has an appointment
      const year = selectedDateAppointment.toDate().getFullYear();
      const month = String(selectedDateAppointment.toDate().getMonth() + 1).padStart(2, '0');
      const day = String(selectedDateAppointment.toDate().getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      
      // Find appointments for this specific time slot
      const slotAppointments = appointments.filter(appointment => {
        if (appointment.date !== dateStr) return false;
        
        // Check if appointment matches this time slot
        const appointmentStart = timeToMinutes(appointment.startTime || appointment.time);
        const appointmentEnd = appointmentStart + (appointment.duration || 30);
        
        // Check if appointment overlaps with this slot
        return appointmentStart < end && appointmentEnd > currentTime;
      });
      
      // Filter by selected dentist
      const dentistAppointments = slotAppointments.filter(appointment => {
        if (!selectedDentist) return false;
        
        const dentist = dentists.find(d => d.name === selectedDentist);
        if (dentist && appointment.dentistId) {
          return appointment.dentistId === dentist.id;
        } else {
          return appointment.dentist === selectedDentist;
        }
      });
      
      // Check if dentist has this slot marked as unavailable
      let isDentistUnavailable = false;
      if (selectedDentist && unavailableTimeSlots.length > 0) {
        isDentistUnavailable = unavailableTimeSlots.includes(timeStr);
      }
      
      // Determine slot status
      let appointmentForSlot = null;
      let isAvailable = true;
      let slotStatus = "available";
      
      if (dentistAppointments.length > 0) {
        // There's an appointment in this slot
        appointmentForSlot = dentistAppointments[0]; // Take the first appointment
        
        // Check if this is the current user's appointment
        if (currentUser && (appointmentForSlot.uid === currentUser.uid || appointmentForSlot.patientId === currentUser.uid)) {
          slotStatus = "your";
          isAvailable = false; // User cannot select their own existing appointments
        } else {
          slotStatus = "reserved";
          isAvailable = false; // Other users' appointments are not selectable
        }
      } else if (isDentistUnavailable) {
        slotStatus = "unavailable";
        isAvailable = false;
      } else {
        slotStatus = "available";
        isAvailable = true;
      }
      
      
      slots.push({
        id: `${currentTime}-${end}`,
        start: currentTime,
        end: end,
        timeStr: timeStr,
        display: timeStr,
        isAvailable: isAvailable,
        isUnavailable: isDentistUnavailable,
        slotStatus: slotStatus,
        appointment: appointmentForSlot
      });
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
            gap: "4px",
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
              width: "6px",
              height: "6px",
              borderRadius: "50%",
              backgroundColor: "#80cd97ff", // green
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
              backgroundColor: "#C5A572", // yellow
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

      // --- Notify all personnel (DentistOwner and AssociateDentist) ---
      const usersRef = collection(db, "users");
      const usersSnapshot = await getDocs(usersRef);
      const patientName = userDetails ? `${userDetails.firstName} ${userDetails.lastName}` : "A patient";
      const appointmentTime = selectedTimeSlot ? selectedTimeSlot.display : "N/A";
      usersSnapshot.forEach((docu) => {
        const data = docu.data();
        if (
          (data.userType === "DentistOwner" || data.role === "DentistOwner" ||
          data.userType === "AssociateDentist" || data.role === "AssociateDentist") &&
          (data.emailVerified === "Yes" || data.emailVerified === true)
        ) {
          addNotification(
            docu.id,
            `${patientName} booked an appointment on ${formatDateMMDDYYYY(formattedDate)} at ${appointmentTime}.`
          );
        }
      });
      // ---------------------------------------------------------------

      setBookingStatus("Appointment booked successfully!");
      
      // Notify the patient about their successful booking
      const patientNotificationMessage = `Your appointment has been booked for ${formatDateMMDDYYYY(formattedDate)} at ${appointmentTime}. Your appointment status is currently pending while our clinic personnel verify your booking. We'll notify you once it's confirmed, but you can also check your appointment from time to time for updates.`;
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
    backgroundColor: "#FDF9F3",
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
                  // handleSearch={handleSearchChange}
                  // value={searchTerm}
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
                overflow: "hidden",
                mt: "0px",
                maxHeight: "calc(100vh - 61px)",
              }}
            >

              <Box
                sx={{
                  background: "#FEFEFE",
                  overflow: "hidden",
                  // margin: "30px",
                  boxShadow: "0 4px 20px rgba(0,0,0,0.30)",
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
                  // height: "100vh",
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
                    spacing={2}
                    justifyContent="end"
                  >

                    {/* Confirmed */}
                    <Stack
                      direction="row"
                      sx={{
                        alignItems: "center",
                        justifyContent: "center",
                      // backgroundColor: "mediumaquamarine"
                      }}>
                        
                        <Icon
                          src={require("../../assets/approve.png")}
                          size="small"/>
                      <Text
                        text="Confirm Appointment"
                        variant="historyDateTime"/>

                    </Stack>

                    {/* Pending */}
                    <Stack
                      direction="row"
                      sx={{
                        alignItems: "center",
                        justifyContent: "center",
                      // backgroundColor: "mediumaquamarine"
                      }}>
                        
                        <Icon
                          src={require("../../assets/clock_variant2.png")}
                          size="small"/>
                      <Text
                        text="Pending Appointment"
                        variant="historyDateTime"/>

                    </Stack>

                    {/* Reserved */}
                    <Stack
                      direction="row"
                      sx={{
                        alignItems: "center",
                        justifyContent: "center",
                      // backgroundColor: "mediumaquamarine"
                      }}>
                        
                        <Icon
                          src={require("../../assets/icons/cancel.png")}
                          size="small"/>
                      <Text
                        text="Reserved Appointment"
                        variant="historyDateTime"/>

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
                      expanded={expanded === "dentist"}
                      onChange={(event, isExpanded) => handleChange(isExpanded, "dentist")}
                      sx={accordionStylesFaqs}>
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
                      fontWeight: expanded === "dentist" ? "semi-bold" : "normal",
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
                <Stack direction="column">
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
                      expanded={expanded === "service"}
                      onChange={(event, isExpanded) => handleChange(isExpanded, "service")}
                      sx={accordionStylesFaqs}>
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
                      fontWeight: expanded === "service" ? "semi-bold" : "normal",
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
                <Stack direction="column">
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
                      expanded={expanded === "date"}
                      onChange={(event, isExpanded) => handleChange(isExpanded, "date")}
                      sx={accordionStylesFaqs}>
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
                              margin: "10px 20px",
                              p: 2,
                            },
                          },
                          toolbar: {
                            sx: {
                              display: "none",
                            },
                          },
                          actionBar: {
                            actions: [] // ✅ This removes OK & CANCEL
                          },
                          day: {
                            highlightedDays,
                            sx: {
                              '&.Mui-disabled': {
                                backgroundColor: 'rgba(46, 45, 45, .2)', // ✅ Make disabled days blue
                                opacity: 1, // Override default fading
                                // borderRadius: '50%', // match calendar style
                                color: 'white', // optional for contrast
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
                      expanded={expanded === "date"}
                      onChange={(event, isExpanded) => handleChange(isExpanded, "date")}
                      sx={accordionStylesFaqs}>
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
                  }}>

              <Calendar 
                  onChange={handleDateChange} 
                  value={selectedDate} 
                  tileDisabled={tileDisabled}
                  tileContent={({ date, view }) => renderCalendarTile(date, view)}
                  minDate={null}
                  maxDate={null}
                  allowPartialRange={false}
                  style={{
                    width: "50%",
                    border: "none",
                    fontFamily: "system-ui, -apple-system, sans-serif"
                  }}
                />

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
                      expanded={expanded === "time"}
                      onChange={(event, isExpanded) => handleChange(isExpanded, "time")}
                      sx={accordionStylesFaqs}>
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
              }}
            >
              <div style={{
              background: "white",
              borderRadius: "12px",
              boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
              overflow: "hidden"
            }}>
              <div style={{
                background: "linear-gradient(135deg, #8B7355 0%, #C7A76C 100%)",
                color: "white",
                padding: "20px 24px",
                borderBottom: "1px solid #e9ecef",
                fontSize: "16px",
                fontWeight: "600",
                textAlign: "center"
              }}>
                {(() => {
                  const dateStr = selectedDateAppointment.toDate().toLocaleDateString('en-US', { 
                    month: 'long', 
                    day: 'numeric', 
                    year: 'numeric' 
                  });
                  const dayStr = selectedDateAppointment.toDate().toLocaleDateString('en-US', { weekday: 'long' });
                  const dentistName = selectedDentist && selectedDentist !== "" ? selectedDentist : "Select a dentist";
                  return `Date: ${dateStr} (${dayStr}) | Dentist: ${dentistName}`;
                })()}
              </div>
              
              <div style={{ 
                padding: "20px", 
                maxHeight: "500px", 
                overflowY: "auto" 
              }}>
                {/* Table Header */}
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "12px",
                  background: "#f8f9fa",
                  fontWeight: "bold",
                  fontSize: "14px",
                  color: "#333",
                  borderBottom: "2px solid #dee2e6"
                }}>
                  <div style={{ 
                    width: "180px", 
                    fontSize: "14px", 
                    fontWeight: "bold",
                    color: "#333"
                  }}>
                    Time
                  </div>
                  <div style={{ 
                    flex: 1, 
                    fontSize: "14px",
                    fontWeight: "bold",
                    color: "#333",
                    textAlign: "center"
                  }}>
                    Patient
                  </div>
                  <div style={{ 
                    width: "80px", 
                    fontSize: "14px",
                    fontWeight: "bold",
                    color: "#333",
                    textAlign: "center"
                  }}>
                    Status
                  </div>
                </div>

                                 {/* Time Slots */}
                 {!selectedDentist || selectedDentist === "" ? (
                           <div style={{
                     padding: "40px",
                                   textAlign: "center",
                     color: "#666",
                     fontSize: "16px"
                                 }}>
                     Please select a dentist
                                 </div>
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
                     let backgroundColor = "white";
                     let borderColor = "transparent";
                     let borderRadius = "0px";

                     if (selectedTimeSlot && selectedTimeSlot.id === slot.id) {
                       backgroundColor = "#e3f2fd";
                       borderColor = "#2196F3";
                       borderRadius = "8px";
                     } else if (isCompleted) {
                       backgroundColor = "#dbeafe"; // Light blue background for completed appointments
                       borderColor = "#1e3a8a"; // Dark blue border for completed appointments
                       borderRadius = "8px";
                     } else if (isPending) {
                       backgroundColor = "#fff8e1"; // Light yellow background
                       borderColor = "#ffb74d"; // Orange border
                       borderRadius = "8px";
                     } else if (isConfirmed) {
                       backgroundColor = "#e8f5e8"; // Light green background
                       borderColor = "#4CAF50"; // Green border
                       borderRadius = "8px";
                     } else if (appointmentForSlot && !isUserAppointment) {
                       backgroundColor = "#f5f5f5"; // Light gray background
                       borderColor = "#999"; // Gray border
                       borderRadius = "8px";
                     } else if (slot.isUnavailable) {
                       backgroundColor = "#f5f5f5"; // Light gray background
                       borderColor = "#666"; // Dark grey border
                       borderRadius = "8px";
                     }

                     return (
                       <div 
                         key={index} 
                         style={{
                           display: "flex",
                           alignItems: "center",
                           padding: "8px 12px",
                           borderBottom: "1px solid #e0e0e0",
                           background: backgroundColor,
                           border: `2px solid ${borderColor}`,
                           borderRadius: borderRadius,
                           cursor: slot.isAvailable && !slot.isUnavailable ? "pointer" : "default",
                           transition: "all 0.2s ease",
                           minHeight: "40px"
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
                         <div style={{ 
                           width: "200px", 
                           fontSize: "14px", 
                           fontWeight: "bold",
                           color: slot.isUnavailable ? "#999" : "#333"
                         }}>
                           {slot.display}
                         </div>
                         <div style={{ 
                           flex: 1, 
                           fontSize: "14px",
                           color: slot.isUnavailable ? "#999" : "#666",
                           textAlign: "center"
                         }}>
                           {appointmentForSlot ? (
                             isUserAppointment ? (
                               <span style={{ 
                                 color: "#000", 
                                 fontWeight: "bold" 
                               }}>
                                 {appointmentForSlot.patientName || appointmentForSlot.patientDisplay || "Appointment"}
                               </span>
                             ) : (
                               <span style={{ color: "#999" }}>Reserved</span>
                             )
                           ) : (
                             <span style={{ color: "#4CAF50", fontWeight: "bold" }}></span>
                           )}
                         </div>
                         <div style={{ 
                           width: "120px", 
                           fontSize: "14px",
                           textAlign: "center"
                         }}>
                           {isCompleted ? (
                             <span style={{ color: "#1e3a8a", fontWeight: "bold" }}>Completed</span>
                           ) : isConfirmed ? (
                             <span style={{ color: "#4CAF50", fontSize: "16px", fontWeight: "bold" }}>✓</span>
                           ) : isPending ? (
                             <Icon
                               src={require("../../assets/clock_variant2.png")}
                               size="special"/>
                           ) : slot.slotStatus === "reserved" ? (
                             <Icon
                                src={require("../../assets/icons/reserved.png")}
                                size="small"/>
                           ) : slot.isUnavailable ? (
                             <span style={{ color: "#666", fontWeight: "bold" }}>Unavailable</span>
                           ) : (
                             <span style={{ color: "#4CAF50", fontWeight: "bold" }}>Available</span>
                           )}
                         </div>
                       </div>
                     );
                 })
                 )}
              </div>
            </div>

                  </Grid>

                  </Grid>

                      </AccordionDetails>

              </Accordion>
              </Stack>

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
              <div style={{
              background: "white",
              borderRadius: "12px",
              // boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
              overflow: "hidden",
              height: "100%",
            }}>
              <div style={{
                background: "linear-gradient(135deg, #8B7355 0%, #C7A76C 100%)",
                color: "white",
                padding: "20px 24px",
                borderBottom: "1px solid #e9ecef",
                fontSize: "16px",
                fontWeight: "600",
                textAlign: "center"
              }}>
                {(() => {
                  const dateStr = selectedDateAppointment.toDate().toLocaleDateString('en-US', { 
                    month: 'long', 
                    day: 'numeric', 
                    year: 'numeric' 
                  });
                  const dayStr = selectedDateAppointment.toDate().toLocaleDateString('en-US', { weekday: 'long' });
                  const dentistName = selectedDentist && selectedDentist !== "" ? selectedDentist : "Select a dentist";
                  return `Date: ${dateStr} (${dayStr}) | Dentist: ${dentistName}`;
                })()}
              </div>
              
              <div style={{ 
                padding: "20px", 
                maxHeight: "300px", 
                overflowY: "auto" 
              }}>
                {/* Table Header */}
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "12px",
                  background: "#f8f9fa",
                  fontWeight: "bold",
                  fontSize: "14px",
                  color: "#333",
                  borderBottom: "2px solid #dee2e6"
                }}>
                  <div style={{ 
                    width: "180px", 
                    fontSize: "14px", 
                    fontWeight: "bold",
                    color: "#333"
                  }}>
                    Time
                  </div>
                  <div style={{ 
                    flex: 1, 
                    fontSize: "14px",
                    fontWeight: "bold",
                    color: "#333",
                    textAlign: "center"
                  }}>
                    Patient
                  </div>
                  <div style={{ 
                    width: "80px", 
                    fontSize: "14px",
                    fontWeight: "bold",
                    color: "#333",
                    textAlign: "center"
                  }}>
                    Status
                  </div>
                </div>

                                 {/* Time Slots */}
                 {!selectedDentist || selectedDentist === "" ? (
                           <div style={{
                     padding: "40px",
                                   textAlign: "center",
                     color: "#666",
                     fontSize: "16px"
                                 }}>
                     Please select a dentist
                                 </div>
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
                     let backgroundColor = "white";
                     let borderColor = "transparent";
                     let borderRadius = "0px";

                     if (selectedTimeSlot && selectedTimeSlot.id === slot.id) {
                       backgroundColor = "#e3f2fd";
                       borderColor = "#2196F3";
                       borderRadius = "8px";
                     } else if (isCompleted) {
                       backgroundColor = "#dbeafe"; // Light blue background for completed appointments
                       borderColor = "#1e3a8a"; // Dark blue border for completed appointments
                       borderRadius = "8px";
                     } else if (isPending) {
                       backgroundColor = "#fff8e1"; // Light yellow background
                       borderColor = "#ffb74d"; // Orange border
                       borderRadius = "8px";
                     } else if (isConfirmed) {
                       backgroundColor = "#e8f5e8"; // Light green background
                       borderColor = "#4CAF50"; // Green border
                       borderRadius = "8px";
                     } else if (appointmentForSlot && !isUserAppointment) {
                       backgroundColor = "#f5f5f5"; // Light gray background
                       borderColor = "#999"; // Gray border
                       borderRadius = "8px";
                     } else if (slot.isUnavailable) {
                       backgroundColor = "#f5f5f5"; // Light gray background
                       borderColor = "#666"; // Dark grey border
                       borderRadius = "8px";
                     }

                     return (
                       <div 
                         key={index} 
                         style={{
                           display: "flex",
                           alignItems: "center",
                           padding: "8px 12px",
                           borderBottom: "1px solid #e0e0e0",
                           background: backgroundColor,
                           border: `2px solid ${borderColor}`,
                           borderRadius: borderRadius,
                           cursor: slot.isAvailable && !slot.isUnavailable ? "pointer" : "default",
                           transition: "all 0.2s ease",
                           minHeight: "40px"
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
                         <div style={{ 
                           width: "200px", 
                           fontSize: "14px", 
                           fontWeight: "bold",
                           color: slot.isUnavailable ? "#999" : "#333"
                         }}>
                           {slot.display}
                         </div>
                         <div style={{ 
                           flex: 1, 
                           fontSize: "14px",
                           color: slot.isUnavailable ? "#999" : "#666",
                           textAlign: "center"
                         }}>
                           {appointmentForSlot ? (
                             isUserAppointment ? (
                               <span style={{ 
                                 color: "#000", 
                                 fontWeight: "bold" 
                               }}>
                                 {appointmentForSlot.patientName || appointmentForSlot.patientDisplay || "Appointment"}
                               </span>
                             ) : (
                               <span style={{ color: "#999" }}>Reserved</span>
                             )
                           ) : (
                             <span style={{ color: "#4CAF50", fontWeight: "bold" }}></span>
                           )}
                         </div>
                         <div style={{ 
                           width: "120px", 
                           fontSize: "14px",
                           textAlign: "center"
                         }}>
                           {isCompleted ? (
                             <span style={{ color: "#1e3a8a", fontWeight: "bold" }}>Completed</span>
                           ) : isConfirmed ? (
                             <span style={{ color: "#4CAF50", fontSize: "16px", fontWeight: "bold" }}>✓</span>
                           ) : isPending ? (
                             <Icon
                               src={require("../../assets/clock_variant2.png")}
                               size="special"/>
                           ) : slot.slotStatus === "reserved" ? (
                             <Icon
                                src={require("../../assets/icons/reserved.png")}
                                size="small"/>
                           ) : slot.isUnavailable ? (
                             <span style={{ color: "#666", fontWeight: "bold" }}>Unavailable</span>
                           ) : (
                             <span style={{ color: "#4CAF50", fontWeight: "bold" }}>Available</span>
                           )}
                         </div>
                       </div>
                     );
                 })
                 )}
              </div>
            </div>

                  </Grid>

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
              overflowY: "auto"
              }}
            >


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
              !termsAgreement ? 'Click agree to the terms and conditions to continue' : 'I Agree & Continue'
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
          overlay: { zIndex: 10000, backgroundColor: "rgba(0, 0, 0, 0.4)" },
          content: {
            top: "50%",
            left: "50%",
            right: "auto",
            bottom: "auto",
            marginRight: "-50%",
            transform: "translate(-50%, -50%)",
            padding: "20px 32px 20px 32px",
            borderRadius: "10px",
            width: "700px",
            maxHeight: "80vh",
            overflowY: "visible",
            zIndex: 10001,
            position: "relative",
          },
        }}
      >



                  <Box>
                                  <div style={{
              background: "white",
              borderRadius: "12px",
              boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
              // border: "1px solid #e9ecef",
              height: "100%",
              position: "sticky",
              width: "300px"
              // top: "120px"
            }}>
              <div style={{
                background: "linear-gradient(135deg, #8B7355 0%, #C7A76C 100%)",
                color: "white",
                padding: "16px 20px",
                borderBottom: "1px solid #e9ecef",
                fontSize: "15px",
                fontWeight: "600"
              }}>
                Booking Summary
              </div>
              
              <div style={{ padding: "24px" }}>
                {/* Summary Items */}
                <div style={{ marginBottom: "24px", fontSize: "14px", lineHeight: "1.6" }}>
                  <div style={{ marginBottom: "12px" }}>
                    <div style={{ color: "#8B7355", fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "4px", fontWeight: "600" }}>Date</div>
                    <div style={{ color: "#212529", fontWeight: "500" }}>
                      {selectedDateAppointment 
                        ? selectedDateAppointment.format("ddd, MMM D, YYYY") 
                        : "No date selected"}
                    </div>
                  </div>
                  
                  <div style={{ marginBottom: "12px" }}>
                    <div style={{ color: "#8B7355", fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "4px", fontWeight: "600" }}>Dentist</div>
                    <div style={{ color: "#212529", fontWeight: "500" }}>
                      {selectedDentist && selectedDentist !== "" ? selectedDentist : "Select a dentist"}
                    </div>
                  </div>
                  
                  <div style={{ marginBottom: "12px",}}>
                    <div style={{  color: "#8B7355", fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "4px", fontWeight: "600" }}>Services</div>
                    <div style={{ color: selectedServices.length > 0 ? "#212529" : "#adb5bd", fontWeight: "500",   maxHeight: "200px", overflow: "auto" }}>
                      {selectedServices.length > 0 ? selectedServices.join(", ") : "Select services"}
                    </div>
                  </div>
                  
                  <div style={{ marginBottom: "20px" }}>
                    <div style={{ color: "#8B7355", fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "4px", fontWeight: "600" }}>Time</div>
                    <div style={{ color: selectedTimeSlot ? "#212529" : "#adb5bd", fontWeight: "500" }}>
                      {selectedTimeSlot ? selectedTimeSlot.display : "Select time slot"}
                    </div>
                  </div>
                </div>

                {/* Book Button */}
                <Button
                  onClick={() => {
                    handleAppointmentSubmit();
                    setShowBookingSummary(false);
                  }}
                  // onClick={setShowBookingSummary(true)}
                  disabled={!selectedDateAppointment || selectedServices.length === 0 || !selectedTimeSlot || isBookingLoading}
                  sx={{
                    width: "100%",
                    padding: "14px 20px",
                    background: (!selectedDateAppointment || selectedServices.length === 0 || !selectedTimeSlot || isBookingLoading) 
                      ? "#e9ecef" : "linear-gradient(135deg, #8B7355 0%, #C7A76C 100%)",
                    color: (!selectedDateAppointment || selectedServices.length === 0 || !selectedTimeSlot || isBookingLoading) 
                      ? "#6c757d" : "white",
                    border: "none",
                    borderRadius: "8px",
                    fontSize: "15px",
                    fontWeight: "600",
                    cursor: (!selectedDateAppointment || selectedServices.length === 0 || !selectedTimeSlot || isBookingLoading) 
                      ? "not-allowed" : "pointer",
                    transition: "all 0.2s ease",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    textTransform: "none",
                    "&:hover": {
                      background: (!selectedDateAppointment || selectedServices.length === 0 || !selectedTimeSlot || isBookingLoading) 
                        ? "#e9ecef" : "linear-gradient(135deg, #7a6249 0%, #b8965f 100%)",
                    },
                  }}
                >
                  {isBookingLoading ? (
                    <>
                      <CircularProgress size={16} sx={{ color: "white" }} />
                      <span>Book Appointment</span>
                    </>
                  ) : (
                    "Book Appointment"
                  )}
                </Button>


              </div>
            </div>
                  </Box>


      </Modal>
    </div>
  );
};

export default PatientAppointmentBooking;