import React, { useState, useEffect } from "react";
import { db } from "../../../backend/firebaseConfig";
import {
  doc,
  onSnapshot,
  getDoc,
  collection,
  deleteDoc,
  getDocs,
  setDoc,
  query,
  where,
} from "firebase/firestore";
import {
  getAuth,
  signOut,
  onAuthStateChanged,
  deleteUser,
} from "firebase/auth";
import Modal from "react-modal";
import ViewInsurance from "../../../components/ViewInsurance";
import DentalChart from "../../../components/DentalChart";
import MedicalHistory from "../../../components/MedicalHistory";
import { useLocation, useNavigate, Link } from "react-router-dom";
import useUserRole from "../../../hooks/useUserRole";
import PersonnelTreatmentHistoryModal from "../../../components/PersonnelTreatmentHistoryModal";

// Import Atoms
import SplashScreen from "../../../components/UI/atoms/splash/SplashScreen";
import Icon from "../../../components/UI/atoms/icon/Icon";

// Imports MUI Components
import {
  Box,
  Button,
  Stack,
  Typography,
  Grid,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  IconButton,
  TableContainer,
  Table,
  TableHead,
  TableRow,
  TableCell,
  Paper,
  TableBody,
} from "@mui/material";
import { Warning, Close, PersonRemove } from "@mui/icons-material";
import { Pagination } from "@mui/material";

// Import Assets
import user from "../../../assets/user.png";

// Import Organisms
import Sidebar from "../../../components/UI/organisms/sidebar/Sidebar";

// Import Functions
import { fetchUserDetails } from "../../../components/functions/fetchUserDetails";
import { notifyFirstUser } from "../../../components/functions/notifyFirstUser";
import { redirectIfNotLoggedIn } from "../../../components/functions/redirectIfNotLoggedIn";
import { addNotification } from "../../../components/NotifyComp";
import Header from "../../../components/UI/organisms/header/logged-in/HeaderLoggedIn";

Modal.setAppElement("#root");

function formatDateMMDDYYYY(dateStr) {
  if (!dateStr) return "";
  const [year, month, day] = dateStr.split("-");
  return `${month}-${day}-${year}`;
}

function formatContactInfo(userDetails) {
  if (!userDetails) return "";

  // If both email and contact number are provided, show both (email first, then phone)
  if (userDetails.email && userDetails.contactNumber) {
    const contact = userDetails.contactNumber.toString();
    const formattedContact =
      contact.length === 11 && contact.startsWith("09")
        ? `${contact.slice(0, 4)}-${contact.slice(4, 7)}-${contact.slice(7)}`
        : contact;
    return (
      <div>
        <div>{userDetails.email}</div>
        <div style={{ color: "#666", fontSize: "12px", marginTop: "2px" }}>
          {formattedContact}
        </div>
      </div>
    );
  }

  // If only email is provided, show email
  if (userDetails.email) {
    return userDetails.email;
  }

  // If only contact number is provided, format it in Philippine format
  if (userDetails.contactNumber) {
    const contact = userDetails.contactNumber.toString();
    // Convert 09XXXXXXXXX to 0962-233-9466 format
    if (contact.length === 11 && contact.startsWith("09")) {
      return `${contact.slice(0, 4)}-${contact.slice(4, 7)}-${contact.slice(
        7
      )}`;
    }
    return contact; // Return as-is if format is unexpected
  }

  return "No contact info";
}

