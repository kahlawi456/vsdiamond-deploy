import React, { useState, useEffect } from "react";
import { db } from "../../backend/firebaseConfig";
import { doc, onSnapshot, getDoc, setDoc, deleteDoc } from "firebase/firestore";
import { getAuth, signOut, onAuthStateChanged } from "firebase/auth";
import { useLocation, useNavigate, Link } from "react-router-dom";
import ServicesList from "../../components/ServicesList";
import { PLACEHOLDERS } from "../../utils/placeholders";

// Import Atoms
import ButtonComp from "../../components/UI/atoms/button/Button"
import SplashScreen from "../../components/UI/atoms/splash/SplashScreen"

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
          TextField, 
          Tooltip} from "@mui/material"

// Import Organisms
import Sidebar from "../../components/UI/organisms/sidebar/Sidebar"

// Import Functions
import { fetchUserDetails } from "../../components/functions/fetchUserDetails";
import { notifyFirstUser } from "../../components/functions/notifyFirstUser";
import { redirectIfNotLoggedIn } from "../../components/functions/redirectIfNotLoggedIn";

import Header from "../../components/UI/organisms/header/logged-in/HeaderLoggedIn";
import Search from "../../components/UI/molecules/search/Search";
import Text from "../../components/UI/atoms/text/Text";
import Icon from "../../components/UI/atoms/icon/Icon";

import "./styles.css"

