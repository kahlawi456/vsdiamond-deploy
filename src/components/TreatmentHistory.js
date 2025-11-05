import React, { useState, useEffect } from "react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "../backend/firebaseConfig";

function formatDateMMDDYYYY(dateStr) {
  if (!dateStr) return "";
  const [year, month, day] = dateStr.split("-");
  return `${month}-${day}-${year}`;
}

const TreatmentHistory = ({ appointments, handleViewInsuranceDetails }) => {
  // Function to remove parentheses from dentist names
  const formatDentistName = (dentistName) => {
    if (!dentistName) return "N/A";
    // Remove (Owner) and (Associate) from dentist names
    return dentistName.replace(/\s*\(Owner\)|\s*\(Associate\)/g, '');
  };

  // State for dentist profile pictures
  const [dentistProfiles, setDentistProfiles] = useState({});

  // Load dentist profile pictures when appointments change
  useEffect(() => {
    if (appointments.length > 0) {
      loadDentistProfilePictures();
    }
  }, [appointments]);

  // Load dentist profile pictures from Firebase
  const loadDentistProfilePictures = async () => {
    try {
      const profiles = {};
      
      for (const appointment of appointments) {
        if (appointment.dentist && !profiles[appointment.dentist]) {
          try {
            // Search for dentist user in users collection
            const usersRef = collection(db, "users");
            const q = query(usersRef, where("firstName", "==", appointment.dentist.split(" ")[0]));
            const querySnapshot = await getDocs(q);
            
            let dentistData = null;
            querySnapshot.forEach((doc) => {
              const userData = doc.data();
              // Check if this user is a dentist and matches the name
              if ((userData.userType === "DentistOwner" || userData.userType === "AssociateDentist" || userData.role === "DentistOwner" || userData.role === "AssociateDentist") &&
                  userData.firstName + " " + userData.lastName === appointment.dentist) {
                dentistData = userData;
              }
            });
            
            if (dentistData && dentistData.profilePictureUrl) {
              profiles[appointment.dentist] = dentistData.profilePictureUrl;
            }
          } catch (error) {
            console.error(`Error loading profile for dentist ${appointment.dentist}:`, error);
          }
        }
      }
      
      setDentistProfiles(profiles);
    } catch (error) {
      console.error("Error loading dentist profile pictures:", error);
    }
  };

  // Function to format time in 12-hour format
  const formatTime = (minutes) => {
    const hour = Math.floor(minutes / 60);
    const minute = minutes % 60;
    const ampm = hour >= 12 ? "PM" : "AM";
    const formattedHour = hour % 12 || 12;
    const formattedMinute = minute < 10 ? `0${minute}` : minute;
    return `${formattedHour}:${formattedMinute} ${ampm}`;
  };
  
  // Function to parse time string (HH:MM or HH:MM AM/PM) to total minutes
  const parseTimeToMinutes = (time) => {
    if (!time || typeof time !== "string" || !time.includes(":")) return null;
    
    // Handle 12-hour format (e.g., "9:00 AM", "1:30 PM")
    if (time.includes('AM') || time.includes('PM')) {
      const timePart = time.replace(/\s*(AM|PM)/i, '');
      const [hourStr, minuteStr] = timePart.split(":");
      let hour = parseInt(hourStr, 10);
      const minute = parseInt(minuteStr, 10);
      
      if (isNaN(hour) || isNaN(minute)) return null;
      
      // Convert to 24-hour format
      if (time.toUpperCase().includes('PM') && hour !== 12) {
        hour += 12;
      } else if (time.toUpperCase().includes('AM') && hour === 12) {
        hour = 0;
      }
      
      return hour * 60 + minute;
    }
    
    // Handle 24-hour format (e.g., "13:00", "09:30")
    const [hourStr, minuteStr] = time.split(":");
    const hour = parseInt(hourStr, 10);
    const minute = parseInt(minuteStr, 10);
    if (isNaN(hour) || isNaN(minute)) return null;
    return hour * 60 + minute;
  };

  return (
    <div>
      <h2>Treatment History</h2>
      {appointments.length === 0 ? (
        <p>No completed appointments.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {appointments.map((appointment) => {
            // Use startTime if available, otherwise fallback to time
            const startTime = appointment.startTime || appointment.time;
            const endTime = appointment.endTime;
            
            const startMinutes = parseTimeToMinutes(startTime);
            const duration = appointment.duration || 0;
            
            // Calculate end time: prefer endTime if available, otherwise calculate from duration
            let endMinutes = null;
            if (endTime) {
              endMinutes = parseTimeToMinutes(endTime);
            } else if (startMinutes !== null && duration > 0) {
              endMinutes = startMinutes + duration;
            }

            return (
              <div
                key={appointment.id}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  padding: "15px",
                  border: "1px solid #ddd",
                  borderRadius: "8px",
                  background: "#f9f9f9",
                  marginBottom: "15px"
                }}
              >
                {/* Dentist Profile Picture */}
                {appointment.dentist && (
                  <div style={{ 
                    display: 'flex', 
                    flexDirection: 'column',
                    alignItems: 'center',
                    marginBottom: '15px',
                    padding: '10px',
                    background: '#fff',
                    borderRadius: '8px',
                    border: '1px solid #e0e0e0'
                  }}>
                    <div style={{
                      position: 'relative',
                      width: '60px',
                      height: '60px',
                      borderRadius: '50%',
                      overflow: 'hidden',
                      border: '2px solid #ddd',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                      background: '#f8f9fa'
                    }}>
                      <img
                        src={dentistProfiles[appointment.dentist] || "https://via.placeholder.com/60x60?text=Dentist"}
                        alt={`Dr. ${formatDentistName(appointment.dentist)}`}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          borderRadius: '50%'
                        }}
                        onError={(e) => {
                          e.target.src = "https://via.placeholder.com/60x60?text=Dentist";
                        }}
                      />
                    </div>
                    
                    {/* Dentist Name */}
                    <div style={{
                      marginTop: '8px',
                      fontSize: '14px',
                      color: '#333',
                      fontWeight: '600',
                      textAlign: 'center'
                    }}>
                      Dr. {formatDentistName(appointment.dentist)}
                    </div>
                  </div>
                )}

                {/* Details Section - Reordered */}
                <div style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  marginBottom: "15px"
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ fontWeight: "bold", color: "#333", minWidth: "80px" }}>Dentist:</span>
                    <span>{formatDentistName(appointment.dentist)}</span>
                  </div>
                  
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ fontWeight: "bold", color: "#333", minWidth: "80px" }}>Services:</span>
                    <span>{appointment.services.map(service => 
                      typeof service === 'object' && service.name ? service.name : service
                    ).join(", ")}</span>
                  </div>
                  
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
  <span style={{ fontWeight: "bold", color: "#333", minWidth: "80px" }}>Date:</span>
  <span>{formatDateMMDDYYYY(appointment.date)}</span>