const PersonnelPatientRecord = () => {
  // State variables
  const [appointments, setAppointments] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientRecords, setPatientRecords] = useState([]);
  const [patients, setPatients] = useState([]);
  const [filteredPatients, setFilteredPatients] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [patientsPage, setPatientsPage] = useState(1);
  const patientsPerPage = 10;
  useEffect(() => {
    setPatientsPage(1);
  }, [searchTerm, patients, filteredPatients]);
  // compute paginated slice
  const totalPatientPages = Math.max(
    1,
    Math.ceil(filteredPatients.length / patientsPerPage)
  );
  const startPatient = (patientsPage - 1) * patientsPerPage;
  const endPatient = startPatient + patientsPerPage;
  const currentPatients = filteredPatients.slice(startPatient, endPatient);
  const [insuranceDetails, setInsuranceDetails] = useState(null);
  const [showInsuranceForm, setShowInsuranceForm] = useState(false);
  const [selectedPatientName, setSelectedPatientName] = useState({
    firstName: "",
    middleName: "",
    lastName: "",
  });
  const [selectedPatientInfo, setSelectedPatientInfo] = useState(null);
  const [showTreatmentHistory, setShowTreatmentHistory] = useState(false);
  const [showDentalChart, setShowDentalChart] = useState(false);
  const [activeTab, setActiveTab] = useState("personal"); // 'personal' or 'medical'
  const [userDetails, setUserDetails] = useState(null);
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [patientToRemove, setPatientToRemove] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [isRemovingPatient, setIsRemovingPatient] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const [showCustomAlert, setShowCustomAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [alertTitle, setAlertTitle] = useState("");
  const [alertImage, setAlertImage] = useState("");
  const [alertButton, setAlertButton] = useState("");
  const [alertButtonType, setAlertButtonType] = useState("false");
  const [alertLink, setAlertLink] = useState("");

  const location = useLocation();
  const navigate = useNavigate();
  const auth = getAuth();
  const userRoleFromHook = useUserRole();
  const userRole =
    location.state?.userRole || userRoleFromHook || "DentistOwner";

  // Store unsubscribe functions for manual cleanup
  const [unsubscribeFunctions, setUnsubscribeFunctions] = useState([]);

  // UseEffects
  useEffect(() => {
    const details = fetchUserDetails(setUserDetails);
    const notify = notifyFirstUser();
    return () => {
      details && details();
      notify && notify();
    };
  }, []);

  // Fetch all appointments
  useEffect(() => {
    let unsubscribeAppointments = null;
    let unsubscribePatients = null;

    unsubscribeAppointments = fetchAllAppointments();
    unsubscribePatients = fetchAllPatients();

    // Store unsubscribe functions for manual cleanup
    setUnsubscribeFunctions([unsubscribeAppointments, unsubscribePatients]);

    return () => {
      if (unsubscribeAppointments) {
        unsubscribeAppointments();
      }
      if (unsubscribePatients) {
        unsubscribePatients();
      }
    };
  }, []);

  // Fetch all appointments
  const fetchAllAppointments = () => {
    const appointmentsRef = collection(db, "appointments");
    return onSnapshot(
      appointmentsRef,
      (snapshot) => {
        let allAppointmentsList = [];
        snapshot.forEach((doc) => {
          const appointmentObj = doc.data();
          // If the appointment is nested, extract each appointment
          if (typeof appointmentObj === "object" && appointmentObj !== null) {
            Object.entries(appointmentObj).forEach(([id, value]) => {
              allAppointmentsList.push({ id, ...value });
            });
          }
        });
        
        // Debug: Log appointments data to see what we're receiving
        console.log('PersonnelPatientRecord - All appointments from Firestore:', allAppointmentsList);
        allAppointmentsList.forEach((appointment, index) => {
          if (appointment.date === '2025-10-19') {
            console.log(`PersonnelPatientRecord - Found 2025-10-19 appointment ${index}:`, appointment);
            console.log(`PersonnelPatientRecord - dentistRemarks:`, appointment.dentistRemarks);
          }
        });
        
        setAppointments(allAppointmentsList);
      },
      (error) => {
        // Silently handle permission errors during sign-out
        if (error.code === "permission-denied") {
          console.log("Appointments listener stopped due to sign-out");
          setAppointments([]);
          return;
        }
        console.error("Error fetching appointments:", error);
      }
    );
  };

  // Fetch all patient users
  const fetchAllPatients = () => {
    const usersRef = collection(db, "users");
    return onSnapshot(
      usersRef,
      (snapshot) => {
        let patientList = [];
        snapshot.forEach((doc) => {
          const user = doc.data();
          if (user.userType === "Patient" || user.role === "Patient") {
            patientList.push({
              email: user.email || null,
              contactNumber: user.contactNumber || null,
              firstName: user.firstName,
              middleName: user.middleName,
              lastName: user.lastName,
              birthDate: user.birthDate,
              age: user.age,
              address: user.address,
              civilStatus: user.civilStatus,
              occupation: user.occupation,
              uid: user.uid,
              profilePictureUrl: user.profilePictureUrl,
            });
          }
        });
        setPatients(patientList);
        setFilteredPatients(patientList);
      },
      (error) => {
        // Silently handle permission errors during sign-out
        if (error.code === "permission-denied") {
          console.log("Patients listener stopped due to sign-out");
          setPatients([]);
          setFilteredPatients([]);
          return;
        }
        console.error("Error fetching patients:", error);
      }
    );
  };

  // Fetch user details for sidebar profile (search all personnel types)
  useEffect(() => {
    const authUnsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const userRef = doc(db, "users", user.uid);
        const snapshot = await getDoc(userRef);
        if (snapshot.exists()) {
          setUserDetails(snapshot.data());
        }
      }
    });
    return () => {
      authUnsubscribe();
    };
  }, [auth]);

  // Function to handle patient selection
  const handlePatientClick = (patientUid) => {
    // Find patient by uid (more reliable than email)
    const patient = patients.find((patient) => patient.uid === patientUid);
    if (!patient) return;

    setSelectedPatient(patient.uid);
    setSelectedPatientName({
      firstName: patient.firstName,
      middleName: patient.middleName,
      lastName: patient.lastName,
    });
    setSelectedPatientInfo(patient);
    // Filter appointments by unique patient uid only
    const patientAppointments = appointments.filter(
      (appointment) =>
        (appointment.patientId === patient.uid ||
          appointment.uid === patient.uid) &&
        appointment.status === "Completed"
    );
    
    // Debug: Log filtered patient appointments
    console.log('PersonnelPatientRecord - Filtered patient appointments:', patientAppointments);
    patientAppointments.forEach((appointment, index) => {
      if (appointment.date === '2025-10-19') {
        console.log(`PersonnelPatientRecord - Found 2025-10-19 appointment in filtered list ${index}:`, appointment);
        console.log(`PersonnelPatientRecord - dentistRemarks in filtered:`, appointment.dentistRemarks);
      }
    });
    
    setPatientRecords(patientAppointments);
    setActiveTab("personal"); // Reset tab when selecting a new patient
  };

  // Function to handle search input
  const handleSearch = (event) => {
    const term = event.target.value.toLowerCase();
    setSearchTerm(term);
    const filtered = patients.filter((patient) => {
      // Use patient.uid for appointment filtering
      const patientAppointments = appointments.filter(
        (appointment) =>
          (appointment.patientId === patient.uid ||
            appointment.uid === patient.uid) &&
          appointment.status === "Completed"
      );
      return (
        (patient.email && patient.email.toLowerCase().includes(term)) ||
        (patient.contactNumber &&
          patient.contactNumber.toString().toLowerCase().includes(term)) ||
        (patient.firstName && patient.firstName.toLowerCase().includes(term)) ||
        (patient.middleName &&
          patient.middleName.toLowerCase().includes(term)) ||
        (patient.lastName && patient.lastName.toLowerCase().includes(term)) ||
        patientAppointments.some(
          (appointment) =>
            (appointment.date &&
              typeof appointment.date === "string" &&
              appointment.date.toLowerCase().includes(term)) ||
            (appointment.services &&
              Array.isArray(appointment.services) &&
              appointment.services.some(
                (service) =>
                  service &&
                  typeof service === "string" &&
                  service.toLowerCase().includes(term)
              ))
        )
      );
    });
    setFilteredPatients(filtered);
  };

  // Function to handle viewing insurance details
  const handleViewInsuranceDetails = (appointment) => {
    setInsuranceDetails(appointment.insuranceDetails);
    setShowInsuranceForm(true);
    setShowTreatmentHistory(false);
  };

  // Function to close the insurance modal
  const handleInsuranceClose = () => {
    setShowInsuranceForm(false);
    setInsuranceDetails(null);
    setShowTreatmentHistory(true);
  };

  // Function to close the treatment history modal
  const handleTreatmentHistoryClose = () => {
    setShowTreatmentHistory(false);
  };

  // Function to close the dental chart modal
  const handleDentalChartClose = () => {
    setShowDentalChart(false);
  };

  const handleLogout = () => {
    // Manually unsubscribe from all listeners first
    unsubscribeFunctions.forEach((unsubscribe) => {
      if (unsubscribe && typeof unsubscribe === "function") {
        try {
          unsubscribe();
        } catch (error) {
          // Silently handle unsubscribe errors
          console.log("Listener cleanup completed");
        }
      }
    });

    // Clear state before signing out to prevent permission errors
    setAppointments([]);
    setPatients([]);
    setFilteredPatients([]);
    setUserDetails(null);
    setSelectedPatient(null);
    setSelectedPatientInfo(null);
    setSelectedPatientName(null);
    setPatientRecords([]);

    // Add a small delay to allow listeners to clean up properly
    setTimeout(() => {
      signOut(auth)
        .then(() => {
          navigate("/", { replace: true });
        })
        .catch((error) => {
          // Silently handle network errors during sign-out
          if (
            error.code === "auth/network-request-failed" ||
            error.message?.includes("400") ||
            error.message?.includes("Bad Request")
          ) {
            console.log("Sign out completed with network cleanup");
          } else {
            console.error("Error during sign out:", error);
          }
          // Still navigate even if sign out fails
          navigate("/", { replace: true });
        });
    }, 100); // Small delay to allow cleanup
  };

  // Handler to update dentistRemarks and images in patientRecords when saved in modal
  const handleRemarksSaved = ({ id, date, dentistRemarks, images }) => {
    setPatientRecords((prev) =>
      prev.map((appt) =>
        appt.id === id && appt.date === date
          ? { ...appt, dentistRemarks, images }
          : appt
      )
    );
  };

  // Function to handle remove patient button click
  const handleRemovePatient = (patient) => {
    setPatientToRemove(patient);
    setShowRemoveModal(true);
  };

  // Function to confirm patient removal
  const confirmRemovePatient = async () => {
    if (!patientToRemove) return;

    setIsRemovingPatient(true);

    try {
      // Get current user's information for notification message
      const currentUserRef = doc(db, "users", auth.currentUser.uid);
      const currentUserSnap = await getDoc(currentUserRef);
      const currentUserData = currentUserSnap.data();
      
      // Determine title and name for notification
      let personnelTitle = "";
      let personnelName = "";
      
      if (currentUserData) {
        const role = currentUserData.role || currentUserData.userType;
        personnelName = `${currentUserData.firstName || ""} ${currentUserData.lastName || ""}`.trim();
        
        if (role === "DentistOwner" || role === "AssociateDentist") {
          personnelTitle = `Dr. ${personnelName}`;
        } else if (role === "ClinicStaff") {
          // Determine Mr./Mrs. based on gender
          const gender = (currentUserData.gender || "").toLowerCase();
          let prefix = "";
          
          if (gender === "male") {
            prefix = "Mr.";
          } else if (gender === "female") {
            prefix = "Mrs.";
          } else {
            // Use combined format for other genders or if gender is not specified
            prefix = "Mr./Mrs.";
          }
          
          personnelTitle = `${prefix} ${personnelName}`;
        }
      }
      
      // Format patient name
      const patientName = `${patientToRemove.firstName || ""} ${patientToRemove.middleName && patientToRemove.middleName !== "--" ? patientToRemove.middleName + " " : ""}${patientToRemove.lastName || ""}`.trim();
      
      // TODO: ilisi nya ni
      const response = await fetch(
        `http://localhost:3001/api/delete-user/${patientToRemove.uid}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        throw new Error("Failed to delete user from authentication");
      }
      
      await deleteDoc(doc(db, "users", patientToRemove.uid));

      // Delete only pending/confirmed appointments (keep completed appointments)
      const appointmentsRef = collection(db, "appointments");
      const snapshot = await getDocs(appointmentsRef);

      for (const dateDoc of snapshot.docs) {
        const dateData = dateDoc.data();
        const appointmentsToDelete = [];

        // Find pending/confirmed appointments for this patient (exclude completed)
        Object.entries(dateData).forEach(([appointmentId, appointment]) => {
          if (
            (appointment.patientId === patientToRemove.uid ||
              appointment.uid === patientToRemove.uid) &&
            appointment.status !== "Completed"
          ) {
            appointmentsToDelete.push(appointmentId);
          }
        });

        // Delete appointments if any found
        if (appointmentsToDelete.length > 0) {
          const updatedData = { ...dateData };
          appointmentsToDelete.forEach((appointmentId) => {
            delete updatedData[appointmentId];
          });
          await setDoc(doc(db, "appointments", dateDoc.id), updatedData);
        }
      }

      // Fetch all clinic personnel to notify them
      const usersRef = collection(db, "users");
      const personnelRoles = ["DentistOwner", "AssociateDentist", "ClinicStaff"];
      
      // Get all users and filter for clinic personnel
      const usersSnapshot = await getDocs(usersRef);
      const clinicPersonnel = [];
      
      usersSnapshot.forEach((userDoc) => {
        const userData = userDoc.data();
        const userRole = userData.role || userData.userType;
        
        if (personnelRoles.includes(userRole)) {
          clinicPersonnel.push({
            uid: userDoc.id,
            role: userRole,
            ...userData
          });
        }
      });

      // Send notifications to all clinic personnel
      const notificationMessage = `${personnelTitle} has removed the patient ${patientName}.`;
      
      for (const personnel of clinicPersonnel) {
        try {
          await addNotification(personnel.uid, notificationMessage);
        } catch (notificationError) {
          console.error(`Failed to send notification to ${personnel.uid}:`, notificationError);
        }
      }

      // Update local state
      setPatients((prev) => prev.filter((p) => p.uid !== patientToRemove.uid));
      setFilteredPatients((prev) =>
        prev.filter((p) => p.uid !== patientToRemove.uid)
      );

      // Clear selected patient if it was the one being removed
      if (
        selectedPatientInfo &&
        selectedPatientInfo.uid === patientToRemove.uid
      ) {
        setSelectedPatientInfo(null);
        setSelectedPatientName({ firstName: "", middleName: "", lastName: "" });
        setPatientRecords([]);
      }

      // Close modal
      setShowRemoveModal(false);
      setPatientToRemove(null);

      // Show success modal
      setSuccessMessage("Patient removed successfully!");
      setShowSuccessModal(true);
    } catch (error) {
      console.error("Error removing patient:", error);
      setSuccessMessage("Failed to remove patient. Please try again.");
      setShowSuccessModal(true);
    } finally {
      setIsRemovingPatient(false);
    }
  };

  // Function to cancel patient removal
  const cancelRemovePatient = async () => {
    setIsCancelling(true);
    
    // Add a small delay to show loading state
    await new Promise(resolve => setTimeout(resolve, 300));
    
    setShowRemoveModal(false);
    setPatientToRemove(null);
    setIsCancelling(false);
  };

  // Function to close success modal
  const closeSuccessModal = () => {
    setShowSuccessModal(false);
    setSuccessMessage("");
  };

  const boxStylesContent = {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    height: "100vh",
    backgroundColor: "#FDF9F3",
    // width: "100%"
  };

  const title = {};

  const labelStyles = {
    color: "rgba(44, 37, 30, .50)",
    fontWeight: 500,
    padding: "5px 0px",
    fontSize: "14px",
  };

  const detailStyles = {
    color: "2C251E",
    fontWeight: 500,
    fontSize: "14px",
    padding: "5px 0px",
  };

  return (
    <div>
      {/* All Content */}
      <Box sx={boxStylesContent}>
        {/* Sidebar */}
        <Sidebar
          fName={userDetails?.firstName}
          lName={userDetails?.lastName}
          email={userDetails?.email}
        />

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
            {/* Main Content Area: header and content in a column */}
            <div>
              <Header
                count={2}
                page="Patient Records"
                handleSearch={handleSearch}
                value={searchTerm}
              />

              {/* Main Content Container with padding */}
              <div style={{ padding: 20, flex: 1, background: "#FDF9F3" }}>
                {/* Main Content Row (table and patient info) */}
                <div
                  style={{
                    display: "flex",
                    gap: 40,
                    justifyContent: "center",
                    alignItems: "flex-start",
                    padding: "0",
                  }}
                >
                  {/* Table Column: let it grow so table gets more width */}
                  <Box sx={{ display: "flex", flexDirection: "column", alignItems: "stretch", flex: 1, minWidth: 640 }}>
                    <TableContainer
                      component={Paper}
                      sx={{
                        width: "100%", // take full width of the left column
                        boxShadow: "0px 2px 8px .5px #59544A",
                        maxHeight: "650px",
                        minHeight: "650px",
                        margin: "15px 8px 15px 15px",
                        borderRadius: "20px",
                      }}
                    >
                    <Table
                      aria-label="simple table"
                      stickyHeader
                      sx={{
                        padding: "0 20px 20px 20px",
                        // margin: "20px 0"
                      }}
                    >
                      {/* Table Head */}
                      <TableHead>
                        <TableRow
                          sx={
                            {
                              // backgroundColor: "mediumaquamarine"
                              // padding: "20px"
                            }
                          }
                        >
                          <TableCell
                            sx={{
                              // backgroundColor: "mediumaquamarine",
                              borderBottom: "2px solid rgba(89, 84, 74, 1)",
                              color: "rgba(44, 37, 30, .8)",
                              padding: "30px 10px 20px 10px",
                              fontWeight: "600",
                              // margin: "20px"
                            }}
                          >
                            Last Name
                          </TableCell>
                          <TableCell
                            sx={{
                              // backgroundColor: "mediumaquamarine",
                              borderBottom: "2px solid rgba(89, 84, 74, 1)",
                              color: "rgba(44, 37, 30, .8)",
                              padding: "30px 10px 20px 10px",
                              fontWeight: "600",
                            }}
                          >
                            First Name
                          </TableCell>
                          <TableCell
                            sx={{
                              // backgroundColor: "mediumaquamarine",
                              borderBottom: "2px solid rgba(89, 84, 74, 1)",
                              color: "rgba(44, 37, 30, .8)",
                              padding: "30px 10px 20px 10px",
                              fontWeight: "600",
                            }}
                          >
                            Middle Name
                          </TableCell>
                          <TableCell
                            sx={{
                              // backgroundColor: "mediumaquamarine",
                              borderBottom: "2px solid rgba(89, 84, 74, 1)",
                              color: "rgba(44, 37, 30, .8)",
                              padding: "30px 10px 20px 10px",
                              fontWeight: "600",
                            }}
                          >
                            Email Address
                          </TableCell>
                        </TableRow>
                      </TableHead>

                      {/* Body */}
                      <TableBody>
                        {filteredPatients.length === 0 ? (
                          <TableRow>
                            <TableCell
                              sx={{
                                borderBottom: "none",
                                padding: "20px 10px 10px 10px",
                              }}
                            >
                              Not found.
                            </TableCell>
                            <TableCell
                              sx={{
                                borderBottom: "none",
                                padding: "20px 10px 10px 10px",
                              }}
                            >
                              Not found.
                            </TableCell>
                            <TableCell
                              sx={{
                                borderBottom: "none",
                                padding: "20px 10px 10px 10px",
                              }}
                            >
                              Not found.
                            </TableCell>
                            <TableCell
                              sx={{
                                borderBottom: "none",
                                padding: "20px 10px 10px 10px",
                              }}
                            >
                              Not found.
                            </TableCell>
                          </TableRow>
                        ) : (
                          currentPatients.map((patient) => {
                            const isSelected = selectedPatient === patient.uid;
                            return (
                              <React.Fragment key={patient.uid}>
                                {/* Add a spacer row before the first data row */}
                                <TableRow
                                  key={patient.uid}
                                  onClick={() =>
                                    handlePatientClick(patient.uid)
                                  }
                                  sx={{
                                    cursor: "pointer",
                                    backgroundColor: isSelected
                                      ? "#2E2D2D"
                                      : "#FEFEFE",
                                  }}
                                >
                                  <TableCell
                                    sx={{
                                      color: isSelected ? "#FDF9F3" : "#2C251E",
                                      borderBottom:
                                        "1px solid rgba(89, 84, 74, .3)",
                                      borderTopLeftRadius: isSelected
                                        ? "10px"
                                        : "none",
                                      borderBottomLeftRadius: isSelected
                                        ? "10px"
                                        : "none",
                                      padding: isSelected
                                        ? "20px 0px 20px 20px"
                                        : "20px 10px 10px 10px",
                                      // 30px 20px 10px 20px
                                      transition: "padding 0.5s ease",
                                    }}
                                  >
                                    {patient.lastName}
                                  </TableCell>
                                  <TableCell
                                    sx={{
                                      color: isSelected ? "#FDF9F3" : "#2C251E",
                                      borderBottom:
                                        "1px solid rgba(89, 84, 74, .3)",
                                      padding: isSelected
                                        ? "20px 0px 20px 20px"
                                        : "20px 10px 10px 10px",
                                      transition: "padding 0.5s ease",
                                    }}
                                  >
                                    {patient.firstName}
                                  </TableCell>
                                  <TableCell
                                    sx={{
                                      color: isSelected ? "#FDF9F3" : "#2C251E",
                                      borderBottom:
                                        "1px solid rgba(89, 84, 74, .3)",
                                      padding: isSelected
                                        ? "20px 0px 20px 20px"
                                        : "20px 10px 10px 10px",
                                      transition: "padding 0.5s ease",
                                    }}
                                  >
                                    {patient.middleName &&
                                    patient.middleName !== "--"
                                      ? patient.middleName
                                      : "--"}
                                  </TableCell>
                                  <TableCell
                                    sx={{
                                      color: isSelected ? "#FDF9F3" : "#2C251E",
                                      borderBottom:
                                        "1px solid rgba(89, 84, 74, .3)",
                                      borderTopRightRadius: isSelected
                                        ? "10px"
                                        : "none",
                                      borderBottomRightRadius: isSelected
                                        ? "10px"
                                        : "none",
                                      padding: isSelected
                                        ? "20px 0px 20px 20px"
                                        : "20px 10px 10px 10px",
                                      transition: "padding 0.5s ease",
                                    }}
                                  >
                                    {formatContactInfo(patient)}
                                  </TableCell>
                                </TableRow>
                              </React.Fragment>
                            );
                          })
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>

                  {/* Pagination*/}
                   <Box
                     sx={{
                       width: "100%",
                       display: "flex",
                       justifyContent: "center",
                       mt: 1,
                      mb: 2,
                     }}
                   >
                     <Pagination
                       count={totalPatientPages}
                       page={patientsPage}
                       onChange={(e, page) => setPatientsPage(page)}
                       shape="rounded"
                       variant="outlined"
                       color="primary"
                       siblingCount={1}
                       boundaryCount={1}
                     />
                   </Box>
                 </Box>

                  {/* Patient Details Card */}
                  <Box
                    sx={{
                      flex: "0 0 auto",
                      minWidth: 300,
                      maxWidth: 360, // reduced width
                      minHeight: "540px",
                      padding: "26px",
                      borderRadius: "20px",
                      margin: "15px 15px 15px 5px",
                      background: "#FDF9F3",
                      display: "flex",
                      justifyContent: "flex-start",
                      boxShadow: "0px 2px 8px .5px #59544A",
                      alignItems: "flex-start",
                    }}
                  >
                    <div
                      style={{
                        width: 420,
                        background: "#FDF9F3",
                        borderRadius: 22,
                        // boxShadow: "0 2px 16px rgba(0,0,0,0.07)",
                        // padding: 32,
                        marginTop: 0,
                        // borderBottom: "1px solid black"
                        // border: '1px solid #ede7df',
                        // minHeight: 420
                        // maxHeight: "640px",
                        // // minHeight: "640px",
                      }}
                    >
                      {selectedPatient && selectedPatientInfo ? (
                        <>
                          <div
                            style={{
                              fontWeight: 700,
                              // fontSize: 20,
                              // marginBottom: 18,
                              color: "#3d342b",
                              backgroundColor: "#FDF9F3",
                              // transition: '0.5s ease',
                              // borderBottom: "1px solid rgba(89, 84, 74, .2)"
                            }}
                          >
                            {/* Title & Picture */}
                            <Stack
                              direction="row"
                              sx={{
                                justifyContent: "space-between",
                                alignItems: "center",
                                paddingBottom: "20px",
                                fontSize: 20,
                                borderBottom: "2px solid rgba(89, 84, 74, .2)",
                              }}
                            >
                              Patient Information
                              {/* Profile Image */}
                              <Box
                                sx={{
                                  borderRadius: "50%",
                                  border: "3px solid #59544A",
                                  overflow: "hidden",
                                  position: "relative",
                                  height: "100px",
                                  width: "100px",
                                  background: "#59544A",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                }}
                              >
                                {selectedPatientInfo?.profilePictureUrl ? (
                                  <Box>
                                    <img
                                      src={
                                        selectedPatientInfo?.profilePictureUrl
                                          ? selectedPatientInfo.profilePictureUrl
                                          : user
                                      }
                                      alt="Profile"
                                      style={{
                                        width: "100%",
                                        height: "100%",
                                        objectFit: "cover",
                                        borderRadius: "50%",
                                        backgroundColor: "black",
                                      }}
                                    />
                                  </Box>
                                ) : (
                                  <Box
                                    sx={{
                                      backgroundColor: "#2C251E",
                                      // borderRadius: "10px",
                                      // width: "50px",
                                      // height: "50px",
                                      // padding: "30px",
                                      width: "100px",
                                      height: "100px",
                                      alignContent: "center",
                                      alignItems: "center",
                                      textAlign: "center",
                                    }}
                                  >
                                    <Icon src={user} size="large" />
                                  </Box>
                                )}
                              </Box>
                            </Stack>

                            {/* Details */}
                            <Stack
                              direction="column"
                              sx={{
                                borderBottom: "2px solid rgba(89, 84, 74, .2)",
                                padding: "10px 0px",
                              }}
                            >
                              <div
                                style={{
                                  fontWeight: 600,
                                  fontSize: 17,
                                  color: "#3d342b",
                                  padding: "10px 0px",
                                }}
                              >
                                Details
                              </div>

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
                                {/* Name */}
                                <Grid
                                  size={{ xs: 4, sm: 4, md: 4, lg: 4, xl: 4 }}
                                  item
                                >
                                  <div style={labelStyles}>Name</div>
                                </Grid>
                                <Grid
                                  size={{ xs: 8, sm: 8, md: 8, lg: 8, xl: 8 }}
                                  item
                                >
                                  <div style={detailStyles}>
                                    {selectedPatientInfo.firstName
                                      ? selectedPatientInfo.firstName
                                      : "N/A"}{" "}
                                    {selectedPatientInfo.middleName &&
                                    selectedPatientInfo.middleName !== "--"
                                      ? selectedPatientInfo.middleName + " "
                                      : selectedPatientInfo.middleName ===
                                          "--" ||
                                        !selectedPatientInfo.middleName
                                      ? ""
                                      : selectedPatientInfo.middleName + " "}
                                    {selectedPatientInfo.lastName
                                      ? selectedPatientInfo.lastName
                                      : "N/A"}
                                  </div>
                                </Grid>

                                {/* Birthdate */}
                                <Grid
                                  size={{ xs: 4, sm: 4, md: 4, lg: 4, xl: 4 }}
                                  item
                                >
                                  <div style={labelStyles}>Birthdate</div>
                                </Grid>
                                <Grid
                                  size={{ xs: 8, sm: 8, md: 8, lg: 8, xl: 8 }}
                                  item
                                >
                                  <div style={detailStyles}>
                                    {selectedPatientInfo &&
                                    (selectedPatientInfo.birthDate ||
                                      selectedPatientInfo.birthday ||
                                      selectedPatientInfo.birthdate)
                                      ? formatDateMMDDYYYY(
                                          selectedPatientInfo.birthDate ||
                                            selectedPatientInfo.birthday ||
                                            selectedPatientInfo.birthdate
                                        )
                                      : "N/A"}
                                  </div>
                                </Grid>

                                {/* Age */}
                                <Grid
                                  size={{ xs: 4, sm: 4, md: 4, lg: 4, xl: 4 }}
                                  item
                                >
                                  <div style={labelStyles}>Age</div>
                                </Grid>
                                <Grid
                                  size={{ xs: 8, sm: 8, md: 8, lg: 8, xl: 8 }}
                                  item
                                >
                                  <div style={detailStyles}>
                                    {selectedPatientInfo.age
                                      ? selectedPatientInfo.age
                                      : "N/A"}
                                  </div>
                                </Grid>

                                {/* Address */}
                                <Grid
                                  size={{ xs: 4, sm: 4, md: 4, lg: 4, xl: 4 }}
                                  item
                                >
                                  <div style={labelStyles}>Address</div>
                                </Grid>
                                <Grid
                                  size={{ xs: 8, sm: 8, md: 8, lg: 8, xl: 8 }}
                                  item
                                >
                                  <div style={detailStyles}>
                                    {selectedPatientInfo.address
                                      ? selectedPatientInfo.address
                                      : "N/A"}
                                  </div>
                                </Grid>

                                {/* Email */}
                                <Grid
                                  size={{ xs: 4, sm: 4, md: 4, lg: 4, xl: 4 }}
                                  item
                                >
                                  <div style={labelStyles}>Email</div>
                                </Grid>
                                <Grid
                                  size={{ xs: 8, sm: 8, md: 8, lg: 8, xl: 8 }}
                                  item
                                >
                                  <div style={detailStyles}>
                                    {selectedPatientInfo.email
                                      ? selectedPatientInfo.email
                                      : "N/A"}
                                  </div>
                                </Grid>

                                {/* Civil Status */}
                                <Grid
                                  size={{ xs: 4, sm: 4, md: 4, lg: 4, xl: 4 }}
                                  item
                                >
                                  <div style={labelStyles}>Civil Status</div>
                                </Grid>
                                <Grid
                                  size={{ xs: 8, sm: 8, md: 8, lg: 8, xl: 8 }}
                                  item
                                >
                                  <div style={detailStyles}>
                                    {selectedPatientInfo.civilStatus
                                      ? selectedPatientInfo.civilStatus
                                      : "N/A"}
                                  </div>
                                </Grid>

                                {/* Occupation */}
                                <Grid
                                  size={{ xs: 4, sm: 4, md: 4, lg: 4, xl: 4 }}
                                  item
                                >
                                  <div style={labelStyles}>Occupation</div>
                                </Grid>
                                <Grid
                                  size={{ xs: 8, sm: 8, md: 8, lg: 8, xl: 8 }}
                                  item
                                >
                                  <div style={detailStyles}>
                                    {selectedPatientInfo.occupation
                                      ? selectedPatientInfo.occupation
                                      : "N/A"}
                                  </div>
                                </Grid>

                                {/* Mobile Number */}
                                <Grid
                                  size={{ xs: 4, sm: 4, md: 4, lg: 4, xl: 4 }}
                                  item
                                >
                                  <div style={labelStyles}>Mobile Number</div>
                                </Grid>
                                <Grid
                                  size={{ xs: 8, sm: 8, md: 8, lg: 8, xl: 8 }}
                                  item
                                >
                                  <div style={detailStyles}>
                                    {selectedPatientInfo.contactNumber
                                      ? selectedPatientInfo.contactNumber.toString()
                                          .length === 11 &&
                                        selectedPatientInfo.contactNumber
                                          .toString()
                                          .startsWith("09")
                                        ? `${selectedPatientInfo.contactNumber
                                            .toString()
                                            .slice(
                                              0,
                                              4
                                            )}-${selectedPatientInfo.contactNumber
                                            .toString()
                                            .slice(
                                              4,
                                              7
                                            )}-${selectedPatientInfo.contactNumber
                                            .toString()
                                            .slice(7)}`
                                        : selectedPatientInfo.contactNumber.toString()
                                      : "N/A"}
                                  </div>
                                </Grid>
                              </Grid>
                            </Stack>

                            {/* Action Buttons */}
                            <Stack
                              direction="column"
                              spacing={1}
                              sx={{
                                // borderBottom: "2px solid rgba(89, 84, 74, .2)",
                                padding: "10px 0px",
                              }}
                            >
                              <Stack
                                direction="row"
                                sx={{
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                }}
                              >
                                <div
                                  style={{
                                    fontWeight: 600,
                                    fontSize: 17,
                                    color: "#3d342b",
                                  }}
                                >
                                  Treatment History
                                </div>

                                <button
                                  onClick={() => setShowTreatmentHistory(true)}
                                  style={{
                                    background: "#1976d2",
                                    color: "#fff",
                                    border: "none",
                                    borderRadius: 6,
                                    padding: "10px 15px",
                                    fontWeight: 600,
                                    fontSize: 15,
                                    cursor: "pointer",
                                  }}
                                >
                                  View
                                </button>
                              </Stack>

                              <Stack
                                direction="row"
                                sx={{
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                }}
                              >
                                <div
                                  style={{
                                    fontWeight: 600,
                                    fontSize: 17,
                                    color: "#3d342b",
                                  }}
                                >
                                  Medical History
                                </div>
                                <button
                                  onClick={() => setActiveTab("medical")}
                                  style={{
                                    background: "#1976d2",
                                    color: "#fff",
                                    border: "none",
                                    borderRadius: 6,
                                    padding: "10px 15px",
                                    fontWeight: 600,
                                    fontSize: 15,
                                    cursor: "pointer",
                                  }}
                                >
                                  View
                                </button>
                              </Stack>

                              <Stack
                                direction="row"
                                sx={{
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                }}
                              >
                                <div
                                  style={{
                                    fontWeight: 600,
                                    fontSize: 17,
                                    color: "#3d342b",
                                  }}
                                >
                                  Dental Chart
                                </div>
                                <button
                                  onClick={() => setShowDentalChart(true)}
                                  style={{
                                    background: "#1976d2",
                                    color: "#fff",
                                    border: "none",
                                    borderRadius: 6,
                                    padding: "10px 15px",
                                    fontWeight: 600,
                                    fontSize: 15,
                                    cursor: "pointer",
                                  }}
                                >
                                  View
                                </button>
                              </Stack>

                              <Box
                                sx={{
                                  display: "flex",
                                  justifyContent: "end",
                                }}
                              >
                                <Typography
                                  onClick={() =>
                                    handleRemovePatient(selectedPatientInfo)
                                  }
                                  gutterBottom
                                  variant="h3"
                                  component="div"
                                  sx={{
                                    cursor: "pointer",
                                    fontWeight: "300",
                                    fontSize: "14px",
                                    paddingTop: "10px",
                                    margin: "4px 0px 0px 0px",
                                    color: "#9F4223",
                                    ":hover": {
                                      textDecoration: "underline",
                                    },
                                  }}
                                >
                                  Remove Patient
                                </Typography>
                              </Box>
                            </Stack>
                          </div>

                          {/* Medical History Modal */}
                          <Modal
                            isOpen={activeTab === "medical"}
                            onRequestClose={() => setActiveTab("personal")}
                            style={{
                              overlay: {
                                zIndex: 1001,
                                backgroundColor: "rgba(0,0,0,0.7)",
                              },
                              content: {
                                width: "60%",
                                margin: "0 auto",
                                position: "relative",
                                padding: "16px",
                                maxHeight: "calc(100vh - 100px)",
                                overflow: "hidden",
                                top: "20px",
                                borderRadius: "16px",
                                backgroundColor: "#f8f5ef",
                              },
                            }}
                          >
                            {/* Close button - top right, circular */}
                            <button
                              onClick={() => setActiveTab("personal")}
                              style={{
                                position: "absolute",
                                top: 16,
                                right: 16,
                                width: 32,
                                height: 32,
                                borderRadius: "50%",
                                border: "1px solid #ccc",
                                background: "white",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "18px",
                                fontWeight: "bold",
                                color: "#666",
                              }}
                            >
                              ×
                            </button>

                            {/* Centered title */}
                            <h3
                              style={{
                                textAlign: "center",
                                marginBottom: "0px",
                                marginTop: "10px",
                                fontSize: "24px",
                                fontWeight: "600",
                                color: "#3d342b",
                              }}
                            >
                              Medical History for{" "}
                              {selectedPatientName.firstName}{" "}
                              {selectedPatientName.middleName}{" "}
                              {selectedPatientName.lastName}
                            </h3>

                            <div
                              style={{
                                height: "calc(100vh - 140px)",
                                overflow: "auto",
                                paddingRight: "8px",
                              }}
                            >
                              <MedicalHistory
                                patientId={selectedPatientInfo?.uid}
                              />
                            </div>
                          </Modal>
                          {/* Treatment History Modal */}
                          <Modal
                            isOpen={showTreatmentHistory}
                            onRequestClose={handleTreatmentHistoryClose}
                            style={{
                              overlay: {
                                zIndex: 9999,
                                backgroundColor: "rgba(0, 0, 0, 0.5)",
                              },
                              content: {
                                top: "50%",
                                left: "50%",
                                right: "auto",
                                bottom: "auto",
                                marginRight: "-50%",
                                transform: "translate(-50%, -50%)",
                                padding: "32px",
                                borderRadius: "10px",
                                width: "80%",
                                maxWidth: "80%",
                                maxHeight: "80vh",
                                overflowY: "auto",
                              },
                            }}
                          >
                            <PersonnelTreatmentHistoryModal
                              appointments={patientRecords}
                              onClose={handleTreatmentHistoryClose}
                              handleViewInsuranceDetails={
                                handleViewInsuranceDetails
                              }
                              patientName={`${selectedPatientName.firstName} ${selectedPatientName.middleName} ${selectedPatientName.lastName}`}
                              patientUid={selectedPatientInfo?.uid}
                              onRemarksSaved={handleRemarksSaved}
                            />
                          </Modal>
                          {/* Dental Chart Modal */}
                          <Modal
                            isOpen={showDentalChart}
                            onRequestClose={handleDentalChartClose}
                            style={{
                              overlay: {
                                zIndex: 1001,
                                backgroundColor: "rgba(0,0,0,0.7)",
                              },
                              content: {
                                width: "80%", // Increased width for larger chart
                                maxWidth: 1100, // Increased maxWidth for more space
                                margin: "auto",
                                borderRadius: "22px",
                                background: "#f8f5ef",
                                border: "1px solid #ede7df",
                                boxShadow: "0 4px 24px rgba(0,0,0,0.08)",
                                padding: "32px 32px 24px 32px",
                                position: "relative",
                                minHeight: 600, // Increased minHeight for more vertical space
                                maxHeight: "calc(100vh - 40px)",
                                overflow: "auto",
                                top: "20px",
                              },
                            }}
                          >
                            {/* Close button */}
                            <button
                              onClick={handleDentalChartClose}
                              style={{
                                position: "absolute",
                                top: 18,
                                right: 18,
                                width: 36,
                                height: 36,
                                borderRadius: "50%",
                                border: "1px solid #ccc",
                                background: "#fff",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "20px",
                                fontWeight: "bold",
                                color: "#666",
                                boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
                              }}
                              aria-label="Close"
                            >
                              ×
                            </button>
                            <h3
                              style={{
                                textAlign: "center",
                                marginBottom: "18px",
                                marginTop: "10px",
                                fontSize: "26px",
                                fontWeight: 700,
                                color: "#3d342b",
                                letterSpacing: 0.5,
                              }}
                            >
                              Dental Chart for {selectedPatientName.firstName}{" "}
                              {selectedPatientName.middleName}{" "}
                              {selectedPatientName.lastName}
                            </h3>
                            <div
                              style={{
                                background: "#fff",
                                borderRadius: "18px",
                                boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
                                padding: "24px",
                                margin: "0 auto",
                                maxWidth: 900, // Increased for chart width
                                minHeight: 500,
                              }}
                            >
                              <DentalChart uid={selectedPatientInfo?.uid} />
                            </div>
                          </Modal>
                        </>
                      ) : (
                        <div
                          style={{
                            color: "#2C251E",
                            fontSize: 18,
                            margin: "30px",
                            fontWeight: "600",
                          }}
                        >
                          Select a patient.
                        </div>
                      )}
                    </div>
                  </Box>
                </div>
              </div>
            </div>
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

      {/* Render ViewInsurance modal at the top level, not nested */}
      <ViewInsurance
        isOpen={showInsuranceForm}
        onClose={handleInsuranceClose}
        insuranceDetails={insuranceDetails}
      />

      {/* Remove Patient Confirmation Dialog */}
      <Dialog
        open={showRemoveModal}
        disableEscapeKeyDown={true}
        disableBackdropClick={true}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 3,
            backgroundColor: "#FDF9F3",
          }
        }}
        BackdropProps={{
          sx: {
            backgroundColor: "rgba(0, 0, 0, 0.6)",
          }
        }}
      >
        <DialogTitle
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px 24px 16px 24px",
            borderBottom: "1px solid #e0d6c3",
            position: "relative",
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <PersonRemove sx={{ color: "#d32f2f", fontSize: 28 }} />
            <Typography
              variant="h5"
              sx={{
                color: "#d32f2f",
                fontWeight: 600,
                fontSize: "24px",
              }}
            >
              Remove Patient
            </Typography>
          </Box>
          <IconButton
            onClick={cancelRemovePatient}
            disabled={isCancelling || isRemovingPatient}
            sx={{
              position: "absolute",
              right: "16px",
              color: isCancelling ? "#999" : "#666",
              "&:hover": {
                backgroundColor: isCancelling ? "transparent" : "rgba(0, 0, 0, 0.04)",
              },
              "&:disabled": {
                color: "#999",
              },
            }}
          >
            {isCancelling ? (
              <CircularProgress size={20} sx={{ color: "#999" }} />
            ) : (
              <Close />
            )}
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ padding: "24px" }}>
          {/* Warning Alert */}
          <Alert
            severity="warning"
            icon={<Warning />}
            sx={{
              marginBottom: 2,
              borderRadius: 2,
              paddingBottom: "0 !important",
              "& .MuiAlert-message": {
                fontSize: "15px",
                fontWeight: 500,
              },
            }}
          >
            <strong>Warning:</strong> This action will permanently delete the
            patient and all their pending/confirmed appointments. Completed appointments will be preserved. This cannot be undone.
          </Alert>

          {/* Patient Details */}
          {patientToRemove && (
            <Paper
              elevation={0}
              sx={{
                padding: 3,
                backgroundColor: "#fff",
                border: "1px solid #e0d6c3",
                borderRadius: 2,
                marginBottom: 2,
              }}
            >
              <Typography
                variant="h6"
                sx={{
                  marginBottom: 2,
                  color: "#2C251E",
                  fontWeight: 600,
                  textAlign: "center",
                }}
              >
                Patient Details
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <Stack spacing={1}>
                    <Typography variant="body2" sx={{ color: "#8B7355", fontWeight: 500 }}>
                      Name
                    </Typography>
                    <Typography variant="body1" sx={{ color: "#2C251E", fontWeight: 500 }}>
                      {patientToRemove.firstName || "N/A"}{" "}
                      {patientToRemove.middleName && patientToRemove.middleName !== "--"
                        ? patientToRemove.middleName + " "
                        : ""}
                      {patientToRemove.lastName || "N/A"}
                    </Typography>
                  </Stack>
                </Grid>
                
                <Grid item xs={12} sm={6}>
                  <Stack spacing={1}>
                    <Typography variant="body2" sx={{ color: "#8B7355", fontWeight: 500 }}>
                      Birthdate
                    </Typography>
                    <Typography variant="body1" sx={{ color: "#2C251E" }}>
                      {patientToRemove.birthDate || "N/A"}
                    </Typography>
                  </Stack>
                </Grid>
                
                <Grid item xs={12} sm={6}>
                  <Stack spacing={1}>
                    <Typography variant="body2" sx={{ color: "#8B7355", fontWeight: 500 }}>
                      Age
                    </Typography>
                    <Typography variant="body1" sx={{ color: "#2C251E" }}>
                      {patientToRemove.age || "N/A"}
                    </Typography>
                  </Stack>
                </Grid>
                
                <Grid item xs={12} sm={6}>
                  <Stack spacing={1}>
                    <Typography variant="body2" sx={{ color: "#8B7355", fontWeight: 500 }}>
                      Contact Number
                    </Typography>
                    <Typography variant="body1" sx={{ color: "#2C251E" }}>
                      {patientToRemove.contactNumber
                        ? patientToRemove.contactNumber.toString().length === 11 &&
                          patientToRemove.contactNumber.toString().startsWith("09")
                          ? `${patientToRemove.contactNumber
                              .toString()
                              .slice(0, 4)}-${patientToRemove.contactNumber
                              .toString()
                              .slice(4, 7)}-${patientToRemove.contactNumber
                              .toString()
                              .slice(7)}`
                          : patientToRemove.contactNumber
                        : "N/A"}
                    </Typography>
                  </Stack>
                </Grid>
                
                <Grid item xs={12}>
                  <Stack spacing={1}>
                    <Typography variant="body2" sx={{ color: "#8B7355", fontWeight: 500 }}>
                      Email
                    </Typography>
                    <Typography variant="body1" sx={{ color: "#2C251E" }}>
                      {patientToRemove.email || "N/A"}
                    </Typography>
                  </Stack>
                </Grid>
                
                <Grid item xs={12}>
                  <Stack spacing={1}>
                    <Typography variant="body2" sx={{ color: "#8B7355", fontWeight: 500 }}>
                      Address
                    </Typography>
                    <Typography variant="body1" sx={{ color: "#2C251E" }}>
                      {patientToRemove.address || "N/A"}
                    </Typography>
                  </Stack>
                </Grid>
                
                <Grid item xs={12} sm={6}>
                  <Stack spacing={1}>
                    <Typography variant="body2" sx={{ color: "#8B7355", fontWeight: 500 }}>
                      Civil Status
                    </Typography>
                    <Typography variant="body1" sx={{ color: "#2C251E" }}>
                      {patientToRemove.civilStatus || "N/A"}
                    </Typography>
                  </Stack>
                </Grid>
                
                <Grid item xs={12} sm={6}>
                  <Stack spacing={1}>
                    <Typography variant="body2" sx={{ color: "#8B7355", fontWeight: 500 }}>
                      Occupation
                    </Typography>
                    <Typography variant="body1" sx={{ color: "#2C251E" }}>
                      {patientToRemove.occupation || "N/A"}
                    </Typography>
                  </Stack>
                </Grid>
              </Grid>
            </Paper>
          )}
        </DialogContent>

        <DialogActions
          sx={{
            padding: "16px 24px 24px 24px",
            justifyContent: "center",
            gap: 2,
          }}
        >
          <Button
            onClick={cancelRemovePatient}
            disabled={isCancelling || isRemovingPatient}
            variant="outlined"
            sx={{
              color: isCancelling ? "#999" : "#6c757d",
              borderColor: isCancelling ? "#ccc" : "#6c757d",
              padding: "12px 24px",
              borderRadius: 2,
              fontSize: "16px",
              fontWeight: 600,
              minWidth: "120px",
              textTransform: "none",
              "&:hover": {
                backgroundColor: isCancelling ? "transparent" : "#6c757d",
                color: isCancelling ? "#999" : "#fff",
                borderColor: isCancelling ? "#ccc" : "#6c757d",
              },
              "&:disabled": {
                borderColor: "#ccc",
                color: "#999",
              },
            }}
          >
            {isCancelling ? (
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <CircularProgress size={16} sx={{ color: "#999" }} />
                <span>Cancelling...</span>
              </Box>
            ) : (
              "Cancel"
            )}
          </Button>
          <Button
            onClick={confirmRemovePatient}
            disabled={isRemovingPatient || isCancelling}
            variant="contained"
            sx={{
              backgroundColor: isRemovingPatient ? "#ccc" : "#d32f2f",
              color: "#fff",
              padding: "12px 24px",
              borderRadius: 2,
              fontSize: "16px",
              fontWeight: 600,
              minWidth: "120px",
              textTransform: "none",
              "&:hover": {
                backgroundColor: isRemovingPatient ? "#ccc" : "#b71c1c",
              },
              "&:disabled": {
                backgroundColor: "#ccc",
                color: "#999",
              },
            }}
          >
            {isRemovingPatient ? (
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <CircularProgress size={16} sx={{ color: "#fff" }} />
                <span>Removing...</span>
              </Box>
            ) : (
              "Remove Patient"
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Success Dialog */}
      <Dialog
        open={showSuccessModal}
        disableEscapeKeyDown={true}
        disableBackdropClick={true}
        maxWidth="xs"
        PaperProps={{
          sx: {
            borderRadius: 2,
            backgroundColor: "#FDF9F3",
            minWidth: "320px",
          }
        }}
        BackdropProps={{
          sx: {
            backgroundColor: "rgba(0, 0, 0, 0.6)",
          }
        }}
      >
        <DialogContent sx={{ padding: "20px", textAlign: "center" }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", mb: 2 }}>
            <Box
              sx={{
                width: "32px",
                height: "32px",
                borderRadius: "50%",
                backgroundColor: successMessage.includes("successfully") ? "#4CAF50" : "#f44336",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "16px",
                color: "white",
                mr: 1,
              }}
            >
              {successMessage.includes("successfully") ? "✓" : "✗"}
            </Box>
            <Typography
              variant="h6"
              sx={{
                color: successMessage.includes("successfully") ? "#4CAF50" : "#f44336",
                fontWeight: 600,
                fontSize: "18px",
              }}
            >
              {successMessage.includes("successfully") ? "Success!" : "Error!"}
            </Typography>
          </Box>

          <Typography
            variant="body2"
            sx={{
              fontSize: "14px",
              color: "#333",
              lineHeight: 1.4,
              marginBottom: "16px",
            }}
          >
            {successMessage}
          </Typography>

          <Button
            onClick={closeSuccessModal}
            variant="contained"
            size="small"
            sx={{
              backgroundColor: successMessage.includes("successfully") ? "#4CAF50" : "#f44336",
              color: "#fff",
              padding: "8px 20px",
              borderRadius: 1.5,
              fontSize: "14px",
              fontWeight: 500,
              minWidth: "80px",
              textTransform: "none",
              "&:hover": {
                backgroundColor: successMessage.includes("successfully") ? "#45a049" : "#d32f2f",
              },
            }}
          >
            OK
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PersonnelPatientRecord;