const Services = () => {
  const [services, setServices] = useState([]);
  const [userDetails, setUserDetails] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [editingService, setEditingService] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newService, setNewService] = useState({
    name: "",
    price: "",
    category: "Basic Services"
  });
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [serviceToDelete, setServiceToDelete] = useState(null);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [successServiceIndex, setSuccessServiceIndex] = useState(null);
  const [successMessageType, setSuccessMessageType] = useState(""); // "added" or "updated"
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);
  const [deletedServiceName, setDeletedServiceName] = useState("");

  const [showCustomAlert, setShowCustomAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [alertTitle, setAlertTitle] = useState("")
  const [alertImage, setAlertImage] = useState("");
  const [alertButton, setAlertButton] = useState("")
  const [alertButtonType, setAlertButtonType] = useState("false")
  const [alertLink, setAlertLink] = useState("")

  // Store unsubscribe functions for manual cleanup
  const [unsubscribeFunctions, setUnsubscribeFunctions] = useState([]);

  const location = useLocation();
  const navigate = useNavigate();
  const auth = getAuth();
  const userRole = location.state?.userRole || "DentistOwner";

  // Categories for dropdown
  const categories = [
    "Basic Services",
    "Denture",
    "Denture Repair", 
    "Extraction & Surgery",
    "Orthodontics",
    "Cosmetic",
    "Retainer",
    "TMD Treatment"
  ];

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

  // Fetch user details for sidebar profile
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

  // Load services from ServicesList component
  useEffect(() => {
    const loadServices = async () => {
      try {
        // Load from the new location
        const servicesRef = doc(db, "services", "servicesList");
        const snapshot = await getDoc(servicesRef);
        
        if (snapshot.exists()) {
          setServices(snapshot.data().servicesList || []);
        } else {
          // If no services in Firestore, use default from ServicesList
          const { servicesList } = await import("../../components/ServicesList");
          setServices(servicesList);
          // Save default services to Firestore
          await setDoc(servicesRef, { servicesList });
        }
      } catch (error) {
        console.error("Error loading services:", error);
        // Fallback to default services
        const { servicesList } = await import("../../components/ServicesList");
        setServices(servicesList);
      }
    };
    
    loadServices();
  }, []);

  // Save services to Firestore
  const saveServices = async (updatedServices) => {
    try {
      const servicesRef = doc(db, "services", "servicesList");
      await setDoc(servicesRef, { servicesList: updatedServices });
      setServices(updatedServices);
      return true;
    } catch (error) {
      console.error("Error saving services:", error);
      return false;
    }
  };

  // Format price with peso sign and commas
  const formatPrice = (price) => {
    if (!price) return "";
    
    // Remove existing peso sign and commas for processing
    let cleanPrice = price.replace(/₱/g, '').replace(/,/g, '');
    
    // If it's a range (contains "-"), format both parts
    if (cleanPrice.includes('-')) {
      const parts = cleanPrice.split('-');
      const formattedParts = parts.map(part => {
        const num = parseFloat(part.trim());
        if (isNaN(num)) return part.trim();
        return num.toLocaleString('en-US');
      });
      return `₱${formattedParts.join('-')}`;
    }
    
    // If it's a single number
    const num = parseFloat(cleanPrice);
    if (isNaN(num)) return price; // Return original if not a number
    
    return `₱${num.toLocaleString('en-US')}`;
  };

  // Add new service
  const handleAddService = async () => {
    if (!newService.name.trim() || !newService.price.trim()) {
      alert("Please fill in both name and price");
      return;
    }

    const serviceToAdd = {
      name: newService.name.trim(),
      price: formatPrice(newService.price.trim()),
      category: newService.category
    };

    const updatedServices = [...services, serviceToAdd];
    const success = await saveServices(updatedServices);
    
    if (success) {
      setNewService({ name: "", price: "", category: "Basic Services" });
      setShowAddForm(false);
      
      // Show success message for the newly added service
      setSuccessServiceIndex(updatedServices.length - 1);
      setSuccessMessageType("added");
      setShowSuccessMessage(true);
      // Hide success message after 3 seconds
      setTimeout(() => {
        setShowSuccessMessage(false);
        setSuccessServiceIndex(null);
        setSuccessMessageType("");
      }, 3000);
    }
  };

  // Update existing service
  const handleUpdateService = async (index, updatedService) => {
    if (!updatedService.name.trim() || !updatedService.price.trim()) {
      alert("Please fill in both name and price");
      return;
    }

    const updatedServices = [...services];
    updatedServices[index] = {
      ...updatedServices[index],
      name: updatedService.name.trim(),
      price: formatPrice(updatedService.price.trim()),
      category: updatedService.category
    };

    const success = await saveServices(updatedServices);
    if (success) {
      setEditingService(null);
      
      // Show success message for the updated service
      setSuccessServiceIndex(index);
      setSuccessMessageType("updated");
      setShowSuccessMessage(true);
      // Hide success message after 3 seconds
      setTimeout(() => {
        setShowSuccessMessage(false);
        setSuccessServiceIndex(null);
        setSuccessMessageType("");
      }, 3000);
    }
  };

  // Handle delete button click
  const handleDeleteService = (index) => {
    setServiceToDelete({ index, service: services[index] });
    setShowDeleteConfirm(true);
  };

  // Handle actual deletion
  const confirmDelete = async () => {
    if (serviceToDelete) {
      const serviceName = serviceToDelete.service.name;
      const updatedServices = services.filter((_, i) => i !== serviceToDelete.index);
      const success = await saveServices(updatedServices);
      if (success) {
        setEditingService(null);
        setShowDeleteConfirm(false);
        setServiceToDelete(null);
        
        // Show delete success message
        setDeletedServiceName(serviceName);
        setShowDeleteSuccess(true);
        // Hide success message after 3 seconds
        setTimeout(() => {
          setShowDeleteSuccess(false);
          setDeletedServiceName("");
        }, 3000);
      }
    }
  };

  // Handle cancel deletion
  const cancelDelete = () => {
    setShowDeleteConfirm(false);
    setServiceToDelete(null);
  };

  // Start editing a service
  const startEditing = (index) => {
    setEditingService({
      index,
      data: { ...services[index] }
    });
  };

  // Cancel editing
  const cancelEditing = () => {
    setEditingService(null);
  };

  // Handle input changes for editing
  const handleEditChange = (field, value) => {
    setEditingService(prev => ({
      ...prev,
      data: { ...prev.data, [field]: value }
    }));
  };

  // Handle input changes for new service
  const handleNewServiceChange = (field, value) => {
    setNewService(prev => ({ ...prev, [field]: value }));
  };

  // Filter services based on search term
  const filteredServices = services.filter(service =>
    service.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    service.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleLogout = () => {
    signOut(auth).then(() => {
      navigate("/", { replace: true });
    });
  };

  const boxStylesContent = {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    height: "100vh",
    backgroundColor: "#FDF9F3",
    // width: "100%"
  }

  const gridStylesContainer = {
    // padding: "20px",
    width: "100%",
    // backgroundColor: "blue",
    "& .MuiGrid-item": {
      display: "flex",
      justifyContent: "center",
      // backgroundColor: "blue",
    },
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
            
              <Header
                count={2}
                page="Services"
                onAdd={() => setShowAddForm(true)}/>

              {/*Grids */}
              <Grid
                container
                rowSpacing={4}
                columnSpacing={2}
                sx={gridStylesContainer}
              >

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
                // border: "1px solid black",
              // boxShadow: "-1px 5px 10px rgba(0,0,0,0.25)",
                height: "calc(100vh - 105px)", // 👈 fills height below the header (adjust 80px if header height changes)
                overflow: "hidden",
                mt: "0px",
              }}
            >

                  <Box
                    sx={{
                      // background: "#FEFEFE",
                      overflow: "auto",
                      padding: "30px",
                      // boxShadow: "0 4px 20px rgba(0,0,0,0.20)",
                      // border: "1px solid black",
                      borderRadius: "15px",
                      minHeight: 0, 
                      height: "100%",
                      display: "flex",
                      flexDirection: "column"
                    }}
                  >
                    
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      paddingBottom="20px"
                      >

                      <Stack
                        direction="column"
                        spacing={1}>

                          <Text
                            text="Manage Services"
                            variant="serviceTitle"/>

                          <Text
                            text="Here you can manage the services of the clinic."
                            variant="serviceSubtitle"/>

                      </Stack>

                      <Search
                          handleSearch={(e) => setSearchTerm(e.target.value)}
                          value={searchTerm}/>

                    </Stack>

                    {/* Add New Service Form */}
                    {showAddForm && (
                      <div style={{
                        background: "#f8f9fa",
                        borderRadius: "12px",
                        padding: "20px",
                        marginBottom: "24px",
                        border: "1px solid #e9ecef"
                      }}>
                        <h3 style={{ margin: "0 0 16px 0", color: "#3d342b" }}>Add New Service</h3>
                                        <div style={{ display: "flex", gap: "40px", alignItems: "end" }}>
                          <div style={{ flex: 2, minWidth: "200px" }}>
                            <label style={{ display: "block", marginBottom: "4px", fontSize: "14px", color: "#666" }}>
                              Service Name
                            </label>
                            <input
                              type="text"
                              value={newService.name}
                              onChange={(e) => handleNewServiceChange("name", e.target.value)}
                              placeholder="Enter service name"
                              style={{
                                width: "100%",
                                padding: "8px 12px",
                                border: "1px solid #ddd",
                                borderRadius: "6px",
                                fontSize: "14px"
                              }}
                            />
                          </div>
                          <div style={{ flex: 1, minWidth: "150px" }}>
                            <label style={{ display: "block", marginBottom: "4px", fontSize: "14px", color: "#666" }}>
                              Price
                            </label>
                            <input
                              type="text"
                              value={newService.price}
                              onChange={(e) => handleNewServiceChange("price", e.target.value)}
                              placeholder="e.g., 1000 or 1000-3000"
                              style={{
                                width: "100%",
                                padding: "8px 12px",
                                border: "1px solid #ddd",
                                borderRadius: "6px",
                                fontSize: "14px"
                              }}
                            />
                          </div>
                          <div style={{ flex: 1, minWidth: "180px" }}>
                            <label style={{ display: "block", marginBottom: "4px", fontSize: "14px", color: "#666" }}>
                              Category
                            </label>
                            <select
                              value={newService.category}
                              onChange={(e) => handleNewServiceChange("category", e.target.value)}
                              style={{
                                width: "100%",
                                padding: "8px 12px",
                                border: "1px solid #ddd",
                                borderRadius: "6px",
                                fontSize: "14px"
                              }}
                            >
                              {categories.map(category => (
                                <option key={category} value={category}>{category}</option>
                              ))}
                            </select>
                          </div>
                          <div style={{ display: "flex", gap: "8px" }}>
                            <button
                              onClick={handleAddService}
                              style={{
                                background: "#4CAF50",
                                color: "white",
                                border: "none",
                                padding: "8px 16px",
                                borderRadius: "6px",
                                cursor: "pointer",
                                fontSize: "14px"
                              }}
                            >
                              Add
                            </button>
                            <button
                              onClick={() => {
                                setShowAddForm(false);
                                setNewService({ name: "", price: "", category: "Basic Services" });
                              }}
                              style={{
                                background: "#6c757d",
                                color: "white",
                                border: "none",
                                padding: "8px 16px",
                                borderRadius: "6px",
                                cursor: "pointer",
                                fontSize: "14px"
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    <Box
                      sx={{
                        borderRadius: "10px",
                        boxShadow: "-1px 5px 10px rgba(0,0,0,0.25)",
                        maxHeight: 600,
                        overflowY: "auto",
                        position: "relative"
                      }}
                    >

                      {/* Group services by category */}
                      {Object.entries(
                        filteredServices.reduce((acc, service) => {
                          if (!acc[service.category]) {
                            acc[service.category] = [];
                          }
                          acc[service.category].push(service);
                          return acc;
                        }, {})
                      ).map(([category, categoryServices]) => (
                        <Box key={category} className="service-category-header">
                          <Box
                            sx={{
                              position: "sticky",
                              top: 0,
                              zIndex: 10,
                              backgroundColor: "#2E2D2D", // or "#2b86e6"
                              color: "#FDF9F3",
                              padding: "20px",
                              borderBottom: "1px solid rgba(0,0,0,0.08)"
                            }}
                          >
                            <Text
                              text={category}
                              variant="serviceTableLable"/>

                          </Box>

                          {categoryServices.map((service, index) => {
                            const globalIndex = services.findIndex(s => s.name === service.name);
                            const isEditing = editingService && editingService.index === globalIndex;
                            
                            return (
                              <Box key={`${category}-${index}`} sx={{ p: 2, borderBottom: "1px solid #eee" }}>
                                <Stack
                                  direction="row">
                                {isEditing ? (
                                  // Edit mode
                                  <div style={{ display: "flex", gap: "12px", alignItems: "center", width: "100%" }}>
                                    <input
                                      type="text"
                                      value={editingService.data.name}
                                      onChange={(e) => handleEditChange("name", e.target.value)}
                                      style={{
                                        flex: 1,
                                        padding: "8px 12px",
                                        border: "1px solid #ddd",
                                        borderRadius: "6px",
                                        fontSize: "14px"
                                      }}
                                    />
                                    <input
                                      type="text"
                                      value={editingService.data.price}
                                      onChange={(e) => handleEditChange("price", e.target.value)}
                                      style={{
                                        width: "120px",
                                        padding: "8px 12px",
                                        border: "1px solid #ddd",
                                        borderRadius: "6px",
                                        fontSize: "14px"
                                      }}
                                    />
                                    <select
                                      value={editingService.data.category}
                                      onChange={(e) => handleEditChange("category", e.target.value)}
                                      style={{
                                        width: "140px",
                                        padding: "8px 12px",
                                        border: "1px solid #ddd",
                                        borderRadius: "6px",
                                        fontSize: "14px"
                                      }}
                                    >
                                      {categories.map(cat => (
                                        <option key={cat} value={cat}>{cat}</option>
                                      ))}
                                    </select>
                                    <div style={{ display: "flex", gap: "8px" }}>
                                      <button
                                        onClick={() => handleUpdateService(globalIndex, editingService.data)}
                                        style={{
                                          background: "#28a745",
                                          color: "white",
                                          border: "none",
                                          padding: "6px 12px",
                                          borderRadius: "4px",
                                          cursor: "pointer",
                                          fontSize: "12px"
                                        }}
                                      >
                                        Save
                                      </button>
                                      <button
                                        onClick={cancelEditing}
                                        style={{
                                          background: "#6c757d",
                                          color: "white",
                                          border: "none",
                                          padding: "6px 12px",
                                          borderRadius: "4px",
                                          cursor: "pointer",
                                          fontSize: "12px"
                                        }}
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  </div>
                                                        ) : (
                                  // View mode
                                  <>
                                    {/*Grids */}
                                    <Grid
                                      container
                                      columnSpacing={1}
                                      sx={{
                                        width: "100%",
                                        alignItems: "center",
                                        "& .MuiGrid-item": {
                                          display: "flex",
                                          justifyContent: "center",
                                        },
                                      }}
                                    >

                                      {/* Main Content */}
                                      <Grid 
                                        size={{ 
                                          xs: 12, 
                                          sm: 12, 
                                          md: 12, 
                                          lg: 5, 
                                          xl: 4 
                                        }} 
                                        item
                                        sx={{
                                          alignItems: "center",
                                          borderRight: {
                                            xs: null, 
                                            sm: null, 
                                            md: null, 
                                            lg: "2px solid #2E2D2D", 
                                            xl: "2px solid #2E2D2D" 
                                          },
                                          transition: " 0.3s ease" 
                                        }} 
                                      >

                                        <Text
                                          text={service.name}
                                          variant="historyDateTime"/>

                                      </Grid>
                                        
                                      {/* Main Content */}
                                      <Grid 
                                        size={{ 
                                          xs: 12, 
                                          sm: 12, 
                                          md: 12, 
                                          lg: 7, 
                                          xl: 8 
                                        }} 
                                        item
                                      >
                                        <Text
                                          text={service.price}
                                          variant="serviceLabels"/>
                                      
                                      </Grid>
                                      
                                    </Grid>
                                    
                                    {/* Success Message - Centered */}
                                    {showSuccessMessage && successServiceIndex === globalIndex && (
                                      <div style={{
                                        color: "#28a745",
                                        fontWeight: "bold",
                                        fontSize: "14px",
                                        padding: "4px 8px",
                                        backgroundColor: "#d4edda",
                                        border: "1px solid #c3e6cb",
                                        borderRadius: "4px",
                                        whiteSpace: "nowrap",
                                        position: "absolute",
                                        left: "50%",
                                        top: "50%",
                                        transform: "translate(-50%, -50%)",
                                        zIndex: 10
                                      }}>
                                        {successMessageType === "updated" ? "Updated" : "Added"}
                                      </div>
                                    )}
                                    
                                    <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                                      <Stack
                                        direction="row"
                                        spacing={1}
                                      >

                                      <Tooltip
                                              title="Edit"
                                              placement="top"
                                              arrow
                                            >
                                      <Box
                                        onClick={() => startEditing(globalIndex)}
                                        sx={{
                                          borderRadius: "50px",
                                          height: "40px",
                                          width: "40px",
                                          cursor: "pointer",
                                          ":hover": {
                                            backgroundColor: "rgba(46, 45, 45, 0.2)"
                                          }
                                        }}>
                                        <Icon
                                          src={require("../../assets/icons/edit_v2.png")}
                                          size="small"/>
                                      </Box>
                                      </Tooltip>

                                        <Tooltip
                                              title="Delete"
                                              placement="top"
                                              arrow
                                            >
                                      <Box
                                        onClick={() => handleDeleteService(globalIndex)}
                                        sx={{
                                          borderRadius: "50px",
                                          height: "40px",
                                          width: "40px",
                                          cursor: "pointer",
                                          ":hover": {
                                            backgroundColor: "rgba(46, 45, 45, 0.2)"
                                          }
                                        }}>
                                        <Icon
                                          src={require("../../assets/delete.png")}
                                          size="small"/>
                                      </Box>
                                      </Tooltip>
                                      </Stack>
                                    </div>
                                  </>
                                )}
                              </Stack>
                              </Box>
                            );
                          })}
                        </Box>
                      ))}
                    
                    </Box>
                      {/* Instructions */}
                    <div style={{ 
                      marginTop: "20px", 
                      padding: "16px", 
                      background: "#fff3cd", 
                      borderRadius: "8px",
                      border: "1px solid #ffeaa7"
                    }}>
                                    <p style={{ margin: 0, color: "#856404", fontSize: "14px" }}>
                        <strong>Instructions:</strong> Click the "Edit" icon to modify service names, prices, or categories. Click "Delete" icon to remove services. 
                        Use "Add Service" to create new services. For prices, enter numbers like "1000" or ranges like "1000-3000" - the system will automatically format with peso sign and commas. All changes are automatically saved to the database.
                      </p>
                                </div>
                  </Box>
                  

                </Grid>

                </Grid>

       {/* Delete Confirmation Modal */}
       {showDeleteConfirm && (
         <div style={{
           position: "fixed", top: 0, left: 0, width: "100%", height: "100%",
           backgroundColor: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center",
           zIndex: 1001
         }}>
           <div style={{
             backgroundColor: "#fff", padding: "30px", borderRadius: "12px", minWidth: "400px",
             textAlign: "center", boxShadow: "0 4px 20px rgba(0,0,0,0.15)"
           }}>
             <h3 style={{ margin: "0 0 20px 0", color: "#333" }}>Confirm Deletion</h3>
             <p style={{ margin: "0 0 25px 0", fontSize: "16px", color: "#666" }}>
               Are you sure you want to delete <strong>"{serviceToDelete?.service?.name}"</strong>?
             </p>
             <div style={{ display: "flex", gap: "15px", justifyContent: "center" }}>
               <button 
                 onClick={confirmDelete}
                 style={{
                   background: "#dc3545",
                   color: "white",
                   border: "none",
                   padding: "10px 25px",
                   borderRadius: "6px",
                   cursor: "pointer",
                   fontWeight: "600",
                   fontSize: "14px"
                 }}
               >
                 Yes, Delete
               </button>
               <button 
                 onClick={cancelDelete}
                 style={{
                   background: "#6c757d",
                   color: "white",
                   border: "none",
                   padding: "10px 25px",
                   borderRadius: "6px",
                   cursor: "pointer",
                   fontWeight: "600",
                   fontSize: "14px"
                 }}
               >
                 No, Cancel
               </button>
             </div>
           </div>
         </div>
       )}
          </Grid>

        </Grid>

       </Box>


                      {/* Delete Success Message Banner - Aligned with Services Table */}
                      {showDeleteSuccess && (
                        <div style={{
                          background: "#d4edda",
                          border: "1px solid #c3e6cb",
                          borderRadius: "8px",
                          padding: "12px 16px",
                          marginBottom: "24px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center"
                        }}>
                          <span style={{
                            color: "#155724",
                            fontWeight: "600",
                            fontSize: "16px"
                          }}>
                            "{deletedServiceName}" Deleted Successfully!
                          </span>
                        </div>
                      )}


    <SplashScreen
      isOpen={showCustomAlert}
      image={alertImage}
      button={alertButton}
      buttonType={alertButtonType}
      destination={alertLink}
      onClose={() => setShowCustomAlert(false)}/>
      
     </div>
   );
 };

export default Services;