import React, { useState } from "react";
import { doc, setDoc, updateDoc, arrayUnion, addDoc, collection } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, listAll, deleteObject } from "firebase/storage";
import { db, storage } from "../backend/firebaseConfig";
import CustomAlert from "../components/UI/molecules/alert/CustomAlert";

// MUI + helper components to match PatientRecord design
import { Box, Accordion, AccordionSummary, AccordionDetails, Stack, Pagination, Typography } from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import Text from "./UI/atoms/text/Text";
import Icon from "./UI/atoms/icon/Icon";
function formatDateMMDDYYYY(dateStr) {
  if (!dateStr) return "";
  const [year, month, day] = dateStr.split("-");
  return `${month}-${day}-${year}`;
}

const parseTimeToMinutes = (time) => {
  if (time === null || time === undefined) return null;
  if (typeof time === "number") return Math.floor(time);
  if (typeof time !== "string") return null;

  let str = time.trim().toLowerCase();
  if (str.length === 0) return null;

  // capture am/pm if present
  const ampmMatch = str.match(/\b(am|pm)\b/);
  let isPM = false;
  let hasAMPM = false;
  if (ampmMatch) {
    hasAMPM = true;
    isPM = ampmMatch[1] === "pm";
    str = str.replace(/\s*(am|pm)\b/, "");
  }

  // remove dots, extra whitespace
  str = str.replace(/\./g, "").trim();

  let hour = null;
  let minute = 0;

  if (str.includes(":")) {
    const [h, m] = str.split(":");
   hour = parseInt(h, 10);
    minute = parseInt(m, 10);
  } else if (/^\d{3,4}$/.test(str)) {
    // e.g. "930" or "0930" => 9:30 or 09:30
    const padded = str.padStart(4, "0");
    hour = parseInt(padded.slice(0, 2), 10);
    minute = parseInt(padded.slice(2), 10);
  } else {
    const n = parseInt(str, 10);
    if (!isNaN(n) && n >= 0 && n <= 23) {
      hour = n;
      minute = 0;
    } else {
      return null;
    }
  }

  if (isNaN(hour) || isNaN(minute)) return null;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;

  // adjust for am/pm if provided
  if (hasAMPM) {
    if (isPM && hour < 12) hour += 12;
    if (!isPM && hour === 12) hour = 0;
  }

  return hour * 60 + minute;
};


const formatTime = (minutes) => {
  if (minutes === null || minutes === undefined) return "";
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  const ampm = hour >= 12 ? "PM" : "AM";
  const formattedHour = hour % 12 || 12;
  const formattedMinute = minute < 10 ? `0${minute}` : minute;
  return `${formattedHour}:${formattedMinute} ${ampm}`;
};

// Format number with commas
const formatNumberWithCommas = (number) => {
  return number.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
};

