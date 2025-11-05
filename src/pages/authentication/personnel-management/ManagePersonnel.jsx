import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getFirestore, doc, getDoc, getDocs, deleteDoc, setDoc, addDoc, collection, onSnapshot, query, where, updateDoc, deleteField } from "firebase/firestore";
import { getAuth, signOut, onAuthStateChanged } from "firebase/auth";
import { getFunctions, httpsCallable } from "firebase/functions";
import app, { db } from "../../../backend/firebaseConfig";
import { addNotification } from "../../../components/NotifyComp";

// Import Atoms
import ButtonComp from "../../../components/UI/atoms/button/Button"
import SplashScreen from "../../../components/UI/atoms/splash/SplashScreen"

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
import Sidebar from "../../../components/UI/organisms/sidebar/Sidebar"
import Header from "../../../components/UI/organisms/header/logged-in/HeaderLoggedIn"

// Import Functions
import { fetchUserDetails } from "../../../components/functions/fetchUserDetails";
import { notifyFirstUser } from "../../../components/functions/notifyFirstUser";
import { redirectIfNotLoggedIn } from "../../../components/functions/redirectIfNotLoggedIn";

import { PLACEHOLDERS } from "../../../utils/placeholders";
import Text from "../../../components/UI/atoms/text/Text";
import Icon from "../../../components/UI/atoms/icon/Icon";
import Search from "../../../components/UI/molecules/search/Search";

