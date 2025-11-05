import React, { useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { db } from "../../backend/firebaseConfig";
import Calendar from "react-calendar";
import { doc, onSnapshot, updateDoc, addDoc, getDoc, collection, getDocs, deleteField, setDoc, deleteDoc } from "firebase/firestore";
import { getAuth, signOut, onAuthStateChanged } from 'firebase/auth';
import Modal from "react-modal";
import ViewInsurance from "../../components/ViewInsurance";
import ServicesList from "../../components/ServicesList";
import { addNotification } from "../../components/NotifyComp"; // adjust path as needed
import { 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions, 
  Button, 
  Box, 
  Typography, 
  Card, 
  CardContent,
  Chip,
  IconButton,
  Divider,
  CircularProgress,
  Badge,
  Tooltip,
  Grid,
  Stack,
  Checkbox,
  FormControlLabel
} from "@mui/material";
import { Close as CloseIcon, EventBusy as EventBusyIcon } from "@mui/icons-material";
import { StaticDatePicker } from '@mui/x-date-pickers/StaticDatePicker';
import dayjs from 'dayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DayCalendarSkeleton } from '@mui/x-date-pickers/DayCalendarSkeleton';
import { PickersDay } from '@mui/x-date-pickers/PickersDay';

import Header from "../../components/UI/organisms/header/logged-in/HeaderLoggedIn"
import Text from "../../components/UI/atoms/text/Text";
import Icon from "../../components/UI/atoms/icon/Icon";

Modal.setAppElement("#root");

const ManageAppointment = () => {
  const [appointments, setAppointments] = useState([]);
  const [allAppointments, setAllAppointments] = useState([]); // Added for all appointments across all dates
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedDateAppointment, setSelectedDateAppointment] = useState(dayjs());
  const [insuranceDetails, setInsuranceDetails] = useState(null);
  const [showInsuranceForm, setShowInsuranceForm] = useState(false);
  const [editingAppointmentId, setEditingAppointmentId] = useState(null);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editFormData, setEditFormData] = useState({ services: [] });
  const [servicePrices, setServicePrices] = useState({});
  const [dentists, setDentists] = useState([]);
  const [selectedDentist, setSelectedDentist] = useState(null);
  const [pendingCounts, setPendingCounts] = useState({});
  const [userDetails, setUserDetails] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [showRemoveConfirmation, setShowRemoveConfirmation] = useState(false);
  const [appointmentToRemove, setAppointmentToRemove] = useState(null);
  const [removalReason, setRemovalReason] = useState("");
  const [closedDays, setClosedDays] = useState([]);
  const [showClosedDaysModal, setShowClosedDaysModal] = useState(false);
  const [isManageCalendarLoading, setIsManageCalendarLoading] = useState(false);
  
  // Filter checkboxes state
  const [showAllBookedAppointments, setShowAllBookedAppointments] = useState(false);
  const [showPendingAppointments, setShowPendingAppointments] = useState(false);
  const [showConfirmedAppointments, setShowConfirmedAppointments] = useState(false);
  const [modalCalendarDate, setModalCalendarDate] = useState(new Date());
  const [unavailableTimeSlots, setUnavailableTimeSlots] = useState([]);
  const [selectedModalDate, setSelectedModalDate] = useState(null);
  const [showConflictDialog, setShowConflictDialog] = useState(false);
  const [conflictTimeSlot, setConflictTimeSlot] = useState(null);
  const [conflictAppointment, setConflictAppointment] = useState(null);
  const [modalAppointments, setModalAppointments] = useState([]);
  const [showDateUnavailableDialog, setShowDateUnavailableDialog] = useState(false);
  const [dateToToggle, setDateToToggle] = useState(null);
  const [dateAppointments, setDateAppointments] = useState([]);
  const [isMarkingDateUnavailable, setIsMarkingDateUnavailable] = useState(false);
  const [showTimeSlotDialog, setShowTimeSlotDialog] = useState(false);
  const [timeSlotToToggle, setTimeSlotToToggle] = useState(null);
  const [timeSlotAppointment, setTimeSlotAppointment] = useState(null);
  const [isMarkingTimeSlotUnavailable, setIsMarkingTimeSlotUnavailable] = useState(false);
  const [selectedModalDentist, setSelectedModalDentist] = useState(null); // Default to no dentist selected
  const [mainAppointmentUnavailableSlots, setMainAppointmentUnavailableSlots] = useState([]);
  const [individualDentistUnavailableSlots, setIndividualDentistUnavailableSlots] = useState({});
  const [selectedTimeSlots, setSelectedTimeSlots] = useState([]);
  const [showMultiConfirmationDialog, setShowMultiConfirmationDialog] = useState(false);
  const [multiConfirmationAction, setMultiConfirmationAction] = useState(null); // 'available' or 'unavailable'
  const [showClinicWideDialog, setShowClinicWideDialog] = useState(false);
  const [clinicWideTimeSlot, setClinicWideTimeSlot] = useState(null);
  const [dentistStatuses, setDentistStatuses] = useState([]);
  const [comprehensiveDentistStatuses, setComprehensiveDentistStatuses] = useState([]);
  const navigate = useNavigate();
  const location = useLocation();
  const auth = getAuth();
  const [highlightedDays, setHighlightedDays] = React.useState([1, 2, 15]);

  // Retrieve userRole from navigation state
  const userRole = location.state?.userRole || "DentistOwner";

  const addNotification = async (uid, message) => {
    const notificationsRef = collection(db, "notifications", uid, "userNotifications");
    const newNotification = {
      message,
      timestamp: new Date().toISOString(),
      read: false,
    };
    try {
      await addDoc(notificationsRef, newNotification);
    } catch (error) {
      console.error("Error adding notification:", error);
    }
  };

  // Fetch closed days from Firebase
  const fetchClosedDays = async () => {
    try {
      const closedDaysRef = doc(db, "closedDays", "closedDates");
      const closedDaysSnap = await getDoc(closedDaysRef);
      if (closedDaysSnap.exists()) {
        const data = closedDaysSnap.data();
        setClosedDays(data.dates || []);
      } else {
        setClosedDays([]);
      }
    } catch (error) {
      console.error("Error fetching closed days:", error);
    }
  };

  // Handle Manage Calendar button click
  const handleManageCalendarClick = async () => {
    setIsManageCalendarLoading(true);

    // Add a small delay to show loading state
    await new Promise(resolve => setTimeout(resolve, 500));

    // Normalize selectedModalDate to a plain JS Date.
    // selectedDateAppointment may be a dayjs object (has .toDate()) — convert if available,
    // otherwise fall back to selectedDate or new Date().
    const normalizedModalDate = selectedDateAppointment && typeof selectedDateAppointment.toDate === "function"
      ? selectedDateAppointment.toDate()
      : (selectedDate || new Date());
    setSelectedModalDate(normalizedModalDate);

    // Reset dentist selection to default state
    setSelectedModalDentist(null);

    // Reset unavailable time slots state
    setUnavailableTimeSlots([]);

    // Open the modal
    setShowClosedDaysModal(true);

    // Reset loading state
    setIsManageCalendarLoading(false);
  };


  // Filter closed days by current calendar month
  const getClosedDaysForCurrentMonth = () => {
    const currentYear = modalCalendarDate.getFullYear();
    const currentMonth = modalCalendarDate.getMonth() + 1; // getMonth() returns 0-11, we need 1-12
    
    return closedDays.filter(dateStr => {
      const [year, month] = dateStr.split('-').map(Number);
      return year === currentYear && month === currentMonth;
    });
  };

  // Generate time slots for a specific date (9 AM to 6 PM)
  const generateTimeSlotsForDate = (date) => {
    if (!date) return [];
    
    const timeSlots = [];
    const startHour = 9; // 9 AM
    const endHour = 18; // 6 PM
    const slotDuration = 30; // 30 minutes
    
    for (let hour = startHour; hour < endHour; hour++) {
      for (let minutes = 0; minutes < 60; minutes += slotDuration) {
        // Calculate start and end times
        const startMinutes = hour * 60 + minutes;
        const endMinutes = startMinutes + slotDuration;
        
        // Skip if the slot would go beyond the end hour
        if (endMinutes > endHour * 60) {
          continue;
        }
        
        // Convert start time to 12-hour format
        const startDisplayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
        const startAmpm = hour < 12 ? 'AM' : 'PM';
        const startTimeString = `${startDisplayHour}:${minutes.toString().padStart(2, '0')} ${startAmpm}`;
        
        // Convert end time to 12-hour format
        const endHour24 = Math.floor(endMinutes / 60);
        const endMinutes24 = endMinutes % 60;
        const endDisplayHour = endHour24 === 0 ? 12 : endHour24 > 12 ? endHour24 - 12 : endHour24;
        const endAmpm = endHour24 < 12 ? 'AM' : 'PM';
        const endTimeString = `${endDisplayHour}:${endMinutes24.toString().padStart(2, '0')} ${endAmpm}`;
        
        const timeRangeString = `${startTimeString} - ${endTimeString}`;
        timeSlots.push(timeRangeString);
      }
    }
    
    return timeSlots;
  };

  // Get appointments for a specific date
  const getAppointmentsForDate = async (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    try {
      const appointmentsRef = doc(db, "appointments", dateStr);
      const appointmentsSnap = await getDoc(appointmentsRef);
      
      if (appointmentsSnap.exists()) {
        const data = appointmentsSnap.data();
        return Object.entries(data).map(([id, value]) => ({
          id,
          ...value,
          patientDisplay: value.patientName || value.email || value.patientEmail || value.userId || "",
        }));
      }
      return [];
    } catch (error) {
      console.error("Error fetching appointments for date:", error);
      return [];
    }
  };

  // Toggle day as closed/open
  const toggleDayClosed = async (date) => {
    // Use local date formatting instead of UTC to avoid timezone issues
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    // Check if we're trying to mark the day as unavailable or make it available again
    const isMarkingUnavailable = !closedDays.includes(dateStr);
    
    if (isMarkingUnavailable) {
      // Always show confirmation dialog when marking as unavailable
      // Get appointments for this date
      const appointments = await getAppointmentsForDate(date);
      
      // Show confirmation dialog for all cases (with or without appointments)
      setDateToToggle(date);
      setDateAppointments(appointments);
      setShowDateUnavailableDialog(true);
      return;
    } else {
      // Making the date available again - also show confirmation
      const appointments = await getAppointmentsForDate(date);
      
      // Show confirmation dialog for making date available again
      setDateToToggle(date);
      setDateAppointments(appointments);
      setShowDateUnavailableDialog(true);
      return;
    }
  };

  // Fetch dentists from Firebase
  useEffect(() => {
    const usersRef = collection(db, "users");
    const unsubscribe = onSnapshot(usersRef, (snapshot) => {
      const allDentists = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        // Include all dentists regardless of email verification status
        // (they can sign in with mobile number even if email is not verified)
        if (data.userType === "DentistOwner" || data.role === "DentistOwner") {
          allDentists.push({
            uid: doc.id,
            firstName: data.firstName,
            lastName: data.lastName,
            role: "DentistOwner",
          });
        } else if (data.userType === "AssociateDentist" || data.role === "AssociateDentist") {
          allDentists.push({
            uid: doc.id,
            firstName: data.firstName,
            lastName: data.lastName,
            role: "AssociateDentist",
          });
        }
      });
      
      // Sort dentists by role first (DentistOwner first), then alphabetically by name
      allDentists.sort((a, b) => {
        // First sort by role: DentistOwner comes before AssociateDentist
        const roleOrder = { 'DentistOwner': 0, 'AssociateDentist': 1 };
        const roleA = roleOrder[a.role] ?? 2; // Default to 2 for unknown roles
        const roleB = roleOrder[b.role] ?? 2;
        
        if (roleA !== roleB) {
          return roleA - roleB;
        }
        
        // If roles are the same, sort alphabetically by name
        const nameA = `${a.firstName} ${a.lastName}`.toLowerCase();
        const nameB = `${b.firstName} ${b.lastName}`.toLowerCase();
        return nameA.localeCompare(nameB);
      });
      
      setDentists(allDentists);
    });
    return unsubscribe;
  }, []);

  // Real-time listener for unavailable time slots for selected modal date
  useEffect(() => {
    if (!selectedModalDate) {
      setUnavailableTimeSlots([]);
      return;
    }

    const year = selectedModalDate.getFullYear();
    const month = String(selectedModalDate.getMonth() + 1).padStart(2, '0');
    const day = String(selectedModalDate.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;

    const timeSlotsRef = doc(db, "unavailableTimeSlots", dateStr);
    let isActive = true;

    const unsubscribe = onSnapshot(
      timeSlotsRef,
      (snapshot) => {
        if (!isActive) return;

        if (snapshot.exists()) {
          const data = snapshot.data();
          
          // If a specific dentist is selected, get only their slots
          if (selectedModalDentist) {
            const dentistSlots = data[selectedModalDentist] || [];
            if (isActive) {
              setUnavailableTimeSlots(dentistSlots);
            }
          } else {
            // If no dentist is selected, collect all unavailable slots from all dentists
            const allSlots = new Set();
            Object.values(data).forEach(dentistSlots => {
              if (Array.isArray(dentistSlots)) {
                dentistSlots.forEach(slot => allSlots.add(slot));
              }
            });
            if (isActive) {
              setUnavailableTimeSlots(Array.from(allSlots));
            }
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
  }, [selectedModalDate, selectedModalDentist]);

  // Fetch unavailable time slots from Firebase for a specific date and dentist
  const fetchUnavailableTimeSlots = async (date, dentistId) => {
    if (!date) return [];
    
    try {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      
      // If the date is in closedDays, return all time slots as unavailable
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
        return allTimeSlots;
      }
      
      const timeSlotsRef = doc(db, "unavailableTimeSlots", dateStr);
      const timeSlotsSnap = await getDoc(timeSlotsRef);
      if (timeSlotsSnap.exists()) {
        const data = timeSlotsSnap.data();
        const slots = data[dentistId] || [];
        return slots;
      } else {
        return [];
      }
    } catch (error) {
      console.error("Error fetching unavailable time slots:", error);
      return [];
    }
  };

      // Get appointment counts for a specific date
      const getAppointmentCountsForDate = (date) => {
        if (!date) return { pending: 0, confirmed: 0, completed: 0 };
        
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const dateStr = `${year}-${month}-${day}`;
        
        // Filter appointments for this specific date from ALL appointments, not just modal appointments
        const dateAppointments = allAppointments.filter(appointment => {
          const appointmentDate = appointment.date;
          return appointmentDate === dateStr;
        });
        
        const counts = { pending: 0, confirmed: 0, completed: 0 };
        dateAppointments.forEach(appointment => {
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

  // Render calendar tile with appointment badges
  const renderCalendarTile = (date, view) => {
    if (view !== 'month') {
      return null;
    }
    
    const appointmentCounts = getAppointmentCountsForDate(date);
    const hasAppointments = appointmentCounts.pending > 0 || appointmentCounts.confirmed > 0 || appointmentCounts.completed > 0;
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    
    if (!hasAppointments) {
      return null;
    }
    
    
    return (
      <div style={{ 
        position: 'absolute', 
        top: '-35px', 
        left: '50%', 
        transform: 'translateX(-50%)', 
        display: 'flex', 
        gap: '3px',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 100,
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

  // Check if a time slot has a booked appointment
  const checkTimeSlotForBookedAppointment = (timeSlot, date, dentistUid = null) => {
    
    if (!modalAppointments || modalAppointments.length === 0) {
      return null;
    }
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    // Parse the time slot (e.g., "10:00 AM - 10:30 AM")
    const [startTimeStr, endTimeStr] = timeSlot.split(' - ');
    const slotStartMinutes = timeToMinutes(startTimeStr);
    const slotEndMinutes = timeToMinutes(endTimeStr);
    
    // Find appointments that match this specific time slot
    const matchingAppointments = modalAppointments.filter(appointment => {
      
      // Skip cancelled appointments
      if (appointment.status === "Cancelled" || appointment.status === "cancelled") {
        return false;
      }
      
      // If dentistUid is provided, filter by dentist
      if (dentistUid) {
        // First try to match by dentistId field (more reliable)
        if (appointment.dentistId) {
          if (appointment.dentistId !== dentistUid) {
            return false;
          }
          // If dentistId matches, this appointment belongs to the selected dentist
        } else {
          // Fallback to display name matching if dentistId is not present
          const dentist = dentists.find(d => d.uid === dentistUid);
          if (dentist) {
            const dentistDisplayName = getDentistDisplayName(dentist);
            if (appointment.dentist !== dentistDisplayName) {
              return false;
            }
          } else {
            return false;
          }
        }
      }
      
      // Skip appointments without time information
      if (!appointment.startTime && !appointment.time && !appointment.endTime) {
        return false;
      }
      
      // Determine appointment start and end times
      let appointmentStart, appointmentEnd;
      
      if (appointment.startTime && appointment.endTime) {
        // Both start and end times are available
        appointmentStart = appointment.startTime;
        appointmentEnd = appointment.endTime;
      } else if (appointment.startTime && !appointment.endTime) {
        // Only start time available, calculate end time
        appointmentStart = appointment.startTime;
        const duration = appointment.duration || 30;
        const startMinutes = timeToMinutes(appointmentStart);
        const endMinutes = startMinutes + duration;
        appointmentEnd = minutesToTime(endMinutes);
      } else if (appointment.time && !appointment.endTime) {
        // Legacy time field, calculate end time
        appointmentStart = appointment.time;
        const duration = appointment.duration || 30;
        const startMinutes = timeToMinutes(appointmentStart);
        const endMinutes = startMinutes + duration;
        appointmentEnd = minutesToTime(endMinutes);
      } else if (!appointment.startTime && appointment.endTime) {
        // Only end time available, calculate start time
        appointmentEnd = appointment.endTime;
        const duration = appointment.duration || 30;
        const endMinutes = timeToMinutes(appointmentEnd);
        const startMinutes = endMinutes - duration;
        appointmentStart = minutesToTime(startMinutes);
      } else {
        return false;
      }
      
      // Convert appointment times to minutes for comparison
      const appointmentStartMinutes = timeToMinutes(appointmentStart);
      const appointmentEndMinutes = timeToMinutes(appointmentEnd);
      
      // Check for exact match or overlap with the specific time slot
      // We want to find appointments that either:
      // 1. Start exactly at the slot start time, OR
      // 2. End exactly at the slot end time, OR  
      // 3. Overlap with the slot (start before slot ends and end after slot starts)
      const hasExactStartMatch = appointmentStartMinutes === slotStartMinutes;
      const hasExactEndMatch = appointmentEndMinutes === slotEndMinutes;
      const hasOverlap = (appointmentStartMinutes < slotEndMinutes && appointmentEndMinutes > slotStartMinutes);
      
      return hasExactStartMatch || hasExactEndMatch || hasOverlap;
    });
    
    // Sort by start time to get the most relevant appointment
    matchingAppointments.sort((a, b) => {
      const aStart = timeToMinutes(a.startTime || a.time);
      const bStart = timeToMinutes(b.startTime || b.time);
      return aStart - bStart;
    });
    
    // Return the appointment that best matches this time slot
    // Prefer appointments that start exactly at the slot start time
    const exactStartMatch = matchingAppointments.find(appointment => {
      const appointmentStart = appointment.startTime || appointment.time;
      const appointmentStartMinutes = timeToMinutes(appointmentStart);
      return appointmentStartMinutes === slotStartMinutes;
    });
    
    if (exactStartMatch) {
      return exactStartMatch;
    }
    
    // If no exact start match, return the first overlapping appointment
    return matchingAppointments.length > 0 ? matchingAppointments[0] : null;
  };

  // Toggle time slot as unavailable/available
  const handleTimeSlotSelection = (timeSlot) => {
    setSelectedTimeSlots(prev => {
      if (prev.includes(timeSlot)) {
        return prev.filter(slot => slot !== timeSlot);
      } else {
        return [...prev, timeSlot];
      }
    });
  };

  // Function to get the current status of a time slot
  const getTimeSlotStatus = (timeSlot) => {
      // For individual dentist
      const dentistSlots = unavailableTimeSlots || [];
      if (dentistSlots.includes(timeSlot)) {
        return { status: "Unavailable", details: "Currently unavailable" };
      } else {
        return { status: "Available", details: "Currently available" };
    }
  };

  const handleSaveMultipleSlots = async () => {
    if (selectedTimeSlots.length === 0) return;
    
    // Get current unavailable slots for this date and dentist
    const currentSlots = await fetchUnavailableTimeSlots(selectedModalDate, selectedModalDentist);
    
    // Count how many selected slots are currently unavailable vs available
    const unavailableCount = selectedTimeSlots.filter(slot => currentSlots.includes(slot)).length;
    const availableCount = selectedTimeSlots.length - unavailableCount;
    
    // Determine the action based on majority or first slot if equal
    let action;
    if (unavailableCount > availableCount) {
      // More slots are unavailable, so we'll make them available
      action = 'available';
    } else if (availableCount > unavailableCount) {
      // More slots are available, so we'll make them unavailable
      action = 'unavailable';
    } else {
      // Equal count, use the first slot's state to determine action
      const firstSlot = selectedTimeSlots[0];
      action = currentSlots.includes(firstSlot) ? 'available' : 'unavailable';
    }
    
    // Set the action for the multi-confirmation dialog
    setMultiConfirmationAction(action);
    
    // Show the multi-confirmation dialog
    setShowMultiConfirmationDialog(true);
  };

  const handleCancelMultipleSlots = () => {
    setSelectedTimeSlots([]);
  };

  const confirmMultipleSlotsAction = async () => {
    console.log("confirmMultipleSlotsAction called with:", { selectedTimeSlots, multiConfirmationAction, selectedModalDentist });
    if (selectedTimeSlots.length === 0) return;
    if (!selectedModalDate) return;

    // Check if the date is globally unavailable and we're trying to make slots available
    const year = selectedModalDate.getFullYear();
    const month = String(selectedModalDate.getMonth() + 1).padStart(2, '0');
    const day = String(selectedModalDate.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    if (multiConfirmationAction === 'available' && closedDays.includes(dateStr)) {
      console.log("Cannot mark time slots as available - date is globally unavailable");
      return;
    }

    setIsMarkingTimeSlotUnavailable(true);

    console.log("Processing date:", dateStr);

    try {
      // First, check for appointments in the selected time slots and cancel them if making unavailable
      if (multiConfirmationAction === 'unavailable') {
        const appointmentsRef = doc(db, "appointments", dateStr);
        const appointmentsSnap = await getDoc(appointmentsRef);
        
        if (appointmentsSnap.exists()) {
          const appointmentsData = appointmentsSnap.data();
          const appointmentsToCancel = [];
          
          // Find appointments that match the selected time slots and dentist
          Object.entries(appointmentsData).forEach(([appointmentId, appointment]) => {
            if (appointment && appointment.date === dateStr) {
              // Check if this appointment belongs to the selected dentist
              const belongsToSelectedDentist = appointment.dentistId === selectedModalDentist || 
                (appointment.dentist && appointment.dentist === getDentistDisplayNameFromUID(selectedModalDentist));
              
              if (belongsToSelectedDentist) {
                // Check if this appointment's time slot is in the selected time slots
                const appointmentTimeSlot = appointment.startTime && appointment.endTime 
                  ? `${formatTimeConsistent(appointment.startTime)} - ${formatTimeConsistent(appointment.endTime)}`
                  : appointment.time ? formatTimeConsistent(appointment.time) : null;
                
                if (appointmentTimeSlot && selectedTimeSlots.includes(appointmentTimeSlot)) {
                  // Only cancel if it's not already completed
                  if (appointment.status !== "Completed" && appointment.status !== "completed" && 
                      appointment.status !== "Cancelled" && appointment.status !== "cancelled") {
                    appointmentsToCancel.push({ id: appointmentId, ...appointment });
                  }
                }
              }
            }
          });
          
          // Cancel the appointments by deleting them from database
          if (appointmentsToCancel.length > 0) {
            console.log("Found appointments to cancel:", appointmentsToCancel);
            
            // Send cancellation notifications first
            for (const appointment of appointmentsToCancel) {
              await sendCancellationNotifications(appointment, dateStr);
            }
            
            // Delete appointments from database using deleteField
            const updates = {};
            appointmentsToCancel.forEach(appointment => {
              updates[appointment.id] = deleteField();
            });
            
            console.log("Deleting appointments with updates:", updates);
            await updateDoc(appointmentsRef, updates);
            console.log("Appointments deleted successfully");
            
            // Update local state to remove deleted appointments
            setModalAppointments(prev => 
              prev.filter(appointment => 
                !appointmentsToCancel.some(deleted => deleted.id === appointment.id)
              )
            );
            
            // Update main appointments state as well
            setAppointments(prev => 
              prev.filter(appointment => 
                !appointmentsToCancel.some(deleted => deleted.id === appointment.id)
              )
            );
            
            // Force refresh modalAppointments from database to ensure UI updates
            const refreshedAppointmentsSnap = await getDoc(appointmentsRef);
            if (refreshedAppointmentsSnap.exists()) {
              const refreshedData = refreshedAppointmentsSnap.data();
              const refreshedAppointments = Object.entries(refreshedData).map(([id, value]) => ({
                id,
                ...value,
                patientDisplay: value.patientName || value.email || value.patientEmail || value.userId || "",
              }));
              setModalAppointments(refreshedAppointments);
      } else {
              setModalAppointments([]);
            }
          }
        }
      }

      // Then update the unavailable time slots
      console.log("Updating unavailable time slots for dentist:", selectedModalDentist);
      const timeSlotsRef = doc(db, "unavailableTimeSlots", dateStr);
      const timeSlotsSnap = await getDoc(timeSlotsRef);
      const currentData = timeSlotsSnap.exists() ? timeSlotsSnap.data() : {};
      console.log("Current unavailable slots data:", currentData);

      // Update only the selected dentist's slots
      const updateData = {};
      
        // For individual dentist changes, update only the selected dentist
        const currentSlots = currentData[selectedModalDentist] || [];
        let updatedSlots = [...currentSlots];
        console.log("Current slots for dentist:", currentSlots);
        
        selectedTimeSlots.forEach(timeSlot => {
          if (multiConfirmationAction === 'available') {
            // Make slot available
            updatedSlots = updatedSlots.filter(slot => slot !== timeSlot);
            console.log("Making slot available:", timeSlot);
          } else {
            // Make slot unavailable
            if (!updatedSlots.includes(timeSlot)) {
              updatedSlots.push(timeSlot);
              console.log("Making slot unavailable:", timeSlot);
            }
          }
        });
        
        updateData[selectedModalDentist] = updatedSlots;
        console.log("Updated slots for dentist:", updatedSlots);

      await setDoc(timeSlotsRef, updateData, { merge: true });
      console.log("Unavailable time slots updated in database");

      // Update local state for individual dentist
        setUnavailableTimeSlots(updateData[selectedModalDentist] || []);
        console.log("Local unavailable time slots state updated");

    } catch (error) {
      console.error("Error updating multiple time slots:", error);
    } finally {
      setIsMarkingTimeSlotUnavailable(false);
      setShowMultiConfirmationDialog(false);
      setSelectedTimeSlots([]);
      setMultiConfirmationAction(null);
    }
  };
    
  const toggleTimeSlotUnavailable = async (timeSlot) => {
    if (!selectedModalDate) {
      console.error("No date selected");
      return;
    }
    
    const year = selectedModalDate.getFullYear();
    const month = String(selectedModalDate.getMonth() + 1).padStart(2, '0');
    const day = String(selectedModalDate.getDate()).padStart(2, '0');
    
    // Get current unavailable slots for this date and dentist
    const currentSlots = await fetchUnavailableTimeSlots(selectedModalDate, selectedModalDentist);
    
    // Check if we're trying to mark a slot as unavailable or available
    const isMakingUnavailable = !currentSlots.includes(timeSlot);
    
    // For individual dentist operations, proceed directly to confirmation dialog
    
    if (isMakingUnavailable) {
      // Check if this time slot has a booked appointment
      const conflictingAppointment = checkTimeSlotForBookedAppointment(timeSlot, selectedModalDate, selectedModalDentist);
      
      if (conflictingAppointment) {
        // Show conflict dialog for appointments
        setConflictTimeSlot(timeSlot);
        setConflictAppointment(conflictingAppointment);
        setShowConflictDialog(true);
        return;
      } else {
        // No appointment conflict, show confirmation dialog for marking unavailable
        setTimeSlotToToggle(timeSlot);
        setTimeSlotAppointment(null);
        setShowTimeSlotDialog(true);
        return;
      }
    } else {
      // Making slot available again, show confirmation dialog
      setTimeSlotToToggle(timeSlot);
      setTimeSlotAppointment(null);
      setShowTimeSlotDialog(true);
      return;
    }
  };

  // Cancel appointment and mark time slot as unavailable
  const cancelAppointmentAndMarkUnavailable = async () => {
    if (!conflictAppointment || !conflictTimeSlot || !selectedModalDate) {
      console.error("Missing required data for cancellation");
      return;
    }

    const year = selectedModalDate.getFullYear();
    const month = String(selectedModalDate.getMonth() + 1).padStart(2, '0');
    const day = String(selectedModalDate.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    const formattedDate = new Date(selectedModalDate.getTime() - selectedModalDate.getTimezoneOffset() * 60000)
      .toISOString()
      .split("T")[0];

    try {
      // 1. Delete the appointment
      const appointmentRef = doc(db, "appointments", formattedDate);
      await updateDoc(appointmentRef, {
        [conflictAppointment.id]: deleteField()
      });

      // 2. Mark the time slot as unavailable
      const currentSlots = await fetchUnavailableTimeSlots(selectedModalDate);
      const updatedSlots = [...currentSlots, conflictTimeSlot];
      
      const timeSlotsRef = doc(db, "unavailableTimeSlots", dateStr);
      await setDoc(timeSlotsRef, {
        slots: updatedSlots
      }, { merge: true });

      // 3. Update local state
      setUnavailableTimeSlots(updatedSlots);
      setAppointments(prev => prev.filter(appointment => appointment.id !== conflictAppointment.id));
      setModalAppointments(prev => prev.filter(appointment => appointment.id !== conflictAppointment.id));
      
      // Update allAppointments state to remove the appointment from calendar badges
      setAllAppointments(prev => prev.filter(appointment => appointment.id !== conflictAppointment.id));

      // 4. Send notifications
      await sendCancellationNotifications(conflictAppointment, formattedDate);

      // 5. Close dialog
      setShowConflictDialog(false);
      setConflictTimeSlot(null);
      setConflictAppointment(null);

    } catch (error) {
      console.error("Error cancelling appointment:", error);
    }
  };

  // Send notifications for cancelled appointment
  const sendCancellationNotifications = async (appointment, formattedDate, reason = null) => {
    try {
      // Format date as "October 31, 2025"
      const formattedDateLong = formatDateLong(formattedDate);
      
      // Format time (from X to Y)
      const startTime = appointment.startTime ? formatTimeConsistent(appointment.startTime) : 
                       (appointment.time ? formatTimeConsistent(appointment.time) : "N/A");
      const endTime = appointment.endTime ? formatTimeConsistent(appointment.endTime) : "N/A";
      
      // Build reason text
      const reasonText = reason && reason.trim() ? `\n\nReason: ${reason.trim()}` : "";
      
      // Notify the patient
      const patientUid = appointment.uid || appointment.userId || appointment.patientId;
      if (patientUid) {
        const patientMessage = `Your appointment on ${formattedDateLong}, from ${startTime} to ${endTime} has been successfully cancelled.${reasonText}`;
        await addNotification(patientUid, patientMessage);
      }

      // Notify all clinic personnel (DentistOwner, AssociateDentist, and ClinicStaff)
      const usersRef = collection(db, "users");
      const usersSnapshot = await getDocs(usersRef);
      const cancellerName = userDetails
        ? `${userDetails.firstName} ${userDetails.lastName} (${userDetails.role || userDetails.userType || "Personnel"})`
        : "A personnel";

      usersSnapshot.forEach((docu) => {
        const data = docu.data();
        if (
          (data.userType === "DentistOwner" || data.role === "DentistOwner" ||
          data.userType === "AssociateDentist" || data.role === "AssociateDentist" ||
          data.userType === "ClinicStaff" || data.role === "ClinicStaff") &&
          (data.emailVerified === "Yes" || data.emailVerified === true)
        ) {
          const patientName = appointment.patientDisplay || appointment.patientName || "a patient";
          addNotification(
            docu.id,
            `The appointment for ${patientName} on ${formattedDateLong}, from ${startTime} to ${endTime} has been cancelled.${reasonText}`
          );
        }
      });
    } catch (error) {
      console.error("Error sending cancellation notifications:", error);
    }
  };

  // Cancel the conflict dialog without action
  const cancelConflictDialog = () => {
    setShowConflictDialog(false);
    setConflictTimeSlot(null);
    setConflictAppointment(null);
  };

  // Confirm marking date as unavailable or making it available
  const confirmMarkDateUnavailable = async () => {
    console.log("confirmMarkDateUnavailable called with dateToToggle:", dateToToggle);
    if (!dateToToggle) return;

    setIsMarkingDateUnavailable(true);

    const year = dateToToggle.getFullYear();
    const month = String(dateToToggle.getMonth() + 1).padStart(2, '0');
    const day = String(dateToToggle.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    const formattedDate = new Date(dateToToggle.getTime() - dateToToggle.getTimezoneOffset() * 60000)
      .toISOString()
      .split("T")[0];
    
    console.log("Processing date:", { dateStr, formattedDate });

    // Check if we're making the date unavailable or available
    const isCurrentlyUnavailable = closedDays.includes(dateStr);
    const isMakingUnavailable = !isCurrentlyUnavailable;
    console.log("Date status:", { isCurrentlyUnavailable, isMakingUnavailable });

    try {
      let updatedClosedDays;
      let appointmentsToCancel = []; // Declare outside the if block
      
      if (isMakingUnavailable) {
        // Mark the date as unavailable
        updatedClosedDays = [...closedDays, dateStr];
      } else {
        // Make the date available again
        updatedClosedDays = closedDays.filter(d => d !== dateStr);
      }
      
      const closedDaysRef = doc(db, "closedDays", "closedDates");
      await setDoc(closedDaysRef, {
        dates: updatedClosedDays
      }, { merge: true });
      setClosedDays(updatedClosedDays);

      // Auto-mark all dentist time slots as unavailable/available when date status changes
      if (isMakingUnavailable) {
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
        
        // Mark all time slots as unavailable for all dentists
        const timeSlotsRef = doc(db, "unavailableTimeSlots", dateStr);
        const timeSlotsData = {};
        
        // Get all dentists and mark all their time slots as unavailable
        const usersRef = collection(db, "users");
        const usersSnapshot = await getDocs(usersRef);
        
        usersSnapshot.forEach((docu) => {
          const data = docu.data();
          if ((data.userType === "DentistOwner" || data.role === "DentistOwner" ||
              data.userType === "AssociateDentist" || data.role === "AssociateDentist") &&
              (data.emailVerified === "Yes" || data.emailVerified === true)) {
            timeSlotsData[docu.id] = allTimeSlots;
          }
        });
        
        if (Object.keys(timeSlotsData).length > 0) {
          await setDoc(timeSlotsRef, timeSlotsData, { merge: true });
        }
      } else {
        // When making date available again, remove all unavailable time slots for that date
        const timeSlotsRef = doc(db, "unavailableTimeSlots", dateStr);
        await deleteDoc(timeSlotsRef);
      }

      // Only cancel appointments and send notifications when making date unavailable
      if (isMakingUnavailable) {
        console.log("Making date unavailable, checking appointments...");
        console.log("dateAppointments:", dateAppointments);
        
        // Cancel only confirmed/pending appointments (preserve completed appointments for analytics)
        const appointmentsRef = doc(db, "appointments", formattedDate);
        
        // Find appointments to cancel
        dateAppointments.forEach(appointment => {
          console.log("Checking appointment:", appointment);
          if (appointment.status === "Confirmed" || appointment.status === "confirmed" ||
              appointment.status === "Pending" || appointment.status === "New" ||
              appointment.status === "pending" || appointment.status === "new") {
            console.log("Adding appointment to cancel list:", appointment);
            appointmentsToCancel.push(appointment);
          }
          // Note: Completed appointments are NOT cancelled to preserve analytics data
        });

        console.log("Appointments to cancel:", appointmentsToCancel);

        if (appointmentsToCancel.length > 0) {
          console.log("Found appointments to cancel, proceeding with deletion...");
          
          // Send notifications first
          const formattedDateLong = formatDateLong(formattedDate);
          for (const appointment of appointmentsToCancel) {
            const patientUid = appointment.uid || appointment.userId || appointment.patientId;
            if (patientUid) {
              const startTime = appointment.startTime ? formatTimeConsistent(appointment.startTime) : 
                               (appointment.time ? formatTimeConsistent(appointment.time) : "N/A");
              const endTime = appointment.endTime ? formatTimeConsistent(appointment.endTime) : "N/A";
              
              const message = `Your appointment on ${formattedDateLong}, from ${startTime} to ${endTime} has been cancelled because the clinic is closed on this date.`;
              console.log("Sending notification to patient:", patientUid, message);
              await addNotification(patientUid, message);
            }
          }
          
          // Delete appointments from database using deleteField
          const updates = {};
          appointmentsToCancel.forEach(appointment => {
            updates[appointment.appointmentId || appointment.id] = deleteField();
          });
          
          console.log("Deleting appointments with updates:", updates);
          await updateDoc(appointmentsRef, updates);
          console.log("Appointments deleted successfully from database");
          
          // Wait a moment for the database update to propagate
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          // Update local state to remove deleted appointments
          setDateAppointments(prev => 
            prev.filter(appointment => 
              !appointmentsToCancel.some(deleted => 
                (deleted.appointmentId || deleted.id) === (appointment.appointmentId || appointment.id)
              )
            )
          );
          
          // Update main appointments state as well
          setAppointments(prev => 
            prev.filter(appointment => 
              !appointmentsToCancel.some(deleted => 
                (deleted.appointmentId || deleted.id) === (appointment.appointmentId || appointment.id)
              )
            )
          );
          
          console.log("Local state updated");
        } else {
          console.log("No appointments to cancel");
        }
      }

      // Send notifications to personnel
      const usersRef = collection(db, "users");
      const usersSnapshot = await getDocs(usersRef);
      
      // Format the date to full format (e.g., "November 7, 2025")
      const formattedDateLong = formatDateLong(formattedDate);
      
      // Get the name and title of the person who made the change
      let changerNameWithTitle = "";
      if (userDetails) {
        const userRole = userDetails.role || userDetails.userType || "";
        const fullName = `${userDetails.firstName} ${userDetails.lastName}`;
        const gender = userDetails.gender || "";
        
        if (userRole === "DentistOwner" || userRole === "AssociateDentist") {
          changerNameWithTitle = `Dr. ${fullName}`;
        } else if (userRole === "ClinicStaff") {
          // Use gender-specific title for clinic staff
          if (gender.toLowerCase() === "male") {
            changerNameWithTitle = `Mr. ${fullName}`;
          } else if (gender.toLowerCase() === "female") {
            changerNameWithTitle = `Mrs. ${fullName}`;
          } else {
            // Use combined format for other genders or if gender is not specified
            changerNameWithTitle = `Mr./Mrs. ${fullName}`;
          }
        } else {
          changerNameWithTitle = fullName;
        }
      }
      
      let personnelMessage;
      if (isMakingUnavailable) {
        const cancelledCount = appointmentsToCancel ? appointmentsToCancel.length : 0;
        
        personnelMessage = cancelledCount > 0 
          ? `${formattedDateLong} has been marked as unavailable by ${changerNameWithTitle} and ${cancelledCount} appointment(s) have been cancelled.`
          : `${formattedDateLong} has been marked as unavailable by ${changerNameWithTitle}.`;
      } else {
        personnelMessage = `${formattedDateLong} has been made available again by ${changerNameWithTitle}.`;
      }
      
      usersSnapshot.forEach((docu) => {
        const data = docu.data();
        // Notify all clinic personnel about date availability changes, regardless of email verification
        if (
          data.userType === "DentistOwner" || data.role === "DentistOwner" ||
          data.userType === "AssociateDentist" || data.role === "AssociateDentist" ||
          data.userType === "ClinicStaff" || data.role === "ClinicStaff"
        ) {
          addNotification(docu.id, personnelMessage);
        }
      });

      // Close dialog and reset state
      setShowDateUnavailableDialog(false);
      setDateToToggle(null);
      setDateAppointments([]);

    } catch (error) {
      console.error("Error updating date availability:", error);
    } finally {
      setIsMarkingDateUnavailable(false);
    }
  };

  // Cancel marking date as unavailable
  const cancelMarkDateUnavailable = () => {
    setShowDateUnavailableDialog(false);
    setDateToToggle(null);
    setDateAppointments([]);
  };

  // Confirm time slot toggle
  const confirmTimeSlotToggle = async () => {
    if (!timeSlotToToggle || !selectedModalDate) {
      return;
    }

    const year = selectedModalDate.getFullYear();
    const month = String(selectedModalDate.getMonth() + 1).padStart(2, '0');
    const day = String(selectedModalDate.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;

      // Get current unavailable slots for the selected dentist
      const currentSlots = await fetchUnavailableTimeSlots(selectedModalDate, selectedModalDentist);
      const isCurrentlyUnavailable = currentSlots.includes(timeSlotToToggle);
      
    // Check if the date is globally unavailable and we're trying to make slot available
    if (!isCurrentlyUnavailable && closedDays.includes(dateStr)) {
      console.log("Cannot mark time slot as available - date is globally unavailable");
      return;
    }

    setIsMarkingTimeSlotUnavailable(true);

    try {
      // If making slot unavailable, check for appointments and cancel them
      if (!isCurrentlyUnavailable) {
        const appointmentsRef = doc(db, "appointments", dateStr);
        const appointmentsSnap = await getDoc(appointmentsRef);
        
        if (appointmentsSnap.exists()) {
          const appointmentsData = appointmentsSnap.data();
          const appointmentsToCancel = [];
          
          // Find appointments that match the time slot and dentist
          Object.entries(appointmentsData).forEach(([appointmentId, appointment]) => {
            if (appointment && appointment.date === dateStr) {
              // Check if this appointment belongs to the selected dentist
              const belongsToSelectedDentist = appointment.dentistId === selectedModalDentist || 
                (appointment.dentist && appointment.dentist === getDentistDisplayNameFromUID(selectedModalDentist));
              
              if (belongsToSelectedDentist) {
                // Check if this appointment's time slot matches the selected time slot
                const appointmentTimeSlot = appointment.startTime && appointment.endTime 
                  ? `${formatTimeConsistent(appointment.startTime)} - ${formatTimeConsistent(appointment.endTime)}`
                  : appointment.time ? formatTimeConsistent(appointment.time) : null;
                
                if (appointmentTimeSlot === timeSlotToToggle) {
                  // Only cancel if it's not already completed
                  if (appointment.status !== "Completed" && appointment.status !== "completed" && 
                      appointment.status !== "Cancelled" && appointment.status !== "cancelled") {
                    appointmentsToCancel.push({ id: appointmentId, ...appointment });
                  }
                }
              }
            }
          });
          
          // Cancel the appointments by deleting them from database
          if (appointmentsToCancel.length > 0) {
            console.log("Found appointments to cancel:", appointmentsToCancel);
            
            // Send cancellation notifications first
            for (const appointment of appointmentsToCancel) {
              await sendCancellationNotifications(appointment, dateStr);
            }
            
            // Delete appointments from database using deleteField
            const updates = {};
            appointmentsToCancel.forEach(appointment => {
              updates[appointment.id] = deleteField();
            });
            
            console.log("Deleting appointments with updates:", updates);
            await updateDoc(appointmentsRef, updates);
            console.log("Appointments deleted successfully");
            
            // Update local state to remove deleted appointments
            setModalAppointments(prev => 
              prev.filter(appointment => 
                !appointmentsToCancel.some(deleted => deleted.id === appointment.id)
              )
            );
            
            // Update main appointments state as well
            setAppointments(prev => 
              prev.filter(appointment => 
                !appointmentsToCancel.some(deleted => deleted.id === appointment.id)
              )
            );
            
            // Force refresh modalAppointments from database to ensure UI updates
            const refreshedAppointmentsSnap = await getDoc(appointmentsRef);
            if (refreshedAppointmentsSnap.exists()) {
              const refreshedData = refreshedAppointmentsSnap.data();
              const refreshedAppointments = Object.entries(refreshedData).map(([id, value]) => ({
                id,
                ...value,
                patientDisplay: value.patientName || value.email || value.patientEmail || value.userId || "",
              }));
              setModalAppointments(refreshedAppointments);
            } else {
              setModalAppointments([]);
            }
          }
        }
      }
      
      let updatedSlots;
      if (isCurrentlyUnavailable) {
        // Make slot available
        updatedSlots = currentSlots.filter(slot => slot !== timeSlotToToggle);
      } else {
        // Make slot unavailable
        updatedSlots = [...currentSlots, timeSlotToToggle];
      }

      // Update Firestore with dentist-specific data structure
      const timeSlotsRef = doc(db, "unavailableTimeSlots", dateStr);
      const updateData = {
        [selectedModalDentist]: updatedSlots
      };
      
      await setDoc(timeSlotsRef, updateData, { merge: true });
      
      // Update local state for modal
      setUnavailableTimeSlots(updatedSlots);

      // Close dialog and reset state
      setShowTimeSlotDialog(false);
      setTimeSlotToToggle(null);
      setTimeSlotAppointment(null);

    } catch (error) {
      console.error("Error updating time slot availability:", error);
    } finally {
      setIsMarkingTimeSlotUnavailable(false);
    }
  };

  // Cancel time slot toggle
  const cancelTimeSlotToggle = () => {
    setShowTimeSlotDialog(false);
    setTimeSlotToToggle(null);
    setTimeSlotAppointment(null);
  };

  // Fetch closed days on component mount
  useEffect(() => {
    fetchClosedDays();
    // Note: Past appointments are cleaned up automatically in the real-time listener (line 1666)
  }, []);

  // Real-time listener for unavailable time slots in modal
  useEffect(() => {
    if (!selectedModalDate || !selectedModalDentist) {
      setUnavailableTimeSlots([]);
      return;
    }
    
    const year = selectedModalDate.getFullYear();
    const month = String(selectedModalDate.getMonth() + 1).padStart(2, '0');
    const day = String(selectedModalDate.getDate()).padStart(2, '0');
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
      return; // Don't set up listener for closed dates
    }
    
    const timeSlotsRef = doc(db, "unavailableTimeSlots", dateStr);
    
    const unsubscribe = onSnapshot(timeSlotsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        
        // For modal, show the selected dentist's slots
        const slots = data[selectedModalDentist] || [];
        setUnavailableTimeSlots(slots);
      } else {
        setUnavailableTimeSlots([]);
      }
    });
    
    return () => unsubscribe();
  }, [selectedModalDate, selectedModalDentist, closedDays]);

  // Real-time listener for unavailable time slots in main appointment table
  useEffect(() => {
    if (!selectedDate) return;
    if (!selectedDateAppointment) return;
    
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
      setMainAppointmentUnavailableSlots(allTimeSlots);
      return; // Don't set up listener for closed dates
    }
    
    const timeSlotsRef = doc(db, "unavailableTimeSlots", dateStr);
    
    const unsubscribe = onSnapshot(timeSlotsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        const dentistId = selectedDentist;
        
        // For main appointment table, show the selected dentist's slots
        const allUnavailableSlots = data[dentistId] || [];
        
        setMainAppointmentUnavailableSlots(allUnavailableSlots);
      } else {
        setMainAppointmentUnavailableSlots([]);
      }
    });
    
    return () => unsubscribe();
  }, [selectedDateAppointment, selectedDentist, closedDays]);

  // Real-time listener for appointments in the Mark Date modal
  useEffect(() => {
    if (!dateToToggle) return;
    
    const year = dateToToggle.getFullYear();
    const month = String(dateToToggle.getMonth() + 1).padStart(2, '0');
    const day = String(dateToToggle.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    const appointmentsRef = doc(db, "appointments", dateStr);
    
    const unsubscribe = onSnapshot(appointmentsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        const appointments = Object.values(data).filter(appointment => 
          appointment && appointment.date === dateStr
        );
        setDateAppointments(appointments);
      } else {
        setDateAppointments([]);
      }
    });
    
    return () => unsubscribe();
  }, [dateToToggle]);

  // Fetch appointments for the modal date when it changes
  useEffect(() => {
    if (!selectedModalDate) return;
    const formattedDate = new Date(selectedModalDate.getTime() - selectedModalDate.getTimezoneOffset() * 60000)
      .toISOString()
      .split("T")[0];
    
    
    const appointmentsRef = doc(db, "appointments", formattedDate);

    const unsubscribe = onSnapshot(appointmentsRef, async (snapshot) => {
      
      const data = snapshot.data();
      const modalAppointments = data
        ? Object.entries(data).map(([id, value]) => ({
            id,
            ...value,
            patientDisplay: value.patientName || value.email || value.patientEmail || value.userId || "",
          }))
        : [];
      
      
      
      // Update the modal appointments state for conflict checking
      setModalAppointments(modalAppointments);
    });
    return unsubscribe;
  }, [selectedModalDate]);

  // Fetch ALL appointments from ALL dates for badge display with real-time updates
  useEffect(() => {
    if (!selectedDate) {
      setAppointments([]);
      return;
    }
    if (!selectedDateAppointment) {
      setAppointments([]);
      return;
    }
    
    const formattedDate = new Date(selectedDateAppointment.toDate().getTime() - selectedDateAppointment.toDate().getTimezoneOffset() * 60000)
      .toISOString()
      .split("T")[0];
    
    const appointmentsRef = doc(db, "appointments", formattedDate);
    
    const unsubscribe = onSnapshot(appointmentsRef, (snapshot) => {
      const data = snapshot.data();
      const appointments = data
        ? Object.entries(data).map(([id, value]) => ({
            id,
            ...value,
            patientDisplay: value.patientName || value.email || value.patientEmail || value.userId || "",
          }))
        : [];
      
      setAppointments(appointments);
    });
    
    return () => unsubscribe();
  }, [selectedDateAppointment]);

  // Fetch ALL appointments from ALL dates for badge display with real-time updates
  useEffect(() => {
    const appointmentsCollection = collection(db, "appointments");
    
    const unsubscribe = onSnapshot(appointmentsCollection, async (snapshot) => {
      const allAppointmentsData = [];
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Set to start of today
      const todayStr = today.toISOString().split('T')[0]; // Format: YYYY-MM-DD
      
      snapshot.forEach((docSnapshot) => {
        const dateStr = docSnapshot.id; // The document ID is the date
        const data = docSnapshot.data();
        
        if (data) {
          Object.entries(data).forEach(([id, value]) => {
            allAppointmentsData.push({
              id,
              date: dateStr, // Add the date to each appointment
              ...value,
              patientDisplay: value.patientName || value.email || value.patientEmail || value.userId || "",
            });
          });
        }
      });
      
      setAllAppointments(allAppointmentsData);
      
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

    return unsubscribe;
  }, []);

  // Generate unavailable time slots for display in appointment list
  const generateUnavailableTimeSlotsForDisplay = () => {
    if (!selectedDate) return [];
    if (!selectedDateAppointment) return [];
    
    const year = selectedDateAppointment.toDate().getFullYear();
    const month = String(selectedDateAppointment.toDate().getMonth() + 1).padStart(2, '0');
    const day = String(selectedDateAppointment.toDate().getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    // Get unavailable slots for this date
    return unavailableTimeSlots.map(timeSlot => {
      // Extract start time from the time slot range (e.g., "9:00 AM - 9:30 AM" -> "9:00 AM")
      const startTime = timeSlot.split(' - ')[0];
      
      return {
        id: `unavailable-${dateStr}-${timeSlot}`,
        time: startTime, // Use only the start time for sorting
        startTime: startTime,
        endTime: timeSlot.split(' - ')[1], // Extract end time
        patientDisplay: "Unavailable",
        service: "Time Slot Unavailable",
        status: "Unavailable",
        dentist: "N/A",
        isUnavailableSlot: true
      };
    });
  };


  // fetch appointments for the selected date and count pending per dentist
  useEffect(() => {
    if (!selectedDateAppointment) return;
    const formattedDate = new Date(selectedDateAppointment.toDate().getTime() - selectedDateAppointment.toDate().getTimezoneOffset() * 60000)
      .toISOString()
      .split("T")[0];
    const appointmentsRef = doc(db, "appointments", formattedDate);

    const unsubscribe = onSnapshot(appointmentsRef, async (snapshot) => {
      const data = snapshot.data();
      const allAppointments = data
        ? Object.entries(data).map(([id, value]) => ({
            id,
            ...value,
            patientDisplay: value.patientName || value.email || value.patientEmail || value.userId || "",
          }))
        : [];
      setAppointments(allAppointments);

      // Count pending per dentist (by display name)
      const counts = {};
      allAppointments.forEach((appt) => {
        if (appt.status === "Pending" || appt.status === "New") {
          counts[appt.dentist] = (counts[appt.dentist] || 0) + 1;
        }
      });
      setPendingCounts(counts);

      // Auto-adjust pending appointments to fill gaps (run on every real-time update)
      if (allAppointments.length > 0) {
        // Use setTimeout to avoid infinite loops and ensure the state is updated first
        setTimeout(async () => {
          await autoAdjustPendingAppointments(allAppointments, formattedDate);
        }, 100);
      }
    });
    return unsubscribe;
  }, [selectedDateAppointment]);

  // Get unavailable time slots for a specific dentist on a specific date
  const getDentistUnavailableSlots = async (date, dentistId) => {
    if (!date) return [];
    return await fetchUnavailableTimeSlots(date, dentistId);
  };

  // Generate time slots for main appointment table with dentist-specific unavailable slots
  const generateMainAppointmentTimeSlots = (appointments, dentistId) => {
    const timeSlots = [];
    const officeStartTime = 9 * 60; // 9:00 AM
    const officeEndTime = 18 * 60; // 6:00 PM
    const slotInterval = 30; // 30-minute intervals


    // Sort appointments by start time
    const sortedAppointmentsByTime = [...appointments].sort((a, b) => {
      const aStart = timeToMinutes(a.startTime || a.time);
      const bStart = timeToMinutes(b.startTime || b.time);
      return aStart - bStart;
    });

    // First, create slots for all appointments at their original times
    const appointmentSlots = [];
    sortedAppointmentsByTime.forEach(appointment => {
      const apptStart = timeToMinutes(appointment.startTime || appointment.time);
      const apptEnd = apptStart + (appointment.duration || 30);
      
      // Convert start time to 12-hour format with AM/PM
      const startHours = Math.floor(apptStart / 60);
      const startMinutes = apptStart % 60;
      const startAmpm = startHours >= 12 ? 'PM' : 'AM';
      const startDisplayHours = startHours % 12 || 12;
      const startTimeStr = `${startDisplayHours}:${startMinutes.toString().padStart(2, '0')} ${startAmpm}`;
      
      // Convert end time to 12-hour format with AM/PM
      const endHours = Math.floor(apptEnd / 60);
      const endMinutes = apptEnd % 60;
      const endAmpm = endHours >= 12 ? 'PM' : 'AM';
      const endDisplayHours = endHours % 12 || 12;
      const endTimeStr = `${endDisplayHours}:${endMinutes.toString().padStart(2, '0')} ${endAmpm}`;
      
      // Create full slot range string
      const timeStr = `${startTimeStr} - ${endTimeStr}`;
      
      appointmentSlots.push({ 
        start: apptStart, 
        end: apptEnd, 
        timeStr, 
        appointment: appointment,
        extendsBeyond5PM: apptEnd > officeEndTime
      });
    });

    // Sort appointment slots by start time
    appointmentSlots.sort((a, b) => a.start - b.start);

    // Merge overlapping appointments into continuous blocks
    const mergedBlocks = [];
    let currentBlock = null;
    
    appointmentSlots.forEach(slot => {
      if (!currentBlock) {
        // Start a new block
        currentBlock = {
          start: slot.start,
          end: slot.end,
          appointments: [slot]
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
          appointments: [slot]
        };
      }
    });
    
    // Don't forget the last block
    if (currentBlock) {
      mergedBlocks.push(currentBlock);
    }

    // Now create time slots from merged blocks
    mergedBlocks.forEach(block => {
      // Add all appointments in this block
      block.appointments.forEach(appointmentSlot => {
        timeSlots.push(appointmentSlot);
      });
    });

    // Sort all slots by start time
    timeSlots.sort((a, b) => a.start - b.start);

    // Now create available slots in the gaps between merged blocks
    let currentTime = officeStartTime;
    
    mergedBlocks.forEach(block => {
      // Add available slots before this block
      while (currentTime < block.start) {
        const end = Math.min(currentTime + slotInterval, block.start);
        const slotDuration = end - currentTime;
        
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
          
        // Only add slot if it's at least 30 minutes (skip partial slots between appointments)
        if (slotDuration >= 30) {
          timeSlots.push({ start: currentTime, end, timeStr, appointment: null });
        }
        currentTime = end;
      }
      
      // Move currentTime to the end of this block
      currentTime = block.end;
    });

    // Add remaining available slots after the last appointment
    while (currentTime < officeEndTime) {
      const end = Math.min(currentTime + slotInterval, officeEndTime);
      const slotDuration = end - currentTime;
      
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
      
      // Check if this is the last possible slot (ends at office closing time)
      const isLastSlot = end >= officeEndTime;
      
      // Only add slot if: it's full 30 minutes OR it's the last slot of the day
      // Skip slots less than 30 minutes that are NOT the last slot (clinic accommodates last slot even if < 30 min)
      if (slotDuration >= 30 || isLastSlot) {
        timeSlots.push({ start: currentTime, end, timeStr, appointment: null });
      }
      currentTime = end;
    }

    // Sort all slots by start time again (after adding available slots)
    timeSlots.sort((a, b) => a.start - b.start);

    // Remove duplicates based on timeStr
    const uniqueTimeSlots = [];
    const seenTimeStrs = new Set();
    
    for (const slot of timeSlots) {
      if (!seenTimeStrs.has(slot.timeStr)) {
        // Include all slots (appointments and valid available slots)
        // Note: Available slots < 30 min between appointments are already filtered out
        // Last slot of day is kept even if < 30 min (clinic accommodates patients extending beyond 6 PM)
        seenTimeStrs.add(slot.timeStr);
        uniqueTimeSlots.push(slot);
      }
    }

    return uniqueTimeSlots;
  };

  // Helper to get dentist display name from UID
  const getDentistDisplayNameFromUID = (uid) => {
    const dentist = dentists.find(d => d.uid === uid);
    if (!dentist) return "Unknown Dentist";
    return `Dr. ${dentist.firstName} ${dentist.lastName}`;
  };

  // Helper to get dentist display name
  const getDentistDisplayName = (dentist) => {
    if (!dentist) return "";
    return `Dr. ${dentist.firstName} ${dentist.lastName}`;
  };

  // Filter appointments by status and group by dentist
  const getFilteredAppointmentsByDentist = () => {
    console.log("getFilteredAppointmentsByDentist called with:", { showAllBookedAppointments, showPendingAppointments, showConfirmedAppointments });
    
    if (!showAllBookedAppointments && !showPendingAppointments && !showConfirmedAppointments) {
      console.log("No filters active, returning null");
      return null; // No filters active
    }

    const year = selectedDateAppointment.toDate().getFullYear();
    const month = String(selectedDateAppointment.toDate().getMonth() + 1).padStart(2, '0');
    const day = String(selectedDateAppointment.toDate().getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;

    console.log("Looking for appointments on date:", dateStr);
    console.log("Total appointments:", appointments.length);

    // Get all appointments for the selected date
    const dateAppointments = appointments.filter(appointment => appointment.date === dateStr);
    console.log("Appointments for selected date:", dateAppointments.length);

    // Filter by status based on active checkboxes
    let filteredAppointments = [];
    
    if (showAllBookedAppointments) {
      // Show all booked appointments (pending and confirmed)
      filteredAppointments = dateAppointments.filter(appointment => 
        appointment.status === "Pending" || appointment.status === "pending" ||
        appointment.status === "Confirmed" || appointment.status === "confirmed" ||
        appointment.status === "New" || appointment.status === "new"
      );
    } else {
      // Show specific status based on individual checkboxes
      if (showPendingAppointments) {
        const pendingAppointments = dateAppointments.filter(appointment => 
          appointment.status === "Pending" || appointment.status === "pending" ||
          appointment.status === "New" || appointment.status === "new"
        );
        filteredAppointments = [...filteredAppointments, ...pendingAppointments];
      }
      
      if (showConfirmedAppointments) {
        const confirmedAppointments = dateAppointments.filter(appointment => 
          appointment.status === "Confirmed" || appointment.status === "confirmed"
        );
        filteredAppointments = [...filteredAppointments, ...confirmedAppointments];
      }
    }

    // Group appointments by dentist
    const groupedByDentist = {};
    
    filteredAppointments.forEach(appointment => {
      const dentistName = appointment.dentist || "Unknown Dentist";
      if (!groupedByDentist[dentistName]) {
        groupedByDentist[dentistName] = [];
      }
      groupedByDentist[dentistName].push(appointment);
    });

    // Sort appointments within each dentist group by time
    Object.keys(groupedByDentist).forEach(dentistName => {
      groupedByDentist[dentistName].sort((a, b) => {
        const timeA = timeToMinutes(a.startTime || a.time);
        const timeB = timeToMinutes(b.startTime || b.time);
        return timeA - timeB;
      });
    });

    return groupedByDentist;
  };

  // Function to check if a specific dentist has a time slot marked as unavailable
  const checkDentistSlotUnavailable = (dentistId, timeStr) => {
    // Check if this specific dentist has this time slot in their unavailable slots
    const dentistSlots = individualDentistUnavailableSlots[dentistId] || [];
    return dentistSlots.includes(timeStr);
  };

  // Get comprehensive status of all dentists for multiple time slots
  const getComprehensiveDentistStatuses = async (date, timeSlots) => {
    if (!date || !timeSlots || timeSlots.length === 0) return [];
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    // Check if the date is closed
    const isDateClosed = closedDays.includes(dateStr);
    
    try {
      const timeSlotsRef = doc(db, "unavailableTimeSlots", dateStr);
      const timeSlotsSnap = await getDoc(timeSlotsRef);
      
      const dentistStatuses = [];
      
      // Check the selected dentist's status for all selected time slots
      const dentistsToCheck = dentists.filter(dentist => dentist.uid === selectedModalDentist);
      
      for (const dentist of dentistsToCheck) {
        const dentistSlots = timeSlotsSnap.exists() ? 
          (timeSlotsSnap.data()[dentist.uid] || []) : [];
        
        const dentistInfo = {
          dentist,
          displayName: getDentistDisplayName(dentist),
          timeSlotDetails: []
        };
        
        // Check each selected time slot for this dentist
        for (const timeSlot of timeSlots) {
          // Check if dentist has appointments for this time slot
          const hasAppointment = await checkTimeSlotForBookedAppointment(timeSlot, date, dentist.uid);
          
          let status = "Available";
          let reason = "";
          
          // If date is closed, all slots are unavailable
          if (isDateClosed) {
            status = "Unavailable";
            reason = "Clinic is closed on this date";
          } else if (dentistSlots.includes(timeSlot)) {
            status = "Unavailable";
            reason = "Marked as unavailable by dentist";
          } else {
            status = "Available";
            reason = hasAppointment ? `Has ${hasAppointment.status} appointment` : "No conflicts";
          }
          
          dentistInfo.timeSlotDetails.push({
            timeSlot,
            status,
            reason,
            appointment: hasAppointment || null
          });
        }
        
        dentistStatuses.push(dentistInfo);
      }
      
      return dentistStatuses;
    } catch (error) {
      console.error("Error getting comprehensive dentist statuses:", error);
      return [];
    }
  };

  // Get status of all dentists for a specific time slot
  const getDentistStatusesForTimeSlot = async (date, timeSlot) => {
    if (!date || !timeSlot) return [];
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    // Check if the date is closed
    const isDateClosed = closedDays.includes(dateStr);
    
    try {
      const timeSlotsRef = doc(db, "unavailableTimeSlots", dateStr);
      const timeSlotsSnap = await getDoc(timeSlotsRef);
      
      const dentistStatuses = [];
      
      // Check each dentist's status
      for (const dentist of dentists) {
        const dentistSlots = timeSlotsSnap.exists() ? 
          (timeSlotsSnap.data()[dentist.uid] || []) : [];
        
        // Check if dentist has appointments for this time slot
        const hasAppointment = await checkTimeSlotForBookedAppointment(timeSlot, date, dentist.uid);
        
        let status = "Available";
        let reason = "";
        
        // If date is closed, all slots are unavailable
        if (isDateClosed) {
          status = "Unavailable";
          reason = "Clinic is closed on this date";
        } else if (dentistSlots.includes(timeSlot)) {
          status = "Unavailable";
          reason = "Marked as unavailable";
        } else if (hasAppointment) {
          status = hasAppointment.status;
          reason = `Has ${hasAppointment.status} appointment`;
        } else {
          status = "Available";
          reason = "No conflicts";
        }
        
        dentistStatuses.push({
          dentist,
          displayName: getDentistDisplayName(dentist),
          status,
          reason,
          appointment: hasAppointment || null
        });
      }
      
      return dentistStatuses;
    } catch (error) {
      console.error("Error getting dentist statuses:", error);
      return [];
    }
  };

  // Filter appointments by selected dentist and exclude cancelled appointments
  const filteredAppointments = selectedDentist && selectedDentist !== ""
    ? appointments.filter((appt) => {
        // Skip cancelled appointments
        if (appt.status === "Cancelled" || appt.status === "cancelled") {
          return false;
        }
        
        // If selectedDentist is a UID, compare with dentist UID
        // If it's a display name (for backward compatibility), compare with display name
        const dentist = dentists.find(d => d.uid === selectedDentist);
        if (dentist) {
          // First try to match by dentistId field (more reliable)
          if (appt.dentistId && appt.dentistId === dentist.uid) {
            return true;
          }
          // Fallback to display name matching
          const displayName = getDentistDisplayName(dentist);
          return appt.dentist === displayName;
        }
        return appt.dentist === selectedDentist;
      })
    : [];

  // handle date change
  const handleDateChange = (date) => setSelectedDateAppointment(date);

  // Handle appointment removal confirmation
  const handleRemoveAppointment = (id) => {
    const appointment = appointments.find((appt) => appt.id === id);
    setAppointmentToRemove(appointment);
    setShowRemoveConfirmation(true);
  };

  // Format date as MM-DD-YYYY
  const formatDateMMDDYYYY = (dateStr) => {
    if (!dateStr) return "";
    const [year, month, day] = dateStr.split("-");
    return `${month}-${day}-${year}`;
  };

  // Format date as "October 31, 2025"
  const formatDateLong = (dateStr) => {
    if (!dateStr) return "";
    const [year, month, day] = dateStr.split("-");
    const date = new Date(year, month - 1, day);
    const monthNames = ["January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"];
    return `${monthNames[date.getMonth()]} ${day}, ${year}`;
  };

function ServerDay(props) {
  const { day, outsideCurrentMonth, ...other } = props;

  // Get appointment counts for this day
  const appointmentCounts = getAppointmentCountsForDate(day.toDate());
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

  // Handle appointment removal
  const confirmRemoveAppointment = async () => {
    if (!appointmentToRemove) return;

    const formattedDate = new Date(selectedDateAppointment.toDate().getTime() - selectedDateAppointment.toDate().getTimezoneOffset() * 60000)
      .toISOString()
      .split("T")[0];
    const appointmentRef = doc(db, "appointments", formattedDate);

    try {
      // Delete the appointment
      await updateDoc(appointmentRef, {
        [appointmentToRemove.id]: deleteField()
      });
      
      setAppointments((prev) => prev.filter((appointment) => appointment.id !== appointmentToRemove.id));
      
      // Update allAppointments state to remove the appointment from calendar badges
      setAllAppointments((prev) => prev.filter((appointment) => appointment.id !== appointmentToRemove.id));

      // Get the remover's name with appropriate title based on role and gender
      let removerName = "Clinic Personnel";
      if (userDetails) {
        const userRole = userDetails.role || userDetails.userType || "";
        const gender = userDetails.gender || "";
        // Remove any existing title prefixes from firstName/lastName
        let firstName = userDetails.firstName || "";
        let lastName = userDetails.lastName || "";
        
        // Strip common prefixes if they exist
        firstName = firstName.replace(/^(Dr\.|Mr\.|Mrs\.|Ms\.)\s*/i, "").trim();
        
        const fullName = `${firstName} ${lastName}`.trim();
        
        if (userRole === "DentistOwner" || userRole === "AssociateDentist") {
          removerName = `Dr. ${fullName}`;
        } else if (userRole === "ClinicStaff") {
          // Use gender-specific title for clinic staff
          if (gender.toLowerCase() === "male") {
            removerName = `Mr. ${fullName}`;
          } else if (gender.toLowerCase() === "female") {
            removerName = `Mrs. ${fullName}`;
          } else {
            // Use combined format for other genders or if gender is not specified
            removerName = `Mr./Mrs. ${fullName}`;
          }
        } else {
          removerName = fullName;
        }
      }

      // Format date as MM-DD-YYYY (for patient notification)
      const formattedDateDisplay = formatDateMMDDYYYY(formattedDate);
      
      // Format date as "October 31, 2025" (for personnel notification)
      const formattedDateLong = formatDateLong(formattedDate);
      
      // Format appointment time
      const appointmentTime = appointmentToRemove?.startTime && appointmentToRemove?.endTime 
        ? `${formatTimeConsistent(appointmentToRemove.startTime)} - ${formatTimeConsistent(appointmentToRemove.endTime)}`
        : "N/A";

      // Format time for notifications (from X to Y)
      const startTime = appointmentToRemove?.startTime ? formatTimeConsistent(appointmentToRemove.startTime) : "N/A";
      const endTime = appointmentToRemove?.endTime ? formatTimeConsistent(appointmentToRemove.endTime) : "N/A";

      // Build reason text for patient - always show reason, use N/A if not provided
      const reasonText = removalReason.trim() ? ` Reason: ${removalReason.trim()}` : " Reason: N/A";

      // Build reason text for personnel - always show reason, use N/A if not provided
      const reasonTextPersonnel = removalReason.trim() ? ` Reason: ${removalReason.trim()}` : " Reason: N/A";

      // Add notification for the patient
      // Check for uid, userId, or patientId (appointments may use different field names)
      const patientUid = appointmentToRemove?.uid || appointmentToRemove?.userId || appointmentToRemove?.patientId;
      if (patientUid) {
        const patientMessage = `Your appointment on ${formattedDateLong}, from ${startTime} to ${endTime} has been removed.${reasonText}`;
        addNotification(patientUid, patientMessage);
      }

      // Notify personnel about the removal (DentistOwner, AssociateDentist, and ClinicStaff)
      const usersRef = collection(db, "users");
      const usersSnapshot = await getDocs(usersRef);
      const patientName = appointmentToRemove?.patientDisplay || appointmentToRemove?.patientName || "A patient";
      
      usersSnapshot.forEach((docu) => {
        const data = docu.data();
        if (
          (data.userType === "DentistOwner" || data.role === "DentistOwner" ||
          data.userType === "AssociateDentist" || data.role === "AssociateDentist" ||
          data.userType === "ClinicStaff" || data.role === "ClinicStaff") &&
          (data.emailVerified === "Yes" || data.emailVerified === true)
        ) {
          const personnelMessage = `The appointment for ${patientName} on ${formattedDateLong}, from ${startTime} to ${endTime} has been removed by ${removerName}.${reasonTextPersonnel}`;
          addNotification(docu.id, personnelMessage);
        }
      });

      // Close the confirmation modal and reset reason
      setShowRemoveConfirmation(false);
      setAppointmentToRemove(null);
      setRemovalReason("");

    } catch (error) {
      console.error("Error removing appointment:", error);
    }
  };

  // Cancel removal
  const cancelRemoveAppointment = () => {
    setShowRemoveConfirmation(false);
    setAppointmentToRemove(null);
    setRemovalReason("");
  };

  // Handle viewing insurance details
  const handleViewInsuranceDetails = (appointment) => {
    setInsuranceDetails(appointment.insuranceDetails);
    setShowInsuranceForm(true);
  };

  const handleInsuranceClose = () => {
    setShowInsuranceForm(false);
    setInsuranceDetails(null);
  };

  function formatTimeConsistent(timeStr) {
    if (!timeStr) return "N/A";
    if (timeStr.includes('AM') || timeStr.includes('PM')) {
      return timeStr;
    }
    if (timeStr.includes(':')) {
      const [hours, minutes] = timeStr.split(':');
      const hour = parseInt(hours, 10);
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const displayHour = hour % 12 || 12;
      const displayMinutes = minutes.padStart(2, '0');
      return `${displayHour}:${displayMinutes} ${ampm}`;
    }
    return timeStr;
  }

  // Convert 12-hour format to 24-hour format for HTML time input
  const convertTo24HourFormat = (timeStr) => {
    if (!timeStr) return "";
    
    // If already in 24-hour format (HH:MM), return as is
    if (timeStr.match(/^\d{1,2}:\d{2}$/)) {
      return timeStr;
    }
    
    // If in 12-hour format (H:MM AM/PM), convert to 24-hour
    if (timeStr.match(/^\d{1,2}:\d{2}\s?(AM|PM)$/i)) {
      const [time, period] = timeStr.split(/\s?(AM|PM)$/i);
      const [hours, minutes] = time.split(':');
      let hour24 = parseInt(hours);
      
      if (period.toUpperCase() === 'PM' && hour24 !== 12) {
        hour24 += 12;
      } else if (period.toUpperCase() === 'AM' && hour24 === 12) {
        hour24 = 0;
      }
      
      return `${hour24.toString().padStart(2, '0')}:${minutes}`;
    }
    
    return timeStr;
  };

  // Handle opening the edit form
  const handleEditAppointment = (appointment) => {
    let servicesArray = [];
    if (appointment.services && Array.isArray(appointment.services)) {
      if (appointment.services.length > 0 && typeof appointment.services[0] === 'object') {
        servicesArray = appointment.services;
      } else {
        servicesArray = appointment.services.map(service => {
          let price = "";
          if (appointment.servicePrices && appointment.servicePrices[service]) {
            price = appointment.servicePrices[service];
          }
          return { name: service, price: price };
        });
      }
    }

    // Use existing duration or default to 30 minutes
    const existingDuration = appointment.duration || 30;
    const startTime = appointment.startTime || appointment.time;
    const startTime24Hour = convertTo24HourFormat(startTime);
    const startMinutes = timeToMinutes(startTime);
    const endMinutes = startMinutes + existingDuration;
    const calculatedEndTime = minutesToTime(endMinutes);

    setEditFormData({ 
      ...appointment, 
      services: servicesArray,
      startTime: startTime24Hour, // Convert to 24-hour format for the input field
      endTime: appointment.endTime || calculatedEndTime,
      duration: existingDuration || "" // Allow empty duration for manual entry
    });
    
    const initialPrices = {};
    servicesArray.forEach(serviceObj => {
      initialPrices[serviceObj.name] = serviceObj.price;
    });
    setServicePrices(initialPrices);
    setEditingAppointmentId(appointment.id);
    setShowEditForm(true);
  };

  // Handle edit form submission
  const handleEditFormSubmit = async (formData) => {
    if (editingAppointmentId) {
      const formattedDate = new Date(selectedDateAppointment.toDate().getTime() - selectedDateAppointment.toDate().getTimezoneOffset() * 60000)
        .toISOString()
        .split("T")[0];
      const appointmentRef = doc(db, "appointments", formattedDate);

      // Find the original appointment
      const originalAppointment = appointments.find((appt) => appt.id === editingAppointmentId);

      // Only validate service prices if status is "Completed"
      if (formData.status === "Completed") {
        const missingPrices = editFormData.services.filter(serviceObj => 
          !servicePrices[serviceObj.name] || servicePrices[serviceObj.name] === "" || Number(servicePrices[serviceObj.name]) <= 0
        );
        if (missingPrices.length > 0) {
          alert(`Please enter valid prices for all selected services: ${missingPrices.map(s => s.name).join(", ")}`);
          return;
        }
      }

      try {
        // Prepare update data
        const updateData = { ...formData };
        const totalBill = Object.values(servicePrices).reduce((sum, price) => {
          return sum + (Number(price) || 0);
        }, 0);

        if (formData.status === "Completed") {
          const servicesWithPrices = editFormData.services.map(serviceObj => ({
            name: serviceObj.name,
            price: servicePrices[serviceObj.name] || "0"
          }));
          updateData.services = servicesWithPrices;
          updateData.totalBill = totalBill;
        }
        
        // Ensure dentistRemarks is included in updateData
        // ALWAYS include dentistRemarks in the update, even if empty
        updateData.dentistRemarks = editFormData.dentistRemarks || "";
        
        delete updateData.bill;

        // Check if services, start time, or duration changed - if so, adjust appointment times
        const servicesChanged = JSON.stringify(originalAppointment.services) !== JSON.stringify(updateData.services);
        const startTimeChanged = (originalAppointment.startTime || originalAppointment.time) !== (updateData.startTime || updateData.time);
        const durationChanged = (originalAppointment.duration || 30) !== (updateData.duration || 30);
        
        if (servicesChanged || startTimeChanged || durationChanged) {
          // Use the new adjustment logic
          await adjustAppointmentTimes(updateData, originalAppointment);
        } else {
          // Update the appointment in the database using dot notation
          const updateDataWithPath = {};
          Object.keys(updateData).forEach(key => {
            updateDataWithPath[`${editingAppointmentId}.${key}`] = updateData[key];
          });

          await updateDoc(appointmentRef, updateDataWithPath);
        }

        // Calculate start and end times for notifications
        let formattedStartTime = "N/A";
        let formattedEndTime = "N/A";
        if (originalAppointment) {
          if (originalAppointment.startTime) {
            formattedStartTime = formatTimeConsistent(originalAppointment.startTime);
            formattedEndTime = originalAppointment.endTime
              ? formatTimeConsistent(originalAppointment.endTime)
              : "N/A";
          } else if (originalAppointment.time) {
            formattedStartTime = formatTimeConsistent(originalAppointment.time);
            formattedEndTime = "N/A";
          }
        }

        // Notify on status change
        const patientUid = originalAppointment.uid || originalAppointment.userId || originalAppointment.patientId;
        if (originalAppointment && originalAppointment.status !== formData.status) {
          // Format date as "October 31, 2025"
          const formattedDateLong = formatDateLong(formattedDate);
          
          // Get insurance information
          const hasInsurance = originalAppointment.hasInsurance || formData.hasInsurance;
          const insuranceCompany = hasInsurance ? (originalAppointment.insuranceDetails?.companyName || formData.insuranceDetails?.companyName || "Yes") : "None";
          
          let message = "";
          if (formData.status === "Confirmed") {
            message = `Your appointment on ${formattedDateLong}, from ${formattedStartTime} to ${formattedEndTime} has been confirmed\nInsurance: ${insuranceCompany}`;
          } else if (formData.status === "Completed") {
            message = `Your appointment on ${formattedDateLong}, from ${formattedStartTime} to ${formattedEndTime} has been marked as completed. Thank you for visiting!\nInsurance: ${insuranceCompany}`;
          } else if (formData.status === "Pending") {
            // Get the previous status for the message
            const previousStatus = originalAppointment.status ? originalAppointment.status.toLowerCase() : "confirmed";
            message = `The status of your appointment on ${formattedDateLong}, from ${formattedStartTime} to ${formattedEndTime} has been updated from ${previousStatus} to pending while our clinic verifies your booking details.\nInsurance: ${insuranceCompany}`;
          }
          if (message && patientUid) {
            await addNotification(patientUid, message);
          }
        }

        // Notify on dentist remarks change
        if (originalAppointment && originalAppointment.dentistRemarks !== formData.dentistRemarks) {
          // Format date as "October 31, 2025"
          const formattedDateLong = formatDateLong(formattedDate);
          const remarksMessage = `Your dentist has updated the remarks for your appointment on ${formattedDateLong}, from ${formattedStartTime} to ${formattedEndTime}: '${formData.dentistRemarks || "No remarks"}'`;
          if (patientUid) {
            await addNotification(patientUid, remarksMessage);
          }
        }

        // --- Notify all personnel (DentistOwner, AssociateDentist, and ClinicStaff) on status change ---
        // Only notify if status was actually changed
        if (originalAppointment && originalAppointment.status !== formData.status && formData.status) {
          const usersRef = collection(db, "users");
          const usersSnapshot = await getDocs(usersRef);
          
          // Format date as "October 31, 2025"
          const formattedDateLong = formatDateLong(formattedDate);
          
          // Get editor's name with appropriate title based on role and gender
          let editorNameWithTitle = "A personnel";
          if (userDetails) {
            const userRole = userDetails.role || userDetails.userType || "";
            const fullName = `${userDetails.firstName} ${userDetails.lastName}`;
            const gender = userDetails.gender || "";
            
            if (userRole === "DentistOwner" || userRole === "AssociateDentist") {
              editorNameWithTitle = `Dr. ${fullName}`;
            } else if (userRole === "ClinicStaff") {
              // Use gender-specific title for clinic staff
              if (gender.toLowerCase() === "male") {
                editorNameWithTitle = `Mr. ${fullName}`;
              } else if (gender.toLowerCase() === "female") {
                editorNameWithTitle = `Mrs. ${fullName}`;
              } else {
                // Use combined format for other genders or if gender is not specified
                editorNameWithTitle = `Mr./Mrs. ${fullName}`;
              }
            } else {
              editorNameWithTitle = fullName;
            }
          }
          
          // Get the status (lowercase for display)
          const statusText = formData.status.toLowerCase();
          
          // Get insurance information
          const hasInsurance = originalAppointment.hasInsurance || formData.hasInsurance;
          const insuranceCompany = hasInsurance ? (originalAppointment.insuranceDetails?.companyName || formData.insuranceDetails?.companyName || "Yes") : "None";
          
          usersSnapshot.forEach((docu) => {
            const data = docu.data();
            if (
              (data.userType === "DentistOwner" || data.role === "DentistOwner" ||
              data.userType === "AssociateDentist" || data.role === "AssociateDentist" ||
              data.userType === "ClinicStaff" || data.role === "ClinicStaff") &&
              (data.emailVerified === "Yes" || data.emailVerified === true)
            ) {
              const patientName = originalAppointment.patientDisplay || originalAppointment.patientName || "a patient";
              addNotification(
                docu.id,
                `${editorNameWithTitle} has set the appointment for ${patientName} on ${formattedDateLong}, to ${statusText}.\nInsurance: ${insuranceCompany}`
              );
            }
          });
        }
        // ------------------------------------------------------------------------

        setAppointments((prevAppointments) =>
          prevAppointments.map((appt) =>
            appt.id === editingAppointmentId ? { ...appt, ...updateData } : appt
          )
        );
        setEditingAppointmentId(null);
        setEditFormData({ services: [] });
        
        // Show success message
        setShowSuccessMessage(true);
        // Hide the success message after 3 seconds and then close the modal
        setTimeout(() => {
          setShowSuccessMessage(false);
          // Close the modal after the success message disappears
          setTimeout(() => {
            setShowEditForm(false);
          }, 500); // Small delay to ensure smooth transition
        }, 3000);
      } catch (error) {
        console.error("Error updating appointment:", error);
      }
    }
  };

  // Handle closing the edit form
  const handleEditClose = () => {
    setShowEditForm(false);
    setEditingAppointmentId(null);
    setEditFormData({ services: [] });
    setServicePrices({});
    setShowSuccessMessage(false);
  };

  // Handle service price change
  const handleServicePriceChange = (serviceName, price) => {
    if (price === "" || (Number(price) >= 0 && !isNaN(Number(price)))) {
      setServicePrices(prev => ({
        ...prev,
        [serviceName]: price
      }));
    }
  };

  // Calculate total bill from service prices
  const calculateTotalBill = () => {
    return Object.values(servicePrices).reduce((sum, price) => {
      return sum + (Number(price) || 0);
    }, 0);
  };

  // Format number with commas
  const formatNumberWithCommas = (number) => {
    return number.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  // Toggle service selection
  const toggleService = (service) => {
    setEditFormData((prevData) => {
      const serviceExists = prevData.services.some(s => s.name === service);
      let updatedServices;
      
      if (serviceExists) {
        updatedServices = prevData.services.filter((s) => s.name !== service);
      } else {
        const newService = { name: service, price: "" };
        updatedServices = [...prevData.services, newService];
      }

      // Keep existing duration, only recalculate end time
      const startTime = prevData.startTime || prevData.time;
      const startMinutes = timeToMinutes(startTime);
      const endMinutes = startMinutes + (prevData.duration || 30);
      const newEndTime = minutesToTime(endMinutes);

      return { 
        ...prevData, 
        services: updatedServices,
        endTime: newEndTime
      };
    });
    
    if (!editFormData.services.some(s => s.name === service)) {
      setServicePrices(prev => ({
        ...prev,
        [service]: ""
      }));
    } else {
      setServicePrices(prev => {
        const newPrices = { ...prev };
        delete newPrices[service];
        return newPrices;
      });
    }
  };

  // Format time in minutes to HH:MM AM/PM format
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

  // Auto-adjust pending appointments to fill gaps (runs on page load and real-time updates)
  const autoAdjustPendingAppointments = async (appointmentsArray, formattedDate) => {
    const appointmentRef = doc(db, "appointments", formattedDate);
    
    // Sort appointments by start time
    const sortedAppointments = [...appointmentsArray].sort((a, b) => {
      const aStart = timeToMinutes(a.startTime || a.time);
      const bStart = timeToMinutes(b.startTime || b.time);
      return aStart - bStart;
    });

    // Start from clinic opening time (9:00 AM = 540 minutes)
    let currentEndMinutes = 540; // 9:00 AM
    const updates = {};
    let hasChanges = false;

    // Process each appointment
    for (let i = 0; i < sortedAppointments.length; i++) {
      const appointment = sortedAppointments[i];
      const appointmentStartMinutes = timeToMinutes(appointment.startTime || appointment.time);
      const appointmentDuration = appointment.duration || 30;
      const appointmentEndMinutes = appointmentStartMinutes + appointmentDuration;

      // Skip pending appointments - they should remain at their selected time
      if (appointment.status === "Pending" || appointment.status === "New") {
        // Just update the current end time to account for this appointment
        currentEndMinutes = Math.max(currentEndMinutes, appointmentEndMinutes);
        continue;
      }

      // For confirmed/completed appointments, just update the current end time
      currentEndMinutes = appointmentEndMinutes;
    }

    // Apply updates if there were changes
    if (hasChanges && Object.keys(updates).length > 0) {
      try {
        await updateDoc(appointmentRef, updates);
      } catch (error) {
        console.error("Error auto-adjusting appointments:", error);
      }
    }
  };

  // Adjust appointment times to maintain 30-minute intervals
  const adjustAppointmentTimes = async (updatedAppointment, originalAppointment) => {
    const formattedDate = new Date(selectedDateAppointment.toDate().getTime() - selectedDateAppointment.toDate().getTimezoneOffset() * 60000)
      .toISOString()
      .split("T")[0];
    
    const appointmentRef = doc(db, "appointments", formattedDate);
    
    // Get all appointments for the date
    const appointmentDoc = await getDoc(appointmentRef);
    if (!appointmentDoc.exists()) return;

    const allAppointments = appointmentDoc.data();
    const appointmentsArray = Object.entries(allAppointments).map(([id, appt]) => ({
      id,
      ...appt
    }));

    // Sort appointments by start time
    appointmentsArray.sort((a, b) => {
      const aStart = timeToMinutes(a.startTime || a.time);
      const bStart = timeToMinutes(b.startTime || b.time);
      return aStart - bStart;
    });

    // Find the index of the updated appointment
    const updatedIndex = appointmentsArray.findIndex(appt => appt.id === updatedAppointment.id);
    if (updatedIndex === -1) return;

    // Use the manually entered duration from the form
    const newDuration = updatedAppointment.duration || 30;
    const startMinutes = timeToMinutes(updatedAppointment.startTime || updatedAppointment.time);
    const newEndMinutes = startMinutes + newDuration;
    
    // Update the appointment with new duration and end time
    const updatedAppointmentData = {
      ...updatedAppointment,
      duration: newDuration,
      endTime: minutesToTime(newEndMinutes),
      // Also update the time field for backward compatibility
      time: updatedAppointment.startTime || updatedAppointment.time
    };

    // Check for conflicts with subsequent appointments
    let currentEndMinutes = newEndMinutes;
    const updates = {};

    // Update subsequent appointments if needed
    for (let i = updatedIndex + 1; i < appointmentsArray.length; i++) {
      const nextAppointment = appointmentsArray[i];
      
      // Skip pending appointments - they should remain at their selected time
      if (nextAppointment.status === "Pending" || nextAppointment.status === "New") {
        // Just update the current end time to account for this appointment's duration
        const nextStartMinutes = timeToMinutes(nextAppointment.startTime || nextAppointment.time);
        const nextDuration = nextAppointment.duration || 30;
        const nextEndMinutes = nextStartMinutes + nextDuration;
        currentEndMinutes = Math.max(currentEndMinutes, nextEndMinutes);
        continue;
      }
      
      // If the next appointment is confirmed/completed, stop adjusting
      // This prevents confirmed appointments from being moved
      break;
    }

    // Add the updated appointment to the updates object
    Object.keys(updatedAppointmentData).forEach(key => {
      updates[`${updatedAppointment.id}.${key}`] = updatedAppointmentData[key];
    });

    // Apply all updates
    if (Object.keys(updates).length > 0) {
      await updateDoc(appointmentRef, updates);
    }
  };

  // Handle start time change and recalculate end time
  const handleStartTimeChange = (newStartTime) => {
    setEditFormData(prevData => {
      const startMinutes = timeToMinutes(newStartTime);
      const endMinutes = startMinutes + (prevData.duration || 30);
      const newEndTime = minutesToTime(endMinutes);

      return {
        ...prevData,
        startTime: newStartTime,
        time: newStartTime, // Keep for backward compatibility
        endTime: newEndTime
      };
    });
  };

  const handleDurationChange = (newDuration) => {
    setEditFormData(prevData => {
      const startTime = prevData.startTime || prevData.time;
      const startMinutes = timeToMinutes(startTime);
      
      // Handle empty or invalid duration
      const duration = newDuration === "" || isNaN(parseInt(newDuration)) ? 30 : parseInt(newDuration);
      const endMinutes = startMinutes + duration;
      const newEndTime = minutesToTime(endMinutes);

      return {
        ...prevData,
        duration: newDuration === "" ? "" : duration, // Keep empty string if user clears the field
        endTime: newEndTime
      };
    });
  };

  // Fetch user details for sidebar profile (search all personnel types)
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const userRef = doc(db, "users", user.uid);
        const snapshot = await getDoc(userRef);
        if (snapshot.exists()) {
          setUserDetails(snapshot.data());
        }
      }
    });
    return () => {
      unsubscribeAuth();
    };
  }, [auth]);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (openMenuId && !event.target.closest('[data-menu-container]')) {
        closeMenu();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [openMenuId]);

  // Function to handle logout
  const handleLogout = () => {
    signOut(auth).then(() => {
      navigate('/', { replace: true });
    });
  };

  // Function to handle menu toggle
  const toggleMenu = (appointmentId) => {
    setOpenMenuId(openMenuId === appointmentId ? null : appointmentId);
  };

  // Function to close menu when clicking outside
  const closeMenu = () => {
    setOpenMenuId(null);
  };

  // Check if any dentist has pending/new appointments
  const anyDentistHasPending = Object.values(pendingCounts).some((count) => count > 0);

  // Get symbol for the selected dentist if they have pending/new appointments
  const selectedDentistHasPending = pendingCounts[selectedDentist] > 0;

  // Sort appointments by time (ascending) - removed unavailable slots from left panel
  const sortedAppointments = [...filteredAppointments].sort((a, b) => {
    // Get the time field to use for sorting (prefer startTime, fallback to time)
    const aTime = a.startTime || a.time;
    const bTime = b.startTime || b.time;
    
    if (!aTime) return 1;
    if (!bTime) return -1;
    
    const aMinutes = timeToMinutes(aTime);
    const bMinutes = timeToMinutes(bTime);
    return aMinutes - bMinutes;
  });

  const boxStylesWrapper = {
    // width: "100%",
    backgroundColor: "#FDF9F3",
    justifyContent: "center",
    alignItems: "center",
  }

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

  return (
    <div>
      {/* CSS for closed days and calendar badges */}
      <style>
        {`
          .closed-day {
            background-color: #ff6b6b !important;
            color: white !important;
            font-weight: bold !important;
            border-radius: 8px !important;
            border: 2px solid #ff6b6b !important;
          }
          .react-calendar__tile.closed-day {
            background-color: #ff6b6b !important;
            color: white !important;
            font-weight: bold !important;
            border-radius: 8px !important;
            border: 2px solid #ff6b6b !important;
          }
          .react-calendar__tile {
            position: relative !important;
          }
          .react-calendar__tile > div {
            position: relative !important;
            width: 100% !important;
            height: 100% !important;
          }
          .react-calendar__tile > div > div {
            position: relative !important;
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
        sx={boxStylesContent}
      >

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
                    text="Manage Appointment"
                    variant="h2"/>
                    
                  </Box>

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
            rowSpacing={3}
            columnSpacing={3}
            sx={{
              width: "100%",
              height: "100vh",
            overflow: "auto",
            // boxShadow: "0 0 5px rgba(0, 0, 0, 0.5)",
              // backgroundColor: "mediumaquamarine",
              borderRadius: "15px",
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
                xs: 12, 
                sm: 12, 
                md: 12, 
                lg: 4, 
                xl: 4 
              }} 
              item
              sx={{
              }}
            >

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
              
            {/* Calendar Card */}
            <div style={{
              background: "white",
              borderRadius: "12px",
              boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
              overflow: "hidden"
            }}>
              <div style={{
                background: "#C5A572",
                color: "#FDF9F3",
                padding: "15px",
                textAlign: "center",
                fontSize: "16px",
                fontWeight: "bold",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}>
                <span>{selectedDateAppointment.toDate().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
                <Box sx={{ display: "flex", gap: 1 }}>
                  <Button
                    onClick={handleManageCalendarClick}
                    disabled={isManageCalendarLoading}
                    variant="outlined"
                    sx={{
                      backgroundColor: "transparent !important",
                      color: "white !important",
                      border: "2px solid white !important",
                      padding: "8px 16px",
                      borderRadius: "25px",
                      cursor: isManageCalendarLoading ? "not-allowed" : "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      textTransform: "none",
                      fontWeight: "bold",
                      fontSize: "12px",
                      minWidth: "auto",
                      "&:hover": {
                        backgroundColor: "white !important",
                        color: "#C5A572 !important",
                        borderColor: "white !important",
                      },
                      "&:disabled": {
                        backgroundColor: "transparent !important",
                        borderColor: "#E0D6C3 !important",
                        color: "#E0D6C3 !important",
                      },
                    }}
                  >
                    {isManageCalendarLoading ? (
                      <>
                        <CircularProgress size={14} sx={{ color: "white" }} />
                        <span>Manage Calendar...</span>
                      </>
                    ) : (
                      "Manage Calendar"
                    )}
                  </Button>

                </Box>
              </div>
              <div style={{ padding: "20px" }}>
                  <LocalizationProvider dateAdapter={AdapterDayjs}>
                      <StaticDatePicker
                        value={selectedDateAppointment}
                        onChange={handleDateChange}
                        minDate={dayjs()}
                        maxDate={null}
                        allowPartialRange={false}
                        tileContent={({ date, view }) => renderCalendarTile(date, view)}
                        style={{
                          width: "100%",
                          border: "none",
                          fontFamily: "Arial, sans-serif"
                        }}
                        showDaysOutsideCurrentMonth={true}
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
              </div>
            </div>
            
            </Grid>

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
            {/* Appointments List Card */}
            <div style={{
              background: "white",
              borderRadius: "12px",
              boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
              flex: 1,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden"
            }}>
              <div style={{
                background: "#C5A572",
                color: "#FDF9F3",
                padding: "15px",
                fontSize: "16px",
                fontWeight: "bold",
                flexShrink: 0
              }}>
                Date: {selectedDateAppointment.toDate().toLocaleDateString('en-US', { 
                  month: 'long', 
                  day: 'numeric', 
                  year: 'numeric' 
                })} ({selectedDateAppointment.toDate().toLocaleDateString('en-US', { weekday: 'long' })}) | Appointments for: {selectedDentist ? getDentistDisplayNameFromUID(selectedDentist) : "Select a dentist"}
              </div>
              <div style={{ 
                padding: "20px", 
                flex: 1,
                overflowY: "auto",
                overflowX: "hidden",
                minHeight: 0
              }}>
                {(() => {
                  const filteredData = getFilteredAppointmentsByDentist();
                  
                  // Debug logging
                  console.log("Filtered data:", filteredData);
                  console.log("Filter states:", { showAllBookedAppointments, showPendingAppointments, showConfirmedAppointments });
                  
                  // If any filter is active, show filtered results
                  if (filteredData) {
                    console.log("Filtered data exists, processing...");
                    const dentistNames = Object.keys(filteredData);
                    console.log("Dentist names:", dentistNames);
                    
                    if (dentistNames.length === 0) {
                      return (
                        <div style={{ 
                          textAlign: "center", 
                          padding: "40px", 
                          color: "#333" 
                        }}>
                          No appointments found matching the selected filters.
                        </div>
                      );
                    }

                    console.log("About to render filtered appointments for dentists:", dentistNames);
                    return (
                      <div>
                        {dentistNames.map(dentistName => (
                          <div key={dentistName} style={{ marginBottom: "30px" }}>
                            <Typography variant="h6" sx={{ 
                              marginBottom: "15px", 
                              fontWeight: "bold", 
                              color: "#333",
                              borderBottom: "2px solid #C5A572",
                              paddingBottom: "8px"
                            }}>
                              {dentistName}
                            </Typography>
                            
                            {filteredData[dentistName].map((appointment) => (
                              <div key={appointment.id} style={{
                                border: appointment.status === "Pending" || appointment.status === "New" ? "2px solid #ffb74d" : 
                                       appointment.status === "Confirmed" ? "2px solid #4CAF50" : 
                                       appointment.status === "Completed" ? "2px solid #1e3a8a" : "1px solid #e0e0e0",
                                borderRadius: "8px",
                                padding: "15px",
                                marginBottom: "15px",
                                background: appointment.status === "Pending" || appointment.status === "New" ? "#fff8e1" : 
                                          appointment.status === "Confirmed" ? "#e8f5e8" : 
                                          appointment.status === "Completed" ? "#dbeafe" : "white",
                                transition: "all 0.2s ease"
                              }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                                  <div style={{ flex: 1 }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
                                      <h4 style={{ 
                                        margin: "0", 
                                        fontSize: "16px", 
                                        fontWeight: "bold", 
                                        color: "#333" 
                                      }}>
                                        {appointment.patientDisplay || appointment.patientName || appointment.name}
                                      </h4>
                                      {appointment.insuranceDetails && (
                                        <button
                                          onClick={() => handleViewInsuranceDetails(appointment)}
                                          style={{
                                            padding: "6px 12px",
                                            background: "#007bff",
                                            border: "none",
                                            borderRadius: "6px",
                                            color: "white",
                                            fontSize: "12px",
                                            cursor: "pointer",
                                            fontWeight: "500",
                                            transition: "background-color 0.2s ease",
                                            whiteSpace: "nowrap",
                                            flexShrink: "0"
                                          }}
                                          onMouseEnter={(e) => e.target.style.background = "#0056b3"}
                                          onMouseLeave={(e) => e.target.style.background = "#007bff"}
                                        >
                                          📋 Insurance
                                        </button>
                                      )}
                                    </div>
                                    <p style={{ 
                                      margin: "0 0 5px 0", 
                                      fontSize: "14px", 
                                      color: "#333" 
                                    }}>
                                      <strong>Service:</strong> {appointment.services && Array.isArray(appointment.services) 
                                        ? appointment.services.map(service => 
                                            typeof service === 'object' ? service.name : service
                                          ).join(", ") 
                                        : ""}
                                    </p>
                                    <p style={{ 
                                      margin: "0 0 5px 0", 
                                      fontSize: "14px", 
                                      color: "#333" 
                                    }}>
                                      <strong>Time:</strong> {appointment.startTime && appointment.endTime
                                        ? `${formatTimeConsistent(appointment.startTime)} - ${formatTimeConsistent(appointment.endTime)}`
                                        : appointment.time
                                        ? `${formatTimeConsistent(appointment.time)} - ${formatTimeConsistent(appointment.endTime || minutesToTime(timeToMinutes(appointment.time) + (appointment.duration || 30)))}`
                                        : ""}
                                    </p>
                                  </div>
                                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "4px", flexShrink: "0" }}>
                                    <div style={{ position: "relative" }} data-menu-container>
                                      <button
                                        onClick={() => toggleMenu(appointment.id)}
                                        style={{
                                          background: "none",
                                          border: "none",
                                          cursor: "pointer",
                                          fontSize: "18px",
                                          padding: "5px",
                                          color: "#333",
                                          whiteSpace: "nowrap"
                                        }}
                                      >
                                        ⋮
                                      </button>
                                      {openMenuId === appointment.id && (
                                        <div style={{
                                          position: "absolute",
                                          right: "0",
                                          top: "100%",
                                          background: "white",
                                          border: "1px solid #ddd",
                                          borderRadius: "6px",
                                          boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                                          zIndex: 1000,
                                          minWidth: "140px"
                                        }}>
                                          <button
                                            onClick={() => {
                                              handleEditAppointment(appointment);
                                              closeMenu();
                                            }}
                                            style={{
                                              width: "100%",
                                              padding: "12px 16px",
                                              background: "none",
                                              border: "none",
                                              cursor: "pointer",
                                              fontSize: "14px",
                                              textAlign: "left",
                                              color: "#333",
                                              fontWeight: "500",
                                              transition: "background-color 0.2s ease"
                                            }}
                                            onMouseEnter={(e) => e.target.style.background = "#f5f5f5"}
                                            onMouseLeave={(e) => e.target.style.background = "none"}
                                          >
                                            ✏️ Edit
                                          </button>
                                          <button
                                            onClick={() => {
                                              handleRemoveAppointment(appointment.id);
                                              closeMenu();
                                            }}
                                            style={{
                                              width: "100%",
                                              padding: "12px 16px",
                                              background: "none",
                                              border: "none",
                                              cursor: "pointer",
                                              fontSize: "14px",
                                              textAlign: "left",
                                              color: "#dc3545",
                                              fontWeight: "500",
                                              transition: "background-color 0.2s ease"
                                            }}
                                            onMouseEnter={(e) => e.target.style.background = "#f5f5f5"}
                                            onMouseLeave={(e) => e.target.style.background = "none"}
                                          >
                                            🗑️ Remove
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                    <p style={{ 
                                      margin: "0", 
                                      fontSize: "14px", 
                                      color: "#333",
                                      textAlign: "right"
                                    }}>
                                      <strong>Dentist:</strong> {appointment.dentist || "N/A"}
                                    </p>
                                    <p style={{ 
                                      margin: "0", 
                                      fontSize: "14px", 
                                      color: appointment.status === "Confirmed" ? "#2e7d32" : 
                                             appointment.status === "Completed" ? "#1e3a8a" : 
                                             appointment.status === "Pending" || appointment.status === "New" ? "#f57c00" : "orange",
                                      fontWeight: "bold",
                                      textAlign: "right"
                                    }}>
                                      <strong>Status:</strong> {appointment.status}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    );
                  }

                  // Default view when no filters are active and no dentist is selected
                  console.log("Checking default conditions:", { selectedDentist, showAllBookedAppointments, showPendingAppointments, showConfirmedAppointments });
                  if ((!selectedDentist || selectedDentist === "") && !showAllBookedAppointments && !showPendingAppointments && !showConfirmedAppointments) {
                    console.log("Showing 'Select a dentist' message");
                    return (
                      <div style={{
                        padding: "40px",
                        textAlign: "center",
                        color: "#666",
                        fontSize: "16px"
                      }}>
                        Select a dentist
                      </div>
                    );
                  }

                  if (sortedAppointments.length > 0) {
                    return sortedAppointments.map((appointment) => (
                      <div key={appointment.id} style={{
                        border: appointment.isUnavailableSlot ? "2px solid #C5A572" :
                               appointment.status === "Pending" || appointment.status === "New" ? "2px solid #ffb74d" : 
                               appointment.status === "Confirmed" ? "2px solid #4CAF50" : 
                               appointment.status === "Completed" ? "2px solid #1e3a8a" : "1px solid #e0e0e0",
                        borderRadius: "8px",
                        padding: "15px",
                        marginBottom: "15px",
                        background: appointment.isUnavailableSlot ? "#f5f5f5" :
                                  appointment.status === "Pending" || appointment.status === "New" ? "#fff8e1" : 
                                  appointment.status === "Confirmed" ? "#e8f5e8" : 
                                  appointment.status === "Completed" ? "#dbeafe" : "white",
                        opacity: appointment.isUnavailableSlot ? 0.7 : 1,
                        transition: "all 0.2s ease"
                      }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
                              <h4 style={{ 
                                margin: "0", 
                                fontSize: "16px", 
                                fontWeight: "bold", 
                                color: "#333" 
                              }}>
                                {appointment.patientDisplay}
                              </h4>
                              {appointment.insuranceDetails && !appointment.isUnavailableSlot && (
                                <button
                                  onClick={() => handleViewInsuranceDetails(appointment)}
                                  style={{
                                    padding: "6px 12px",
                                    background: "#007bff",
                                    border: "none",
                                    borderRadius: "6px",
                                    color: "white",
                                    fontSize: "12px",
                                    cursor: "pointer",
                                    fontWeight: "500",
                                    transition: "background-color 0.2s ease",
                                    whiteSpace: "nowrap",
                                    flexShrink: "0"
                                  }}
                                  onMouseEnter={(e) => e.target.style.background = "#0056b3"}
                                  onMouseLeave={(e) => e.target.style.background = "#007bff"}
                                >
                                  📋 Insurance
                                </button>
                              )}
                            </div>
                            <p style={{ 
                              margin: "0 0 5px 0", 
                              fontSize: "14px", 
                              color: "#333" 
                            }}>
                              <strong>Service:</strong> {appointment.services && Array.isArray(appointment.services) 
                                ? appointment.services.map(service => 
                                    typeof service === 'object' ? service.name : service
                                  ).join(", ") 
                                : ""}
                            </p>
                            <p style={{ 
                              margin: "0 0 5px 0", 
                              fontSize: "14px", 
                              color: "#333" 
                            }}>
                              <strong>Time:</strong> {appointment.startTime && appointment.endTime
                                ? `${formatTimeConsistent(appointment.startTime)} - ${formatTimeConsistent(appointment.endTime)}`
                                : appointment.time
                                ? `${formatTimeConsistent(appointment.time)} - ${formatTimeConsistent(appointment.endTime || minutesToTime(timeToMinutes(appointment.time) + (appointment.duration || 30)))}`
                                : ""}
                            </p>
                          </div>
                          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "4px", flexShrink: "0" }}>
                            <div style={{ position: "relative" }} data-menu-container>
                              {!appointment.isUnavailableSlot && (
                                <button
                                  onClick={() => toggleMenu(appointment.id)}
                                  style={{
                                    background: "none",
                                    border: "none",
                                    cursor: "pointer",
                                    fontSize: "18px",
                                    padding: "5px",
                                    color: "#333",
                                    whiteSpace: "nowrap"
                                  }}
                                >
                                  ⋮
                                </button>
                              )}
                              {openMenuId === appointment.id && !appointment.isUnavailableSlot && (
                                <div style={{
                                  position: "absolute",
                                  right: "0",
                                  top: "100%",
                                  background: "white",
                                  border: "1px solid #ddd",
                                  borderRadius: "6px",
                                  boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                                  zIndex: 1000,
                                  minWidth: "140px"
                                }}>
                                  <button
                                    onClick={() => {
                                      handleEditAppointment(appointment);
                                      closeMenu();
                                    }}
                                    style={{
                                      width: "100%",
                                      padding: "12px 16px",
                                      background: "none",
                                      border: "none",
                                      cursor: "pointer",
                                      fontSize: "14px",
                                      textAlign: "left",
                                      color: "#333",
                                      fontWeight: "500",
                                      transition: "background-color 0.2s ease"
                                    }}
                                    onMouseEnter={(e) => e.target.style.background = "#f5f5f5"}
                                    onMouseLeave={(e) => e.target.style.background = "none"}
                                  >
                                    ✏️ Edit
                                  </button>
                                  <button
                                    onClick={() => {
                                      handleRemoveAppointment(appointment.id);
                                      closeMenu();
                                    }}
                                    style={{
                                      width: "100%",
                                      padding: "12px 16px",
                                      background: "none",
                                      border: "none",
                                      cursor: "pointer",
                                      fontSize: "14px",
                                      textAlign: "left",
                                      color: "#dc3545",
                                      fontWeight: "500",
                                      transition: "background-color 0.2s ease"
                                    }}
                                    onMouseEnter={(e) => e.target.style.background = "#f5f5f5"}
                                    onMouseLeave={(e) => e.target.style.background = "none"}
                                  >
                                    🗑️ Remove
                                  </button>
                                </div>
                              )}
                            </div>
                            <p style={{ 
                              margin: "0", 
                              fontSize: "14px", 
                              color: "#333",
                              textAlign: "right"
                            }}>
                              <strong>Dentist:</strong> {appointment.dentist || "N/A"}
                            </p>
                            <p style={{ 
                              margin: "0", 
                              fontSize: "14px", 
                              color: appointment.isUnavailableSlot ? "#C5A572" :
                                     appointment.status === "Confirmed" ? "#2e7d32" : 
                                     appointment.status === "Completed" ? "#1e3a8a" : 
                                     appointment.status === "Pending" || appointment.status === "New" ? "#f57c00" : "orange",
                              fontWeight: "bold",
                              textAlign: "right"
                            }}>
                              <strong>Status:</strong> {appointment.status}
                            </p>
                          </div>
                        </div>
                      </div>
                    ));
                  }

                  console.log("Reaching final fallback - no appointments found");
                  return (
                    <div style={{ 
                      textAlign: "center", 
                      padding: "40px", 
                      color: "#333" 
                    }}>
                      No appointments found for {selectedDentist ? getDentistDisplayNameFromUID(selectedDentist) : "this dentist"} on this date.
                    </div>
                  );
                })()}
              </div>
            </div>
            </Grid>

            </Grid>
          

            </Grid>

            {/* Right Split */}
            <Grid 
              size={{ 
                xs: 12, 
                sm: 12, 
                md: 12, 
                lg: 8, 
                xl: 8 
              }} 
              item
              sx={{
              }}
            >

                {/* Legends & Time Slot*/}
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


            {/* Confirm Appointment */}
            <Grid 
              size={{ 
                xs: 4, 
                sm: 4, 
                md: 4, 
                lg: 4, 
                xl: 4 
              }} 
              item
              sx={{
              }}
            >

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

                  </Grid>

            {/* Pending Appointment */}
            <Grid 
              size={{ 
                xs: 4, 
                sm: 4, 
                md: 4, 
                lg: 4, 
                xl: 4 
              }} 
              item
              sx={{
                // backgroundColor: "mediumaquamarine",
              }}
            >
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
              }}
            >

          {/* Right Panel - Detailed Schedule */}
          <div style={{ 
            flex: 1,
            minWidth: 0,
            background: "white",
            borderRadius: "12px",
            boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
            overflow: "hidden"
          }}>
                         {/* Dentist Header */}
             <div style={{
               background: "#C5A572",
               color: "#FDF9F3",
               padding: "20px",
               fontSize: "18px",
               fontWeight: "bold",
               textAlign: "center"
             }}>
               {(() => {
                 const dateStr = selectedDateAppointment.toDate().toLocaleDateString('en-US', { 
                   month: 'long', 
                   day: 'numeric', 
                   year: 'numeric' 
                 });
                 const dayStr = selectedDateAppointment.toDate().toLocaleDateString('en-US', { weekday: 'long' });
                 const dentistName = selectedDentist ? getDentistDisplayNameFromUID(selectedDentist) : "Select a dentist";
                 
                 if (!selectedDateAppointment && (!selectedDentist || selectedDentist === "")) {
                   return "Please select a date and dentist";
                 } else if (!selectedDateAppointment) {
                   return "Please select a date in the calendar";
                 } else if (!selectedDentist || selectedDentist === "") {
                   return `Date: ${dateStr} (${dayStr}) | Dentist: Select a dentist`;
                 } else {
                   return `Date: ${dateStr} (${dayStr}) | Dentist: ${dentistName}`;
                 }
               })()}
             </div>

            {/* Filter Checkboxes */}
            <div style={{ padding: "20px", borderBottom: "1px solid #e0e0e0" }}>
              <div style={{ marginBottom: "15px" }}>
                <Typography variant="h6" sx={{ marginBottom: "10px", fontWeight: "bold", color: "#333" }}>
                  Filter Appointments
                </Typography>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={showAllBookedAppointments}
                        onChange={(e) => {
                          setShowAllBookedAppointments(e.target.checked);
                          if (e.target.checked) {
                            setShowPendingAppointments(false);
                            setShowConfirmedAppointments(false);
                          }
                        }}
                        sx={{ color: "#C5A572", '&.Mui-checked': { color: "#C5A572" } }}
                      />
                    }
                    label="All Dentists with both Pending and Confirmed Appointments"
                    sx={{ fontSize: "14px" }}
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={showPendingAppointments}
                        onChange={(e) => {
                          setShowPendingAppointments(e.target.checked);
                          if (e.target.checked) {
                            setShowAllBookedAppointments(false);
                          }
                        }}
                        sx={{ color: "#FFA500", '&.Mui-checked': { color: "#FFA500" } }}
                      />
                    }
                    label="All Dentists with Pending Appointments"
                    sx={{ fontSize: "14px" }}
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={showConfirmedAppointments}
                        onChange={(e) => {
                          setShowConfirmedAppointments(e.target.checked);
                          if (e.target.checked) {
                            setShowAllBookedAppointments(false);
                          }
                        }}
                        sx={{ color: "#4CAF50", '&.Mui-checked': { color: "#4CAF50" } }}
                      />
                    }
                    label="All Dentists with Confirmed Appointments"
                    sx={{ fontSize: "14px" }}
                  />
                </div>
              </div>
            </div>

            {/* Dentist Selection */}
            <div style={{ padding: "20px", borderBottom: "1px solid #e0e0e0" }}>
              <select
                value={selectedDentist || ""}
                onChange={(e) => setSelectedDentist(e.target.value || null)}
                disabled={showAllBookedAppointments || showPendingAppointments || showConfirmedAppointments}
                style={{
                  width: "100%",
                  padding: "12px",
                  border: "1px solid #ccc",
                  borderRadius: "8px",
                  fontSize: "16px",
                  fontWeight: "normal",
                  textAlign: "center",
                  backgroundColor: (showAllBookedAppointments || showPendingAppointments || showConfirmedAppointments) ? "#f5f5f5" : "white",
                  color: (showAllBookedAppointments || showPendingAppointments || showConfirmedAppointments) ? "#999" : "#333",
                  cursor: (showAllBookedAppointments || showPendingAppointments || showConfirmedAppointments) ? "not-allowed" : "pointer"
                }}
              >
                <option value="" disabled>
                  {(showAllBookedAppointments || showPendingAppointments || showConfirmedAppointments) 
                    ? "Select a dentist (clear filtered appointment to use)" 
                    : "Select a dentist"}
                </option>
                {dentists.map((dentist) => {
                  const displayName = getDentistDisplayName(dentist);
                  const hasPending = pendingCounts[displayName] > 0;
                  return (
                    <option
                      key={dentist.uid}
                      value={dentist.uid}
                      style={{}}
                    >
                      {(showAllBookedAppointments || showPendingAppointments || showConfirmedAppointments) 
                        ? `${displayName} (clear filtered appointment to use)` 
                        : displayName}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Time Slots Schedule */}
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
                color: "#333"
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
                  Name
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

              {(() => {
                // Check if filters are active first
                const filteredData = getFilteredAppointmentsByDentist();
                
                if (filteredData) {
                  const dentistNames = Object.keys(filteredData);
                  
                  if (dentistNames.length === 0) {
                    return (
                      <div style={{ 
                        textAlign: "center", 
                        padding: "40px", 
                        color: "#333" 
                      }}>
                        No appointments found matching the selected filters.
                      </div>
                    );
                  }

                  // Show filtered appointments in the main table
                  return (
                    <div>
                      {dentistNames.map(dentistName => (
                        <div key={dentistName} style={{ marginBottom: "30px" }}>
                          <div style={{ 
                            fontSize: "18px", 
                            fontWeight: "bold", 
                            color: "#333",
                            borderBottom: "2px solid #C5A572",
                            paddingBottom: "8px",
                            marginBottom: "15px"
                          }}>
                            {dentistName}
                          </div>
                          
                          {filteredData[dentistName].map((appointment) => (
                            <div key={appointment.id} style={{
                              display: "flex",
                              alignItems: "center",
                              padding: "12px",
                              marginBottom: "8px",
                              border: appointment.status === "Pending" || appointment.status === "New" ? "2px solid #ffb74d" : 
                                     appointment.status === "Confirmed" ? "2px solid #4CAF50" : 
                                     appointment.status === "Completed" ? "2px solid #1e3a8a" : "1px solid #e0e0e0",
                              borderRadius: "8px",
                              background: appointment.status === "Pending" || appointment.status === "New" ? "#fff8e1" : 
                                        appointment.status === "Confirmed" ? "#e8f5e8" : 
                                        appointment.status === "Completed" ? "#dbeafe" : "white",
                              transition: "all 0.2s ease"
                            }}>
                              <div style={{ 
                                width: "180px", 
                                fontSize: "13px", 
                                color: "#333",
                                fontWeight: "500"
                              }}>
                                {appointment.startTime && appointment.endTime
                                  ? `${formatTimeConsistent(appointment.startTime)} - ${formatTimeConsistent(appointment.endTime)}`
                                  : appointment.time
                                  ? `${formatTimeConsistent(appointment.time)} - ${formatTimeConsistent(appointment.endTime || minutesToTime(timeToMinutes(appointment.time) + (appointment.duration || 30)))}`
                                  : ""}
                              </div>
                              <div style={{ 
                                flex: 1, 
                                fontSize: "13px", 
                                color: "#333",
                                fontWeight: "500",
                                textAlign: "center"
                              }}>
                                {appointment.patientDisplay || appointment.patientName || appointment.name}
                              </div>
                              <div style={{ 
                                width: "80px", 
                                fontSize: "16px", 
                                textAlign: "center",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center"
                              }}>
                                {appointment.status === "Confirmed" ? (
                                  <span style={{ color: "#2e7d32" }}>✓</span>
                                ) : appointment.status === "Completed" ? (
                                  <span style={{ color: "#1e3a8a" }}>📋✓</span>
                                ) : appointment.status === "Pending" || appointment.status === "New" ? (
                                  <span style={{ color: "#f57c00" }}>🕒</span>
                                ) : (
                                  <span style={{ color: "orange" }}>!</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  );
                }

                // Only show time slots if both date and dentist are selected (when no filters are active)
                if (!selectedDateAppointment || !selectedDentist || selectedDentist === "") {
                    return (
                        <div style={{
                      padding: "40px",
                               textAlign: "center",
                      color: "#666",
                      fontSize: "16px"
                    }}>
                      {!selectedDateAppointment && (!selectedDentist || selectedDentist === "") ? "Please select a date and dentist" :
                       !selectedDateAppointment ? "Please select a date in the calendar" :
                       (!selectedDentist || selectedDentist === "") ? "Please select a dentist" :
                       "Please select a dentist"}
                          </div>
                        );
                }
                
                // For individual dentist view, use the original logic
                const timeSlots = [];
                const officeStartTime = 9 * 60; // 9:00 AM
                const officeEndTime = 18 * 60; // 6:00 PM
                const slotInterval = 30; // 30-minute intervals

                // Sort appointments by start time
                const sortedAppointmentsByTime = [...sortedAppointments].sort((a, b) => {
                  const aStart = timeToMinutes(a.startTime || a.time);
                  const bStart = timeToMinutes(b.startTime || b.time);
                  return aStart - bStart;
                });

                // First, create slots for all appointments at their original times
                const appointmentSlots = [];
                sortedAppointmentsByTime.forEach(appointment => {
                  const apptStart = timeToMinutes(appointment.startTime || appointment.time);
                  const apptEnd = apptStart + (appointment.duration || 30);
                      
                      // Convert start time to 12-hour format with AM/PM
                  const startHours = Math.floor(apptStart / 60);
                  const startMinutes = apptStart % 60;
                      const startAmpm = startHours >= 12 ? 'PM' : 'AM';
                      const startDisplayHours = startHours % 12 || 12;
                      const startTimeStr = `${startDisplayHours}:${startMinutes.toString().padStart(2, '0')} ${startAmpm}`;
                      
                      // Convert end time to 12-hour format with AM/PM
                  const endHours = Math.floor(apptEnd / 60);
                  const endMinutes = apptEnd % 60;
                      const endAmpm = endHours >= 12 ? 'PM' : 'AM';
                      const endDisplayHours = endHours % 12 || 12;
                      const endTimeStr = `${endDisplayHours}:${endMinutes.toString().padStart(2, '0')} ${endAmpm}`;
                      
                      // Create full slot range string
                      const timeStr = `${startTimeStr} - ${endTimeStr}`;
                      
                  appointmentSlots.push({ 
                    start: apptStart, 
                    end: apptEnd, 
                    timeStr, 
                    appointment: appointment,
                    extendsBeyond5PM: apptEnd > officeEndTime
                  });
                });

                // Sort appointment slots by start time
                appointmentSlots.sort((a, b) => a.start - b.start);

                // Merge overlapping appointments into continuous blocks
                const mergedBlocks = [];
                let currentBlock = null;
                
                appointmentSlots.forEach(slot => {
                  if (!currentBlock) {
                    // Start a new block
                    currentBlock = {
                      start: slot.start,
                      end: slot.end,
                      appointments: [slot]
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
                      appointments: [slot]
                    };
                  }
                });
                
                // Don't forget the last block
                if (currentBlock) {
                  mergedBlocks.push(currentBlock);
                }

                // Now create time slots from merged blocks
                mergedBlocks.forEach(block => {
                  // Add all appointments in this block
                  block.appointments.forEach(appointmentSlot => {
                    timeSlots.push(appointmentSlot);
                  });
                });

                // Sort all slots by start time
                timeSlots.sort((a, b) => a.start - b.start);

                // Now create available slots in the gaps between merged blocks
                let currentTime = officeStartTime;
                
                mergedBlocks.forEach(block => {
                  // Add available slots before this block
                  while (currentTime < block.start) {
                    const end = Math.min(currentTime + slotInterval, block.start);
                    const slotDuration = end - currentTime;
                    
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
                  
                  // Only add slot if it's at least 30 minutes (skip partial slots between appointments)
                  if (slotDuration >= 30) {
                    timeSlots.push({ start: currentTime, end, timeStr, appointment: null });
                  }
                    currentTime = end;
                  }
                  
                  // Move currentTime to the end of this block
                  currentTime = block.end;
                });

                // Add remaining available slots after the last appointment
                while (currentTime < officeEndTime) {
                  const end = Math.min(currentTime + slotInterval, officeEndTime);
                  const slotDuration = end - currentTime;
                  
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
                  
                  // Check if this is the last possible slot (ends at office closing time)
                  const isLastSlot = end >= officeEndTime;
                  
                  // Only add slot if: it's full 30 minutes OR it's the last slot of the day
                  // Skip slots less than 30 minutes that are NOT the last slot (clinic accommodates last slot even if < 30 min)
                  if (slotDuration >= 30 || isLastSlot) {
                    timeSlots.push({ start: currentTime, end, timeStr, appointment: null });
                  }
                  currentTime = end;
                }

                // Sort all slots by start time again (after adding available slots)
                timeSlots.sort((a, b) => a.start - b.start);

                // Show all slots (appointments and valid available slots)
                // Note: Available slots < 30 min between appointments are already filtered out
                // Last slot of day is kept even if < 30 min (clinic accommodates patients extending beyond 6 PM)
                return timeSlots.map((slot, index) => {
                  // Check if this time slot is unavailable for the selected dentist
                  const isUnavailable = mainAppointmentUnavailableSlots.includes(slot.timeStr);
                  
                  // Determine background and border colors based on appointment status
                  let backgroundColor = "white";
                  let borderColor = "transparent";
                  let borderRadius = "0px";

                  if (isUnavailable) {
                    backgroundColor = "#f5f5f5"; // Light gray background
                    borderColor = "#666"; // Dark grey border
                    borderRadius = "8px";
                  } else if (slot.appointment) {
                    if (slot.appointment.status === "Pending" || slot.appointment.status === "New") {
                      backgroundColor = "#fff8e1"; // Light yellow background
                      borderColor = "#ffb74d"; // Orange border
                      borderRadius = "8px";
                    } else if (slot.appointment.status === "Confirmed") {
                      backgroundColor = "#e8f5e8"; // Light green background
                      borderColor = "#4CAF50"; // Green border
                      borderRadius = "8px";
                    } else if (slot.appointment.status === "Completed") {
                      backgroundColor = "#dbeafe"; // Light blue background
                      borderColor = "#1e3a8a"; // Navy blue border
                      borderRadius = "8px";
                    } else {
                      backgroundColor = "#f5f5f5"; // Light gray background for other statuses
                      borderColor = "#999"; // Gray border
                      borderRadius = "8px";
                    }
                  }

                  return (
                    <div key={index} style={{
                      display: "flex",
                      alignItems: "center",
                      padding: "8px 12px",
                      borderBottom: "1px solid #e0e0e0",
                      background: backgroundColor,
                      border: `2px solid ${borderColor}`,
                      borderRadius: borderRadius,
                      transition: "all 0.2s ease",
                      minHeight: "40px"
                    }}>
                      <div style={{ 
                        width: "150px", 
                        fontSize: "14px", 
                        fontWeight: "bold"
                      }}>
                        {slot.extendsBeyond5PM ? (
                          <span style={{ color: "#333" }}>
                            {slot.timeStr.split(' - ')[0]} -{' '}
                            <span style={{ color: 'red', fontWeight: "bold" }}>
                              {slot.timeStr.split(' - ')[1]}
                            </span>
                          </span>
                        ) : (
                          <span style={{ color: "#333" }}>
                            {slot.timeStr}
                          </span>
                        )}
                      </div>
                      <div style={{ 
                        flex: 1, 
                        fontSize: "14px",
                         color: isUnavailable ? "#999" : (slot.appointment ? "#333" : "#999"),
                        textAlign: "center"
                      }}>
                        {isUnavailable ? (
                          ""
                        ) : slot.appointment ? (
                          <span style={{ 
                            fontWeight: "bold",
                            fontSize: "16px",
                            color: "#000"
                          }}>
                            {slot.appointment.patientDisplay}
                          </span>
                        ) : (
                          ""
                        )}
                      </div>
                      <div style={{ 
                        width: "80px", 
                        fontSize: "14px",
                        textAlign: "center"
                      }}>
                        {isUnavailable ? (
                          <span style={{ 
                            color: "#333",
                            fontWeight: "bold"
                          }}>
                            Unavailable
                          </span>
                        ) : slot.appointment ? (
                          <span style={{ 
                            color: slot.appointment.status === "Confirmed" ? "green" : 
                                   slot.appointment.status === "Completed" ? "#1e3a8a" : 
                                   slot.appointment.status === "Pending" || slot.appointment.status === "New" ? "#FFA500" : "orange",
                            fontSize: "16px"
                          }}>
                            {slot.appointment.status === "Confirmed" ? "✓" : 
                             slot.appointment.status === "Completed" ? "📋✓" : 
                             slot.appointment.status === "Pending" || slot.appointment.status === "New" ? "🕒" : "!"}
                          </span>
                        ) : (
                          <span style={{ color: "#4CAF50", fontWeight: "bold" }}>Available</span>
                        )}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          </div>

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

      {/* Edit Appointment Modal */}
      <Modal
        isOpen={showEditForm}
        onRequestClose={() => {}} // Prevent closing by clicking outside
        contentLabel="Edit Appointment Modal"
        shouldCloseOnOverlayClick={false}
        shouldCloseOnEsc={true}
        style={{
          overlay: {
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            zIndex: 1000,
          },
          content: {
            top: "50%",
            left: "50%",
            right: "auto",
            bottom: "auto",
            marginRight: "-50%",
            transform: "translate(-50%, -50%)",
            height: "85vh",
            width: "90vw",
            maxWidth: "900px",
            maxHeight: "900px",
            zIndex: 1001,
            overflow: "hidden",
            borderRadius: "20px",
            border: "none",
            boxShadow: "0 20px 60px rgba(0,0,0,0.4)",
            padding: "0",
            backgroundColor: "#f8f5ef",
          },
        }}
      >
                 <div style={{ 
           background: "#f8f5ef", 
           borderRadius: "20px", 
           padding: "32px 48px 48px 48px", 
           position: "relative",
           height: "calc(100% - 40px)",
           display: "flex",
           flexDirection: "column",
           overflow: "auto",
           paddingBottom: "32px"
         }}>
          {/* Success Message */}
                      {showSuccessMessage && (
              <div style={{
                position: "fixed",
                top: "16px",
                left: "50%",
                transform: "translateX(-50%)",
                background: "#d4edda",
                color: "#155724",
                padding: "12px 24px",
                borderRadius: "8px",
                fontSize: "16px",
                fontWeight: "500",
                boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                zIndex: 1002,
                textAlign: "center",
                minWidth: "200px"
              }}>
                Saved!
              </div>
            )}

          {/* Close Button */}
          <button 
            onClick={handleEditClose}
            style={{ 
              position: "absolute", 
              top: "20px", 
              right: "20px", 
              background: "none", 
              border: "3px solid #C5A572", 
              borderRadius: "50%", 
              width: "48px", 
              height: "48px", 
              fontSize: "24px", 
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#C5A572",
              zIndex: 1003,
              fontWeight: "bold",
              transition: "all 0.3s ease",
              boxShadow: "0 4px 12px rgba(197, 167, 114, 0.3)"
            }}
            onMouseEnter={(e) => {
              e.target.style.backgroundColor = "#C5A572";
              e.target.style.color = "white";
              e.target.style.transform = "scale(1.1)";
              e.target.style.boxShadow = "0 6px 20px rgba(197, 167, 114, 0.5)";
            }}
            onMouseLeave={(e) => {
              e.target.style.backgroundColor = "transparent";
              e.target.style.color = "#C5A572";
              e.target.style.transform = "scale(1)";
              e.target.style.boxShadow = "0 4px 12px rgba(197, 167, 114, 0.3)";
            }}
          >
            ×
          </button>

          {/* Title */}
          <h2 style={{ 
            textAlign: "center", 
            marginBottom: "40px", 
            fontSize: "28px",
            fontWeight: "700",
            color: "#333",
            marginTop: "20px"
          }}>
            Edit Appointment
          </h2>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleEditFormSubmit(editFormData);
            }}
            style={{ 
              display: "flex", 
              flexDirection: "column", 
              gap: "24px",
              flex: 1
            }}
          >
                         {/* Date and Status Row */}
             <div style={{ display: "flex", gap: "40px" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <label style={{ display: "block", marginBottom: "12px", fontWeight: "600", color: "#333", fontSize: "16px" }}>
                  Date:
                </label>
                <input
                  type="date"
                  value={editFormData.date || ""}
                  onChange={(e) => setEditFormData({ ...editFormData, date: e.target.value })}
                  style={{ 
                    width: "100%", 
                    padding: "16px", 
                    border: "2px solid #C7A76C", 
                    borderRadius: "12px",
                    fontSize: "16px",
                    height: "52px",
                    boxSizing: "border-box",
                    backgroundColor: "white"
                  }}
                />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <label style={{ display: "block", marginBottom: "12px", fontWeight: "600", color: "#333", fontSize: "16px" }}>
                  Status:
                </label>
                <select
                  value={editFormData.status || ""}
                  onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                  style={{ 
                    width: "100%", 
                    padding: "16px", 
                    border: "2px solid #C7A76C", 
                    borderRadius: "12px",
                    fontSize: "16px",
                    height: "52px",
                    backgroundColor: "white"
                  }}
                >
                  <option value="Pending">Pending</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>

                         {/* Start Time and Duration Row */}
             <div style={{ display: "flex", gap: "40px" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <label style={{ display: "block", marginBottom: "12px", fontWeight: "600", color: "#333", fontSize: "16px" }}>
                  Start Time:
                </label>
                <input
                  type="time"
                  value={editFormData.startTime || editFormData.time || ""}
                  onChange={(e) => handleStartTimeChange(e.target.value)}
                  style={{ 
                    width: "100%", 
                    padding: "16px", 
                    border: "2px solid #C7A76C", 
                    borderRadius: "12px",
                    fontSize: "16px",
                    height: "52px",
                    boxSizing: "border-box",
                    backgroundColor: "white"
                  }}
                />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <label style={{ display: "block", marginBottom: "12px", fontWeight: "600", color: "#333", fontSize: "16px" }}>
                  Duration (minutes):
                </label>
                <input
                  type="number"
                  min="10"
                  max="540"
                  value={editFormData.duration || ""}
                  placeholder="30"
                  onChange={(e) => handleDurationChange(e.target.value)}
                  style={{ 
                    width: "100%", 
                    padding: "16px", 
                    border: "2px solid #C7A76C", 
                    borderRadius: "12px",
                    fontSize: "16px",
                    height: "52px",
                    boxSizing: "border-box",
                    backgroundColor: "white"
                  }}
                />
                <small style={{ color: "#333", fontSize: "14px", marginTop: "8px", display: "block", fontWeight: "500" }}>
                  End Time: {editFormData.endTime ? formatTimeConsistent(editFormData.endTime) : ""}
                </small>
              </div>
            </div>

            {/* Services */}
            <div>
              <label style={{ display: "block", marginBottom: "12px", fontWeight: "600", color: "#333", fontSize: "16px" }}>
                Services:
              </label>
              <ServicesList
                selectedServices={editFormData.services.map(s => s.name)}
                toggleService={toggleService}
                isEditMode={true}
                servicePrices={servicePrices}
                onServicePriceChange={handleServicePriceChange}
              />
            </div>

            {/* Total Bill (only show when status is Completed) */}
            {editFormData.status === "Completed" && (
              <div>
                <label style={{ display: "block", marginBottom: "8px", fontWeight: "500", color: "#333" }}>
                  Total Bill: ₱{formatNumberWithCommas(calculateTotalBill())}
                </label>
                <div style={{ 
                  fontSize: "14px", 
                  color: "#333", 
                  padding: "16px",
                  background: "#f8f9fa",
                  borderRadius: "8px",
                  border: "1px solid #e9ecef"
                }}>
                  <strong>Service Breakdown:</strong><br />
                  {editFormData.services.map(serviceObj => (
                    <div key={serviceObj.name} style={{ marginTop: "8px" }}>
                      {serviceObj.name}: ₱{formatNumberWithCommas(Number(servicePrices[serviceObj.name]) || 0)}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Remarks */}
            <div>
              <label style={{ display: "block", marginBottom: "8px", fontWeight: "500", color: "#333" }}>
                Remarks:
              </label>
              <input
                type="text"
                value={editFormData.dentistRemarks || ""}
                onChange={(e) => setEditFormData({ ...editFormData, dentistRemarks: e.target.value })}
                style={{ 
                  width: "100%", 
                  padding: "12px", 
                  border: "1px solid #C7A76C", 
                  borderRadius: "8px",
                  fontSize: "14px"
                }}
                placeholder="Enter dentist remarks..."
              />
            </div>

                         {/* Save Button - Centered */}
             <div style={{ 
               display: "flex", 
               justifyContent: "center", 
               marginTop: "20px",
               paddingBottom: "20px",
               flexShrink: 0
             }}>
              <button 
                type="submit"
                style={{
                  padding: "16px 48px",
                  border: "none",
                  borderRadius: "25px",
                  background: "#C7A76C",
                  color: "white",
                  cursor: "pointer",
                  fontWeight: "700",
                  fontSize: "18px",
                  minWidth: "160px",
                  flexShrink: 0,
                  boxShadow: "0 6px 20px rgba(199, 167, 108, 0.3)",
                  transition: "all 0.3s ease"
                }}
                onMouseEnter={(e) => {
                  e.target.style.transform = "translateY(-2px)";
                  e.target.style.boxShadow = "0 8px 25px rgba(199, 167, 108, 0.4)";
                }}
                onMouseLeave={(e) => {
                  e.target.style.transform = "translateY(0)";
                  e.target.style.boxShadow = "0 6px 20px rgba(199, 167, 108, 0.3)";
                }}
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      </Modal>

      {/* Insurance Details Modal */}
      <Modal
        isOpen={showInsuranceForm}
        onRequestClose={handleInsuranceClose}
        contentLabel="Insurance Details Modal"
        style={{
          overlay: {
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            zIndex: 1000,
          },
          content: {
            top: "50%",
            left: "50%",
            right: "auto",
            bottom: "auto",
            marginRight: "-50%",
            transform: "translate(-50%, -50%)",
            zIndex: 1001,
          },
        }}
      >
        <ViewInsurance
          isOpen={showInsuranceForm}
          onClose={handleInsuranceClose}
          insuranceDetails={insuranceDetails}
        />
      </Modal>

      {/* Remove Appointment Confirmation Modal */}
      <Modal
        isOpen={showRemoveConfirmation}
        onRequestClose={cancelRemoveAppointment}
        contentLabel="Confirm Removal Modal"
        style={{
          overlay: {
            backgroundColor: "rgba(0, 0, 0, 0.7)",
            zIndex: 1000,
          },
          content: {
            top: "50%",
            left: "50%",
            right: "auto",
            bottom: "auto",
            marginRight: "-50%",
            transform: "translate(-50%, -50%)",
            padding: "20px",
            borderRadius: "10px",
            maxWidth: "500px",
            width: "90vw",
            backgroundColor: "#f8f5ef",
            border: "none",
            boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
          },
        }}
      >
        <div style={{ textAlign: "center" }}>
          <h2 style={{ 
            marginBottom: "20px", 
            color: "#333",
            fontSize: "24px",
            fontWeight: "600"
          }}>
            Confirm Removal
          </h2>
          <p style={{ 
            marginBottom: "20px", 
            color: "#333",
            fontSize: "16px",
            lineHeight: "1.5"
          }}>
            Are you sure you want to remove this appointment?
          </p>
          {appointmentToRemove && (
            <div style={{ 
              marginBottom: "20px",
              padding: "16px",
              background: "#fff",
              borderRadius: "8px",
              border: "1px solid #ddd",
              textAlign: "left"
            }}>
              <div style={{ marginBottom: "8px" }}>
                <strong>Patient Name:</strong> {appointmentToRemove.patientDisplay || "N/A"}
              </div>
              <div style={{ marginBottom: "8px" }}>
                <strong>Service:</strong> {appointmentToRemove.services ? 
                  (Array.isArray(appointmentToRemove.services) ? 
                    appointmentToRemove.services.map(s => (typeof s === "object" && s.name ? s.name : s)).join(", ") : 
                    appointmentToRemove.services) : "N/A"}
              </div>
              <div>
                <strong>Time:</strong> {appointmentToRemove.startTime && appointmentToRemove.endTime ? 
                  `${formatTimeConsistent(appointmentToRemove.startTime)} - ${formatTimeConsistent(appointmentToRemove.endTime)}` : 
                  "N/A"}
              </div>
            </div>
          )}
          <div style={{ marginBottom: "20px" }}>
            <label style={{ 
              display: "block", 
              marginBottom: "8px", 
              color: "#333",
              fontSize: "14px",
              fontWeight: "500"
            }}>
              Reason for removing (optional):
            </label>
            <textarea
              value={removalReason}
              onChange={(e) => setRemovalReason(e.target.value)}
              placeholder="Enter reason for removing this appointment..."
              style={{
                width: "100%",
                minHeight: "80px",
                padding: "10px",
                borderRadius: "5px",
                border: "1px solid #ddd",
                fontSize: "14px",
                fontFamily: "inherit",
                resize: "vertical",
                boxSizing: "border-box"
              }}
            />
          </div>
          <div style={{ 
            display: "flex", 
            justifyContent: "space-around", 
            marginTop: "20px",
            gap: "15px"
          }}>
            <button
              onClick={confirmRemoveAppointment}
              style={{
                background: "#dc3545",
                color: "white",
                border: "none",
                padding: "10px 20px",
                cursor: "pointer",
                borderRadius: "5px",
                fontSize: "14px",
                fontWeight: "500",
                minWidth: "100px"
              }}
            >
              Yes, Remove
            </button>
            <button
              onClick={cancelRemoveAppointment}
              style={{
                background: "#6c757d",
                color: "white",
                border: "none",
                padding: "10px 20px",
                cursor: "pointer",
                borderRadius: "5px",
                fontSize: "14px",
                fontWeight: "500",
                minWidth: "100px"
              }}
            >
              No, Cancel
            </button>
          </div>
        </div>
      </Modal>

      {/* Closed Days Management Modal */}
      <Dialog
        open={showClosedDaysModal}
        onClose={() => {
          // When closing the modal, update the main calendar to show the modal's selected date
          if (selectedModalDate) {
            setSelectedDate(selectedModalDate);
          }
          setShowClosedDaysModal(false);
        }}
        maxWidth="lg"
        fullWidth={false}
        PaperProps={{
          sx: {
            borderRadius: "16px",
            backgroundColor: "#f8f5ef",
            maxHeight: "90vh",
            width: "1200px",
            margin: "auto"
          }
        }}
      >
        <DialogTitle sx={{ 
          backgroundColor: "#C5A572", 
          color: "white",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          padding: "20px 24px",
          position: "relative"
        }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <EventBusyIcon sx={{ color: "white" }} />
            <div style={{ fontWeight: "bold", color: "white", fontSize: "1.5rem", lineHeight: "1.2" }}>
              Manage Calendar
            </div>
          </Box>
          <IconButton
            onClick={() => {
              // When closing the modal, update the main calendar to show the modal's selected date
              if (selectedModalDate) {
                setSelectedDate(selectedModalDate);
              }
              setShowClosedDaysModal(false);
            }}
            sx={{
              position: "absolute",
              right: "24px",
              background: "transparent",
              border: "2px solid white",
              color: "white",
              borderRadius: "50%",
              width: "40px",
              height: "40px",
              "&:hover": {
                backgroundColor: "white",
                color: "#C5A572",
                borderColor: "white"
              }
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ padding: 0 }}>
          <div style={{ padding: "16px" }}>
            {/* CSS for closed days and calendar badges */}
            <style>
              {`
                .closed-day {
                  background-color: #ff6b6b !important;
                  color: white !important;
                  font-weight: bold !important;
                  border-radius: 8px !important;
                  border: 2px solid #ff6b6b !important;
                }
                .react-calendar__tile.closed-day {
                  background-color: #ff6b6b !important;
                  color: white !important;
                  font-weight: bold !important;
                  border-radius: 8px !important;
                  border: 2px solid #ff6b6b !important;
                }
                .selected-date {
                  background-color: #C5A572 !important;
                  color: white !important;
                  font-weight: bold !important;
                  border-radius: 8px !important;
                  border: 2px solid #C5A572 !important;
                }
                .react-calendar__tile.selected-date {
                  background-color: #C5A572 !important;
                  color: white !important;
                  font-weight: bold !important;
                  border-radius: 8px !important;
                  border: 2px solid #C5A572 !important;
                }
                .react-calendar__tile {
                  position: relative !important;
                }
                .react-calendar__tile > div {
                  position: relative !important;
                  width: 100% !important;
                  height: 100% !important;
                }
                .react-calendar__tile > div > div {
                  position: relative !important;
                }
              `}
            </style>
            
            {/* Top Row: Calendar and Currently Closed Days */}
            <Box sx={{ display: "flex", gap: 2, marginBottom: 2 }}>
              {/* Calendar Card (for Closed Days) */}
              <Card sx={{ flex: 1, backgroundColor: "white" }}>
                <CardContent sx={{ padding: "12px", display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <Typography variant="h6" gutterBottom sx={{ color: "#333", fontWeight: "600", fontSize: "16px", marginBottom: 1 }}>
                    Select Unavailable Date(s)
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#333", lineHeight: 1.5, fontSize: "13px", marginBottom: 2, textAlign: "center" }}>
                    Click on any date to mark it as unavailable, click again to mark it as available. Closed days will be highlighted in red.
                  </Typography>
                  <Calendar
                    key={closedDays.join(',')} // Force re-render when closedDays changes
                    onChange={(date) => {
                      toggleDayClosed(date);
                    }}
                    value={null}
                    onActiveStartDateChange={({ activeStartDate }) => {
                      setModalCalendarDate(activeStartDate);
                    }}
                    tileClassName={({ date }) => {
                      // Use local date formatting instead of UTC to avoid timezone issues
                      const year = date.getFullYear();
                      const month = String(date.getMonth() + 1).padStart(2, '0');
                      const day = String(date.getDate()).padStart(2, '0');
                      const dateStr = `${year}-${month}-${day}`;
                      return closedDays.includes(dateStr) ? 'closed-day' : '';
                    }}
                    tileStyle={({ date }) => {
                      // Use local date formatting instead of UTC to avoid timezone issues
                      const year = date.getFullYear();
                      const month = String(date.getMonth() + 1).padStart(2, '0');
                      const day = String(date.getDate()).padStart(2, '0');
                      const dateStr = `${year}-${month}-${day}`;
                      
                      const isClosed = closedDays.includes(dateStr);
                      
                      if (isClosed) {
                        return {
                          backgroundColor: '#ff6b6b',
                          color: 'white',
                          fontWeight: 'bold',
                          borderRadius: '8px',
                          border: '2px solid #ff6b6b',
                          zIndex: 10
                        };
                      }
                      return {};
                    }}
                    tileContent={({ date, view }) => renderCalendarTile(date, view)}
                    style={{
                      width: "100%",
                      border: "none",
                      fontFamily: "Arial, sans-serif",
                      fontSize: "12px"
                    }}
                  />
                </CardContent>
              </Card>

              {/* Currently Closed Days Card */}
              <Card sx={{ flex: 1, backgroundColor: "white" }}>
                <CardContent sx={{ padding: "16px", textAlign: "center" }}>
                  <Typography variant="h6" gutterBottom sx={{ color: "#333", fontWeight: "600", fontSize: "16px" }}>
                    Currently Closed Days ({modalCalendarDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })})
                  </Typography>
                  {getClosedDaysForCurrentMonth().length === 0 ? (
                    <Typography variant="body2" sx={{ color: "#333", fontStyle: "italic" }}>
                      No days are currently marked as closed for this month.
                    </Typography>
                  ) : (
                    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "center" }}>
                      {getClosedDaysForCurrentMonth().map((dateStr) => (
                        <Chip
                          key={dateStr}
                          label={new Date(dateStr).toLocaleDateString('en-US', { 
                            month: 'short', 
                            day: 'numeric',
                            year: 'numeric'
                          })}
                          sx={{
                            backgroundColor: "#ff6b6b",
                            color: "white",
                            fontWeight: "bold",
                            borderRadius: "20px",
                            padding: "8px 16px",
                            fontSize: "14px",
                            minWidth: "120px",
                            height: "40px",
                            "&:hover": {
                              backgroundColor: "#ff5252"
                            }
                          }}
                        />
                      ))}
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Box>

            {/* Middle Row: Time Slots Calendar and Time Slots Management */}
            <Box sx={{ display: "flex", gap: 2, marginBottom: 2 }}>
              {/* Time Slots Calendar Card */}
              <Card sx={{ flex: 1, backgroundColor: "white" }}>
                <CardContent sx={{ padding: "12px", display: "flex", justifyContent: "center" }}>
                  <Box sx={{ textAlign: "center" }}>
                    <Typography variant="h6" gutterBottom sx={{ color: "#333", fontWeight: "600", fontSize: "16px", marginBottom: 1 }}>
                      Select Date for Time Slot Management
                    </Typography>
                    <Typography variant="body2" sx={{ color: "#333", lineHeight: 1.5, fontSize: "13px", marginBottom: 2 }}>
                      Select a date to manage time slots for that specific day.
                    </Typography>
                    <Box sx={{ display: "flex", justifyContent: "center", width: "100%" }}>
                      <Calendar
                        onChange={(date) => {
                          setSelectedModalDate(date);
                          // Also update the main calendar to show the same date
                          setSelectedDate(date);
                        }}
                        value={selectedModalDate}
                        tileClassName={({ date }) => {
                          // Highlight selected date
                          if (selectedModalDate && 
                              date.getDate() === selectedModalDate.getDate() &&
                              date.getMonth() === selectedModalDate.getMonth() &&
                              date.getFullYear() === selectedModalDate.getFullYear()) {
                            return 'selected-date';
                          }
                          return '';
                        }}
                        tileStyle={({ date }) => {
                          // Style selected date
                          if (selectedModalDate && 
                              date.getDate() === selectedModalDate.getDate() &&
                              date.getMonth() === selectedModalDate.getMonth() &&
                              date.getFullYear() === selectedModalDate.getFullYear()) {
                            return {
                              backgroundColor: '#C5A572',
                              color: 'white',
                              fontWeight: 'bold',
                              borderRadius: '8px',
                              border: '2px solid #C5A572'
                            };
                          }
                          return {};
                        }}
                        tileContent={({ date, view }) => renderCalendarTile(date, view)}
                        style={{
                          width: "100%",
                          maxWidth: "350px",
                          border: "none",
                          fontFamily: "Arial, sans-serif",
                          fontSize: "12px"
                        }}
                      />
                    </Box>
                  </Box>
                </CardContent>
              </Card>

              {/* Time Slots Management Card */}
              <Card sx={{ flex: 1, backgroundColor: "white" }}>
                <CardContent sx={{ padding: "16px", textAlign: "center" }}>
                  {selectedModalDate ? (
                    <Box>
                      <Typography variant="subtitle1" sx={{ color: "#333", fontWeight: "600", marginBottom: 1 }}>
                        Time slots for: {selectedModalDate.toLocaleDateString('en-US', { 
                          month: 'long', 
                          day: 'numeric', 
                          year: 'numeric' 
                        })} ({selectedModalDate.toLocaleDateString('en-US', { weekday: 'long' })}){selectedModalDentist ? ` | ${getDentistDisplayNameFromUID(selectedModalDentist)}` : ' | Select a dentist'}
                      </Typography>
                      
                      {/* Dentist Selection Dropdown */}
                      <Box sx={{ marginBottom: 2 }}>
                        <Typography variant="body2" sx={{ color: "#333", fontWeight: "500", marginBottom: 1 }}>
                          Select Dentist/Clinic:
                        </Typography>
                        <select
                          value={selectedModalDentist || ""}
                          onChange={(e) => setSelectedModalDentist(e.target.value || null)}
                          style={{
                            width: "100%",
                            padding: "8px 12px",
                            border: "1px solid #C5A572",
                            borderRadius: "8px",
                            fontSize: "14px",
                            backgroundColor: "white",
                            color: "#333",
                            textAlign: "center",
                            cursor: "pointer"
                          }}
                        >
                          <option value="" disabled>Select a dentist</option>
                          {dentists.map((dentist) => {
                            const displayName = getDentistDisplayName(dentist);
                            return (
                              <option key={dentist.uid} value={dentist.uid}>
                                {displayName}
                              </option>
                            );
                          })}
                        </select>
                      </Box>
                      
                      <Typography variant="body2" sx={{ color: "#333", lineHeight: 1.5, fontSize: "13px", marginBottom: 2 }}>
                        Select any time slot below by clicking on it to mark it as unavailable, click again to make it available.
                      </Typography>
                      
                      {/* Legend */}
                      <Box sx={{ display: "flex", justifyContent: "center", gap: 2, marginBottom: 2, flexWrap: "wrap" }}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                          <Box sx={{ width: "12px", height: "12px", backgroundColor: "transparent", border: "2px solid #C5A572", borderRadius: "4px" }}></Box>
                          <Typography variant="caption" sx={{ color: "#333", fontSize: "12px" }}>
                            Available
                          </Typography>
                        </Box>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                          <Box sx={{ width: "12px", height: "12px", backgroundColor: "#C5A572", borderRadius: "4px", opacity: 0.5 }}></Box>
                          <Typography variant="caption" sx={{ color: "#333", fontSize: "12px" }}>
                            Unavailable
                          </Typography>
                        </Box>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                          <Box sx={{ width: "12px", height: "12px", backgroundColor: "#fff8e1", border: "1px solid #ffb74d", borderRadius: "4px" }}></Box>
                          <Typography variant="caption" sx={{ color: "#333", fontSize: "12px" }}>
                            Pending Appointment
                          </Typography>
                        </Box>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                          <Box sx={{ width: "12px", height: "12px", backgroundColor: "#e8f5e8", border: "1px solid #4CAF50", borderRadius: "4px" }}></Box>
                          <Typography variant="caption" sx={{ color: "#333", fontSize: "12px" }}>
                            Confirmed Appointment
                          </Typography>
                        </Box>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                          <Box sx={{ width: "12px", height: "12px", backgroundColor: "#e3f2fd", border: "1px solid #2196F3", borderRadius: "4px" }}></Box>
                          <Typography variant="caption" sx={{ color: "#333", fontSize: "12px" }}>
                            Completed Appointment
                          </Typography>
                        </Box>
                      </Box>
                      {!selectedModalDentist ? (
                        <Typography variant="body2" sx={{ color: "#666", fontStyle: "italic", marginTop: 2 }}>
                          Select a dentist
                        </Typography>
                      ) : (
                        <>
                      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "center" }}>
                          {generateMainAppointmentTimeSlots(
                            modalAppointments.filter(appointment => {
                              // Filter appointments by selected dentist
                              if (appointment.dentistId) {
                                return appointment.dentistId === selectedModalDentist;
                              } else {
                                // Fallback to display name matching
                                const dentist = dentists.find(d => d.uid === selectedModalDentist);
                                if (dentist) {
                                  const dentistDisplayName = getDentistDisplayName(dentist);
                                  return appointment.dentist === dentistDisplayName;
                                }
                                return false;
                              }
                            }), 
                            selectedModalDentist
                          ).map((timeSlotData, index) => {
                            const timeSlot = timeSlotData.timeStr;
                          // Check if this time slot has a booked appointment
                          const bookedAppointment = checkTimeSlotForBookedAppointment(timeSlot, selectedModalDate, selectedModalDentist !== "clinic" ? selectedModalDentist : null);
                          const isUnavailable = unavailableTimeSlots.includes(timeSlot);
                          const isBooked = bookedAppointment !== null;
                          
                          
                          // Determine the button style based on state
                          let backgroundColor, color, borderColor, hoverBg, hoverColor, hoverBorder;
                          
                          if (isBooked) {
                            // Check appointment status and apply appropriate styling
                            if (bookedAppointment.status === "Completed" || bookedAppointment.status === "completed") {
                              // Completed appointment - blue styling
                              backgroundColor = "#e3f2fd";
                              color = "#333";
                              borderColor = "#2196F3";
                              hoverBg = "#bbdefb";
                              hoverColor = "#333";
                              hoverBorder = "#1976D2";
                            } else if (bookedAppointment.status === "Confirmed" || bookedAppointment.status === "confirmed") {
                              // Confirmed appointment - green styling
                              backgroundColor = "#e8f5e8";
                              color = "#333";
                              borderColor = "#4CAF50";
                              hoverBg = "#d4edda";
                              hoverColor = "#333";
                              hoverBorder = "#45a049";
                            } else {
                              // Pending appointment - orange styling
                              backgroundColor = "#fff8e1";
                              color = "#333";
                              borderColor = "#FFA500";
                              hoverBg = "#fff3c4";
                              hoverColor = "#333";
                              hoverBorder = "#ff9800";
                            }
                          } else if (isUnavailable) {
                            // Unavailable - contained styling (solid gold background, white text) with fade effect
                            backgroundColor = "#C5A572";
                            color = "white";
                            borderColor = "transparent";
                            hoverBg = "#B8955A";
                            hoverColor = "white";
                            hoverBorder = "transparent";
                          } else {
                            // Available - outlined styling (transparent background, gold border)
                            backgroundColor = "transparent";
                            color = "#C5A572";
                            borderColor = "#C5A572";
                            hoverBg = "#C5A572";
                            hoverColor = "white";
                            hoverBorder = "#C5A572";
                          }
                          
                          // Check if this is a completed appointment (should be read-only)
                          const isCompleted = isBooked && (bookedAppointment.status === "Completed" || bookedAppointment.status === "completed");
                          
                          // Check if the date is globally unavailable
                          if (!selectedModalDate) return null;
                          const year = selectedModalDate.getFullYear();
                          const month = String(selectedModalDate.getMonth() + 1).padStart(2, '0');
                          const day = String(selectedModalDate.getDate()).padStart(2, '0');
                          const dateStr = `${year}-${month}-${day}`;
                          const isDateGloballyUnavailable = closedDays.includes(dateStr);
                          
                          // Check if this time slot is selected
                          const isSelected = selectedTimeSlots.includes(timeSlot);
                          
                          // Determine if the slot should be disabled for making available
                          const isDisabledForAvailable = isDateGloballyUnavailable && !isUnavailable;
                          
                          return (
                            <Box
                              key={`${timeSlot}-${index}`}
                              onClick={isCompleted || isDisabledForAvailable ? undefined : () => handleTimeSlotSelection(timeSlot)}
                              sx={{
                                position: "relative",
                                cursor: isCompleted || isDisabledForAvailable ? "not-allowed" : "pointer",
                                opacity: isDisabledForAvailable ? 0.6 : 1,
                                "&:hover": isCompleted || isDisabledForAvailable ? {} : {
                                  transform: "scale(1.05)",
                                  transition: "transform 0.2s ease"
                                }
                              }}
                            >
                              <Box
                                sx={{
                                  backgroundColor: backgroundColor,
                                  color: color,
                                  borderColor: borderColor,
                                  border: isBooked ? `3px solid ${borderColor} !important` : `2px solid ${borderColor}`,
                                  fontWeight: "bold",
                                  borderRadius: "20px",
                                  padding: "8px 16px",
                                  fontSize: "14px",
                                  textTransform: "none",
                                  minWidth: "120px",
                                  opacity: isUnavailable ? 0.5 : 1,
                                  position: "relative",
                                  "&:hover": isCompleted ? {} : {
                                    backgroundColor: hoverBg,
                                    color: hoverColor,
                                    borderColor: hoverBorder,
                                    opacity: isUnavailable ? 0.8 : 1
                                  }
                                }}
                              >
                                {timeSlot}
                                {/* Checkbox indicator */}
                                {isSelected && (
                                  <Box
                                    sx={{
                                      position: "absolute",
                                      top: "-8px",
                                      right: "-8px",
                                      width: "24px",
                                      height: "24px",
                                      backgroundColor: "#C5A572",
                                      borderRadius: "50%",
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      border: "2px solid white",
                                      boxShadow: "0 2px 4px rgba(0,0,0,0.2)"
                                    }}
                                  >
                                    <Typography sx={{ color: "white", fontSize: "14px", fontWeight: "bold" }}>
                                      ✓
                                    </Typography>
                                  </Box>
                                )}
                              </Box>
                            </Box>
                          );
                        })}
                      </Box>
                          {generateMainAppointmentTimeSlots(
                            modalAppointments.filter(appointment => {
                              // Filter appointments by selected dentist
                              if (appointment.dentistId) {
                                return appointment.dentistId === selectedModalDentist;
                              } else {
                                // Fallback to display name matching
                                const dentist = dentists.find(d => d.uid === selectedModalDentist);
                                if (dentist) {
                                  const dentistDisplayName = getDentistDisplayName(dentist);
                                  return appointment.dentist === dentistDisplayName;
                                }
                                return false;
                              }
                            }), 
                            selectedModalDentist
                          ).length === 0 && (
                        <Typography variant="body2" sx={{ color: "#333", fontStyle: "italic", marginTop: 2 }}>
                          No time slots available for this date.
                        </Typography>
                          )}
                        </>
                      )}
                      
                      {/* Save/Cancel buttons for multiple selection */}
                      {selectedTimeSlots.length > 0 && (
                        <Box sx={{ 
                          display: "flex", 
                          gap: 2, 
                          justifyContent: "center", 
                          marginTop: 3,
                          padding: "16px",
                          backgroundColor: "#f8f9fa",
                          borderRadius: "12px",
                          border: "1px solid #e9ecef"
                        }}>
                          <Button
                            onClick={handleCancelMultipleSlots}
                            variant="contained"
                            sx={{
                              backgroundColor: "#C5A572",
                              color: "white",
                              borderRadius: "8px",
                              padding: "10px 24px",
                              fontWeight: "bold",
                              "&:hover": {
                                backgroundColor: "#B8955A"
                              }
                            }}
                          >
                            Cancel ({selectedTimeSlots.length})
                          </Button>
                          <Button
                            onClick={handleSaveMultipleSlots}
                            variant="outlined"
                            sx={{
                              backgroundColor: "transparent",
                              color: "#C5A572",
                              borderColor: "#C5A572",
                              borderRadius: "8px",
                              padding: "10px 24px",
                              fontWeight: "bold",
                              border: "2px solid #C5A572",
                              "&:hover": {
                                backgroundColor: "#C5A572",
                                color: "white",
                                borderColor: "#C5A572"
                              }
                            }}
                          >
                            Save ({selectedTimeSlots.length})
                          </Button>
                        </Box>
                      )}
                    </Box>
                  ) : (
                    <Typography variant="body2" sx={{ color: "#333", fontStyle: "italic" }}>
                      Please select a date in the calendar above to manage time slots.
                    </Typography>
                  )}
                </CardContent>
              </Card>
            </Box>

            {/* Bottom: Currently Unavailable Time Slots Card */}
            <Card sx={{ backgroundColor: "white" }}>
              <CardContent sx={{ padding: "16px", textAlign: "center" }}>
                <Typography variant="h6" gutterBottom sx={{ color: "#333", fontWeight: "600", fontSize: "16px" }}>
                  Currently Unavailable Time Slots
                </Typography>
                {unavailableTimeSlots.length === 0 ? (
                  <Typography variant="body2" sx={{ color: "#333", fontStyle: "italic" }}>
                    No time slots are currently marked as unavailable.
                  </Typography>
                ) : (
                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "center" }}>
                    {(() => {
                      const sortedUnavailableSlots = [...unavailableTimeSlots].sort((a, b) => {
                        const aStart = (a || '').split(' - ')[0];
                        const bStart = (b || '').split(' - ')[0];
                        return timeToMinutes(aStart) - timeToMinutes(bStart);
                      });
                      return sortedUnavailableSlots.map((timeSlot) => (
                        <Chip
                          key={timeSlot}
                          label={timeSlot}
                          variant="filled"
                          sx={{
                            backgroundColor: "#C5A572",
                            color: "white",
                            borderColor: "transparent",
                            fontWeight: "bold",
                            borderRadius: "20px",
                            padding: "8px 16px",
                            fontSize: "14px",
                            minWidth: "120px",
                            height: "40px",
                            "&:hover": {
                              backgroundColor: "#B8955A",
                              color: "white",
                              borderColor: "transparent",
                              opacity: 0.8 // Slightly less fade on hover
                            }
                          }}
                        />
                      ));
                    })()}
                  </Box>
                )}
              </CardContent>
            </Card>
          </div>
        </DialogContent>
      </Dialog>

      {/* Conflict Confirmation Dialog */}
      <Dialog
        open={showConflictDialog}
        onClose={(event, reason) => {
          // Only allow closing with close button or ESC key
          if (reason === 'backdropClick') {
            return;
          }
          cancelConflictDialog();
        }}
        maxWidth="sm"
        fullWidth={false}
        disableEscapeKeyDown={false}
        PaperProps={{
          sx: {
            borderRadius: "16px",
            backgroundColor: "#f8f5ef",
            maxHeight: "90vh",
            width: "500px",
            margin: "auto"
          }
        }}
      >
        <DialogTitle sx={{ 
          backgroundColor: "#C5A572", 
          color: "white",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          padding: "20px 24px",
          position: "relative"
        }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <EventBusyIcon />
            <Typography variant="h5" component="div" sx={{ fontWeight: "bold" }}>
              Confirm Appointment Cancellation
            </Typography>
          </Box>
          <IconButton
            onClick={cancelConflictDialog}
            sx={{
              position: "absolute",
              right: "24px",
              background: "transparent",
              border: "2px solid white",
              color: "white",
              borderRadius: "50%",
              width: "40px",
              height: "40px",
              "&:hover": {
                backgroundColor: "white",
                color: "#C5A572",
                borderColor: "white"
              }
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ padding: "24px" }}>
          <Box sx={{ textAlign: "center", marginBottom: "20px" }}>
            <Typography variant="h6" sx={{ color: "#333", fontWeight: "600", marginBottom: "16px" }}>
              This time slot has a booked appointment
            </Typography>
            
            {conflictAppointment && conflictTimeSlot && (
              <Box sx={{ 
                backgroundColor: (() => {
                  switch (conflictAppointment.status) {
                    case "Pending":
                    case "pending":
                      return "#fff8e1"; // Light orange background
                    case "Confirmed":
                    case "confirmed":
                      return "#e8f5e8"; // Light green background
                    case "Completed":
                    case "completed":
                      return "#e3f2fd"; // Light blue background
                    default:
                      return "#fff8e1"; // Default to pending styling
                  }
                })(),
                padding: "20px",
                borderRadius: "12px",
                border: (() => {
                  switch (conflictAppointment.status) {
                    case "Pending":
                    case "pending":
                      return "3px solid #FFA500"; // Orange border
                    case "Confirmed":
                    case "confirmed":
                      return "3px solid #4CAF50"; // Green border
                    case "Completed":
                    case "completed":
                      return "3px solid #2196F3"; // Blue border
                    default:
                      return "3px solid #FFA500"; // Default to pending styling
                  }
                })(),
                marginBottom: "20px"
              }}>
                <Typography variant="body1" sx={{ color: "#333", fontWeight: "500", marginBottom: "12px" }}>
                  <strong>Appointment Details:</strong>
                </Typography>
                
                <Box sx={{ textAlign: "left", marginBottom: "12px" }}>
                  <Typography variant="body2" sx={{ color: "#333", marginBottom: "4px" }}>
                    <strong>Patient:</strong> {conflictAppointment.patientDisplay || "N/A"}
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#333", marginBottom: "4px" }}>
                    <strong>Dentist:</strong> {conflictAppointment.dentist || "N/A"}
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#333", marginBottom: "4px" }}>
                    <strong>Time Slot:</strong> {conflictTimeSlot}
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#333", marginBottom: "4px" }}>
                    <strong>Services:</strong> {conflictAppointment.services && Array.isArray(conflictAppointment.services) 
                      ? conflictAppointment.services.map(service => 
                          typeof service === 'object' ? service.name : service
                        ).join(", ") 
                      : "N/A"}
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#333", marginBottom: "4px" }}>
                    <strong>Status:</strong> {conflictAppointment.status || "N/A"}
                  </Typography>
                </Box>
              </Box>
            )}
            
            <Typography variant="body2" sx={{ color: "#333", lineHeight: 1.6 }}>
              Marking this time slot as unavailable will automatically cancel the existing appointment and send notifications to both the patient and clinic personnel.
            </Typography>
          </Box>
        </DialogContent>

        <DialogActions sx={{ padding: "16px 24px", justifyContent: "center" }}>
          <Button
            onClick={cancelAppointmentAndMarkUnavailable}
            variant="contained"
            sx={{
              backgroundColor: "#C5A572",
              color: "white",
              fontWeight: "600",
              padding: "12px 32px",
              borderRadius: "25px",
              textTransform: "none",
              fontSize: "16px",
              minWidth: "280px",
              "&:hover": {
                backgroundColor: "#B8955A"
              }
            }}
          >
            Cancel Appointment & Mark Unavailable
          </Button>
        </DialogActions>
      </Dialog>

      {/* Date Unavailable Confirmation Dialog */}
      <Dialog
        open={showDateUnavailableDialog}
        onClose={(event, reason) => {
          // Only allow closing with close button or ESC key
          if (reason === 'backdropClick') {
            return;
          }
          cancelMarkDateUnavailable();
        }}
        maxWidth="sm"
        fullWidth={false}
        disableEscapeKeyDown={false}
        PaperProps={{
          sx: {
            borderRadius: "16px",
            backgroundColor: "#f8f5ef",
            maxHeight: "90vh",
            width: "500px",
            margin: "auto"
          }
        }}
      >
        <DialogTitle sx={{ 
          backgroundColor: "#C5A572", 
          color: "white",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          padding: "20px 24px",
          position: "relative"
        }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <EventBusyIcon sx={{ color: "white" }} />
            <Typography variant="h5" component="div" sx={{ fontWeight: "bold", color: "white" }}>
              {(() => {
                if (!dateToToggle) return "Date Management";
                const year = dateToToggle.getFullYear();
                const month = String(dateToToggle.getMonth() + 1).padStart(2, '0');
                const day = String(dateToToggle.getDate()).padStart(2, '0');
                const dateStr = `${year}-${month}-${day}`;
                const isCurrentlyUnavailable = closedDays.includes(dateStr);
                const formattedDate = dateToToggle.toLocaleDateString('en-US', { 
                  month: 'long', 
                  day: 'numeric', 
                  year: 'numeric' 
                });
                return isCurrentlyUnavailable ? `Mark ${formattedDate} as Available` : `Mark ${formattedDate} as Unavailable`;
              })()}
            </Typography>
          </Box>
          <IconButton
            onClick={cancelMarkDateUnavailable}
            sx={{
              position: "absolute",
              right: "24px",
              background: "transparent",
              border: "2px solid white",
              color: "white",
              borderRadius: "50%",
              width: "40px",
              height: "40px",
              "&:hover": {
                backgroundColor: "white",
                color: "#C5A572",
                borderColor: "white"
              }
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ padding: "24px" }}>
          <Box sx={{ textAlign: "center", marginBottom: "20px" }}>
            <Typography variant="body2" sx={{ color: "#666", fontWeight: "400", marginBottom: "16px", fontSize: "14px", lineHeight: 1.5 }}>
              Marking this date as unavailable will cancel all confirmed and pending appointments and will notify the patient and clinic personnel.
            </Typography>
            
            {dateToToggle && (
              <Box sx={{ 
                backgroundColor: "white",
                padding: "16px",
                borderRadius: "12px",
                border: "2px solid #C5A572",
                marginBottom: "20px"
              }}>
                
                {(() => {
                  const year = dateToToggle.getFullYear();
                  const month = String(dateToToggle.getMonth() + 1).padStart(2, '0');
                  const day = String(dateToToggle.getDate()).padStart(2, '0');
                  const dateStr = `${year}-${month}-${day}`;
                  const isCurrentlyUnavailable = closedDays.includes(dateStr);
                  
                  if (isCurrentlyUnavailable) {
                    // Making date available again
                    return (
                      <Typography variant="body2" sx={{ color: "#333", marginBottom: "12px" }}>
                        This will make the date available for new appointments.
                      </Typography>
                    );
                  } else {
                    // Making date unavailable
                    if (dateAppointments.length === 0) {
                      return (
                        <Typography variant="body2" sx={{ color: "#333", marginBottom: "12px" }}>
                          This date has no appointments.
                        </Typography>
                      );
                    } else {
                      return (
                        <>
                          {dateAppointments.some(appointment => 
                            appointment.status === "Confirmed" || appointment.status === "confirmed" ||
                            appointment.status === "Pending" || appointment.status === "New" ||
                            appointment.status === "pending" || appointment.status === "new"
                          ) && (
                            <>
                              <Box sx={{ textAlign: "left", marginBottom: "12px" }}>
                                {(() => {
                                  const filteredAppointments = dateAppointments.filter(appointment => 
                                    appointment.status === "Confirmed" || appointment.status === "confirmed" ||
                                    appointment.status === "Pending" || appointment.status === "New" ||
                                    appointment.status === "pending" || appointment.status === "new"
                                  );
                                  
                                  const confirmedAppointments = filteredAppointments.filter(appointment => 
                                    appointment.status === "Confirmed" || appointment.status === "confirmed"
                                  ).sort((a, b) => {
                                    const getTimeInMinutes = (appointment) => {
                                      if (appointment.startTime) {
                                        return timeToMinutes(appointment.startTime);
                                      } else if (appointment.time) {
                                        return timeToMinutes(appointment.time);
                                      }
                                      return 0;
                                    };
                                    return getTimeInMinutes(a) - getTimeInMinutes(b);
                                  });
                                  
                                  const pendingAppointments = filteredAppointments.filter(appointment => 
                                    appointment.status === "Pending" || appointment.status === "New" ||
                                    appointment.status === "pending" || appointment.status === "new"
                                  ).sort((a, b) => {
                                    const getTimeInMinutes = (appointment) => {
                                      if (appointment.startTime) {
                                        return timeToMinutes(appointment.startTime);
                                      } else if (appointment.time) {
                                        return timeToMinutes(appointment.time);
                                      }
                                      return 0;
                                    };
                                    return getTimeInMinutes(a) - getTimeInMinutes(b);
                                  });
                                  
                                  return (
                                    <>
                                      {confirmedAppointments.length > 0 && (
                                        <>
                                          <Typography variant="body2" sx={{ color: "#333", marginBottom: "8px", textAlign: "left" }}>
                                            <strong>{confirmedAppointments.length === 1 ? "Confirmed appointment:" : "Confirmed appointments:"}</strong>
                                          </Typography>
                                          {confirmedAppointments.map((appointment, index) => {
                                    // Apply styling based on appointment status
                                    let backgroundColor, borderColor, textColor;
                                    
                                    if (appointment.status === "Confirmed" || appointment.status === "confirmed") {
                                      // Confirmed appointment - green styling
                                      backgroundColor = "#e8f5e8";
                                      borderColor = "#4CAF50";
                                      textColor = "#333";
                                    } else {
                                      // Pending appointment - yellow styling
                                      backgroundColor = "#fff8e1";
                                      borderColor = "#ffb74d";
                                      textColor = "#333";
                                    }
                                    
                                    return (
                                      <Box key={appointment.id} sx={{ 
                                        marginBottom: "8px", 
                                        padding: "12px", 
                                        backgroundColor: backgroundColor, 
                                        border: `2px solid ${borderColor}`,
                                        borderRadius: "8px" 
                                      }}>
                                        <Typography variant="body2" sx={{ 
                                          color: "#000", 
                                          fontWeight: "bold",
                                          marginBottom: 2,
                                          fontSize: "14px"
                                        }}>
                                          Patient Appointment Details:
                                        </Typography>
                                        
                                        <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
                                          {/* Left Column - Patient Info */}
                                          <Box sx={{ flex: 1 }}>
                                            <Typography variant="body2" sx={{ color: "#000", marginBottom: 0.5, fontSize: "13px" }}>
                                              <strong>Patient:</strong> {appointment.patientDisplay || appointment.patientName || appointment.name || "N/A"}
                                            </Typography>
                                            
                                            <Typography variant="body2" sx={{ color: "#000", marginBottom: 0.5, fontSize: "13px" }}>
                                              <strong>Services:</strong> {appointment.services && Array.isArray(appointment.services) 
                                                ? appointment.services.map(service => 
                                                    typeof service === 'object' ? service.name : service
                                                  ).join(", ") 
                                                : "N/A"}
                                            </Typography>
                                            
                                            <Typography variant="body2" sx={{ color: "#000", fontSize: "13px" }}>
                                          <strong>Time:</strong> {appointment.startTime && appointment.endTime
                                            ? `${formatTimeConsistent(appointment.startTime)} - ${formatTimeConsistent(appointment.endTime)}`
                                            : appointment.time ? formatTimeConsistent(appointment.time) : "N/A"}
                                        </Typography>
                                          </Box>
                                          
                                          {/* Right Column - Dentist & Status */}
                                          <Box sx={{ flex: 1 }}>
                                            <Typography variant="body2" sx={{ color: "#000", marginBottom: 0.5, fontSize: "13px" }}>
                                              <strong>Dentist:</strong> {appointment.dentist || "N/A"}
                                            </Typography>
                                            
                                            <Typography variant="body2" sx={{ color: "#000", fontSize: "13px" }}>
                                          <strong>Status:</strong> {appointment.status || "N/A"}
                                        </Typography>
                                          </Box>
                                        </Box>
                                      </Box>
                                    );
                                  })}
                                        </>
                                      )}
                                      
                                      {pendingAppointments.length > 0 && (
                                        <>
                                          <Typography variant="body2" sx={{ color: "#333", marginBottom: "8px", textAlign: "left", marginTop: "16px" }}>
                                            <strong>{pendingAppointments.length === 1 ? "Pending appointment:" : "Pending appointments:"}</strong>
                                          </Typography>
                                          {pendingAppointments.map((appointment, index) => {
                                    // Apply styling based on appointment status
                                    let backgroundColor, borderColor, textColor;
                                    
                                    // Pending appointment - yellow styling
                                    backgroundColor = "#fff8e1";
                                    borderColor = "#ffb74d";
                                    textColor = "#333";
                                    
                                    return (
                                      <Box key={appointment.id} sx={{ 
                                        marginBottom: "8px", 
                                        padding: "12px", 
                                        backgroundColor: backgroundColor, 
                                        border: `2px solid ${borderColor}`,
                                        borderRadius: "8px" 
                                      }}>
                                        <Typography variant="body2" sx={{ 
                                          color: "#000", 
                                          fontWeight: "bold",
                                          marginBottom: 2,
                                          fontSize: "14px"
                                        }}>
                                          Patient Appointment Details:
                                        </Typography>
                                        
                                        <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
                                          {/* Left Column - Patient Info */}
                                          <Box sx={{ flex: 1 }}>
                                            <Typography variant="body2" sx={{ color: "#000", marginBottom: 0.5, fontSize: "13px" }}>
                                              <strong>Patient:</strong> {appointment.patientDisplay || appointment.patientName || appointment.name || "N/A"}
                                            </Typography>
                                            
                                            <Typography variant="body2" sx={{ color: "#000", marginBottom: 0.5, fontSize: "13px" }}>
                                              <strong>Services:</strong> {appointment.services && Array.isArray(appointment.services) 
                                                ? appointment.services.map(service => 
                                                    typeof service === 'object' ? service.name : service
                                                  ).join(", ") 
                                                : "N/A"}
                                            </Typography>
                                            
                                            <Typography variant="body2" sx={{ color: "#000", fontSize: "13px" }}>
                                              <strong>Time:</strong> {appointment.startTime && appointment.endTime
                                                ? `${formatTimeConsistent(appointment.startTime)} - ${formatTimeConsistent(appointment.endTime)}`
                                                : appointment.time ? formatTimeConsistent(appointment.time) : "N/A"}
                                            </Typography>
                                          </Box>
                                          
                                          {/* Right Column - Dentist & Status */}
                                          <Box sx={{ flex: 1 }}>
                                            <Typography variant="body2" sx={{ color: "#000", marginBottom: 0.5, fontSize: "13px" }}>
                                              <strong>Dentist:</strong> {appointment.dentist || "N/A"}
                                            </Typography>
                                            
                                            <Typography variant="body2" sx={{ color: "#000", fontSize: "13px" }}>
                                              <strong>Status:</strong> {appointment.status || "N/A"}
                                            </Typography>
                                          </Box>
                                        </Box>
                                      </Box>
                                    );
                                  })}
                                        </>
                                      )}
                                    </>
                                  );
                                })()}
                              </Box>
                            </>
                          )}
                          
                          {dateAppointments.some(appointment => 
                            appointment.status === "Completed" || appointment.status === "completed"
                          ) && (
                            <>
                              <Typography variant="body2" sx={{ color: "#333", marginBottom: "12px" }}>
                                <strong>Completed appointments (will be preserved for analytics):</strong>
                              </Typography>
                              
                              <Box sx={{ textAlign: "left", marginBottom: "12px" }}>
                                {dateAppointments
                                  .filter(appointment => 
                                    appointment.status === "Completed" || appointment.status === "completed"
                                  )
                                  .sort((a, b) => {
                                    // Sort completed appointments by time
                                    const getTimeInMinutes = (appointment) => {
                                      if (appointment.startTime) {
                                        return timeToMinutes(appointment.startTime);
                                      } else if (appointment.time) {
                                        return timeToMinutes(appointment.time);
                                      }
                                      return 0;
                                    };
                                    
                                    return getTimeInMinutes(a) - getTimeInMinutes(b);
                                  })
                                  .map((appointment, index) => (
                                    <Box key={appointment.id} sx={{ 
                                      marginBottom: "8px", 
                                      padding: "12px", 
                                      backgroundColor: "#e3f2fd", 
                                      border: "2px solid #2196F3",
                                      borderRadius: "8px" 
                                    }}>
                                      <Typography variant="body2" sx={{ 
                                        color: "#000", 
                                        fontWeight: "bold",
                                        marginBottom: 2,
                                        fontSize: "14px"
                                      }}>
                                        Patient Appointment Details:
                                      </Typography>
                                      
                                      <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
                                        {/* Left Column - Patient Info */}
                                        <Box sx={{ flex: 1 }}>
                                          <Typography variant="body2" sx={{ color: "#000", marginBottom: 0.5, fontSize: "13px" }}>
                                            <strong>Patient:</strong> {appointment.patientDisplay || appointment.patientName || appointment.name || "N/A"}
                                          </Typography>
                                          
                                          <Typography variant="body2" sx={{ color: "#000", marginBottom: 0.5, fontSize: "13px" }}>
                                            <strong>Services:</strong> {appointment.services && Array.isArray(appointment.services) 
                                              ? appointment.services.map(service => 
                                                  typeof service === 'object' ? service.name : service
                                                ).join(", ") 
                                              : "N/A"}
                                          </Typography>
                                          
                                          <Typography variant="body2" sx={{ color: "#000", fontSize: "13px" }}>
                                        <strong>Time:</strong> {appointment.startTime && appointment.endTime
                                          ? `${formatTimeConsistent(appointment.startTime)} - ${formatTimeConsistent(appointment.endTime)}`
                                          : appointment.time ? formatTimeConsistent(appointment.time) : "N/A"}
                                      </Typography>
                                        </Box>
                                        
                                        {/* Right Column - Dentist & Status */}
                                        <Box sx={{ flex: 1 }}>
                                          <Typography variant="body2" sx={{ color: "#000", marginBottom: 0.5, fontSize: "13px" }}>
                                            <strong>Dentist:</strong> {appointment.dentist || "N/A"}
                                          </Typography>
                                          
                                          <Typography variant="body2" sx={{ color: "#000", fontSize: "13px" }}>
                                        <strong>Status:</strong> {appointment.status || "N/A"}
                                      </Typography>
                                        </Box>
                                      </Box>
                                    </Box>
                                  ))}
                              </Box>
                            </>
                          )}
                        </>
                      );
                    }
                  }
                })()}
              </Box>
            )}
            
            <Typography variant="body2" sx={{ color: "#333", lineHeight: 1.6 }}>
              {(() => {
                if (!dateToToggle) return "";
                const year = dateToToggle.getFullYear();
                const month = String(dateToToggle.getMonth() + 1).padStart(2, '0');
                const day = String(dateToToggle.getDate()).padStart(2, '0');
                const dateStr = `${year}-${month}-${day}`;
                const isCurrentlyUnavailable = closedDays.includes(dateStr);
                
                if (isCurrentlyUnavailable) {
                  return "This will make the date available for new appointments.";
                } else {
                  // Check what types of appointments will be cancelled
                  const pendingAppointments = dateAppointments.filter(appointment => 
                    appointment.status === "Pending" || appointment.status === "New" ||
                    appointment.status === "pending" || appointment.status === "new"
                  );
                  
                  const confirmedAppointments = dateAppointments.filter(appointment => 
                    appointment.status === "Confirmed" || appointment.status === "confirmed"
                  );
                  
                  const hasAppointmentsToCancel = pendingAppointments.length > 0 || confirmedAppointments.length > 0;
                  
                  if (!hasAppointmentsToCancel) {
                    return "";
                  }
                  
                  // Create dynamic message based on appointment types
                  let appointmentTypes = [];
                  if (confirmedAppointments.length > 0) {
                    appointmentTypes.push("confirmed");
                  }
                  if (pendingAppointments.length > 0) {
                    appointmentTypes.push("pending");
                  }
                  
                  return "";
                }
              })()}
            </Typography>
          </Box>
        </DialogContent>

        <DialogActions sx={{ padding: "16px 24px", justifyContent: "center" }}>
          <Button
            onClick={confirmMarkDateUnavailable}
            disabled={isMarkingDateUnavailable}
            variant="contained"
            sx={{
              backgroundColor: "#C5A572",
              color: "white",
              fontWeight: "600",
              padding: "12px 32px",
              borderRadius: "25px",
              textTransform: "none",
              fontSize: "16px",
              minWidth: "280px",
              cursor: isMarkingDateUnavailable ? "not-allowed" : "pointer",
              "&:hover": {
                backgroundColor: isMarkingDateUnavailable ? "#C5A572" : "#B8955A"
              },
              "&:disabled": {
                backgroundColor: "#C5A572",
                opacity: 0.7
              }
            }}
          >
            {isMarkingDateUnavailable ? (
              <>
                <CircularProgress size={20} sx={{ color: "white", marginRight: "8px" }} />
                Mark Date As Unavailable...
              </>
            ) : (
              (() => {
                if (!dateToToggle) return "Confirm";
                const year = dateToToggle.getFullYear();
                const month = String(dateToToggle.getMonth() + 1).padStart(2, '0');
                const day = String(dateToToggle.getDate()).padStart(2, '0');
                const dateStr = `${year}-${month}-${day}`;
                const isCurrentlyUnavailable = closedDays.includes(dateStr);
                
                if (isCurrentlyUnavailable) {
                  return "Mark Date As Available";
                } else {
                  const hasAppointmentsToCancel = dateAppointments.some(appointment => 
                    appointment.status === "Confirmed" || appointment.status === "confirmed" ||
                    appointment.status === "Pending" || appointment.status === "New" ||
                    appointment.status === "pending" || appointment.status === "new"
                  );
                  
                  return hasAppointmentsToCancel 
                    ? "Mark Unavailable & Cancel Appointments"
                    : "Mark Date As Unavailable";
                }
              })()
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Time Slot Confirmation Dialog */}
      <Dialog
        open={showTimeSlotDialog}
        onClose={(event, reason) => {
          if (reason === 'backdropClick') {
            return;
          }
          cancelTimeSlotToggle();
        }}
        maxWidth="sm"
        fullWidth={false}
        disableEscapeKeyDown={false}
        PaperProps={{
          sx: {
            borderRadius: "16px",
            backgroundColor: "#f8f5ef",
            maxHeight: "90vh",
            width: "500px",
            margin: "auto"
          }
        }}
      >
        <DialogTitle sx={{ 
          backgroundColor: "#C5A572", 
          color: "white",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          padding: "20px 24px",
          position: "relative"
        }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <EventBusyIcon />
            <Typography variant="h5" component="div" sx={{ fontWeight: "bold", color: "white" }}>
              {(() => {
                if (!timeSlotToToggle) return "Time Slot Management";
                const currentSlots = unavailableTimeSlots || [];
                const isCurrentlyUnavailable = currentSlots.includes(timeSlotToToggle);
                return isCurrentlyUnavailable ? "Make Time Slot Available" : "Mark Time Slot as Unavailable";
              })()}
            </Typography>
          </Box>
          <IconButton
            onClick={cancelTimeSlotToggle}
            sx={{
              position: "absolute",
              right: "24px",
              background: "transparent",
              border: "2px solid white",
              color: "white",
              borderRadius: "50%",
              width: "40px",
              height: "40px",
              "&:hover": {
                backgroundColor: "white",
                color: "#C5A572",
                borderColor: "white"
              }
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ padding: "24px" }}>
          <Box sx={{ textAlign: "center", marginBottom: "20px" }}>
            <Typography variant="h6" sx={{ color: "#333", fontWeight: "600", marginBottom: "16px" }}>
              {(() => {
                if (!timeSlotToToggle) return "Confirm time slot change";
                const currentSlots = unavailableTimeSlots || [];
                const isCurrentlyUnavailable = currentSlots.includes(timeSlotToToggle);
                return isCurrentlyUnavailable ? "Confirm making time slot available" : "Confirm marking time slot as unavailable";
              })()}
            </Typography>
            
            {timeSlotToToggle && (
              <Box sx={{ 
                backgroundColor: "white",
                padding: "16px",
                borderRadius: "12px",
                border: "2px solid #C5A572",
                marginBottom: "20px"
              }}>
                <Typography variant="body1" sx={{ color: "#333", fontWeight: "500", marginBottom: "12px" }}>
                  <strong>Time Slot:</strong> {timeSlotToToggle}
                </Typography>
                
                {selectedModalDate && (
                  <Typography variant="body1" sx={{ color: "#333", fontWeight: "500", marginBottom: "12px" }}>
                    <strong>Date:</strong> {selectedModalDate.toLocaleDateString('en-US', { 
                      weekday: 'long', 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}
                  </Typography>
                )}
              </Box>
            )}
            
            <Typography variant="body2" sx={{ color: "#333", lineHeight: 1.6 }}>
              {(() => {
                if (!timeSlotToToggle) return "";
                const currentSlots = unavailableTimeSlots || [];
                const isCurrentlyUnavailable = currentSlots.includes(timeSlotToToggle);
                
                if (isCurrentlyUnavailable) {
                  return "This will make the time slot available for new appointments.";
                } else {
                  return "This will mark the time slot as unavailable for appointments.";
                }
              })()}
            </Typography>
          </Box>
        </DialogContent>

        <DialogActions sx={{ padding: "16px 24px", justifyContent: "center" }}>
          <Button
            onClick={confirmTimeSlotToggle}
            disabled={isMarkingTimeSlotUnavailable}
            variant="contained"
            sx={{
              backgroundColor: "#C5A572",
              color: "white",
              fontWeight: "600",
              padding: "12px 32px",
              borderRadius: "25px",
              textTransform: "none",
              fontSize: "16px",
              minWidth: "280px",
              cursor: isMarkingTimeSlotUnavailable ? "not-allowed" : "pointer",
              "&:hover": {
                backgroundColor: isMarkingTimeSlotUnavailable ? "#C5A572" : "#B8955A"
              },
              "&:disabled": {
                backgroundColor: "#C5A572",
                opacity: 0.7
              }
            }}
          >
            {isMarkingTimeSlotUnavailable ? (
              <>
                <CircularProgress size={20} sx={{ color: "white", marginRight: "8px" }} />
                Processing...
              </>
            ) : (
              (() => {
                if (!timeSlotToToggle) return "Confirm";
                const currentSlots = unavailableTimeSlots || [];
                const isCurrentlyUnavailable = currentSlots.includes(timeSlotToToggle);
                
                if (isCurrentlyUnavailable) {
                  return "Make Time Slot Available";
                } else {
                  return "Mark Time Slot as Unavailable";
                }
              })()
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Clinic-Wide Time Slot Confirmation Dialog */}
      <Dialog
        open={showClinicWideDialog}
        onClose={(event, reason) => {
          if (reason === 'backdropClick') {
            return;
          }
          setShowClinicWideDialog(false);
          setClinicWideTimeSlot(null);
          setDentistStatuses([]);
        }}
        maxWidth="md"
        fullWidth={true}
        disableEscapeKeyDown={false}
        PaperProps={{
          sx: {
            borderRadius: "16px",
            backgroundColor: "#FDF9F3",
            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.12)"
          }
        }}
      >
        <DialogTitle sx={{ 
          backgroundColor: "#C5A572", 
          color: "white", 
          padding: "20px 24px",
          borderRadius: "16px 16px 0 0",
          position: "relative"
        }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1, width: "100%" }}>
            <EventBusyIcon sx={{ color: "white" }} />
            <div style={{ fontWeight: "bold", color: "white", fontSize: "1.5rem", lineHeight: "1.2" }}>
              {`Time Slot Management: ${getDentistDisplayNameFromUID(selectedModalDentist)}`}
            </div>
          </Box>
          <IconButton
            onClick={() => {
              setShowClinicWideDialog(false);
              setClinicWideTimeSlot(null);
              setDentistStatuses([]);
            }}
            sx={{
              position: "absolute",
              right: "16px",
              top: "16px",
              background: "transparent",
              border: "2px solid white",
              color: "white",
              borderRadius: "50%",
              width: "40px",
              height: "40px",
              "&:hover": {
                backgroundColor: "white",
                color: "#C5A572",
                borderColor: "white"
              }
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ padding: "24px" }}>
          <Typography variant="h6" sx={{ color: "#333", fontWeight: "600", marginBottom: 2, marginTop: 2, textAlign: "center" }}>
            {selectedTimeSlots.length > 1 
              ? `Selected Time Slots (${selectedTimeSlots.length})` 
              : `Time Slot: ${clinicWideTimeSlot}`
            }
          </Typography>
          
          <Typography variant="body1" sx={{ color: "#333", marginBottom: 2, textAlign: "center" }}>
            {(() => {
              const clinicSlots = unavailableTimeSlots || [];
              const isCurrentlyUnavailable = clinicSlots.includes(clinicWideTimeSlot);
              
              // Check if this is a single dentist operation
              const isSingleDentistOp = dentistStatuses.length === 1;
              const dentistName = isSingleDentistOp ? getDentistDisplayNameFromUID(dentistStatuses[0].dentistId) : null;
              
              if (isCurrentlyUnavailable) {
                if (isSingleDentistOp) {
                  return selectedTimeSlots.length > 1 
                    ? `You are about to mark these time slots as available for ${dentistName}. Below is the current status:`
                    : `You are about to mark this time slot as available for ${dentistName}. Below is the current status:`;
                } else {
                  return selectedTimeSlots.length > 1 
                    ? "You are about to mark these time slots as available for the entire clinic. Below is the current status of all dentists for the first time slot:"
                    : "You are about to mark this time slot as available for the entire clinic. Below is the current status of all dentists for this time slot:";
                }
              } else {
                if (isSingleDentistOp) {
                  return selectedTimeSlots.length > 1 
                    ? `You are about to mark these time slots as unavailable and will cancel all appointments for ${dentistName}. Below is the current status:`
                    : `You are about to mark this time slot as unavailable and will cancel an appointment for ${dentistName}. Below is the current status:`;
                } else {
                  return selectedTimeSlots.length > 1 
                    ? "You are about to mark these time slots as unavailable and will cancel all appointments (time slots that are already marked as unavailable will remain unavailable) for the entire clinic. Below are the current status of all dentist(s) for all selected time slots:"
                    : "You are about to mark this time slot as unavailable and will cancel all appointments for the entire clinic. Below is the current status of all dentist(s) for this time slot:";
                }
              }
            })()}
          </Typography>
          
          {selectedTimeSlots.length > 1 && (
            <Box sx={{ marginBottom: 2, display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "center" }}>
              {selectedTimeSlots
                .sort((a, b) => {
                  // Convert time slots to minutes for comparison
                  const timeToMinutes = (timeStr) => {
                    const [time, period] = timeStr.split(' - ')[0].split(' ');
                    const [hours, minutes] = time.split(':').map(Number);
                    const totalMinutes = hours * 60 + minutes;
                    return period === 'PM' && hours !== 12 ? totalMinutes + 12 * 60 : totalMinutes;
                  };
                  return timeToMinutes(a) - timeToMinutes(b);
                })
                .map((timeSlot, index) => (
                <Box
                  key={index}
                  sx={{
                    backgroundColor: "transparent",
                    color: "#C5A572",
                    border: "2px solid #C5A572",
                    fontWeight: "bold",
                    borderRadius: "20px",
                    padding: "8px 16px",
                    fontSize: "16px",
                    textTransform: "none",
                    minWidth: "120px",
                    textAlign: "center",
                    display: "inline-block",
                    
                  }}
                >
                  <Typography variant="body1" sx={{ 
                    color: "#C5A572", 
                    fontWeight: "bold",
                    fontSize: "18px",
                    textAlign: "center"
                  }}>
                    {timeSlot}
                  </Typography>
                </Box>
              ))}
            </Box>
          )}

          <Box sx={{ marginBottom: 3 }}>
            {(comprehensiveDentistStatuses.length > 0 ? comprehensiveDentistStatuses : dentistStatuses).map((dentistStatus, index) => {
              // Determine card styling - keep outer card neutral
              let cardBorderColor = "#e0e0e0";
              let cardBackgroundColor = "white";
              
              // Determine appointment details styling based on appointment status
              let appointmentDetailsBorderColor = "#e0e0e0";
              let appointmentDetailsBackgroundColor = "white";
              
              if (dentistStatus.appointment) {
                switch (dentistStatus.appointment.status) {
                  case "Pending":
                  case "pending":
                    appointmentDetailsBorderColor = "#FFA500";
                    appointmentDetailsBackgroundColor = "#FFF8E1";
                    break;
                  case "Confirmed":
                  case "confirmed":
                    appointmentDetailsBorderColor = "#4CAF50";
                    appointmentDetailsBackgroundColor = "#E8F5E8";
                    break;
                  case "Completed":
                  case "completed":
                    appointmentDetailsBorderColor = "#2196F3";
                    appointmentDetailsBackgroundColor = "#E3F2FD";
                    break;
                  default:
                    appointmentDetailsBorderColor = "#FFA500";
                    appointmentDetailsBackgroundColor = "#FFF8E1";
                }
              } else if (dentistStatus.status === "Unavailable") {
                appointmentDetailsBorderColor = "#F44336";
                appointmentDetailsBackgroundColor = "#FFEBEE";
              }
              
              return (
                <Card key={index} sx={{ 
                  marginBottom: 2, 
                  backgroundColor: cardBackgroundColor,
                  border: `2px solid ${cardBorderColor}`,
                  borderRadius: "8px"
                }}>
                  <CardContent sx={{ padding: "16px" }}>
                    <Typography variant="h6" sx={{ fontWeight: "600", color: "#333", marginBottom: 2, fontSize: "20px" }}>
                      {dentistStatus.displayName}
                    </Typography>
                    
                    {/* Handle comprehensive data structure (multiple slots) */}
                    {dentistStatus.timeSlotDetails ? (
                      <Box>
                        {dentistStatus.timeSlotDetails.map((slotDetail, slotIndex) => (
                          <Box key={slotIndex} sx={{ marginBottom: 2, padding: "12px", backgroundColor: "#f8f9fa", borderRadius: "8px", border: "1px solid #e9ecef" }}>
                            <Typography variant="body1" sx={{ fontWeight: "600", color: "#000", marginBottom: 1, fontSize: "18px" }}>
                              <strong>{slotDetail.timeSlot}</strong>
                            </Typography>
                            
                            <Box sx={{ marginBottom: 1 }}>
                              {slotDetail.status === "Unavailable" ? (
                                <Box sx={{
                                  display: "inline-block",
                                  padding: "4px 8px",
                                  borderRadius: "12px",
                                  backgroundColor: "#FFEBEE",
                                  border: "2px solid #F44336"
                                }}>
                                  <Typography variant="body2" sx={{ 
                                    color: "#C62828 !important",
                                    fontWeight: "bold",
                                    fontSize: "16px"
                                  }}>
                                    Status: Unavailable
                                  </Typography>
                                </Box>
                              ) : (
                                <Box sx={{
                                  display: "inline-block",
                                  padding: "4px 8px",
                                  borderRadius: "12px",
                                  backgroundColor: "#E8F5E8",
                                  border: "2px solid #4CAF50"
                                }}>
                                  <Typography variant="body2" sx={{ 
                                    color: "#2E7D32 !important",
                                    fontWeight: "bold",
                                    fontSize: "16px"
                                  }}>
                                    Status: Available
                                  </Typography>
                                </Box>
                              )}
                            </Box>
                            
                            {slotDetail.appointment && (
                              <Box>
                                
                                <Box sx={{ 
                                  backgroundColor: (() => {
                                    switch (slotDetail.appointment.status) {
                                      case "Pending":
                                      case "pending":
                                        return "#FFF8E1";
                                      case "Confirmed":
                                      case "confirmed":
                                        return "#E8F5E8";
                                      case "Completed":
                                      case "completed":
                                        return "#E3F2FD";
                                      default:
                                        return "#FFF8E1";
                                    }
                                  })(),
                                  padding: "16px", 
                                  borderRadius: "4px",
                                  border: `2px solid ${(() => {
                                    switch (slotDetail.appointment.status) {
                                      case "Pending":
                                      case "pending":
                                        return "#FFA500";
                                      case "Confirmed":
                                      case "confirmed":
                                        return "#4CAF50";
                                      case "Completed":
                                      case "completed":
                                        return "#2196F3";
                                      default:
                                        return "#FFA500";
                                    }
                                  })()}`
                                }}>
                                  <Typography variant="body1" sx={{ color: "#000", fontWeight: "500", marginBottom: "12px", display: "block", fontSize: "16px" }}>
                                    <strong>Appointment Details:</strong>
                                  </Typography>
                                  <Typography variant="body1" sx={{ color: "#000", marginBottom: "8px", display: "block", fontSize: "15px" }}>
                                    <strong>Patient:</strong> {slotDetail.appointment.patientName || slotDetail.appointment.patientDisplay || "N/A"}
                                  </Typography>
                                  <Typography variant="body1" sx={{ color: "#000", marginBottom: "8px", display: "block", fontSize: "15px" }}>
                                    <strong>Services:</strong> {slotDetail.appointment.services && Array.isArray(slotDetail.appointment.services) 
                                      ? slotDetail.appointment.services.map(service => 
                                          typeof service === 'object' ? service.name : service
                                        ).join(", ") 
                                      : "N/A"}
                                  </Typography>
                                  <Typography variant="body1" sx={{ color: "#000", marginBottom: "8px", display: "block", fontSize: "15px" }}>
                                    <strong>Status:</strong> {slotDetail.appointment.status || "N/A"}
                                  </Typography>
                                  <Typography variant="body1" sx={{ color: "#000", display: "block", fontSize: "15px" }}>
                                    <strong>Time:</strong> {slotDetail.appointment.startTime || slotDetail.appointment.time || "N/A"} - {slotDetail.appointment.endTime || "N/A"}
                                  </Typography>
                                </Box>
                                <Typography variant="body1" sx={{
                                  color: "#000",
                                  fontWeight: "bold",
                                  marginTop: "8px",
                                  display: "block",
                                  fontStyle: "italic",
                                  fontSize: "14px"
                                }}>
                                  ⚠️ Note: Marking this time slot ({slotDetail.timeSlot}) as unavailable will cancel this patient's appointment automatically.
                                </Typography>
                              </Box>
                            )}
                            
                            {!slotDetail.appointment && (
                              <Typography variant="body1" sx={{ color: "#000", fontSize: "15px", fontWeight: "500" }}>
                                No Appointment Found
                              </Typography>
                            )}
                          </Box>
                        ))}
                      </Box>
                    ) : (
                      /* Handle single-slot data structure (backward compatibility) */
                      <Box>
                        <Box sx={{ marginBottom: 2 }}>
                          {dentistStatus.status === "Unavailable" ? (
                            <Box sx={{
                              display: "inline-block",
                              padding: "6px 12px",
                              borderRadius: "20px",
                              backgroundColor: "#FFEBEE",
                              border: "2px solid #F44336"
                            }}>
                              <Typography variant="body2" sx={{ 
                                color: "#C62828 !important",
                                fontWeight: "bold",
                                fontSize: "16px"
                              }}>
                                Status: Unavailable
                              </Typography>
                            </Box>
                          ) : (
                            <Box sx={{
                              display: "inline-block",
                              padding: "6px 12px",
                              borderRadius: "20px",
                              backgroundColor: "#E8F5E8",
                              border: "2px solid #4CAF50"
                            }}>
                              <Typography variant="body2" sx={{ 
                                color: "#2E7D32 !important",
                                fontWeight: "bold",
                                fontSize: "16px"
                              }}>
                                Status: Available
                              </Typography>
                            </Box>
                          )}
                        </Box>
                        
                        
                        {dentistStatus.appointment ? (
                          <Box>
                            <Box sx={{ 
                              backgroundColor: appointmentDetailsBackgroundColor, 
                              padding: "16px", 
                              borderRadius: "6px",
                              border: `2px solid ${appointmentDetailsBorderColor}`
                            }}>
                              <Typography variant="body1" sx={{ color: "#000", fontWeight: "500", marginBottom: "12px", fontSize: "16px" }}>
                                <strong>Appointment Details:</strong>
                              </Typography>
                              <Typography variant="body1" sx={{ color: "#000", marginBottom: "8px", fontSize: "15px" }}>
                                <strong>Patient:</strong> {dentistStatus.appointment.patientName || dentistStatus.appointment.patientDisplay || "N/A"}
                              </Typography>
                              <Typography variant="body1" sx={{ color: "#000", marginBottom: "8px", fontSize: "15px" }}>
                                <strong>Services:</strong> {dentistStatus.appointment.services && Array.isArray(dentistStatus.appointment.services) 
                                  ? dentistStatus.appointment.services.map(service => 
                                      typeof service === 'object' ? service.name : service
                                    ).join(", ") 
                                  : "N/A"}
                              </Typography>
                              <Typography variant="body1" sx={{ color: "#000", marginBottom: "8px", fontSize: "15px" }}>
                                <strong>Status:</strong> {dentistStatus.appointment.status || "N/A"}
                              </Typography>
                              <Typography variant="body1" sx={{ color: "#000", fontSize: "15px" }}>
                                <strong>Time:</strong> {dentistStatus.appointment.startTime || dentistStatus.appointment.time || "N/A"} - {dentistStatus.appointment.endTime || "N/A"}
                              </Typography>
                            </Box>
                            <Typography variant="body1" sx={{
                              color: "#000",
                              fontWeight: "bold",
                              marginTop: "8px",
                              display: "block",
                              fontStyle: "italic",
                              fontSize: "14px"
                            }}>
                              ⚠️ Note: Marking this time slot ({clinicWideTimeSlot}) as unavailable will cancel this patient's appointment automatically.
                            </Typography>
                          </Box>
                        ) : (
                          <Typography variant="body1" sx={{ color: "#000", fontSize: "15px", fontWeight: "500" }}>
                            No Appointment(s) Found
                          </Typography>
                        )}
                      </Box>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </Box>

          <Typography variant="body2" sx={{ color: "#666", fontStyle: "italic" }}>
            {(() => {
              // Check if any dentist has appointments or is individually marked unavailable
              const hasProtectedDentists = dentistStatuses.some(status => 
                status.appointment || (status.status === "Unavailable" && !status.appointment)
              );
              
              // Check if any dentist is currently unavailable due to clinic-wide settings
              const hasUnavailableDentists = dentistStatuses.some(status => 
                status.status === "Unavailable" && !status.appointment
              );
              
              // Check if any dentist is currently available (for protection message)
              const hasAvailableDentists = dentistStatuses.some(status => 
                status.status === "Available" && !status.appointment
              );
              
              if (hasUnavailableDentists) {
                // Making unavailable slots available
                if (hasProtectedDentists && hasAvailableDentists) {
                  return "Note: Dentist(s) who already marked this time slot as available will remain available. This action will make the time slot available for all dentist(s).";
                } else if (hasProtectedDentists) {
                  return "Note: This action will make the time slot available for all dentist(s).";
                } else {
                  return "Note: This action will make the time slot available for dentists who currently have it unavailable due to clinic-wide settings.";
                }
              } else {
                // Making available slots unavailable
                if (hasProtectedDentists) {
                  return "Note: Dentist(s) who already marked this time slot as unavailable will remain unavailable.";
                } else {
                  return "";
                }
              }
            })()}
          </Typography>
        </DialogContent>

        <DialogActions sx={{ padding: "16px 24px", backgroundColor: "#f5f5f5", borderRadius: "0 0 16px 16px", justifyContent: "center" }}>
          <Button
            onClick={async () => {
              if (clinicWideTimeSlot) {
                // Directly execute clinic-wide action without showing redundant modal
                setIsMarkingTimeSlotUnavailable(true);
                
                if (!selectedModalDate) return;
                const year = selectedModalDate.getFullYear();
                const month = String(selectedModalDate.getMonth() + 1).padStart(2, '0');
                const day = String(selectedModalDate.getDate()).padStart(2, '0');
                const dateStr = `${year}-${month}-${day}`;
                
                try {
                  // Get current clinic-wide status by checking if any dentist has this slot
                  const timeSlotsRef = doc(db, "unavailableTimeSlots", dateStr);
                  const timeSlotsSnap = await getDoc(timeSlotsRef);
                  const currentData = timeSlotsSnap.exists() ? timeSlotsSnap.data() : {};
                  
                  // Check if any dentist currently has this slot unavailable
                  const isCurrentlyUnavailable = dentists.some(dentist => {
                    const dentistSlots = currentData[dentist.uid] || [];
                    return dentistSlots.includes(clinicWideTimeSlot);
                  });
                  
                  // Update dentist UIDs for selected slots
                  const updateData = {};
                  
                  // Update only the selected dentist
                  const dentistsToUpdate = dentists.filter(dentist => dentist.uid === selectedModalDentist);
                  
                  for (const dentist of dentistsToUpdate) {
                    const currentSlots = currentData[dentist.uid] || [];
                    let updatedSlots = [...currentSlots];
                    
                    // Process all selected time slots
                    const slotsToProcess = selectedTimeSlots.length > 0 ? selectedTimeSlots : [clinicWideTimeSlot];
                    
                    slotsToProcess.forEach(timeSlot => {
                      if (isCurrentlyUnavailable) {
                        // Make slot available
                        updatedSlots = updatedSlots.filter(slot => slot !== timeSlot);
                      } else {
                        // Make slot unavailable
                        if (!updatedSlots.includes(timeSlot)) {
                          updatedSlots.push(timeSlot);
                        }
                      }
                    });
                    
                    updateData[dentist.uid] = updatedSlots;
                  }
                  
                  await setDoc(timeSlotsRef, updateData, { merge: true });
                  
                  // Update local state - for clinic view, aggregate all dentist slots
                  const allSlots = new Set();
                  Object.values(updateData).forEach(slots => {
                    slots.forEach(slot => allSlots.add(slot));
                  });
                  setUnavailableTimeSlots(Array.from(allSlots));
                  
                } catch (error) {
                  console.error("Error updating clinic-wide time slot availability:", error);
                } finally {
                  setIsMarkingTimeSlotUnavailable(false);
                  setShowClinicWideDialog(false);
                  setClinicWideTimeSlot(null);
                  setDentistStatuses([]);
                  setComprehensiveDentistStatuses([]); // Clear comprehensive statuses
                  setSelectedTimeSlots([]); // Clear selected slots after processing
                }
              }
            }}
            disabled={isMarkingTimeSlotUnavailable}
            sx={{
              backgroundColor: "#C5A572",
              color: "white",
              borderRadius: "8px",
              padding: "10px 20px",
              fontWeight: "bold",
              minWidth: "200px",
              "&:hover": {
                backgroundColor: "#B8955A"
              },
              "&:disabled": {
                backgroundColor: "#C5A572",
                opacity: 0.7
              }
            }}
          >
            {isMarkingTimeSlotUnavailable ? (
              <>
                <CircularProgress size={20} sx={{ color: "white", marginRight: "8px" }} />
                Processing...
              </>
            ) : (
              (() => {
                const clinicSlots = unavailableTimeSlots || [];
                const isCurrentlyUnavailable = clinicSlots.includes(clinicWideTimeSlot);
                const dentistName = getDentistDisplayNameFromUID(selectedModalDentist);
                
                    if (isCurrentlyUnavailable) {
                      return `Mark As Available For ${dentistName}`;
                    } else {
                      return `Mark As Unavailable For ${dentistName}`;
                }
              })()
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Time Slots Confirmation Dialog (Multiple or Single) - Shows appointment details when slots are booked */}
      <Dialog
        open={showMultiConfirmationDialog}
        onClose={(event, reason) => {
          if (reason === 'backdropClick') {
            return;
          }
          setShowMultiConfirmationDialog(false);
          setSelectedTimeSlots([]);
          setMultiConfirmationAction(null);
        }}
        maxWidth="sm"
        fullWidth={true}
        disableEscapeKeyDown={false}
        PaperProps={{
          sx: {
            borderRadius: "16px",
            backgroundColor: "#FDF9F3",
            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.12)"
          }
        }}
      >
        <DialogTitle sx={{ 
          backgroundColor: "#C5A572", 
          color: "white", 
          padding: "20px 24px",
          borderRadius: "16px 16px 0 0",
          position: "relative"
        }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1, width: "100%" }}>
            <EventBusyIcon sx={{ color: "white" }} />
            <div style={{ fontWeight: "bold", color: "white", fontSize: "1.5rem", lineHeight: "1.2" }}>
              {selectedTimeSlots.length > 1 
                ? `Multiple Time Slots Confirmation for ${getDentistDisplayNameFromUID(selectedModalDentist)}`
                : `Time Slot Confirmation for ${getDentistDisplayNameFromUID(selectedModalDentist)}`
              }
            </div>
          </Box>
          <IconButton
            onClick={() => {
              setShowMultiConfirmationDialog(false);
              setSelectedTimeSlots([]);
              setMultiConfirmationAction(null);
            }}
            sx={{
              position: "absolute",
              right: "16px",
              top: "16px",
              background: "transparent",
              border: "2px solid white",
              color: "white",
              borderRadius: "50%",
              width: "40px",
              height: "40px",
              "&:hover": {
                backgroundColor: "white",
                color: "#C5A572",
                borderColor: "white"
              }
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ padding: "24px" }}>
          <Typography variant="h6" sx={{ color: "#333", fontWeight: "600", marginBottom: 2 }}>
            Selected Time Slots ({selectedTimeSlots.length})
          </Typography>
          
          <Typography variant="body1" sx={{ color: "#333", marginBottom: 3 }}>
            {(() => {
              const dentistName = getDentistDisplayNameFromUID(selectedModalDentist);
              const slotText = selectedTimeSlots.length === 1 ? "time slot" : "time slots";
              const actionText = multiConfirmationAction === 'available' ? 'available' : 'unavailable';
              
              return (
                <span>
                  You are about to mark {selectedTimeSlots.length === 1 ? 'this' : 'these'} {slotText} as{' '}
                  <span style={{ fontWeight: 'bold', fontSize: '16px' }}>{actionText}</span>
                  {' '}and will{' '}
                  <span style={{ fontWeight: 'bold', fontSize: '16px' }}>
                    cancel {selectedTimeSlots.length === 1 ? 'an appointment' : 'all appointments'}
                  </span>
                  {' '}for{' '}
                  <span style={{ fontWeight: 'bold', fontSize: '16px' }}>{dentistName}</span>.
                </span>
              );
            })()}
          </Typography>
          
          <Box sx={{ marginBottom: 3 }}>
            {selectedTimeSlots
              .sort((a, b) => {
                // Convert time slots to minutes for comparison
                const timeToMinutes = (timeStr) => {
                  const [time, period] = timeStr.split(' - ')[0].split(' ');
                  const [hours, minutes] = time.split(':').map(Number);
                  const totalMinutes = hours * 60 + minutes;
                  return period === 'PM' && hours !== 12 ? totalMinutes + 12 * 60 : totalMinutes;
                };
                return timeToMinutes(a) - timeToMinutes(b);
              })
              .map((timeSlot, index) => {
                const slotStatus = getTimeSlotStatus(timeSlot);
                const bookedAppointment = checkTimeSlotForBookedAppointment(timeSlot, selectedModalDate, selectedModalDentist);
                
                return (
                  <Box
                    key={index}
                    sx={{
                      backgroundColor: "#f8f9fa",
                      padding: "16px",
                      borderRadius: "8px",
                      marginBottom: 2,
                      border: "1px solid #e9ecef"
                    }}
                  >
                    <Typography variant="body1" sx={{ color: "#000", fontWeight: "600", marginBottom: 1, fontSize: "16px" }}>
                      {timeSlot}
                    </Typography>
                    
                    <Box sx={{ marginBottom: 1 }}>
                      {slotStatus.status === "Available" ? (
                        <Box sx={{
                          display: "inline-block",
                          padding: "4px 8px",
                          borderRadius: "12px",
                          backgroundColor: "#E8F5E8",
                          border: "2px solid #4CAF50"
                        }}>
                          <Typography variant="body2" sx={{ 
                            color: "#2E7D32 !important",
                            fontWeight: "bold",
                            fontSize: "14px"
                          }}>
                            Status: Available
                          </Typography>
                        </Box>
                      ) : slotStatus.status === "Unavailable" ? (
                        <Box sx={{
                          display: "inline-block",
                          padding: "4px 8px",
                          borderRadius: "12px",
                          backgroundColor: "#FFEBEE",
                          border: "2px solid #F44336"
                        }}>
                          <Typography variant="body2" sx={{ 
                            color: "#C62828 !important",
                            fontWeight: "bold",
                            fontSize: "14px"
                          }}>
                            Status: Unavailable
                          </Typography>
                        </Box>
                      ) : (
                        <Box sx={{
                          display: "inline-block",
                          padding: "4px 8px",
                          borderRadius: "12px",
                          backgroundColor: "#FFF3E0",
                          border: "2px solid #FF9800"
                        }}>
                          <Typography variant="body2" sx={{ 
                            color: "#E65100 !important",
                            fontWeight: "bold",
                            fontSize: "14px"
                          }}>
                            Status: Mixed
                          </Typography>
                        </Box>
                      )}
                    </Box>
                    
                    
                    {/* Show appointment details if there's a booked appointment */}
                    {bookedAppointment && (
                      <Box sx={{
                        backgroundColor: bookedAppointment.status === "Confirmed" ? "#E8F5E8" : 
                                        bookedAppointment.status === "Pending" ? "#fff8e1" : "#E3F2FD",
                        border: bookedAppointment.status === "Confirmed" ? "2px solid #4CAF50" : 
                               bookedAppointment.status === "Pending" ? "2px solid #FFA500" : "2px solid #2196F3",
                        borderRadius: "8px",
                        padding: "12px",
                        marginTop: "8px"
                      }}>
                        <Typography variant="body2" sx={{ 
                          color: "#000",
                          fontWeight: "bold",
                          marginBottom: 2,
                          fontSize: "14px"
                        }}>
                          Patient Appointment Details:
                    </Typography>
                        
                        <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
                          {/* Left Column - Patient Info */}
                          <Box sx={{ flex: 1 }}>
                            <Typography variant="body2" sx={{ color: "#000", marginBottom: 0.5, fontSize: "13px" }}>
                              <strong>Patient:</strong> {bookedAppointment.patientName || bookedAppointment.name || "N/A"}
                            </Typography>
                            
                            <Typography variant="body2" sx={{ color: "#000", marginBottom: 0.5, fontSize: "13px" }}>
                              <strong>Services:</strong> {bookedAppointment.services && Array.isArray(bookedAppointment.services) 
                                ? bookedAppointment.services.map(service => 
                                    typeof service === 'object' ? service.name : service
                                  ).join(", ") 
                                : "N/A"}
          </Typography>

                            <Typography variant="body2" sx={{ color: "#000", fontSize: "13px" }}>
                              <strong>Time:</strong> {timeSlot}
                    </Typography>
                          </Box>
                          
                          {/* Right Column - Dentist & Status */}
                          <Box sx={{ flex: 1 }}>
                            <Typography variant="body2" sx={{ color: "#000", marginBottom: 0.5, fontSize: "13px" }}>
                              <strong>Dentist:</strong> {getDentistDisplayNameFromUID(selectedModalDentist)}
                            </Typography>
                            
                            <Typography variant="body2" sx={{ color: "#000", fontSize: "13px" }}>
                              <strong>Status:</strong> {bookedAppointment.status || "N/A"}
                            </Typography>
                          </Box>
                        </Box>
                      </Box>
                    )}
                  </Box>
                );
              })}
          </Box>

          {/* Date unavailability warning message */}
            {(() => {
            if (!selectedModalDate) return null;
            const year = selectedModalDate.getFullYear();
            const month = String(selectedModalDate.getMonth() + 1).padStart(2, '0');
            const day = String(selectedModalDate.getDate()).padStart(2, '0');
            const dateStr = `${year}-${month}-${day}`;
            
            if (multiConfirmationAction === 'available' && closedDays.includes(dateStr)) {
              return (
                <Box sx={{
                  backgroundColor: "#fff3cd",
                  border: "1px solid #ffeaa7",
                  borderRadius: "8px",
                  padding: "12px 16px",
                  marginBottom: "16px",
                  textAlign: "center"
                }}>
                  <Typography variant="body2" sx={{ 
                    color: "#856404", 
                    fontWeight: "500",
                    fontSize: "14px",
                    lineHeight: 1.4
                  }}>
                    ⚠️ Cannot mark time slots as available because this date is marked as unavailable.<br/>
                    Please make the date available first in the <strong>"Select Unavailable Date(s)"</strong> section.
          </Typography>
                </Box>
              );
            }
            return null;
          })()}
        </DialogContent>

        <DialogActions sx={{ padding: "16px 24px", backgroundColor: "#f5f5f5", borderRadius: "0 0 16px 16px", justifyContent: "center" }}>
          <Button
            onClick={() => {
              setShowMultiConfirmationDialog(false);
              setSelectedTimeSlots([]);
              setMultiConfirmationAction(null);
            }}
            sx={{
              backgroundColor: "#666",
              color: "white",
              borderRadius: "8px",
              padding: "10px 20px",
              fontWeight: "bold",
              marginRight: 2,
              "&:hover": {
                backgroundColor: "#555"
              }
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={confirmMultipleSlotsAction}
            disabled={isMarkingTimeSlotUnavailable}
            sx={{
              backgroundColor: "#C5A572",
              color: "white",
              borderRadius: "8px",
              padding: "10px 20px",
              fontWeight: "bold",
              minWidth: "150px",
              "&:hover": {
                backgroundColor: "#B8955A"
              },
              "&:disabled": {
                backgroundColor: "#C5A572",
                opacity: 0.7
              }
            }}
          >
            {isMarkingTimeSlotUnavailable ? (
              <>
                <CircularProgress size={20} sx={{ color: "white", marginRight: "8px" }} />
                Processing...
              </>
            ) : (
              multiConfirmationAction === 'available' 
                ? "Mark as Available" 
                : "Mark as Unavailable"
            )}
          </Button>
        </DialogActions>
      </Dialog>

    </div>
  );
};

export default ManageAppointment;