const PersonnelTreatmentHistoryModal = ({ appointments, onClose, handleViewInsuranceDetails, patientName, patientUid, onRemarksSaved, userDetails }) => {
  // Function to remove parentheses from dentist names
  const formatDentistName = (dentistName) => {
    if (!dentistName) return "N/A";
    // Remove (Owner) and (Associate) from dentist names
    return dentistName.replace(/\s*\(Owner\)|\s*\(Associate\)/g, '');
  };

  const [treatmentSearchTerm, setTreatmentSearchTerm] = useState("");
  const [expandedMonths, setExpandedMonths] = useState({});

  // Group appointments by month and year
   const groupedAppointments = {};
  appointments.forEach((appt) => {
    if (!appt.date) return;
    if (appt.status !== "Completed") return;
    const dateObj = new Date(appt.date);
    const month = dateObj.toLocaleString("default", { month: "long" });
    const year = dateObj.getFullYear();
    const key = `${year}-${month}`;
    if (!groupedAppointments[key]) groupedAppointments[key] = [];
    groupedAppointments[key].push(appt);
  });
  const sortedMonthKeys = Object.keys(groupedAppointments).sort((a, b) => {
    const [yearA, monthA] = a.split("-");
    const [yearB, monthB] = b.split("-");
    const dateA = new Date(`${monthA} 1, ${yearA}`);
    const dateB = new Date(`${monthB} 1, ${yearB}`);
    return dateB - dateA;
  });

  // Year-based pagination: page 1 = latest year
  const years = Array.from(
    new Set(
      Object.keys(groupedAppointments)
        .map((k) => k.split("-")[0]) // extract year part
        .filter(Boolean)
    )
  ).sort((a, b) => Number(a) - Number(b)); // year

  const [monthsPage, setMonthsPage] = useState(1); // page indexes into `years`
  // reset to first page when search or appointments change
  React.useEffect(() => {
    setMonthsPage(1);
  }, [treatmentSearchTerm, appointments]);

  const totalMonthPages = Math.max(1, years.length || 1);
  const selectedYear = years[monthsPage - 1] || null;

  // months for the selected year, sorted newest-month-first
  const paginatedMonthKeys = selectedYear
    ? Object.keys(groupedAppointments)
        .filter((k) => k.startsWith(`${selectedYear}-`))
        .sort((a, b) => {
          const [yA, mA] = a.split("-");
          const [yB, mB] = b.split("-");
          return new Date(`${mB} 1, ${yB}`) - new Date(`${mA} 1, ${yA}`);
        })
    : [];

  const [selectedTreatment, setSelectedTreatment] = useState(
    appointments.length > 0 ? appointments[0] : null
  );
  const [dentistRemarks, setDentistRemarks] = useState(selectedTreatment?.dentistRemarks || selectedTreatment?.remarks || "");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const isSavingRef = React.useRef(false);

  // New state for image management
  const [images, setImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedImage, setSelectedImage] = useState(null);
  const [showImageModal, setShowImageModal] = useState(false);
  const [loadingImages, setLoadingImages] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  // For custom alerts
  const [alertConfig, setAlertConfig] = useState({
    isOpen: false,
    message: "",
    type: "info",
    title: null
  });

  // For delete confirmation modal
  const [deleteModalConfig, setDeleteModalConfig] = useState({
    isOpen: false,
    imageToDelete: null
  });

  // Add notification function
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

  // Show custom alert
  const showAlert = (message, type = "info", title = null) => {
    setAlertConfig({
      isOpen: true,
      message,
      type,
      title
    });
  };

  // Close custom alert
  const closeAlert = () => {
    setAlertConfig(prev => ({ ...prev, isOpen: false }));
  };

  React.useEffect(() => {
    if (Object.keys(groupedAppointments).length > 0) {
      const allExpanded = {};
      Object.keys(groupedAppointments).forEach((monthKey) => {
        allExpanded[monthKey] = true;
      });
      setExpandedMonths(allExpanded);
    }
  }, [appointments]);

  // Update dentistRemarks when selected treatment changes
  React.useEffect(() => {
    setDentistRemarks(selectedTreatment?.dentistRemarks || selectedTreatment?.remarks || "");
    // Only clear message if we're not in the middle of a save operation
    if (!isSavingRef.current) {
      setSaveMsg("");
    }
  }, [selectedTreatment]);

  // Load images when selected treatment changes
  React.useEffect(() => {
    if (selectedTreatment && patientUid) {
      loadImages();
    }
  }, [selectedTreatment, patientUid]);

  // Keyboard navigation for image modal
  React.useEffect(() => {
    const handleKeyDown = (e) => {
      if (!showImageModal || images.length <= 1) return;
      
      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          const currentIndex = images.findIndex(img => img.path === selectedImage?.path);
          const prevIndex = currentIndex === 0 ? images.length - 1 : currentIndex - 1;
          setSelectedImage(images[prevIndex]);
          break;
        case 'ArrowRight':
          e.preventDefault();
          const currentIdx = images.findIndex(img => img.path === selectedImage?.path);
          const nextIndex = currentIdx === images.length - 1 ? 0 : currentIdx + 1;
          setSelectedImage(images[nextIndex]);
          break;
        case 'Escape':
          setShowImageModal(false);
          break;
        default:
          break;
      }
    };

    if (showImageModal) {
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showImageModal, images, selectedImage]);

  // Load images from Firebase Storage
  const loadImages = async () => {
    if (!selectedTreatment || !patientUid) return;
    
    setLoadingImages(true);
    try {
      // First try to load from Firestore if images are already referenced
      if (selectedTreatment.images && Array.isArray(selectedTreatment.images)) {
        
        const imageUrls = await Promise.all(
          selectedTreatment.images.map(async (imgRef) => {
            try {
              const url = await getDownloadURL(ref(storage, imgRef.path));
              return {
                name: imgRef.name,
                url: url,
                path: imgRef.path
              };
            } catch (error) {
              console.error(`Error loading image ${imgRef.name}:`, error);
              return null;
            }
          })
        );
        
        // Filter out any failed images
        const validImages = imageUrls.filter(img => img !== null);
        setImages(validImages);
        
        // If we have valid images, return early
        if (validImages.length > 0) return;
      }
      
      // Fallback: try to load from Storage directly
      try {
        const imagesRef = ref(storage, `treatment-images/${patientUid}/${selectedTreatment.date}/${selectedTreatment.id}`);
        const result = await listAll(imagesRef);
        
        const imageUrls = await Promise.all(
          result.items.map(async (itemRef) => {
            try {
              const url = await getDownloadURL(itemRef);
              return {
                name: itemRef.name,
                url: url,
                path: itemRef.fullPath
              };
            } catch (error) {
              console.error(`Error loading image ${itemRef.name}:`, error);
              return null;
            }
          })
        );
        
        const validImages = imageUrls.filter(img => img !== null);
        setImages(validImages);
      } catch (storageError) {
        console.error("Error accessing storage:", storageError);
        
        // Check if it's a storage configuration issue
        if (storageError.code === 'storage/unauthorized' || 
            storageError.code === 'storage/unauthenticated' ||
            storageError.message?.includes('permission') ||
            storageError.message?.includes('denied')) {
          showAlert("Cannot access image storage. Please check your Firebase configuration.", "error", "Storage Access Error");
        } else if (storageError.code === 'storage/quota-exceeded') {
          showAlert("Storage quota exceeded. Cannot load images.", "error", "Storage Quota Error");
        } else if (storageError.message?.includes('network') || storageError.message?.includes('timeout')) {
          showAlert("Network error loading images. Please check your connection.", "error", "Network Error");
        } else {
          showAlert("Failed to load images from storage.", "error", "Image Load Error");
        }
        
        setImages([]);
      }
    } catch (error) {
      console.error("Error loading images:", error);
      showAlert("Failed to load images. Please try again.", "error", "Image Load Error");
      setImages([]);
    } finally {
      setLoadingImages(false);
    }
  };

  // Handle file upload
  const handleImageUpload = async (event) => {
    const files = Array.from(event.target.files);
    if (files.length === 0) return;

    setUploading(true);
    setUploadProgress(0);

    try {
      const uploadedImages = [];
      const errors = [];
      let totalProgress = 0;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        try {
          // Validate file type
          if (!file.type.startsWith('image/')) {
            errors.push(`${file.name} is not an image file.`);
            continue;
          }

          // Validate file size (5MB limit)
          if (file.size > 5 * 1024 * 1024) {
            errors.push(`${file.name} is too large (${(file.size / (1024 * 1024)).toFixed(1)}MB). Max size: 5MB.`);
            continue;
          }

          const timestamp = Date.now();
          const fileName = `${timestamp}_${file.name}`;
          const imageRef = ref(storage, `treatment-images/${patientUid}/${selectedTreatment.date}/${selectedTreatment.id}/${fileName}`);
          
          // Upload file with timeout
          const uploadPromise = uploadBytes(imageRef, file);
          const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Upload timeout - storage may not be responding')), 10000)
          );
          
          const snapshot = await Promise.race([uploadPromise, timeoutPromise]);
          const downloadURL = await getDownloadURL(snapshot.ref);
          
          uploadedImages.push({
            name: fileName,
            url: downloadURL,
            path: snapshot.ref.fullPath
          });

          // Update progress
          totalProgress = ((i + 1) / files.length) * 100;
          setUploadProgress(totalProgress);
        } catch (fileError) {
          console.error(`Error uploading ${file.name}:`, fileError);
          
          let specificError = `Failed to upload ${file.name}.`;
          
          if (fileError.code === 'storage/unauthorized') {
            specificError = `${file.name}: Storage access denied`;
          } else if (fileError.code === 'storage/quota-exceeded') {
            specificError = `${file.name}: Storage quota exceeded`;
          } else if (fileError.code === 'storage/unauthenticated') {
            specificError = `${file.name}: Storage authentication failed`;
          } else if (fileError.message?.includes('timeout')) {
            specificError = `${file.name}: Upload timeout - storage not responding`;
          } else if (fileError.message?.includes('network')) {
            specificError = `${file.name}: Network error during upload`;
          } else if (fileError.message?.includes('permission')) {
            specificError = `${file.name}: Permission denied`;
          }
          
          errors.push(specificError);
          
          // Still update progress even for failed uploads
          totalProgress = ((i + 1) / files.length) * 100;
          setUploadProgress(totalProgress);
        }
      }

      // Show results
      if (uploadedImages.length > 0) {
        try {
          // Update Firestore to track image references
          // Use arrayUnion to append new images to existing array
          const imageReferences = uploadedImages.map(img => ({
            name: img.name,
            path: img.path
          }));
          
          await updateDoc(doc(db, "appointments", selectedTreatment.date), {
            [`${selectedTreatment.id}.images`]: arrayUnion(...imageReferences)
          });

          // Update local state
          setImages(prev => [...prev, ...uploadedImages]);

          // Notify parent to update local state
          if (onRemarksSaved) {
            const updatedImagesArray = [...images, ...uploadedImages];
            onRemarksSaved({ 
              id: selectedTreatment.id, 
              date: selectedTreatment.date, 
              dentistRemarks: selectedTreatment.dentistRemarks || selectedTreatment.remarks || "",
              images: updatedImagesArray
            });
          }

          // Show success message and notify patient
          if (errors.length === 0) {
            showAlert(`Successfully uploaded ${uploadedImages.length} image(s)`, "success", "Upload Complete");
            
            // Notify patient about image upload
            if (patientUid && userDetails && selectedTreatment) {
              const personnelName = `${userDetails.firstName || ''} ${userDetails.lastName || ''}`.trim() || 'Clinic Personnel';
              const imageText = uploadedImages.length === 1 ? 'an image' : 'images';
              const appointmentTime = selectedTreatment.startTime && selectedTreatment.endTime
                ? `${formatTime(parseTimeToMinutes(selectedTreatment.startTime))} - ${formatTime(parseTimeToMinutes(selectedTreatment.endTime))}`
                : selectedTreatment.time
                ? `${formatTime(parseTimeToMinutes(selectedTreatment.time))}`
                : "N/A";
              
              const notificationMessage = `${personnelName} has uploaded ${imageText} on your completed appointment on ${formatDateMMDDYYYY(selectedTreatment.date)} from ${appointmentTime}.`;
              await addNotification(patientUid, notificationMessage);
            }
          } else {
            showAlert(`Uploaded ${uploadedImages.length} image(s) successfully.\n\nErrors:\n${errors.join('\n')}`, "warning", "Upload Complete with Warnings");
            
            // Still notify patient even if some uploads failed
            if (patientUid && userDetails && selectedTreatment && uploadedImages.length > 0) {
              const personnelName = `${userDetails.firstName || ''} ${userDetails.lastName || ''}`.trim() || 'Clinic Personnel';
              const imageText = uploadedImages.length === 1 ? 'an image' : 'images';
              const appointmentTime = selectedTreatment.startTime && selectedTreatment.endTime
                ? `${formatTime(parseTimeToMinutes(selectedTreatment.startTime))} - ${formatTime(parseTimeToMinutes(selectedTreatment.endTime))}`
                : selectedTreatment.time
                ? `${formatTime(parseTimeToMinutes(selectedTreatment.time))}`
                : "N/A";
              
              const notificationMessage = `${personnelName} has uploaded ${imageText} on your completed appointment on ${formatDateMMDDYYYY(selectedTreatment.date)} from ${appointmentTime}.`;
              await addNotification(patientUid, notificationMessage);
            }
          }
        } catch (firestoreError) {
          console.error("Error updating Firestore:", firestoreError);
          showAlert(`Images uploaded but failed to save references to database.\n\nError: ${firestoreError.message}`, "warning", "Partial Success");
        }
      } else {
        // No images were uploaded successfully
        let errorTitle = "Upload Failed";
        let errorMessage = `No images were uploaded.\n\nErrors:\n${errors.join('\n')}`;
        
        if (errors.some(err => err.includes('timeout'))) {
          errorTitle = "Storage Timeout";
          errorMessage = "Firebase Storage is not responding. Please check your configuration or try again later.";
        } else if (errors.some(err => err.includes('permission'))) {
          errorTitle = "Permission Denied";
          errorMessage = "You don't have permission to upload to Firebase Storage. Please check your security rules.";
        } else if (errors.some(err => err.includes('quota'))) {
          errorTitle = "Storage Quota Exceeded";
          errorMessage = "Your Firebase Storage quota has been exceeded. Please upgrade your plan.";
        }
        
        showAlert(errorMessage, "error", errorTitle);
      }

      setUploadProgress(0);
    } catch (error) {
      console.error("Error uploading images:", error);
      
      let errorMessage = "Failed to upload images. Please try again.";
      let errorTitle = "Upload Error";
      
      if (error.code === 'storage/unauthorized') {
        errorMessage = "Firebase Storage access denied. Please check your configuration and security rules.";
        errorTitle = "Storage Access Denied";
      } else if (error.code === 'storage/quota-exceeded') {
        errorMessage = "Firebase Storage quota exceeded. Please upgrade your plan or contact support.";
        errorTitle = "Storage Quota Exceeded";
      } else if (error.code === 'storage/unauthenticated') {
        errorMessage = "Firebase Storage authentication failed. Please check your credentials.";
        errorTitle = "Authentication Failed";
      } else if (error.message?.includes('timeout')) {
        errorMessage = "Firebase Storage is not responding. Please check your configuration or try again later.";
        errorTitle = "Storage Timeout";
      } else if (error.message?.includes('network')) {
        errorMessage = "Network error connecting to Firebase Storage. Please check your internet connection.";
        errorTitle = "Network Error";
      }
      
      showAlert(errorMessage, "error", errorTitle);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  // Delete image
  const handleDeleteImage = async (imageToDelete) => {
    const imageName = imageToDelete.name.length > 20 ? 
      imageToDelete.name.substring(0, 20) + "..." : 
      imageToDelete.name;
    
    setDeleteModalConfig({
      isOpen: true,
      imageToDelete: imageToDelete
    });
  };

  // View image in modal
  const handleViewImage = (image) => {
    setSelectedImage(image);
    setShowImageModal(true);
  };

  // Drag and drop handlers
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragIn = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setDragActive(true);
    }
  };

  const handleDragOut = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const files = Array.from(e.dataTransfer.files);
      handleFiles(files);
    }
  };

  const handleFiles = (files) => {
    const imageFiles = files.filter(file => file.type.startsWith('image/'));
    if (imageFiles.length === 0) {
      showAlert("Please select only image files.", "warning", "Invalid File Type");
      return;
    }
    
    // Create a fake event object for the existing upload handler
    const fakeEvent = { target: { files: imageFiles } };
    handleImageUpload(fakeEvent);
  };

  // Save dentistRemarks to Firebase
  const handleSaveRemarks = async () => {
    if (!selectedTreatment || !patientUid) return;
    setSaving(true);
    isSavingRef.current = true;
    try {
      // Find the appointment in Firebase by date and id (nested structure)
      const apptDate = selectedTreatment.date;
      const apptId = selectedTreatment.id;
      const apptRef = doc(db, "appointments", apptDate);
      
      // Check if dentistRemarks actually changed
      const originalDentistRemarks = selectedTreatment.dentistRemarks || selectedTreatment.remarks || "";
      const remarksChanged = originalDentistRemarks !== dentistRemarks;
      
      await setDoc(apptRef, { [apptId]: { ...selectedTreatment, dentistRemarks } }, { merge: true });
      setSaveMsg("Remarks saved!");
      
      // Notify patient about remarks update if remarks changed
      if (remarksChanged && patientUid && userDetails && selectedTreatment.status === "Completed") {
        const appointmentTime = selectedTreatment.startTime && selectedTreatment.endTime
          ? `${formatTime(parseTimeToMinutes(selectedTreatment.startTime))} - ${formatTime(parseTimeToMinutes(selectedTreatment.endTime))}`
          : selectedTreatment.time
          ? `${formatTime(parseTimeToMinutes(selectedTreatment.time))}`
          : "N/A";
        
        const notificationMessage = `Your appointment remarks on ${formatDateMMDDYYYY(selectedTreatment.date)} from ${appointmentTime} has been updated. Dentist remarks: '${dentistRemarks || "No remarks"}'.`;
        await addNotification(patientUid, notificationMessage);
      }
      
      setTimeout(() => {
        setSaveMsg("");
        isSavingRef.current = false;
      }, 2500);
      // Notify parent to update local state
      if (onRemarksSaved) {
        onRemarksSaved({ id: apptId, date: apptDate, dentistRemarks, images });
      }
      setSelectedTreatment({ ...selectedTreatment, dentistRemarks, images });
    } catch (error) {
      setSaveMsg("Failed to save remarks.");
      isSavingRef.current = false;
    }
    setSaving(false);
  };

  // Confirm delete image
  const handleConfirmDelete = async () => {
    if (!deleteModalConfig.imageToDelete || !selectedTreatment || !patientUid) return;

    try {
      // Delete from Storage
      const imageRef = ref(storage, deleteModalConfig.imageToDelete.path);
      await deleteObject(imageRef);

      // Update local state
      setImages(prev => prev.filter(img => img.path !== deleteModalConfig.imageToDelete.path));

      // Update Firestore
      try {
        const updatedImages = images.filter(img => img.path !== deleteModalConfig.imageToDelete.path);
        await updateDoc(doc(db, "appointments", selectedTreatment.date), {
          [`${selectedTreatment.id}.images`]: updatedImages.map(img => ({
            name: img.name,
            path: img.path
          }))
        });

        // Notify parent to update local state
        if (onRemarksSaved) {
          onRemarksSaved({ 
            id: selectedTreatment.id, 
            date: selectedTreatment.date, 
            dentistRemarks: selectedTreatment.dentistRemarks || selectedTreatment.remarks || "",
            images: updatedImages
          });
        }

        // Show success message
        setSaveMsg("Image deleted successfully!");
        setTimeout(() => {
          setSaveMsg("");
          setDeleteModalConfig({ isOpen: false, imageToDelete: null });
        }, 800);
      } catch (firestoreError) {
        console.error("Error updating Firestore after delete:", firestoreError);
        showAlert("Image deleted from storage but failed to update database reference.", "warning", "Partial Success");
      }
    } catch (error) {
      console.error("Error deleting image:", error);
      
      let errorMessage = "Failed to delete image. Please try again.";
      let errorTitle = "Delete Error";
      
      if (error.code === 'storage/object-not-found') {
        errorMessage = "Image not found in storage. It may have been already deleted.";
        errorTitle = "Image Not Found";
      } else if (error.code === 'storage/unauthorized') {
        errorMessage = "Permission denied to delete image. Please check your storage rules.";
        errorTitle = "Permission Denied";
      } else if (error.code === 'storage/unauthenticated') {
        errorMessage = "Authentication failed. Please check your credentials.";
        errorTitle = "Authentication Failed";
      } else if (error.message?.includes('network') || error.message?.includes('timeout')) {
        errorMessage = "Network error during delete. Please check your connection.";
        errorTitle = "Network Error";
      }
      
      showAlert(errorMessage, "error", errorTitle);
    }
  };

  // Close delete confirmation modal
  const closeDeleteModal = () => {
    setDeleteModalConfig({ isOpen: false, imageToDelete: null });
  };

 return (
    <div style={{
      maxHeight: '80vh',
      overflowY: 'auto',
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      background: '#FDF9F3',   // match PatientRecord background
      padding: 12
    }}>
      {/* Sticky Header Row with Search */}
      <div style={{
        position: 'sticky',
        top: 0,
        zIndex: 20,
        background: '#FDF9F3',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid #eee',
        padding: '12px 16px 12px 16px',
        minHeight: 36,
        boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
        marginBottom: 18,
      }}>
        <h3 style={{ margin: 0, fontWeight: 700, fontSize: 19, color: '#3d342b', letterSpacing: 0.5, textAlign: 'center' }}>
          Treatment History for {patientName}
        </h3>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <input
            type="text"
            placeholder="Search by date, service, or month..."
            value={treatmentSearchTerm}
            onChange={e => setTreatmentSearchTerm(e.target.value)}
            style={{
              background: "transparent",
              border: "none",
              borderBottom: "2px solid #d6cfc2",
              outline: "none",
              fontSize: 16,
              padding: "6px 32px 6px 8px",
              color: "#7a6d5c",
              width: 220,
              marginRight: 8
            }}
          />
          <svg width="22" height="22" fill="none" stroke="#bca77b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          {/* Close button - top right, circular */}
          <button
            onClick={onClose}
            style={{
              marginLeft: 16,
              width: 32,
              height: 32,
              borderRadius: '50%',
              border: '1px solid #ccc',
              background: 'white',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
              fontWeight: 'bold',
              color: '#666',
              zIndex: 10
            }}
          >
            ×
          </button>
        </div>
      </div>
      <div style={{ display: "flex", gap: 16, justifyContent: "center", alignItems: "flex-start", padding: "0", minHeight: 500 }}>
        {/* Left: List of Treatments with MUI Accordions (PatientRecord style) */}
       <Box sx={{
          flex: 2,
          minWidth: 0,
          background: "#f5f2ed",
          borderRadius: 3,
          boxShadow: "0 4px 24px rgba(0,0,0,0.08)",
          p: 3,                                 // slightly less padding
          ml: 2,
          mr: 0,
          overflowY: "auto",
          maxHeight: "calc(80vh - 180px)",
          border: "1px solid #ede7df"
        }}>
          {sortedMonthKeys.length === 0 ? (
            <p style={{ textAlign: "center" }}>No treatment history found.</p>
          ) : (
            <div>
              {paginatedMonthKeys
                .filter(monthKey => {
                  const dateMatches = groupedAppointments[monthKey].some(appt => {
                    const dateStr = appt.date ? formatDateMMDDYYYY(appt.date) : "";
                    const serviceStr = Array.isArray(appt.services)
                      ? appt.services.map(s => (typeof s === 'object' && s.name ? s.name : s)).join(", ")
                      : (appt.services || "");
                    const monthStr = monthKey.toLowerCase();
                    return (
                      dateStr.includes(treatmentSearchTerm) ||
                      serviceStr.toLowerCase().includes(treatmentSearchTerm.toLowerCase()) ||
                      monthStr.includes(treatmentSearchTerm.toLowerCase())
                    );
                  });
                  return dateMatches || monthKey.toLowerCase().includes(treatmentSearchTerm.toLowerCase());
                })
                .map((monthKey) => {
                  const filteredAppointments = groupedAppointments[monthKey]
                    .filter(appt => {
                      const dateStr = appt.date ? formatDateMMDDYYYY(appt.date) : "";
                      const serviceStr = Array.isArray(appt.services)
                        ? appt.services.map(s => (typeof s === 'object' && s.name ? s.name : s)).join(", ")
                        : (appt.services || "");
                      const monthStr = monthKey.toLowerCase();
                      return (
                        dateStr.includes(treatmentSearchTerm) ||
                        serviceStr.toLowerCase().includes(treatmentSearchTerm.toLowerCase()) ||
                        monthStr.includes(treatmentSearchTerm.toLowerCase())
                      );
                    });

                  return (
                    <Box key={monthKey} sx={{ mb: 1 }}>
                      <Accordion
                        elevation={0}
                        expanded={expandedMonths[monthKey] === true}
                        onChange={() => setExpandedMonths(prev => ({ ...prev, [monthKey]: !prev[monthKey] }))}
                        sx={{
                          borderRadius: 1,
                          backgroundColor: "transparent",
                          "&.MuiPaper-root": { boxShadow: "none" },
                          "& .MuiAccordionSummary-root": {
                            backgroundColor: "transparent",
                            paddingLeft: 0,
                            paddingRight: 0,
                            pb: 0
                          },
                          // reduce top spacing so first item sits closer to the header
                          "& .MuiAccordionDetails-root": {
                            backgroundColor: "transparent",
                            pt: 0,
                            pb: 2,
                          },
                        }}
                      >
                        <AccordionSummary
                          id={`month-${monthKey}-header`}
                          aria-controls={`month-${monthKey}-content`}
                          expandIcon={<ExpandMoreIcon />}
                          sx={{
                            borderBottom: "1px solid rgba(88, 85, 78, 0.08)",
                            "&:hover": { backgroundColor: "rgba(46, 45, 45, 0.04)" },
                            "& .MuiTypography-root": { color: "#3d342b" },
                            mb: 0
                          }}
                        >
                          <Text text={monthKey} variant="headerh2" />
                        </AccordionSummary>
                        <AccordionDetails>
                          {expandedMonths[monthKey] && (
                            <div>
                              {filteredAppointments.length > 0 ? (
                            filteredAppointments
                                  .sort((a, b) => new Date(b.date) - new Date(a.date))
                                  .map((appt) => {
                                    const isSelected = selectedTreatment && selectedTreatment.id === appt.id && selectedTreatment.date === appt.date;
                                   return (
                                     <Stack
                                        direction="row"
                                        spacing={2}
                                        key={appt.id || `${appt.date}-${appt.startTime || appt.time || ""}`}
                                        alignItems="center" // ensure icon + text are vertically centered
                                        sx={{ mb: 1 }}
                                      >
                                        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", minWidth: 48 }}>
                                          <Icon src={require("../assets/tooth.png")} size="history" />
                                        </Box>

                                       <Box
                                         onClick={() => setSelectedTreatment(appt)}
                                         sx={{
                                           borderRadius: "10px",
                                           padding: "10px",
                                           background: isSelected ? "rgba(46, 45, 45, 0.3)" : "transparent",
                                           width: "100%",
                                           cursor: "pointer",
                                           transition: "all 0.3s",
                                           display: "flex",
                                           flexDirection: "column",
                                           justifyContent: "center",
                                           alignItems: "flex-start",       // ensure left alignment
                                           gap: "4px",                      // consistent spacing between lines
                                           "&:hover": {
                                             backgroundColor: !isSelected ? "rgba(46, 45, 45, 0.10)" : undefined,
                                           },
                                         }}
                                       >
                                          <Text
                                            variant="historyService"
                                            text={
                                              Array.isArray(appt.services)
                                                ? appt.services
                                                    .map((s) => (typeof s === "object" && s.name ? s.name : s))
                                                    .join(", ")
                                                : appt.services || "Service"
                                            }
                                            style={{ margin: 0, lineHeight: "1.2" }}
                                          />

                                          <Text
                                            variant="historyDateTime"
                                            text={appt.date ? formatDateMMDDYYYY(appt.date) : "N/A"}
                                            style={{ margin: 0, lineHeight: "1.2", opacity: 0.9 }}
                                          />

                                          <Text
                                            variant="historyDateTime"
                                            text={
                                              (() => {
                                                const startRaw = appt.startTime || appt.time;
                                                const start = parseTimeToMinutes(startRaw);
                                                const endRaw = appt.endTime;
                                                const end = endRaw ? parseTimeToMinutes(endRaw) : (appt.duration && start !== null ? start + Number(appt.duration) : null);
                                                if (start === null) return "N/A";
                                                return end !== null ? `${formatTime(start)} - ${formatTime(end)}` : formatTime(start);
                                              })()
                                            }
                                            style={{ margin: 0, lineHeight: "1.2", fontWeight: 500 }}
                                          />
                                        </Box>
                                      </Stack>
                                    );
                                  })
                                ) : (
                                <div style={{ color: "#888", textAlign: "center", marginTop: "8px" }}>
                                    No appointments found for this month.
                                  </div>
                              )}
                            </div>
                          )}
                        </AccordionDetails>
                      </Accordion>
                    </Box>
                  );
                })}

              {/* MUI Pagination for month groups (left column) */}
              <Box sx={{ display: "flex", justifyContent: "center", mt: 1 }}>
                <Pagination
                  count={totalMonthPages}
                  page={monthsPage}
                  onChange={(e, p) => setMonthsPage(p)}
                  shape="rounded"
                  variant="outlined"
                  color="primary"
                  siblingCount={0}
                  boundaryCount={1}
                />
              </Box>
            </div>
          )}
        </Box>
        {/* Right: Treatment Details */}
        <div style={{
          flex: 1,
          minWidth: 380,
          maxWidth: 440,
          padding: "0",
          background: "transparent",
          display: "flex",
          justifyContent: "flex-start",
          alignItems: "flex-start",
          marginRight: 20
        }}>
          <div style={{
            width: 420,
            background: "#f9f6f2",
            borderRadius: 22,
            boxShadow: "0 2px 16px rgba(0,0,0,0.07)",
            padding: 32,
            marginTop: 0,
            border: '1px solid #ede7df',
            minHeight: 420
          }}>
            {selectedTreatment ? (
              <>
                {/* Editable Remarks */}
                <div style={{ marginBottom: "32px" }}>
                  <span style={{ fontWeight: "bold", fontSize: "19px", color: "#333", display: "block", marginBottom: "15px" }}>Remarks</span>
                  <textarea
                    value={dentistRemarks}
                    onChange={e => setDentistRemarks(e.target.value)}
                    rows={3}
                    style={{ width: "100%", fontSize: 15, padding: 8, borderRadius: 6, border: '1px solid #ccc', resize: 'vertical' }}
                    placeholder="Enter dentist remarks..."
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
                    <button
                      onClick={handleSaveRemarks}
                      disabled={saving}
                      style={{ background: '#1976d2', color: '#fff', border: 'none', borderRadius: 6, padding: '6px 18px', fontWeight: 600, fontSize: 15, cursor: 'pointer' }}
                    >
                      {saving ? 'Saving...' : 'Save Remarks'}
                    </button>
                    {saveMsg && (
                      <div style={{
                        background: saveMsg === 'Remarks saved!' ? '#4caf50' : '#f44336',
                        color: '#fff',
                        padding: '6px 12px',
                        borderRadius: 6,
                        fontWeight: 600,
                        fontSize: 14,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                        minWidth: 120,
                        maxWidth: 200,
                      }}>
                        {saveMsg}
                        <button 
                          onClick={() => {
                            setSaveMsg("");
                            isSavingRef.current = false;
                          }}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#fff',
                            fontSize: 14,
                            cursor: 'pointer',
                            padding: '0 4px',
                            borderRadius: '50%',
                            width: 16,
                            height: 16,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 'bold',
                            marginLeft: 'auto'
                          }}
                        >
                          ×
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                <hr style={{ border: 'none', borderBottom: '1px solid #eee', margin: '0 0 32px 0' }} />
                {/* Details */}
                <div style={{ marginBottom: "32px" }}>
                  <span style={{ fontWeight: "bold", fontSize: "19px", color: "#333", display: "block", marginBottom: "15px" }}>Details</span>
                  <div>
                        <div style={{ marginBottom: "10px" }}>
      <span style={{ fontWeight: "bold" }}>Service:</span> {Array.isArray(selectedTreatment.services) ? selectedTreatment.services.map(service => 
        typeof service === 'object' && service.name ? service.name : service
      ).join(", ") : (selectedTreatment.services || "Service")}
    </div>
                    <div style={{ marginBottom: "10px" }}>
<span style={{ fontWeight: "bold" }}>Date:</span> {selectedTreatment.date ? formatDateMMDDYYYY(selectedTreatment.date) : "N/A"}                    </div>
                    <div style={{ marginBottom: "10px" }}>
                      <span style={{ fontWeight: "bold" }}>Time:</span>{" "}
                      {(() => {
                        if (selectedTreatment.startTime) {
                          const start = parseTimeToMinutes(selectedTreatment.startTime);
                          const end = selectedTreatment.endTime
                            ? parseTimeToMinutes(selectedTreatment.endTime)
                            : selectedTreatment.duration
                              ? start + Number(selectedTreatment.duration)
                              : null;
                          return end !== null
                            ? `${formatTime(start)} - ${formatTime(end)}`
                            : formatTime(start);
                        } else if (selectedTreatment.time) {
                          const start = parseTimeToMinutes(selectedTreatment.time);
                          const end = selectedTreatment.duration
                            ? start + Number(selectedTreatment.duration)
                            : null;
                          return end !== null
                            ? `${formatTime(start)} - ${formatTime(end)}`
                            : start !== null
                              ? formatTime(start)
                              : "N/A";
                        } else {
                          return "N/A";
                        }
                      })()}
                    </div>
                    <div style={{ marginBottom: "10px" }}>
                      <span style={{ fontWeight: "bold" }}>Dentist:</span> {formatDentistName(selectedTreatment.dentist)}
                    </div>
                  </div>
                </div>
                <hr style={{ border: 'none', borderBottom: '1px solid #eee', margin: '0 0 32px 0' }} />
                {/* Invoice */}
                <div style={{ marginBottom: "32px" }}>
                  <span style={{ fontWeight: "bold", fontSize: "19px", color: "#333", display: "block", marginBottom: "15px" }}>Invoice</span>
                  <div>
                    {/* Individual Services with Prices */}
                    {Array.isArray(selectedTreatment.services) && selectedTreatment.services.length > 0 ? (
                      selectedTreatment.services.map((service, index) => {
                        const serviceName = typeof service === 'object' && service.name ? service.name : service;
                        const servicePrice = typeof service === 'object' && service.price ? Number(service.price) : 0;
                        
                        return (
                          <div key={index} style={{ marginBottom: "8px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <span style={{ fontWeight: "500" }}>{serviceName}:</span>
                            <span style={{ fontWeight: "bold" }}>₱{formatNumberWithCommas(servicePrice)}</span>
                          </div>
                        );
                      })
                    ) : (
                      <div style={{ marginBottom: "8px", color: "#666", fontStyle: "italic" }}>
                        No services listed
                      </div>
                    )}
                    
                    {/* Total Bill */}
                    <hr style={{ border: 'none', borderBottom: '1px solid #ddd', margin: '12px 0' }} />
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "8px" }}>
                      <span style={{ fontWeight: "bold", fontSize: "16px" }}>Total Bill:</span>
                      <span style={{ fontWeight: "bold", fontSize: "16px", color: "#1976d2" }}>
                        {selectedTreatment.totalBill ? `₱${formatNumberWithCommas(selectedTreatment.totalBill)}` : "N/A"}
                      </span>
                    </div>
                  </div>
                </div>
                <hr style={{ border: 'none', borderBottom: '1px solid #eee', margin: '0 0 32px 0' }} />
                {/* Images Section */}
                <div style={{ marginBottom: "32px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
                    <span style={{ fontWeight: "bold", fontSize: "19px", color: "#333" }}>Images</span>
                    {images.length > 0 && (
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span style={{ 
                          fontSize: "14px", 
                          color: "#666", 
                          background: "#e9ecef", 
                          padding: "4px 8px", 
                          borderRadius: "12px" 
                        }}>
                          {images.length} image{images.length !== 1 ? 's' : ''}
                        </span>
                      </div>
                    )}
                  </div>
                  
                  {/* Upload Section */}
                  <div style={{ marginBottom: "20px" }}>
                    
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handleImageUpload}
                      disabled={uploading}
                      style={{ display: "none" }}
                      id="image-upload"
                    />
                    
                    {/* Drag and Drop Zone */}
                    <div
                      onDragEnter={handleDragIn}
                      onDragLeave={handleDragOut}
                      onDragOver={handleDrag}
                      onDrop={handleDrop}
                      style={{
                        border: `2px dashed ${dragActive ? "#28a745" : "#dee2e6"}`,
                        borderRadius: "8px",
                        padding: "20px",
                        textAlign: "center",
                        background: dragActive ? "#f8fff8" : "#f8f9fa",
                        transition: "all 0.3s ease",
                        marginBottom: "15px",
                        opacity: 1,
                        cursor: "pointer"
                      }}
                    >
                      <div style={{ fontSize: "16px", color: "#666", marginBottom: "10px" }}>
                        {dragActive ? "Drop images here" : "Drag and drop images here"}
                      </div>
                      <div style={{ fontSize: "14px", color: "#999", marginBottom: "15px" }}>
                        or
                      </div>
                      <label
                        htmlFor="image-upload"
                        style={{
                          background: "#28a745",
                          color: "white",
                          border: "none",
                          padding: "10px 20px",
                          borderRadius: "6px",
                          cursor: (uploading) ? "not-allowed" : "pointer",
                          fontSize: "15px",
                          fontWeight: "bold",
                          display: "inline-block",
                          opacity: (uploading) ? 0.6 : 1,
                          transition: "all 0.3s ease"
                        }}
                      >
                        {uploading ? "Uploading..." : "Choose Files"}
                      </label>
                    </div>
                    
                    {uploading && (
                      <div style={{ marginTop: "10px" }}>
                        <div style={{ 
                          width: "100%", 
                          height: "6px", 
                          background: "#e0e0e0", 
                          borderRadius: "3px",
                          overflow: "hidden"
                        }}>
                          <div style={{
                            width: `${uploadProgress}%`,
                            height: "100%",
                            background: uploadProgress > 0 ? "#28a745" : "#ffc107",
                            transition: "width 0.3s ease"
                          }} />
                        </div>
                        <div style={{ 
                          display: "flex", 
                          justifyContent: "space-between", 
                          alignItems: "center", 
                          marginTop: "5px" 
                        }}>
                          <span style={{ fontSize: "12px", color: "#666" }}>
                            {Math.round(uploadProgress)}% Complete
                          </span>
                          <span style={{ 
                            fontSize: "12px", 
                            color: uploadProgress > 0 ? "#28a745" : "#ffc107", 
                            fontWeight: "500" 
                          }}>
                            {uploadProgress === 0 ? "Initializing upload..." : "Uploading images..."}
                          </span>
                        </div>
                      </div>
                    )}
                    
                    <div style={{ fontSize: "12px", color: "#666", marginTop: "8px", textAlign: "center" }}>
                      <div>Supported formats: JPG, PNG, GIF</div>
                      <div>Max size: 5MB per image</div>
                      <div style={{ marginTop: "4px", opacity: 0.8 }}>
                        You can select multiple images at once
                      </div>
                      <div style={{ marginTop: "4px", opacity: 0.6, fontSize: "11px" }}>
                        💡 Tip: Use descriptive filenames for better organization
                      </div>
                    </div>
                  </div>

                  {/* Images Display */}
                  {loadingImages ? (
                    <div style={{ 
                      textAlign: "center", 
                      color: "#666", 
                      padding: "20px",
                      background: "#f8f9fa",
                      borderRadius: "8px"
                    }}>
                      Loading images...
                    </div>
                  ) : images.length > 0 ? (
                    <div style={{ 
                      display: "grid", 
                      gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", 
                      gap: "16px",
                      maxHeight: "300px",
                      overflowY: "auto",
                      padding: "8px"
                    }}>
                      {images.map((image, index) => (
                        <div key={index} style={{ 
                          position: "relative",
                          transition: "transform 0.2s ease",
                          cursor: "pointer"
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.transform = "scale(1.05)"}
                        onMouseLeave={(e) => e.currentTarget.style.transform = "scale(1)"}
                        >
                          <img
                            src={image.url}
                            alt={`Treatment image ${index + 1}`}
                            style={{
                              width: "100%",
                              height: "120px",
                              objectFit: "cover",
                              borderRadius: "12px",
                              cursor: "pointer",
                              border: "3px solid #e0e0e0",
                              transition: "border-color 0.2s ease"
                            }}
                            onClick={() => handleViewImage(image)}
                            title="Click to view full size"
                            onMouseEnter={(e) => e.target.style.borderColor = "#28a745"}
                            onMouseLeave={(e) => e.target.style.borderColor = "#e0e0e0"}
                          />
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteImage(image);
                            }}
                            style={{
                              position: "absolute",
                              top: "-8px",
                              right: "-8px",
                              width: "24px",
                              height: "24px",
                              borderRadius: "50%",
                              background: "#dc3545",
                              color: "white",
                              border: "none",
                              cursor: "pointer",
                              fontSize: "14px",
                              fontWeight: "bold",
                              display: "flex",
                              justifyContent: "center",
                              alignItems: "center",
                              boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
                              transition: "all 0.2s ease"
                            }}
                            onMouseEnter={(e) => {
                              e.target.style.background = "#c82333";
                              e.target.style.transform = "scale(1.1)";
                            }}
                            onMouseLeave={(e) => {
                              e.target.style.background = "#dc3545";
                              e.target.style.transform = "scale(1)";
                            }}
                            title="Delete image"
                          >
                            ×
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              // Download individual image
                              const link = document.createElement('a');
                              link.href = image.url;
                              link.download = image.name;
                              document.body.appendChild(link);
                              link.click();
                              document.body.removeChild(link);
                            }}
                            style={{
                              position: "absolute",
                              top: "-8px",
                              right: "20px",
                              width: "24px",
                              height: "24px",
                              borderRadius: "50%",
                              background: "#17a2b8",
                              color: "white",
                              border: "none",
                              cursor: "pointer",
                              fontSize: "12px",
                              fontWeight: "bold",
                              display: "flex",
                              justifyContent: "center",
                              alignItems: "center",
                              boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
                              transition: "all 0.2s ease"
                            }}
                            onMouseEnter={(e) => {
                              e.target.style.background = "#138496";
                              e.target.style.transform = "scale(1.1)";
                            }}
                            onMouseLeave={(e) => {
                              e.target.style.background = "#17a2b8";
                              e.target.style.transform = "scale(1)";
                            }}
                            title="Download image"
                          >
                            ↓
                          </button>
                          <div style={{
                            position: "absolute",
                            bottom: "4px",
                            left: "4px",
                            right: "4px",
                            background: "rgba(0,0,0,0.7)",
                            color: "white",
                            fontSize: "10px",
                            padding: "2px 6px",
                            borderRadius: "4px",
                            textAlign: "center",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap"
                          }}>
                            {image.name.length > 15 ? image.name.substring(0, 15) + "..." : image.name}
                          </div>
                          <div style={{
                            position: "absolute",
                            top: "4px",
                            left: "4px",
                            background: "rgba(0,0,0,0.7)",
                            color: "white",
                            fontSize: "10px",
                            padding: "2px 6px",
                            borderRadius: "4px",
                            fontWeight: "bold"
                          }}>
                            #{index + 1}
                          </div>
                          <div style={{
                            position: "absolute",
                            top: "4px",
                            right: "40px",
                            background: "rgba(0,0,0,0.7)",
                            color: "white",
                            fontSize: "10px",
                            padding: "2px 6px",
                            borderRadius: "4px",
                            opacity: 0.8
                          }}>
                            📅
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ 
                      textAlign: "center", 
                      color: "#666", 
                      padding: "30px 20px",
                      background: "#f8f9fa",
                      borderRadius: "12px",
                      border: "2px dashed #dee2e6"
                    }}>
                      <div style={{ fontSize: "16px", marginBottom: "8px", fontWeight: "500" }}>
                        No treatment images yet
                      </div>
                      <div style={{ fontSize: "14px", opacity: 0.8, marginBottom: "16px" }}>
                        Upload photos to document the treatment progress
                      </div>
                      <div style={{ fontSize: "12px", opacity: 0.6 }}>
                        📸 X-rays, before/after photos, treatment documentation
                      </div>
                    </div>
                  )}
                </div>
                {selectedTreatment.insuranceDetails && (
                  <>
                    <hr style={{ border: 'none', borderBottom: '1px solid #eee', margin: '0 0 32px 0' }} />
                    {/* View Insurance */}
                    <div style={{ marginBottom: "16px" }}>
                      <span style={{ fontWeight: "bold", fontSize: "19px", color: "#333", display: "block", marginBottom: "15px" }}>Insurance</span>
                      <div>
                        <button
                          onClick={() => handleViewInsuranceDetails(selectedTreatment)}
                          style={{
                            background: "#007BFF",
                            color: "white",
                            border: "none",
                            padding: "8px 18px",
                            borderRadius: "4px",
                            cursor: "pointer",
                            fontSize: "15px",
                            fontWeight: "bold"
                          }}
                        >
                          View Insurance
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </>
            ) : (
              <div style={{ color: "#888", textAlign: "center", marginTop: "40px" }}>
                Select a treatment to view details.
              </div>
            )}
          </div>
        </div>
      </div>
      {/* Image View Modal */}
      {showImageModal && selectedImage && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: "rgba(0,0,0,0.9)",
          zIndex: 2000,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "20px"
        }}>
          <div style={{ position: "relative", maxWidth: "90vw", maxHeight: "90vh" }}>
            {/* Close button */}
            <button
              onClick={() => setShowImageModal(false)}
              style={{
                position: "absolute",
                top: "-50px",
                right: "0",
                background: "white",
                border: "none",
                borderRadius: "50%",
                width: "40px",
                height: "40px",
                cursor: "pointer",
                fontSize: "20px",
                fontWeight: "bold",
                color: "#333",
                boxShadow: "0 2px 8px rgba(0,0,0,0.3)"
              }}
            >
              ×
            </button>

            {/* Navigation buttons */}
            {images.length > 1 && (
              <>
                <button
                  onClick={() => {
                    const currentIndex = images.findIndex(img => img.path === selectedImage.path);
                    const prevIndex = currentIndex === 0 ? images.length - 1 : currentIndex - 1;
                    setSelectedImage(images[prevIndex]);
                  }}
                  style={{
                    position: "absolute",
                    left: "-60px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "white",
                    border: "none",
                    borderRadius: "50%",
                    width: "40px",
                    height: "40px",
                    cursor: "pointer",
                    fontSize: "18px",
                    fontWeight: "bold",
                    color: "#333",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.3)"
                  }}
                >
                  ‹
                </button>
                <button
                  onClick={() => {
                    const currentIndex = images.findIndex(img => img.path === selectedImage.path);
                    const nextIndex = currentIndex === images.length - 1 ? 0 : currentIndex + 1;
                    setSelectedImage(images[nextIndex]);
                  }}
                  style={{
                    position: "absolute",
                    right: "-60px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "white",
                    border: "none",
                    borderRadius: "50%",
                    width: "40px",
                    height: "40px",
                    cursor: "pointer",
                    fontSize: "18px",
                    fontWeight: "bold",
                    color: "#333",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.3)"
                  }}
                >
                  ›
                </button>
              </>
            )}

            {/* Image */}
            <img
              src={selectedImage.url}
              alt="Treatment image"
              style={{
                maxWidth: "100%",
                maxHeight: "100%",
                objectFit: "contain",
                borderRadius: "8px"
              }}
            />

            {/* Image info */}
            <div style={{
              position: "absolute",
              bottom: "-40px",
              left: "50%",
              transform: "translateX(-50%)",
              color: "white",
              fontSize: "14px",
              background: "rgba(0,0,0,0.7)",
              padding: "8px 16px",
              borderRadius: "20px",
              textAlign: "center"
            }}>
              {selectedImage.name}
              {images.length > 1 && (
                <span style={{ marginLeft: "10px", opacity: 0.8 }}>
                  ({images.findIndex(img => img.path === selectedImage.path) + 1} of {images.length})
                </span>
              )}
            </div>

            {/* Keyboard navigation hint */}
            <div style={{
              position: "absolute",
              top: "-60px",
              left: "50%",
              transform: "translateX(-50%)",
              color: "white",
              fontSize: "12px",
              opacity: 0.7,
              textAlign: "center"
            }}>
              Use arrow keys to navigate • ESC to close
            </div>
          </div>
        </div>
      )}

      {/* Custom Alert Modal */}
      <CustomAlert
        isOpen={alertConfig.isOpen}
        onClose={closeAlert}
        message={alertConfig.message}
        type={alertConfig.type}
        title={alertConfig.title}
      />

      {/* Delete Confirmation Modal */}
      {deleteModalConfig.isOpen && deleteModalConfig.imageToDelete && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: "rgba(0,0,0,0.7)",
          zIndex: 2000,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "20px"
        }}>a
          <div style={{
            background: "#fff",
            borderRadius: "12px",
            padding: "30px",
            textAlign: "center",
            boxShadow: "0 4px 20px rgba(0,0,0,0.2)",
            maxWidth: "500px",
            width: "100%"
          }}>
            <h3 style={{ 
              marginBottom: "20px", 
              fontWeight: "bold", 
              color: "#333",
              fontSize: "20px"
            }}>
              Confirm Deletion
            </h3>
            
            <div style={{ 
              marginBottom: "25px", 
              textAlign: "left",
              lineHeight: "1.5"
            }}>
              <p style={{ 
                marginBottom: "12px", 
                color: "#555",
                fontSize: "15px"
              }}>
                Are you sure you want to delete this image?
              </p>
              
              <div style={{
                background: "#f8f9fa",
                border: "1px solid #e9ecef",
                borderRadius: "6px",
                padding: "12px",
                marginBottom: "12px"
              }}>
                <div style={{
                  fontSize: "13px",
                  color: "#666",
                  fontWeight: "500",
                  marginBottom: "4px"
                }}>
                  Filename:
                </div>
                <div style={{
                  fontSize: "12px",
                  color: "#495057",
                  wordBreak: "break-all",
                  wordWrap: "break-word",
                  overflowWrap: "break-word",
                  hyphens: "auto"
                }}>
                  {deleteModalConfig.imageToDelete.name}
                </div>
              </div>
              
              <p style={{ 
                margin: 0, 
                color: "#dc3545",
                fontSize: "14px",
                fontWeight: "500"
              }}>
                ⚠️ This action cannot be undone.
              </p>
            </div>
            
            <div style={{ 
              display: "flex", 
              justifyContent: "center", 
              gap: "15px" 
            }}>
              <button
                onClick={handleConfirmDelete}
                style={{
                  background: "#dc3545",
                  color: "white",
                  border: "none",
                  padding: "12px 24px",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "15px",
                  fontWeight: "600",
                  transition: "all 0.2s ease",
                  minWidth: "100px"
                }}
                onMouseEnter={(e) => {
                  e.target.style.background = "#c82333";
                  e.target.style.transform = "translateY(-1px)";
                }}
                onMouseLeave={(e) => {
                  e.target.style.background = "#dc3545";
                  e.target.style.transform = "translateY(0)";
                }}
              >
                Delete
              </button>
              <button
                onClick={closeDeleteModal}
                style={{
                  background: "#6c757d",
                  color: "white",
                  border: "none",
                  padding: "12px 24px",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "15px",
                  fontWeight: "600",
                  transition: "all 0.2s ease",
                  minWidth: "100px"
                }}
                onMouseEnter={(e) => {
                  e.target.style.background = "#5a6268";
                  e.target.style.transform = "translateY(-1px)";
                }}
                onMouseLeave={(e) => {
                  e.target.style.background = "#6c757d";
                  e.target.style.transform = "translateY(0)";
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PersonnelTreatmentHistoryModal;