const ManagePersonnel = () => {
    const [clinicStaff, setClinicStaff] = useState([]);
    const [dentistOwner, setDentistOwner] = useState([]);
    const [associateDentist, setAssociateDentist] = useState([]);
    const [currentUserId, setCurrentUserId] = useState(null);
    const [userDetails, setUserDetails] = useState(null);
    const [filter, setFilter] = useState("all");
    const [patientCounts, setPatientCounts] = useState({});
    const [searchTerm, setSearchTerm] = useState("");
    const [editingPerson, setEditingPerson] = useState(null);
    const [editValue, setEditValue] = useState("");
    const [showAddModal, setShowAddModal] = useState(false);
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [successModalData, setSuccessModalData] = useState({});
    const [newStaffType, setNewStaffType] = useState("ClinicStaff");
    const [newStaffEmail, setNewStaffEmail] = useState("");
    const [newStaffPassword, setNewStaffPassword] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteModalData, setDeleteModalData] = useState({});
    const [showSuccessBanner, setShowSuccessBanner] = useState(false);
    const [successBannerData, setSuccessBannerData] = useState({});
    // New state variables for email validation
    const [emailError, setEmailError] = useState("");
    const [isCheckingEmail, setIsCheckingEmail] = useState(false);
    // New state variables for form validation
    const [showValidationErrors, setShowValidationErrors] = useState(false);
    const [emailValidationError, setEmailValidationError] = useState("");
    const [passwordValidationError, setPasswordValidationError] = useState("");


  const [showCustomAlert, setShowCustomAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [alertTitle, setAlertTitle] = useState("")
  const [alertImage, setAlertImage] = useState("");
  const [alertButton, setAlertButton] = useState("")
  const [alertButtonType, setAlertButtonType] = useState("false")
  const [alertLink, setAlertLink] = useState("")
  
    // Store unsubscribe functions for manual cleanup
    const [unsubscribeFunctions, setUnsubscribeFunctions] = useState([]);

    const navigate = useNavigate();
    const auth = getAuth(app);

    // Helper function to check if email/username already exists in Firestore
    const checkEmailExists = async (email) => {
        if (!email || email.trim() === "") {
            setEmailError("");
            return false;
        }

        setIsCheckingEmail(true);
        setEmailError("");

        try {
            const db = getFirestore(app);
            
            // Check in users collection
            const usersRef = collection(db, "users");
            const usersQuery = query(usersRef, where("email", "==", email.trim()));
            const usersSnapshot = await getDocs(usersQuery);
            
            if (!usersSnapshot.empty) {
                setEmailError("This email is already associated with an existing user account.");
                setIsCheckingEmail(false);
                return true;
            }

            // Check in pendingPersonnel collection
            const pendingRef = collection(db, "pendingPersonnel");
            const pendingQuery = query(pendingRef, where("email", "==", email.trim()));
            const pendingSnapshot = await getDocs(pendingQuery);
            
            if (!pendingSnapshot.empty) {
                setEmailError("This email is already in the pending personnel list.");
                setIsCheckingEmail(false);
                return true;
            }

            // Check in patients collection (if patients use email as identifier)
            const patientsRef = collection(db, "patients");
            const patientsQuery = query(patientsRef, where("email", "==", email.trim()));
            const patientsSnapshot = await getDocs(patientsQuery);
            
            if (!patientsSnapshot.empty) {
                setEmailError("This email is already associated with a patient account.");
                setIsCheckingEmail(false);
                return true;
            }

            setEmailError("");
            setIsCheckingEmail(false);
            return false;
        } catch (error) {
            console.error("Error checking email existence:", error);
            setEmailError("Error checking email availability. Please try again.");
            setIsCheckingEmail(false);
            return false;
        }
    };

    // Handle email input change with validation
    const handleEmailChange = async (e) => {
        const email = e.target.value;
        setNewStaffEmail(email);
        
        // Clear previous error when user starts typing
        if (emailError) {
            setEmailError("");
        }
        
        // Clear validation errors when user starts typing
        if (showValidationErrors && emailValidationError) {
            setEmailValidationError("");
        }
        
        // Check email existence after user stops typing (debounced)
        if (email.trim()) {
            // Clear any existing timeout
            if (window.emailCheckTimeout) {
                clearTimeout(window.emailCheckTimeout);
            }
            
            // Set new timeout for 500ms delay
            window.emailCheckTimeout = setTimeout(() => {
                checkEmailExists(email);
            }, 500);
        }
    };

    // listen for authentication state changes to get the current user ID
    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged(user => {
            if (user) {
                setCurrentUserId(user.uid);
            }
        });

        return () => {
            unsubscribe();
            // Clean up email check timeout when component unmounts
            if (window.emailCheckTimeout) {
                clearTimeout(window.emailCheckTimeout);
            }
        };
    }, [auth]);

    // fetch personnel data from Firestore
    useEffect(() => {
        const fetchPersonnel = async () => {
            const usersRef = collection(db, "users");

            try {
                const snapshot = await getDocs(usersRef);
                
                const clinicStaffData = [];
                const dentistOwnerData = [];
                const associateDentistData = [];

                snapshot.forEach((doc) => {
                    const data = doc.data();
                    const userData = { id: doc.id, ...data };
                    
                    if (data.userType === "ClinicStaff" || data.role === "ClinicStaff") {
                        clinicStaffData.push(userData);
                    } else if (data.userType === "DentistOwner" || data.role === "DentistOwner") {
                        dentistOwnerData.push(userData);
                    } else if (data.userType === "AssociateDentist" || data.role === "AssociateDentist") {
                        associateDentistData.push(userData);
                    }
                });

                setClinicStaff(clinicStaffData);
                setDentistOwner(dentistOwnerData);
                setAssociateDentist(associateDentistData);
            } catch (error) {
                console.error("Error fetching personnel:", error);
            }
        };

        fetchPersonnel();
    }, []);

    // Fetch user details for sidebar profile (search all personnel types)
    useEffect(() => {
        const personnelTypes = ["DentistOwner", "AssociateDentist", "ClinicStaff"];
        const authUnsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                for (const type of personnelTypes) {
                    const userRef = doc(db, "users", user.uid);
                    const snapshot = await getDoc(userRef);
                    if (snapshot.exists()) {
                        setUserDetails(snapshot.data());
                        break;
                    }
                }
            }
        });
        
        // Store unsubscribe function for manual cleanup
        setUnsubscribeFunctions(prev => [...prev, authUnsubscribe]);
        
        return () => {
            authUnsubscribe();
        };
    }, [auth]);

    // Fetch all appointments and count unique patients per dentist
    useEffect(() => {
        const appointmentsRef = collection(db, "appointments");
        const unsubscribe = onSnapshot(appointmentsRef, (snapshot) => {
            const dentistPatientMap = {};
            
            // Iterate through each date document
            snapshot.forEach((dateDoc) => {
                const dateData = dateDoc.data();
                
                // Iterate through each appointment within the date
                Object.entries(dateData).forEach(([appointmentId, appt]) => {
                    // Only count completed appointments - check for various possible status values
                    if (appt.dentist && (appt.status === "Completed" || appt.status === "Confirmed" || appt.status === "completed" || appt.status === "confirmed")) {
                        if (!dentistPatientMap[appt.dentist]) {
                            dentistPatientMap[appt.dentist] = new Set();
                        }
                        // Use patient email as unique identifier (most reliable)
                        const patientId = appt.patientEmail || appt.patientId || appt.email || appt.uid;
                        if (patientId) {
                            dentistPatientMap[appt.dentist].add(patientId);
                        }
                    }
                });
            });
            
            // Convert sets to counts and create a mapping for display names
            const counts = {};
            Object.entries(dentistPatientMap).forEach(([dentist, patients]) => {
                counts[dentist] = patients.size;
            });
            
            // Create counts for the display names used in the UI
            const displayCounts = {};
            Object.entries(counts).forEach(([dentist, count]) => {
                // Map the actual dentist name from appointments to the display format used in UI
                if (dentist.includes("(Owner)")) {
                    // Extract name from "Dr. FirstName LastName (Owner)" format
                    const nameMatch = dentist.match(/Dr\. (.+?) \(Owner\)/);
                    if (nameMatch) {
                        const fullName = nameMatch[1];
                        const displayName = `Dr. ${fullName} (Owner)`;
                        displayCounts[displayName] = count;
                    }
                } else if (dentist.includes("(Associate)")) {
                    // Extract name from "Dr. FirstName LastName (Associate)" format
                    const nameMatch = dentist.match(/Dr\. (.+?) \(Associate\)/);
                    if (nameMatch) {
                        const fullName = nameMatch[1];
                        const displayName = `Dr. ${fullName} (Associate)`;
                        displayCounts[displayName] = count;
                    }
                }
                // Keep the original mapping as well
                displayCounts[dentist] = count;
            });
            
            // Create email-based mapping for more accurate patient counts
            const emailBasedCounts = {};
            const allPersonnel = [...dentistOwner, ...associateDentist, ...clinicStaff];
            
            // Map from stored dentist display names in appointments to actual email addresses
            Object.entries(counts).forEach(([dentistDisplayName, count]) => {
                const matchingPerson = allPersonnel.find(person => {
                    // Handle both old format with parentheses and new format without
                    if (dentistDisplayName.includes("(Owner)")) {
                        const nameMatch = dentistDisplayName.match(/Dr\. (.+?) \(Owner\)/);
                        if (nameMatch) {
                            const fullName = nameMatch[1];
                            return person.firstName && person.lastName && 
                                   `${person.firstName} ${person.lastName}` === fullName &&
                                   (person.userType === "DentistOwner" || person.role === "DentistOwner");
                        }
                    } else if (dentistDisplayName.includes("(Associate)")) {
                        const nameMatch = dentistDisplayName.match(/Dr\. (.+?) \(Associate\)/);
                        if (nameMatch) {
                            const fullName = nameMatch[1];
                            return person.firstName && person.lastName && 
                                   `${person.firstName} ${person.lastName}` === fullName &&
                                   (person.userType === "AssociateDentist" || person.role === "AssociateDentist");
                        }
                    } else {
                        // Handle new format without parentheses - just "Dr. FirstName LastName"
                        const nameMatch = dentistDisplayName.match(/Dr\. (.+)/);
                        if (nameMatch) {
                            const fullName = nameMatch[1];
                            return person.firstName && person.lastName && 
                                   `${person.firstName} ${person.lastName}` === fullName;
                        }
                    }
                    return false;
                });
                
                if (matchingPerson && matchingPerson.email) {
                    emailBasedCounts[matchingPerson.email] = count;
                }
            });
            
            // Merge both mappings
            const finalCounts = { ...displayCounts, ...emailBasedCounts };
            
            setPatientCounts(finalCounts);
        }, (error) => {
            // Silently handle permission errors during sign-out
            if (error.code === 'permission-denied') {
                console.log('Appointments listener stopped due to sign-out');
                return;
            }
            console.error('Error fetching appointments:', error);
        });
        
        // Store unsubscribe function for manual cleanup
        setUnsubscribeFunctions(prev => [...prev, unsubscribe]);
        
        return unsubscribe;
    }, []);

    // Filtering logic
    let filteredClinicStaff = clinicStaff;
    let filteredDentistOwner = dentistOwner;
    let filteredAssociateDentist = associateDentist;
    if (filter === "clinicstaff") {
        filteredDentistOwner = [];
        filteredAssociateDentist = [];
    } else if (filter === "associatedentist") {
        filteredClinicStaff = [];
        filteredDentistOwner = [];
    } else if (filter === "dentistowner") {
        filteredClinicStaff = [];
        filteredAssociateDentist = [];
    }

    // Search filter logic
    const handleSearch = (event) => {
        setSearchTerm(event.target.value);
    };

    const searchLower = searchTerm.toLowerCase();
    const filterPersonnel = (list, type) =>
        list.filter(person => {
            const name = `${person.firstName} ${person.middleName || ''} ${person.lastName}`.toLowerCase();
            const email = (person.email || '').toLowerCase();
            const specialty = (person.specialty || person.position || '').toLowerCase();
            return (
                name.includes(searchLower) ||
                email.includes(searchLower) ||
                specialty.includes(searchLower)
            );
        });

    filteredClinicStaff = filterPersonnel(filteredClinicStaff, 'ClinicStaff');
    filteredDentistOwner = filterPersonnel(filteredDentistOwner, 'DentistOwner');
    filteredAssociateDentist = filterPersonnel(filteredAssociateDentist, 'AssociateDentist');

    // function to handle removal of personnel accounts
    const handleDelete = (userType, id, personName) => {
        // Set delete modal data and show modal
        setDeleteModalData({
            userType,
            id,
            personName
        });
        setShowDeleteModal(true);
    };

    // function to confirm removal
    const confirmDelete = async () => {
        const { userType, id, personName } = deleteModalData;
        
        const db = getFirestore(app);
        const userRef = doc(db, "users", id);

        try {
            // Get the person's full details for the notification message
            const personDoc = await getDoc(userRef);
            const personData = personDoc.exists() ? personDoc.data() : null;

            // This calls your trusted backend endpoint which should use the Admin SDK.
            try {
                const resp = await fetch(`http://localhost:3001/api/delete-user/${id}`, {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                });

                if (!resp.ok) {
                    // Backend failed — offer admin a Firestore-only fallback
                    const details = await resp.text().catch(() => resp.statusText || "Unknown error");
                    const proceed = window.confirm(
                        `Failed to remove Authentication account (status ${resp.status}).\n\nDetails: ${details}\n\n` +
                        `Do you want to remove the Firestore user record anyway? (Authentication user will remain)`
                    );
                    if (!proceed) {
                        setShowDeleteModal(false);
                        setDeleteModalData({});
                        return;
                    }
                }
            } catch (authErr) {
                // Network / fetch failure — offer admin a Firestore-only fallback
                const proceed = window.confirm(
                    `Failed to contact authentication-deletion service:\n\n${authErr?.message || authErr}\n\n` +
                    `Do you want to remove the Firestore user record anyway? (Authentication user will remain)`
                );
                if (!proceed) {
                    setShowDeleteModal(false);
                    setDeleteModalData({});
                    return;
                }
            }

            // If removing an associate dentist, delete all pending/confirmed appointments
            if (userType === "AssociateDentist" && personData) {
                const appointmentsRef = collection(db, "appointments");
                const appointmentsSnapshot = await getDocs(appointmentsRef);
                
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                const todayStr = today.toISOString().split('T')[0];
                
                // Format dentist name for matching appointments
                const dentistDisplayName = `Dr. ${personData.firstName} ${personData.lastName}`;
                
                // Track appointments to delete (with full appointment data)
                const appointmentsToDelete = {};
                
                appointmentsSnapshot.forEach((dateDoc) => {
                    const dateStr = dateDoc.id;
                    
                    // Only check current and future dates
                    if (dateStr >= todayStr) {
                        const dateData = dateDoc.data();
                        
                        Object.entries(dateData).forEach(([appointmentId, appointment]) => {
                            // Check if this appointment belongs to the dentist being removed
                            // and is pending or confirmed
                            if (appointment && 
                                appointment.dentist === dentistDisplayName &&
                                (appointment.status === "Pending" || appointment.status === "Confirmed" ||
                                 appointment.status === "pending" || appointment.status === "confirmed")) {
                                if (!appointmentsToDelete[dateStr]) {
                                    appointmentsToDelete[dateStr] = [];
                                }
                                appointmentsToDelete[dateStr].push({
                                    id: appointmentId,
                                    ...appointment
                                });
                            }
                        });
                    }
                });
                
                // Helper function to format date to "November 02, 2025"
                const formatDateLong = (dateStr) => {
                    if (!dateStr) return "";
                    const [year, month, day] = dateStr.split("-");
                    const date = new Date(year, month - 1, day);
                    const monthNames = ["January", "February", "March", "April", "May", "June",
                        "July", "August", "September", "October", "November", "December"];
                    return `${monthNames[date.getMonth()]} ${day}, ${year}`;
                };
                
                // Helper function to format time consistently
                const formatTimeConsistent = (timeStr) => {
                    if (!timeStr) return "";
                    // Handle various time formats
                    const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)?/i);
                    if (match) {
                        let hours = parseInt(match[1]);
                        const minutes = match[2];
                        let period = match[3] ? match[3].toUpperCase() : "";
                        
                        // If no period specified, determine from hours
                        if (!period) {
                            period = hours >= 12 ? "PM" : "AM";
                            if (hours > 12) hours -= 12;
                            if (hours === 0) hours = 12;
                        }
                        
                        return `${hours}:${minutes} ${period}`;
                    }
                    return timeStr;
                };
                
                // Send notifications to patients and delete appointments
                for (const [dateStr, appointments] of Object.entries(appointmentsToDelete)) {
                    const formattedDateLong = formatDateLong(dateStr);
                    
                    // Send notifications to patients
                    for (const appointment of appointments) {
                        const patientUid = appointment.uid || appointment.userId || appointment.patientId;
                        if (patientUid) {
                            const startTime = appointment.startTime ? formatTimeConsistent(appointment.startTime) : 
                                             (appointment.time ? formatTimeConsistent(appointment.time) : "N/A");
                            const endTime = appointment.endTime ? formatTimeConsistent(appointment.endTime) : "N/A";
                            
                            const message = `Your appointment on ${formattedDateLong}, from ${startTime} to ${endTime} has been cancelled, as the dentist is no longer with the clinic.`;
                            await addNotification(patientUid, message);
                        }
                    }
                    
                    // Delete appointments from database
                    const dateDocRef = doc(db, "appointments", dateStr);
                    const updates = {};
                    appointments.forEach(appointment => {
                        updates[appointment.id] = deleteField();
                    });
                    
                    try {
                        await updateDoc(dateDocRef, updates);
                        console.log(`Deleted ${appointments.length} appointment(s) for ${dentistDisplayName} on ${dateStr}`);
                    } catch (error) {
                        console.error(`Error deleting appointments from ${dateStr}:`, error);
                    }
                }
            }

            await deleteDoc(userRef);

            // Send notifications to all DentistOwners
            if (userDetails && personData) {
                const usersRef = collection(db, "users");
                const usersSnapshot = await getDocs(usersRef);
                
                // Format the remover's name (should be a DentistOwner)
                const removerName = `Dr. ${userDetails.firstName} ${userDetails.lastName}`;
                
                // Format the removed person's name and title
                let removedPersonNameWithTitle = "";
                if (userType === "AssociateDentist") {
                    removedPersonNameWithTitle = `Associate Dentist Dr. ${personData.firstName} ${personData.lastName}`;
                } else if (userType === "ClinicStaff") {
                    const fullName = `${personData.firstName} ${personData.lastName}`;
                    const gender = personData.gender || "";
                    
                    if (gender.toLowerCase() === "male") {
                        removedPersonNameWithTitle = `Mr. ${fullName} (Clinic Staff)`;
                    } else if (gender.toLowerCase() === "female") {
                        removedPersonNameWithTitle = `Mrs. ${fullName} (Clinic Staff)`;
                    } else {
                        removedPersonNameWithTitle = `Mr./Mrs. ${fullName} (Clinic Staff)`;
                    }
                }
                
                // Notify all DentistOwners
                if (removedPersonNameWithTitle) {
                    const notificationMessage = `${removedPersonNameWithTitle} has been removed by ${removerName}.`;
                    
                    usersSnapshot.forEach((docu) => {
                        const data = docu.data();
                        if (data.userType === "DentistOwner" || data.role === "DentistOwner") {
                            addNotification(docu.id, notificationMessage);
                        }
                    });
                }
            }

            // Show success banner
            setSuccessBannerData({
                personName,
                userType
            });
            setShowSuccessBanner(true);

            // Hide success banner after 5 seconds
            setTimeout(() => {
                setShowSuccessBanner(false);
                setSuccessBannerData({});
            }, 5000);

            if (userType === "ClinicStaff") {
                setClinicStaff(clinicStaff.filter(person => person.id !== id));
            } else if (userType === "DentistOwner") {
                setDentistOwner(dentistOwner.filter(person => person.id !== id));
            } else if (userType === "AssociateDentist") {
                setAssociateDentist(associateDentist.filter(person => person.id !== id));
            }
        } catch (error) {
            console.error("Error removing personnel:", error);
            alert("Failed to remove personnel.");
        }
        
        // Close modal
        setShowDeleteModal(false);
        setDeleteModalData({});
    };

    // function to cancel removal
    const cancelDelete = () => {
        setShowDeleteModal(false);
        setDeleteModalData({});
    };

    // handle logout
    const handleLogout = () => {
        // Manually unsubscribe from all listeners first
        unsubscribeFunctions.forEach(unsubscribe => {
            if (unsubscribe && typeof unsubscribe === 'function') {
                try {
                    unsubscribe();
                } catch (error) {
                    // Silently handle unsubscribe errors
                    console.log('Listener cleanup completed');
                }
            }
        });
        
        // Clear state before signing out to prevent permission errors
        setClinicStaff([]);
        setDentistOwner([]);
        setAssociateDentist([]);
        setUserDetails(null);
        setPatientCounts({});
        
        // Add a small delay to allow listeners to clean up properly
        setTimeout(() => {
            signOut(auth).then(() => {
                navigate("/", { replace: true });
            }).catch((error) => {
                // Silently handle network errors during sign-out
                if (error.code === 'auth/network-request-failed' || 
                    error.message?.includes('400') || 
                    error.message?.includes('Bad Request')) {
                    console.log('Sign out completed with network cleanup');
                } else {
                    console.error('Error during sign out:', error);
                }
                // Still navigate even if sign out fails
                navigate("/", { replace: true });
            });
        }, 100); // Small delay to allow cleanup
    };

    // function to handle editing specialty/position
    const handleEditSpecialty = async (userType, id, currentValue) => {
        setEditingPerson({ userType, id });
        setEditValue(currentValue || "");
    };

    // function to save specialty/position changes
    const handleSaveSpecialty = async () => {
        if (!editingPerson || !editValue.trim()) {
            alert("Please enter a valid specialty/position.");
            return;
        }

        const db = getFirestore(app);

        try {
            // Update the specialty/position field
            const updateData = {};
            if (editingPerson.userType === "ClinicStaff") {
                updateData.position = editValue.trim();
            } else {
                updateData.specialty = editValue.trim();
            }

            await setDoc(doc(db, "users", editingPerson.id), {
                ...(editingPerson.userType === "ClinicStaff" ? clinicStaff.find(p => p.id === editingPerson.id) : 
                    editingPerson.userType === "DentistOwner" ? dentistOwner.find(p => p.id === editingPerson.id) :
                    associateDentist.find(p => p.id === editingPerson.id)),
                ...updateData
            }, { merge: true });

            // Update local state
            if (editingPerson.userType === "ClinicStaff") {
                setClinicStaff(clinicStaff.map(person => 
                    person.id === editingPerson.id ? { ...person, position: editValue.trim() } : person
                ));
            } else if (editingPerson.userType === "DentistOwner") {
                setDentistOwner(dentistOwner.map(person => 
                    person.id === editingPerson.id ? { ...person, specialty: editValue.trim() } : person
                ));
            } else if (editingPerson.userType === "AssociateDentist") {
                setAssociateDentist(associateDentist.map(person => 
                    person.id === editingPerson.id ? { ...person, specialty: editValue.trim() } : person
                ));
            }

            alert("Specialty/Position updated successfully!");
            setEditingPerson(null);
            setEditValue("");
        } catch (error) {
            console.error("Error updating specialty/position:", error);
            alert("Failed to update specialty/position.");
        }
    };

    // function to cancel editing
    const handleCancelEdit = () => {
        setEditingPerson(null);
        setEditValue("");
    };

    // Add Staff/Personnel modal submit handler
    const handleAddPersonnel = async (e) => {
        e.preventDefault();
        
        // Show validation errors and check if fields are empty
        setShowValidationErrors(true);
        let hasValidationErrors = false;
        
        // Validate email field
        if (!newStaffEmail || !newStaffEmail.trim()) {
            setEmailValidationError("Email or Username is required");
            hasValidationErrors = true;
        } else {
            setEmailValidationError("");
        }
        
        // Validate password field
        if (!newStaffPassword || !newStaffPassword.trim()) {
            setPasswordValidationError("Password is required");
            hasValidationErrors = true;
        } else {
            setPasswordValidationError("");
        }
        
        if (hasValidationErrors) {
            return; // Don't proceed, let the UI show the validation errors
        }
        
        // Check if there's an email error before proceeding
        if (emailError) {
            alert("Please fix the email error before submitting.");
            return;
        }
        
        // Final check to ensure email doesn't exist
        const emailExists = await checkEmailExists(newStaffEmail);
        if (emailExists) {
            alert("This email is already in use. Please use a different email.");
            return;
        }
        
        setIsSubmitting(true);
        try {
            const db = getFirestore(app);
            // Format date as MM/DD/YYYY HH:mm
            const now = new Date();
            const pad = (n) => n.toString().padStart(2, '0');
            const formattedDate = `${pad(now.getMonth() + 1)}/${pad(now.getDate())}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
            // Save under 'pendingPersonnel' with a generated key
            await addDoc(collection(db, "pendingPersonnel"), {
                email: newStaffEmail,
                password: newStaffPassword,
                type: newStaffType,
                createdAt: formattedDate,
                status: "pending"
            });
            
            // Set success modal data and show it
            setSuccessModalData({
                staffType: newStaffType,
                email: newStaffEmail,
                password: newStaffPassword
            });
            setShowSuccessModal(true);
            
            // Reset form
            setShowAddModal(false);
            setNewStaffType("ClinicStaff");
            setNewStaffEmail("");
            setNewStaffPassword("");
            setEmailError(""); // Clear any email errors
            setShowValidationErrors(false); // Reset validation state
            setEmailValidationError(""); // Clear validation errors
            setPasswordValidationError(""); // Clear validation errors
        } catch (error) {
            alert("Failed to add personnel: " + error.message);
        }
        setIsSubmitting(false);
    };


  // UseEffects
  useEffect(() => {
    const details = fetchUserDetails(setUserDetails);
    const redirect = redirectIfNotLoggedIn(setShowCustomAlert);
    const notify = notifyFirstUser();
    return () => {
      details && details();
      redirect && redirect();
      notify && notify();
    };
  }, []);

  const boxStylesContent = {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    height: "100vh",
    backgroundColor: "#FDF9F3",
    // width: "100%"
  }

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
                  height: "100%",
                  backgroundColor: "#FDF9F3",
                  // backgroundColor: "#f8f5ef",
                }}>

                    <Stack
                        direction="column">

                    <Header
                        count={2}
                        page="Personnel Management"
                        setIsModalOpen={() => setShowAddModal(true)}/>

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
                      paddingBottom: "0",
                        // backgroundColor: "blue",
                        "& .MuiGrid-item": {
                          display: "flex",
                          justifyContent: "center",
                          // backgroundColor: "blue",
                        },
                      }}>


                      {/* Total Staff*/}
                      <Grid size={{ xs: 12, sm: 12, md: 12, lg: 6, xl: 6 }} item>
                        <Box border="1px solid #0000010ff" backgroundColor="#fefefe"
                        sx={{
                          // padding: "5px 0",
                          borderRadius: "16px",
                          border: "1px solid rgba(89, 84, 74, .20)",
                        }}>

                          <CardContent
                            sx={{
                              padding: "20px"
                            }}>

                              <Stack 
                                direction="row"
                                sx={{
                                  width: "100%",
                                  alignContent: "center",
                                  alignItems: "center",
                                  // backgroundColor: "mediumaquamarine",
                                  textAlign: "center",
                                  justifyItems: "center"
                              }}>

                                <Text
                                  text="Total Staff"
                                  variant="h3Header"/>

                                <Icon
                                    src={require("../../../assets/clock.png")}
                                    size="small"/>
                                                
                              </Stack>
                              
                                <Typography
                                  variant="h2"
                                  sx={{
                                    padding: "15px 10px",
                                    fontSize: "24px",
                                    // backgroundColor: "aqua",
                                  }}>{clinicStaff.length + dentistOwner.length + associateDentist.length}
                                </Typography>
                              

                          </CardContent>

                        </Box>
                      </Grid>

                      {/* Total Dentists */}
                      <Grid size={{ xs: 12, sm: 12, md: 12, lg: 6, xl: 6 }} item>
                        <Box border="1px solid #0000010ff" backgroundColor="#fefefe"
                        sx={{
                          // padding: "5px 0",
                          borderRadius: "16px",
                          border: "1px solid rgba(89, 84, 74, .20)",
                        }}>

                          <CardContent
                            sx={{
                              padding: "20px"
                            }}>

                              <Stack 
                                direction="row"
                                sx={{
                                  width: "100%",
                                  alignContent: "center",
                                  alignItems: "center",
                                  // backgroundColor: "mediumaquamarine",
                                  textAlign: "center",
                                  justifyItems: "center"
                              }}>

                                <Text
                                  text="Total Dentists"
                                  variant="h3Header"/>

                                <Icon
                                    src={require("../../../assets/clock.png")}
                                    size="small"/>
                                                
                              </Stack>
                              
                                <Typography
                                  variant="h2"
                                  sx={{
                                    padding: "15px 10px",
                                    fontSize: "24px",
                                    // backgroundColor: "aqua",
                                  }}>{dentistOwner.length + associateDentist.length}
                                </Typography>
                              

                          </CardContent>

                        </Box>
                      </Grid>

                      </Grid>

                    {/* Buttons */}
                    <Grid
                      container
                      spacing={2}
                      sx={{
                      width: "100%",
                      padding: "20px",
                      paddingBottom: "0",
                        // backgroundColor: "blue",
                        "& .MuiGrid-item": {
                          display: "flex",
                          justifyContent: "center",
                          // backgroundColor: "blue",
                        },
                      }}>


                      {/* All Personnel */}
                      <Grid size={{ xs: 12, sm: 12, md: 12, lg: 12, xl: 12 }} item>
                        <Box>

                          <CardContent
                            sx={{
                              padding: "20px"
                            }}>

                            <Stack
                                direction="row"
                                justifyContent="space-between">

                                <Stack
                                    spacing={1}
                                    direction="row">
                                <button
                                    style={{ 
                                        background: filter === "all" ? '#C7A76C' : '#fff', 
                                        color: filter === "all" ? 'white' : '#C7A76C', 
                                        border: '1px solid #C7A76C', 
                                        borderRadius: 8, 
                                        padding: '7px 18px', 
                                        fontWeight: 500, 
                                        cursor: 'pointer',
                                        whiteSpace: 'nowrap',
                                        minWidth: 'fit-content'
                                    }}
                                    onClick={() => setFilter("all")}
                                >
                                    All Personnel
                                </button>
                                <button
                                    style={{ 
                                        background: filter === "clinicstaff" ? '#C7A76C' : '#fff', 
                                        color: filter === "clinicstaff" ? 'white' : '#C7A76C', 
                                        border: '1px solid #C7A76C', 
                                        borderRadius: 8, 
                                        padding: '7px 18px', 
                                        fontWeight: 500, 
                                        cursor: 'pointer',
                                        whiteSpace: 'nowrap',
                                        minWidth: 'fit-content'
                                    }}
                                    onClick={() => setFilter("clinicstaff")}
                                >
                                    Clinic Staff
                                </button>
                                <button
                                    style={{ 
                                        background: filter === "associatedentist" ? '#C7A76C' : '#fff', 
                                        color: filter === "associatedentist" ? 'white' : '#C7A76C', 
                                        border: '1px solid #C7A76C', 
                                        borderRadius: 8, 
                                        padding: '7px 18px', 
                                        fontWeight: 500, 
                                        cursor: 'pointer',
                                        whiteSpace: 'nowrap',
                                        minWidth: 'fit-content'
                                    }}
                                    onClick={() => setFilter("associatedentist")}
                                >
                                    Associate Dentists
                                </button>
                                <button
                                    style={{ 
                                        background: filter === "dentistowner" ? '#C7A76C' : '#fff', 
                                        color: filter === "dentistowner" ? 'white' : '#C7A76C', 
                                        border: '1px solid #C7A76C', 
                                        borderRadius: 8, 
                                        padding: '7px 18px', 
                                        fontWeight: 500, 
                                        cursor: 'pointer',
                                        whiteSpace: 'nowrap',
                                        minWidth: 'fit-content'
                                    }}
                                    onClick={() => setFilter("dentistowner")}
                                >
                                    Dentist Owners
                                </button>
                                </Stack>

                                <Search
                                    handleSearch={handleSearch}
                                    value={searchTerm}/>

                            </Stack>

                            {/* Success Banner */}
                    {showSuccessBanner && (
                        <div style={{
                            background: "#d4edda",
                            border: "1px solid #c3e6cb",
                            borderRadius: 8,
                            padding: "12px 20px",
                            marginBottom: 24,
                            boxShadow: "0 2px 4px rgba(0,0,0,0.1)"
                        }}>
                            <div style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center"
                            }}>
                                <span style={{
                                    color: "#155724",
                                    fontSize: "16px",
                                    fontWeight: "500"
                                }}>
                                    <strong>{successBannerData.personName}</strong> ({successBannerData.userType === "DentistOwner" ? "Dentist Owner" : 
                                    successBannerData.userType === "AssociateDentist" ? "Associate Dentist" : "Clinic Staff"}) has been removed successfully!
                                </span>
                            </div>
                        </div>
                    )}
                              

                          </CardContent>

                        </Box>
                      </Grid>

                      </Grid>

                    {/* People Widgets */}
                    <Grid
                      container
                      spacing={2}
                      sx={{
                      width: "100%",
                      padding: "20px",
                      paddingBottom: "0",
                        // backgroundColor: "blue",
                        "& .MuiGrid-item": {
                          display: "flex",
                          justifyContent: "center",
                          // backgroundColor: "blue",
                        },
                      }}>
                    

                                {filteredDentistOwner.map(person => {
                            const isCurrentUser = person.id === currentUserId;
                            const displayName = `Dr. ${person.firstName} ${person.lastName}${isCurrentUser ? ' (You)' : ''}`;
                            // Use email as the lookup key instead of name to avoid conflicts
                            const lookupKey = person.email;
                            const isEditing = editingPerson && editingPerson.userType === "DentistOwner" && editingPerson.id === person.id;
                            
                            return (
                                <div key={person.id}>
                                    {/* Dentistowner*/}
                      <Grid size={{ xs: 12, sm: 12, md: 12, lg: 12, xl: 12 }} item>
                        <Box border="1px solid #0000010ff" backgroundColor="#fefefe"
                        sx={{
                          // padding: "5px 0",
                          borderRadius: "16px",
                          border: "1px solid rgba(89, 84, 74, .20)",
                        }}>

                          <CardContent
                            sx={{
                              padding: "20px"
                            }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                                        <img src={person.profilePictureUrl || PLACEHOLDERS.DENTIST_60} alt="Profile" style={{ width: 60, height: 60, borderRadius: '50%', objectFit: 'cover', border: '2px solid #eee' }} />
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontWeight: 600, fontSize: 17 }}>{displayName}</div>
                                            <div style={{ color: '#C7A76C', fontWeight: 500, fontSize: 14 }}>Dentist Owner</div>
                                            <div style={{ color: '#888', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                                                {isEditing ? (
                                                    <>
                                                        <input
                                                            type="text"
                                                            value={editValue}
                                                            onChange={(e) => setEditValue(e.target.value)}
                                                            style={{
                                                                border: '1px solid #C7A76C',
                                                                borderRadius: 4,
                                                                padding: '2px 6px',
                                                                fontSize: 13,
                                                                width: '120px'
                                                            }}
                                                            placeholder="Enter specialty"
                                                        />
                                                        <button 
                                                            onClick={handleSaveSpecialty}
                                                            style={{
                                                                background: '#4CAF50',
                                                                color: 'white',
                                                                border: 'none',
                                                                borderRadius: 3,
                                                                padding: '2px 6px',
                                                                fontSize: 11,
                                                                cursor: 'pointer'
                                                            }}
                                                        >
                                                            Save
                                                        </button>
                                                        <button 
                                                            onClick={handleCancelEdit}
                                                            style={{
                                                                background: '#f44336',
                                                                color: 'white',
                                                                border: 'none',
                                                                borderRadius: 3,
                                                                padding: '2px 6px',
                                                                fontSize: 11,
                                                                cursor: 'pointer'
                                                            }}
                                                        >
                                                            Cancel
                                                        </button>
                                                    </>
                                                ) : (
                                                    <>
                                                        {person.specialty || 'General Dentistry'}
                                                        <button
                                                            onClick={() => handleEditSpecialty("DentistOwner", person.id, person.specialty)}
                                                            style={{
                                                                background: 'none',
                                                                border: 'none',
                                                                cursor: 'pointer',
                                                                padding: 2,
                                                                display: 'flex',
                                                                alignItems: 'center'
                                                            }}
                                                            title="Edit specialty"
                                                        >
                                                            ✏️
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 8 }}>
                                        <span style={{ fontSize: 15 }}>✉️ {person.email}</span>
                                        <span style={{ fontSize: 15 }}>📞 {person.contactNumber || 'N/A'}</span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 8 }}>
                                        <span style={{ fontSize: 15 }}>🗂️ {patientCounts[lookupKey] || 0} patients</span>
                                    </div>
                                    {/* Dentist Owners cannot delete other Dentist Owners - no action needed */}
                                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8, visibility: 'hidden' }}>
                                        <button style={{ background: 'none', border: 'none', color: '#f44336', cursor: 'pointer', fontWeight: 500 }}>Remove</button>
                                    </div>
                          </CardContent>

                        </Box>
                      </Grid>
                                </div>
                            );
                        })}
                                                      


                               {filteredAssociateDentist.map(person => {
                            const displayName = `Dr. ${person.firstName} ${person.lastName}`;
                            // Use email as the lookup key instead of name to avoid conflicts
                            const lookupKey = person.email;
                            const isEditing = editingPerson && editingPerson.userType === "AssociateDentist" && editingPerson.id === person.id;
                            
                            return (
                                <div key={person.id}>

                      {/* Associate Dentists*/}
                      <Grid size={{ xs: 12, sm: 12, md: 12, lg: 12, xl: 12 }} item>
                        <Box border="1px solid #0000010ff" backgroundColor="#fefefe"
                        sx={{
                          // padding: "5px 0",
                          borderRadius: "16px",
                          border: "1px solid rgba(89, 84, 74, .20)",
                        }}>

                          <CardContent
                            sx={{
                              padding: "20px"
                            }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                                        <img src={person.profilePictureUrl || PLACEHOLDERS.DENTIST_60} alt="Profile" style={{ width: 60, height: 60, borderRadius: '50%', objectFit: 'cover', border: '2px solid #eee' }} />
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontWeight: 600, fontSize: 17 }}>{displayName}</div>
                                            <div style={{ color: '#C7A76C', fontWeight: 500, fontSize: 14 }}>Associate Dentist</div>
                                            <div style={{ color: '#888', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                                                {isEditing ? (
                                                    <>
                                                        <input
                                                            type="text"
                                                            value={editValue}
                                                            onChange={(e) => setEditValue(e.target.value)}
                                                            style={{
                                                                border: '1px solid #C7A76C',
                                                                borderRadius: 4,
                                                                padding: '2px 6px',
                                                                fontSize: 13,
                                                                width: '120px'
                                                            }}
                                                            placeholder="Enter specialty"
                                                        />
                                                        <button 
                                                            onClick={handleSaveSpecialty}
                                                            style={{
                                                                background: '#4CAF50',
                                                                color: 'white',
                                                                border: 'none',
                                                                borderRadius: 3,
                                                                padding: '2px 6px',
                                                                fontSize: 11,
                                                                cursor: 'pointer'
                                                            }}
                                                        >
                                                            Save
                                                        </button>
                                                        <button 
                                                            onClick={handleCancelEdit}
                                                            style={{
                                                                background: '#f44336',
                                                                color: 'white',
                                                                border: 'none',
                                                                borderRadius: 3,
                                                                padding: '2px 6px',
                                                                fontSize: 11,
                                                                cursor: 'pointer'
                                                            }}
                                                        >
                                                            Cancel
                                                        </button>
                                                    </>
                                                ) : (
                                                    <>
                                                        {person.specialty || 'General Dentistry'}
                                                        <button
                                                            onClick={() => handleEditSpecialty("AssociateDentist", person.id, person.specialty)}
                                                            style={{
                                                                background: 'none',
                                                                border: 'none',
                                                                cursor: 'pointer',
                                                                padding: 2,
                                                                display: 'flex',
                                                                alignItems: 'center'
                                                            }}
                                                            title="Edit specialty"
                                                        >
                                                            ✏️
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 8 }}>
                                        <span style={{ fontSize: 15 }}>✉️ {person.email}</span>
                                        <span style={{ fontSize: 15 }}>📞 {person.contactNumber || 'N/A'}</span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 8 }}>
                                        <span style={{ fontSize: 15 }}>🗂️ {patientCounts[lookupKey] || 0} patients</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
                                        <button onClick={() => handleDelete("AssociateDentist", person.id, `${person.firstName} ${person.lastName}`)} style={{ background: 'none', border: 'none', color: '#f44336', cursor: 'pointer', fontWeight: 500 }}>Remove</button>
                                    </div>
                          </CardContent>

                        </Box>
                      </Grid>
                                </div>
                            );
                        })}
                                                      

                            {filteredClinicStaff.map(person => {
                            const isEditing = editingPerson && editingPerson.userType === "ClinicStaff" && editingPerson.id === person.id;
                            
                            return (
                                <div key={person.id}>
                                                          {/* Clinic Staff */}
                      <Grid size={{ xs: 12, sm: 12, md: 12, lg: 12, xl: 12 }} item>
                        <Box border="1px solid #0000010ff" backgroundColor="#fefefe"
                        sx={{
                          // padding: "5px 0",
                          borderRadius: "16px",
                          border: "1px solid rgba(89, 84, 74, .20)",
                        }}>

                          <CardContent
                            sx={{
                              padding: "20px"
                            }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                                        <img src={person.profilePictureUrl || PLACEHOLDERS.PROFILE_60} alt="Profile" style={{ width: 60, height: 60, borderRadius: '50%', objectFit: 'cover', border: '2px solid #eee' }} />
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontWeight: 600, fontSize: 17 }}>{person.firstName} {person.lastName}</div>
                                            <div style={{ color: '#C7A76C', fontWeight: 500, fontSize: 14 }}>Clinic Staff</div>
                                            <div style={{ color: '#888', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                                                {isEditing ? (
                                                    <>
                                                        <input
                                                            type="text"
                                                            value={editValue}
                                                            onChange={(e) => setEditValue(e.target.value)}
                                                            style={{
                                                                border: '1px solid #C7A76C',
                                                                borderRadius: 4,
                                                                padding: '2px 6px',
                                                                fontSize: 13,
                                                                width: '120px'
                                                            }}
                                                            placeholder="Enter position"
                                                        />
                                                        <button 
                                                            onClick={handleSaveSpecialty}
                                                            style={{
                                                                background: '#4CAF50',
                                                                color: 'white',
                                                                border: 'none',
                                                                borderRadius: 3,
                                                                padding: '2px 6px',
                                                                fontSize: 11,
                                                                cursor: 'pointer'
                                                            }}
                                                        >
                                                            Save
                                                        </button>
                                                        <button 
                                                            onClick={handleCancelEdit}
                                                            style={{
                                                                background: '#f44336',
                                                                color: 'white',
                                                                border: 'none',
                                                                borderRadius: 3,
                                                                padding: '2px 6px',
                                                                fontSize: 11,
                                                                cursor: 'pointer'
                                                            }}
                                                        >
                                                            Cancel
                                                        </button>
                                                    </>
                                                ) : (
                                                    <>
                                                        {person.position || 'Clinic Staff'}
                                                        <button
                                                            onClick={() => handleEditSpecialty("ClinicStaff", person.id, person.position)}
                                                            style={{
                                                                background: 'none',
                                                                border: 'none',
                                                                cursor: 'pointer',
                                                                padding: 2,
                                                                display: 'flex',
                                                                alignItems: 'center'
                                                            }}
                                                            title="Edit position"
                                                        >
                                                            ✏️
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 8 }}>
                                        <span style={{ fontSize: 15 }}>✉️ {person.email}</span>
                                        <span style={{ fontSize: 15 }}>📞 {person.contactNumber || 'N/A'}</span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 8, height: '24px' }}>
                                        {/* Spacer to match the height of the patients line in other cards */}
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
                                        <button onClick={() => handleDelete("ClinicStaff", person.id, `${person.firstName} ${person.lastName}`)} style={{ background: 'none', border: 'none', color: '#f44336', cursor: 'pointer', fontWeight: 500 }}>Remove</button>
                                    </div>
                                                              </CardContent>

                        </Box>
                      </Grid>
                                </div>
                            );
                        })}
                                                      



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
      onClose={() => setShowCustomAlert(false)}/>


                {/* Add Staff/Personnel Modal */}
                {showAddModal && (
                    <div style={{
                        position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh", background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999
                    }}>
                        <div style={{ background: "#f8f5ef", borderRadius: 16, padding: 36, minWidth: 400, position: "relative" }}>
                            <button onClick={() => {
                                setShowAddModal(false);
                                setEmailError(""); // Clear email error when closing modal
                                setNewStaffEmail("");
                                setNewStaffPassword("");
                                setNewStaffType("ClinicStaff");
                                setShowValidationErrors(false); // Reset validation state
                                setEmailValidationError(""); // Clear validation errors
                                setPasswordValidationError(""); // Clear validation errors
                            }} style={{ position: "absolute", top: 16, right: 16, background: "none", border: "1px solid #ccc", borderRadius: "50%", width: 32, height: 32, fontSize: 18, cursor: "pointer" }}>×</button>
                            <h2 style={{ textAlign: "center", marginBottom: 24 }}>Add Personnel</h2>
                            <form onSubmit={handleAddPersonnel} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                                <label style={{ fontWeight: 500 }}>Staff Type</label>
                                <select value={newStaffType} onChange={e => setNewStaffType(e.target.value)} style={{ padding: 8, borderRadius: 6, border: '1px solid #C7A76C', fontSize: 16 }}>
                                    <option value="ClinicStaff">Clinic Staff</option>
                                    <option value="AssociateDentist">Associate Dentist</option>
                                    <option value="DentistOwner">Dentist Owner</option>
                                </select>
                                <label style={{ fontWeight: 500 }}>
                                    Email or Username <span style={{ color: '#f44336' }}>*</span>
                                </label>
                                <div style={{ position: "relative" }}>
                                    <input 
                                        type="text" 
                                        value={newStaffEmail} 
                                        onChange={handleEmailChange} 
                                        style={{ 
                                            padding: 10, 
                                            borderRadius: 6, 
                                            border: (showValidationErrors && emailValidationError) || emailError ? '1px solid #f44336' : '1px solid #C7A76C', 
                                            fontSize: 16,
                                            width: '100%',
                                            boxSizing: 'border-box'
                                        }} 
                                        placeholder="Enter email or username"
                                    />
                                    {isCheckingEmail && (
                                        <div style={{
                                            position: "absolute",
                                            right: 10,
                                            top: "50%",
                                            transform: "translateY(-50%)",
                                            fontSize: 14,
                                            color: "#666"
                                        }}>
                                            Checking...
                                        </div>
                                    )}
                                </div>
                                {showValidationErrors && emailValidationError && (
                                    <div style={{ 
                                        color: '#f44336', 
                                        fontSize: 14, 
                                        marginTop: 4, 
                                        marginBottom: 10,
                                        padding: '8px 12px',
                                        background: '#ffebee',
                                        borderRadius: '6px',
                                        border: '1px solid #ffcdd2'
                                    }}>
                                        ⚠️ {emailValidationError}
                                    </div>
                                )}
                                {emailError && (
                                    <div style={{ 
                                        color: '#f44336', 
                                        fontSize: 14, 
                                        marginTop: 4, 
                                        marginBottom: 10,
                                        padding: '8px 12px',
                                        background: '#ffebee',
                                        borderRadius: '6px',
                                        border: '1px solid #ffcdd2'
                                    }}>
                                        ⚠️ {emailError}
                                    </div>
                                )}
                                <label style={{ fontWeight: 500 }}>
                                    Password <span style={{ color: '#f44336' }}>*</span>
                                </label>
                                <input 
                                    type="text" 
                                    value={newStaffPassword} 
                                    onChange={e => {
                                        setNewStaffPassword(e.target.value);
                                        // Clear validation errors when user starts typing
                                        if (showValidationErrors && passwordValidationError) {
                                            setPasswordValidationError("");
                                        }
                                    }} 
                                    style={{ 
                                        padding: 10, 
                                        borderRadius: 6, 
                                        border: (showValidationErrors && passwordValidationError) ? '1px solid #f44336' : '1px solid #C7A76C', 
                                        fontSize: 16,
                                        width: '100%',
                                        boxSizing: 'border-box'
                                    }} 
                                    placeholder="Enter password"
                                />
                                {showValidationErrors && passwordValidationError && (
                                    <div style={{ 
                                        color: '#f44336', 
                                        fontSize: 14, 
                                        marginTop: 4, 
                                        marginBottom: 10,
                                        padding: '8px 12px',
                                        background: '#ffebee',
                                        borderRadius: '6px',
                                        border: '1px solid #ffcdd2'
                                    }}>
                                        ⚠️ {passwordValidationError}
                                    </div>
                                )}
                                <button 
                                    type="submit" 
                                    disabled={isSubmitting || isCheckingEmail || emailError} 
                                    style={{ 
                                        background: (isSubmitting || isCheckingEmail || emailError) ? '#ccc' : '#C7A76C', 
                                        color: 'white', 
                                        border: 'none', 
                                        borderRadius: 20, 
                                        padding: '12px 0', 
                                        fontWeight: 600, 
                                        fontSize: 17, 
                                        marginTop: 18, 
                                        cursor: (isSubmitting || isCheckingEmail || emailError) ? 'not-allowed' : 'pointer'
                                    }}
                                >
                                    {isSubmitting ? 'Submitting...' : 'Submit'}
                                </button>
                            </form>
                        </div>
                    </div>
                )}
                {/* Success Modal */}
                {showSuccessModal && (
                    <div style={{
                        position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh", background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999
                    }}>
                        <div style={{ background: "#fff", borderRadius: 16, padding: 36, minWidth: 500, maxWidth: 600, position: "relative" }}>
                            <div style={{ textAlign: "center", marginBottom: 24 }}>
                                <h2 style={{ color: "#4CAF50", marginBottom: 16 }}>Account Created Successfully!</h2>
                                <p style={{ 
                                    color: "#666", 
                                    fontSize: 16, 
                                    lineHeight: 1.5,
                                    marginBottom: 24
                                }}>
                                    One-time login credentials for the <strong>{successModalData.staffType === "DentistOwner" ? "Dentist Owner" : 
                                    successModalData.staffType === "AssociateDentist" ? "Associate Dentist" : "Clinic Staff"}</strong> have been generated. 
                                    Please share these credentials with the user to complete their first-time login and account setup.
                                </p>
                            </div>
                            <div style={{ 
                                background: "#f8f9fa", 
                                borderRadius: 12, 
                                padding: 20, 
                                marginBottom: 24,
                                border: "1px solid #e9ecef"
                            }}>
                                <h3 style={{ marginBottom: 16, color: "#333", fontSize: 18 }}>Login Credentials:</h3>
                                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                        <span style={{ fontWeight: 500, color: "#666" }}>Email/Mobile:</span>
                                        <span style={{ 
                                            background: "#fff", 
                                            padding: "8px 12px", 
                                            borderRadius: 6, 
                                            border: "1px solid #ddd",
                                            fontFamily: "monospace",
                                            fontSize: 14
                                        }}>
                                            {successModalData.email}
                                        </span>
                                    </div>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                        <span style={{ fontWeight: 500, color: "#666" }}>Password:</span>
                                        <span style={{ 
                                            background: "#fff", 
                                            padding: "8px 12px", 
                                            borderRadius: 6, 
                                            border: "1px solid #ddd",
                                            fontFamily: "monospace",
                                            fontSize: 14
                                        }}>
                                            {successModalData.password}
                                        </span>
                                    </div>
                                </div>
                                <p style={{ 
                                    color: "#f44336", 
                                    fontSize: 14, 
                                    lineHeight: 1.4,
                                    marginTop: 16,
                                    marginBottom: 0,
                                    fontStyle: "italic"
                                }}>
                                    Use the one-time login credentials to access the system. Then the user will be automatically redirected to the sign-up form to complete their account setup.
                                </p>
                            </div>
                            <div style={{ textAlign: "center" }}>
                                <button 
                                    onClick={() => setShowSuccessModal(false)}
                                    style={{ 
                                        background: '#4CAF50', 
                                        color: 'white', 
                                        border: 'none', 
                                        borderRadius: 20, 
                                        padding: '12px 32px', 
                                        fontWeight: 600, 
                                        fontSize: 16, 
                                        cursor: 'pointer',
                                        minWidth: 120
                                    }}
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                )}
                {/* Delete Confirmation Modal */}
                {showDeleteModal && (
                    <div style={{
                        position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh", background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999
                    }}>
                        <div style={{ 
                            background: "#fff", 
                            borderRadius: 16, 
                            padding: 36, 
                            minWidth: 450, 
                            maxWidth: 500, 
                            position: "relative",
                            boxShadow: "0 10px 30px rgba(0,0,0,0.3)"
                        }}>
                            <div style={{ textAlign: "center", marginBottom: 24 }}>
                                <h2 style={{ 
                                    color: "#f44336", 
                                    marginBottom: 16, 
                                    fontSize: 24,
                                    fontWeight: 600
                                }}>Remove Confirmation</h2>
                                <p style={{ 
                                    color: "#666", 
                                    fontSize: 16, 
                                    lineHeight: 1.5,
                                    marginBottom: 24
                                }}>
                                    Are you sure you want to remove <strong>{deleteModalData.personName}</strong> ({deleteModalData.userType === "DentistOwner" ? "Dentist Owner" : 
                                    deleteModalData.userType === "AssociateDentist" ? "Associate Dentist" : "Clinic Staff"})?
                                </p>
                                <p style={{ 
                                    color: "#f44336", 
                                    fontSize: 14, 
                                    lineHeight: 1.4,
                                    fontStyle: "italic",
                                    marginBottom: 0
                                }}>
                                    This action cannot be undone.
                                </p>
                            </div>
                            <div style={{ 
                                display: "flex", 
                                gap: 16, 
                                justifyContent: "center"
                            }}>
                                <button 
                                    onClick={cancelDelete}
                                    style={{ 
                                        background: '#6c757d', 
                                        color: 'white', 
                                        border: 'none', 
                                        borderRadius: 20, 
                                        padding: '12px 32px', 
                                        fontWeight: 600, 
                                        fontSize: 16, 
                                        cursor: 'pointer',
                                        minWidth: 120
                                    }}
                                >
                                    No, Cancel
                                </button>
                                <button 
                                    onClick={confirmDelete}
                                    style={{ 
                                        background: '#f44336', 
                                        color: 'white', 
                                        border: 'none', 
                                        borderRadius: 20, 
                                        padding: '12px 32px', 
                                        fontWeight: 600, 
                                        fontSize: 16, 
                                        cursor: 'pointer',
                                        minWidth: 120
                                    }}
                                >
                                    Yes, Remove
                                </button>
                            </div>
                        </div>
                    </div>
                )}
        </div>
    );
};

export default ManagePersonnel;