</div>
                  
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ fontWeight: "bold", color: "#333", minWidth: "80px" }}>Time:</span>
                    <span>
                      {startMinutes !== null ? formatTime(startMinutes) : "N/A"} -{" "}
                      {endMinutes !== null ? formatTime(endMinutes) : "N/A"}
                    </span>
                  </div>
                  
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ fontWeight: "bold", color: "#333", minWidth: "80px" }}>Bill:</span>
                    <span>{appointment.bill}</span>
                  </div>
                </div>

                {/* Insurance Button */}
                {appointment.insuranceDetails && typeof appointment.insuranceDetails === 'object' && Object.values(appointment.insuranceDetails).some(val => val && val !== "") ? (
                  <div style={{ marginBottom: "15px" }}>
                    <button
                      onClick={() => handleViewInsuranceDetails(appointment)}
                      style={{
                        background: "#007bff",
                        color: "white",
                        border: "none",
                        padding: "8px 16px",
                        cursor: "pointer",
                        fontSize: "13px",
                        borderRadius: "4px",
                        fontWeight: "500"
                      }}
                    >
                      View Insurance Details
                    </button>
                  </div>
                ) : (
                  <div style={{ marginBottom: "15px" }}>
                    <button
                      disabled
                      style={{
                        background: "#ccc",
                        color: "#666",
                        border: "none",
                        padding: "8px 16px",
                        fontSize: "13px",
                        cursor: "not-allowed",
                        borderRadius: "4px"
                      }}
                      title="No insurance linked for this appointment"
                    >
                      No Insurance Linked
                    </button>
                  </div>
                )}

                {/* Dentist Remarks */}
                {appointment.dentistRemarks && appointment.dentistRemarks.trim() !== "" && (
                  <div style={{ 
                    padding: "12px", 
                    background: "#f8f9fa", 
                    borderRadius: "6px",
                    border: "1px solid #e9ecef"
                  }}>
                    <p style={{ margin: "0", lineHeight: "1.4", color: "#495057" }}>
                      <strong>Dentist Remarks:</strong> {appointment.dentistRemarks}
                    </p>
                  </div>
                )}
                
                {/* Show "No remarks" if dentistRemarks is empty or undefined */}
                {(!appointment.dentistRemarks || appointment.dentistRemarks.trim() === "") && (
                  <div style={{ 
                    padding: "12px", 
                    background: "#f8f9fa", 
                    borderRadius: "6px",
                    border: "1px solid #e9ecef"
                  }}>
                    <p style={{ margin: "0", lineHeight: "1.4", color: "#6c757d", fontStyle: "italic" }}>
                      <strong>Dentist Remarks:</strong> None
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TreatmentHistory;
