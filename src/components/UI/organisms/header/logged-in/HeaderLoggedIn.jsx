// Import React Systems
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";

// Import Atoms
import ButtonComp from "../../../atoms/button/Button"
import Text from "../../../atoms/text/Text"

// Import Molecules
import Notification from "../../../molecules/notification/Notification";
import Search from "../../../molecules/search/Search";

// Imports MUI Components
import {  
  Box,
  Stack,
  Typography,
  CircularProgress,
  Button,
  Drawer,
  List,
  Divider,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Tooltip,
} from "@mui/material"
import InboxIcon from '@mui/icons-material/MoveToInbox';
import MailIcon from '@mui/icons-material/Mail';

// Import Assets
import user from "../../../../../assets/user.png"
import profile from "../../../../../assets/user.png"

// Import Atoms
import Icon from "../../../atoms/icon/Icon"

// Import Functions
import { fetchUserDetails } from "../../../../functions/fetchUserDetails"
import { resetInventoryForm } from "../../../../functions/resetInventoryForm"

import "./styles.css"
import Sidebar from "../../sidebar/Sidebar";

const HeaderLoggedIn = ({ 
  count, 
  page,
  setShowNotifications,
  unreadCount,
  showNotifications,
  notifications,
  setNotifications,
  setShowNotificationsModal,
  setIsModalOpen,
  handleSearch,
  searchTerm,
  onAdd,
  check
}) => {

  const navigate = useNavigate();
  const [editingKey, setEditingKey] = useState(null);
  const [itemName, setItemName] = useState("");
  const [pricePerUnit, setPricePerUnit] = useState("");
  const [quantity, setQuantity] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
    const [menuOpen, setMenuOpen] = useState(false);

  const [userDetails, setUserDetails] = useState(null);
  const [isScheduleAppointmentLoading, setIsScheduleAppointmentLoading] = useState(false);
  const [isManageAppointmentLoading, setIsManageAppointmentLoading] = useState(false);

  const [open, setOpen] = React.useState(false);

  const toggleDrawer = (newOpen) => () => {
    setOpen(newOpen);
  };

  const handleHamburgerToggle = (e) => {
    setMenuOpen(e.target.checked);
  };

  // Handle Schedule Appointment button click
  const handleScheduleAppointmentClick = async () => {
    setIsScheduleAppointmentLoading(true);
    
    // Add a small delay to show loading state
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Reset loading state after navigation
    setIsScheduleAppointmentLoading(false);
    navigate("/patient-appointment-booking", { replace: true });
  };

  // Handle Manage Appointment button click
  const handleManageAppointmentClick = async () => {
    setIsManageAppointmentLoading(true);
    
    // Add a small delay to show loading state
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Navigate to manage appointment page
    window.location.href = "/manage-appointment";
    
    // Reset loading state after navigation
    setIsManageAppointmentLoading(false);
  };

  const DrawerList = (
    <Sidebar
      fName={userDetails?.firstName}
      lName={userDetails?.lastName}
      email={userDetails?.email}
    />
  );

  // UseEffects
  useEffect(() => {
    const details = fetchUserDetails(setUserDetails);
    return () => {
      details && details();
    };
  }, []);

  // Don't render anything until userDetails is loaded to prevent flashing
  if (!userDetails) {
    return (
      <div>
        <Box
          sx={{
            backgroundColor: "#FEFEFE",
            borderBottom: "1px solid rgba(89, 84, 75, .2)",
            padding: "20px 30px",
            display: "flex",
            justifyContent: "center",
            alignItems: "center"
          }}>
          <CircularProgress size={24} sx={{ color: "#C5A572" }} />
        </Box>
      </div>
    );
  }

  return (
    <div>
      {/* Schedule Appointment Button*/}
      {userDetails?.role === "Patient" ? (

        // Patient Header
        <>

          {count === 1 ? (
            <Box
              sx={{
                // width: "100%",
                // backgroundColor: "#000000",
                backgroundColor: 
                  page === "Appointment Page" ? "#2E2D2D" :
                   "#FEFEFE",
                borderBottom: "1px solid rgba(89, 84, 75, .2)",
                padding: 
                  page === "Appointment Page" ? null :
                   "30px",
              }}>

              {page !== "Appointment Page" ? (
                
              <Text
                text={page}
                variant="headerh1"
              />
              ) : (
                <>
                              <Box
                sx={{
                  textDecoration: "none",
                  // backgroundColor: "burlywood",
                  display: "flex",
                  flexDirection: "row"
                }}>

          <Link to={"/dashboard"}className="link">
            <Stack
              direction="row"
              spacing={0}
              sx={{
                alignItems: "center",
                  display: "flex",
                  flexDirection: "row",
                  textDecoration: "none",
                  padding: "5px 20px"
              }}>

                <Icon
                  src={require("../../../../../assets/back_light.png")}
                  size="large-no-margin"/>
              
            
              <Typography 
                variant="h2"
                sx={{
                  color: "#FDF9F3",
                  fontSize: "14px",
                  fontWeight: "300",
                  padding: "15px 10px",
                  textDecoration: "none",
                }}
              >Back to Dashboard</Typography>

            </Stack>
          </Link>
          </Box>
                </>
              )}

            </Box>
          ) : count === 2 ? (
            <Box
              sx={{
                // width: "100%",
                // backgroundColor: "#000000",
                backgroundColor: "#FEFEFE",
                borderBottom: "1px solid rgba(89, 84, 75, .2)",
                padding: {
                  xs : check === 0 ? "30px" : "18px 10px 18px 20px",
                  sm : check === 0 ? "30px" : "18px 40px 18px 25px",
                  md : check === 0 ? "30px" : "18px 40px 18px 30px",
                  lg : check === 0 ? "30px" : "18px 40px 18px 30px",
                  xl : check === 0 ? "30px" : "18px 40px 18px 30px",
                }
                  
              }}>

              <Stack
                direction="row"
                spacing={{
                  xs : 1,
                  sm : 2,
                  md : null,
                  lg : null,
                  xl : null,
                }}
                sx={{
                  justifyContent: {
                    xs : null,
                    sm : null,
                    md : "space-between",
                    lg : "space-between",
                    xl : "space-between",
                  },
                  padding: {
                    xs : null,
                    sm : null,
                    md : null,
                    lg : null,
                    xl : null,
                  },
                  alignItems: "center"
                }}>
                <Stack
                direction="row"
                spacing={{
                  xs : 1,
                  sm : 2,
                  md : null,
                  lg : null,
                  xl : null,
                }}
                sx={{
                  alignItems: "center",
                  padding: {
                    xs : null,
                    sm : null,
                    md : "15px 0",
                    lg : null,
                    xl : null,
                  }
                }}>
          <Tooltip title="Menu" arrow>
            <Box
              display={{
                xs: "flex",
                sm: "flex",
                md: "none",
                lg: "none",
                xl: "none",
              }}
              onClick={toggleDrawer(true)}
            >
              <label className="hamburger-logged-in">
                <input type="checkbox"/>
                <svg viewBox="0 0 32 32">
                  <path
                    className="line line-top-bottom-logged-in"
                    d="M27 10 13 10C10.8 10 9 8.2 9 6 9 3.5 10.8 2 13 2 15.2 2 17 3.8 17 6L17 26C17 28.2 18.8 30 21 30 23.2 30 25 28.2 25 26 25 23.8 23.2 22 21 22L7 22"
                  ></path>
                  <path className="line-logged-in" d="M7 16 27 16"></path>
                </svg>
              </label>
            </Box>
          </Tooltip>
                <Drawer
                  display={{
                    xs : "flex",
                    sm : "flex",
                    md : "none",
                    lg : "none",
                    xl : "none",
                  }}
                  open={open} 
                  onClose={toggleDrawer(false)}>
                  {DrawerList}
                </Drawer>

                <Text
                  text={page}
                  variant="headerh1"
                />
</Stack>
                  <Box
                    sx={{
                      display: {
                        xs: "none",
                        sm: "none",
                        md: "none",
                        lg: "block",
                        xl: "block",
                      }
                    }}
                  >
                {check !== 0 && (
                  <Search
                    handleSearch={handleSearch}
                    value={searchTerm}/>
                )}
                </Box>
                </Stack>

              </Box>
          ) : (
            <Box
              sx={{
                // width: "100%",
                // backgroundColor: "#000000",
                backgroundColor: "#FEFEFE",
                borderBottom: "1px solid rgba(89, 84, 75, .2)",
                padding: "20px 30px"
              }}>

              <Stack
                direction="row"
                sx={{
                  justifyContent: "space-between",
                  alignItems: "center"
                }}>
                
          <Tooltip title="Menu" arrow>
            <Box
              display={{
                xs: "flex",
                sm: "flex",
                md: "none",
                lg: "none",
                xl: "none",
              }}
              onClick={toggleDrawer(true)}
            >
              <label className="hamburger-logged-in">
                <input type="checkbox"/>
                <svg viewBox="0 0 32 32">
                  <path
                    className="line line-top-bottom-logged-in"
                    d="M27 10 13 10C10.8 10 9 8.2 9 6 9 3.5 10.8 2 13 2 15.2 2 17 3.8 17 6L17 26C17 28.2 18.8 30 21 30 23.2 30 25 28.2 25 26 25 23.8 23.2 22 21 22L7 22"
                  ></path>
                  <path className="line-logged-in" d="M7 16 27 16"></path>
                </svg>
              </label>
            </Box>
          </Tooltip>
                <Drawer
                  display={{
                    xs : "flex",
                    sm : "flex",
                    md : "none",
                    lg : "none",
                    xl : "none",
                  }} 
                  open={open} 
                  onClose={toggleDrawer(false)}>
                  {DrawerList}
                </Drawer>

                <Text
                  text="Dashboard"
                  variant="headerh1"/>
                <Box>
                <Stack
                  direction="row"
                  spacing={3}
                  sx={{
                    alignItems: "center",
                  }}>

                  <Notification
                    setShowNotifications={setShowNotifications}
                    unreadCount={unreadCount}
                    showNotifications={showNotifications}
                    notifications={notifications}
                    setNotifications={setNotifications}
                    setShowNotificationsModal={setShowNotificationsModal}/>

                  <Box
                    sx={{
                      display: {
                        xs: "none",
                        sm: "none",
                        md: "block",
                        lg: "block",
                        xl: "block",
                      }
                    }}
                  >
                  <Button
                    variant="contained"
                    onClick={handleScheduleAppointmentClick}
                    disabled={isScheduleAppointmentLoading}
                    sx={{
                      backgroundColor: "#C5A572",
                      color: "#FDF9F3",
                      border: "1px solid #C5A572",
                      padding: "10px 20px",
                      borderRadius: "5px",
                      cursor: isScheduleAppointmentLoading ? "not-allowed" : "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      textTransform: "none",
                      fontWeight: "bold",
                      fontSize: "14px",
                      "&:hover": {
                        backgroundColor: "#B8955A",
                        borderColor: "#B8955A",
                      },
                      "&:disabled": {
                        backgroundColor: "#E0D6C3",
                        borderColor: "#E0D6C3",
                        color: "#999",
                      },
                    }}
                  >
                    {isScheduleAppointmentLoading ? (
                      <>
                        <CircularProgress size={16} sx={{ color: "#FDF9F3" }} />
                        <span>Schedule Appointmentss</span>
                      </>
                    ) : (
                      "Schedule Appointment"
                    )}
                  </Button>
                    
                  </Box>

                </Stack>
                </Box>

              </Stack>

            </Box>
          )}

        </>
      ) : (

        // Personnel Header
        <>

          {count === 1 ? (
            <Box
              sx={{
                // width: "100%",
                // backgroundColor: "#000000",
                backgroundColor: 
                  page === "Appointment Page" ? "#2E2D2D" :
                   "#FEFEFE",
                borderBottom: "1px solid rgba(89, 84, 75, .2)",
                padding: 
                  page === "Appointment Page" ? null :
                   "30px",
              }}>

              {page !== "Appointment Page" ? (
                
              <Text
                text={page}
                variant="headerh1"
              />
              ) : (
                <>
                              <Box
                sx={{
                  textDecoration: "none",
                  // backgroundColor: "burlywood",
                  display: "flex",
                  flexDirection: "row"
                }}>

          <Link to={"/dashboard"}className="link">
            <Stack
              direction="row"
              spacing={0}
              sx={{
                alignItems: "center",
                  display: "flex",
                  flexDirection: "row",
                  textDecoration: "none",
                  padding: "5px 20px"
              }}>

                <Icon
                  src={require("../../../../../assets/back_light.png")}
                  size="large-no-margin"/>
              
            
              <Typography 
                variant="h2"
                sx={{
                  color: "#FDF9F3",
                  fontSize: "14px",
                  fontWeight: "300",
                  padding: "15px 10px",
                  textDecoration: "none",
                }}
              >Back to Dashboard</Typography>

            </Stack>
          </Link>
          </Box>
                </>
              )}

            </Box>
          ) : count === 2 ? (
            page === "Inventory" ? (
              <Box
                sx={{
                  // width: "100%",
                  // backgroundColor: "#000000",
                  backgroundColor: "#FEFEFE",
                  borderBottom: "1px solid rgba(89, 84, 75, .2)",
                  padding: "20px 30px",
                }}>

                <Stack
                  direction="row"
                  sx={{
                    justifyContent: "space-between",
                    // padding: "15px 30px",
                    alignItems: "center"
                  }}>

                  <Text
                    text={page}
                    variant="headerh1"
                  />

                  <ButtonComp
        buttonId="inventory"        
        label="Add Item"
        variant="contained"
        setIsModalOpen={setIsModalOpen}
      />

                </Stack>

              </Box>
            ) : page === "Personnel Management" ? (
              <Box
                sx={{
                  // width: "100%",
                  // backgroundColor: "#000000",
                  backgroundColor: "#FEFEFE",
                  borderBottom: "1px solid rgba(89, 84, 75, .2)",
                  padding: "17.5px 30px 17.5px",
                }}>

                <Stack
                  direction="row"
                  sx={{
                    justifyContent: "space-between",
                    // padding: "15px 30px",
                    alignItems: "center"
                  }}>

                  <Text
                    text={page}
                    variant="headerh1"
                  />

                  <ButtonComp
                    read={false}
                    label="Add Personnel"
                    color="dark"
                    logout={true}
                    type="iconned"
                    personnel={true}
                    inventory={true}
                    setIsModalOpen={setIsModalOpen}
                  />

                </Stack>

              </Box>
            ) : page === "Services" ? (
              <Box
                sx={{
                  // width: "100%",
                  // backgroundColor: "#000000",
                  backgroundColor: "#FEFEFE",
                  borderBottom: "1px solid rgba(89, 84, 75, .2)",
                  padding: "22.5px 40px 22.5px 30px"
                }}>

                <Stack
                  direction="row"
                  sx={{
                    justifyContent: "space-between",
                    // padding: "15px 30px",
                    alignItems: "center"
                  }}>

                  <Text
                    text={page}
                    variant="headerh1"
                  />

                  <ButtonComp
                    buttonId="service"
                    variant="contained"
                    noElevate={true}
                    noRipple={true}
                    label="Add Service"
                    color="light"
                    paddings="default"
                    background="default"
                    font="default"
                    weight="default"
                    transform="default"
                    hoverTextColor="default"
                    hoverBackground="default"
                    hoverBorder="none"
                    noRead={false}
                    clickPass={onAdd}
                    type="default"
                    justify="default"
                    destination="none"
                    open={true}/>

                </Stack>

              </Box>
            ) : (
              <Box
                sx={{
                  // width: "100%",
                  // backgroundColor: "#000000",
                  backgroundColor: "#FEFEFE",
                  borderBottom: "1px solid rgba(89, 84, 75, .2)",
                  padding: "22.5px 40px 22.5px 30px"
                }}>

                <Stack
                  direction="row"
                  sx={{
                    justifyContent: "space-between",
                    // padding: "15px 30px",
                    alignItems: "center"
                  }}>

                  <Text
                    text={page}
                    variant="headerh1"
                  />

                  <Search
                    handleSearch={handleSearch}
                    value={searchTerm}/>

                </Stack>

              </Box>
            )
            
          ) : (
            <Box
              sx={{
                // width: "100%",
                // backgroundColor: "#000000",
                backgroundColor: "#FEFEFE",
                borderBottom: "1px solid rgba(89, 84, 75, .2)",
                padding: "20px 30px"
              }}>

              <Stack
                direction="row"
                sx={{
                  justifyContent: "space-between",
                  // padding: "15px 30px",
                  alignItems: "center"
                }}>

          <Tooltip title="Menu" arrow>
            <Box
              display={{
                xs: "flex",
                sm: "flex",
                md: "none",
                lg: "none",
                xl: "none",
              }}
              onClick={toggleDrawer(true)}
            >
              <label className="hamburger-logged-in">
                <input type="checkbox"/>
                <svg viewBox="0 0 32 32">
                  <path
                    className="line line-top-bottom-logged-in"
                    d="M27 10 13 10C10.8 10 9 8.2 9 6 9 3.5 10.8 2 13 2 15.2 2 17 3.8 17 6L17 26C17 28.2 18.8 30 21 30 23.2 30 25 28.2 25 26 25 23.8 23.2 22 21 22L7 22"
                  ></path>
                  <path className="line-logged-in" d="M7 16 27 16"></path>
                </svg>
              </label>
            </Box>
          </Tooltip>
                <Drawer
                  display={{
                    xs : "flex",
                    sm : "flex",
                    md : "none",
                    lg : "none",
                    xl : "none",
                  }} 
                  open={open} 
                  onClose={toggleDrawer(false)}>
                  {DrawerList}
                </Drawer>

                <Text
                  text="Dashboard"
                  variant="headerh1"/>

                <Stack
                  direction="row"
                  spacing={3}
                  sx={{
                    alignItems: "center",
                  }}>

                  <Notification
                    setShowNotifications={setShowNotifications}
                    unreadCount={unreadCount}
                    showNotifications={showNotifications}
                    notifications={notifications}
                    setNotifications={setNotifications}
                    setShowNotificationsModal={setShowNotificationsModal}/>

                  <Box
                    sx={{
                      display: {
                        xs: "none",
                        sm: "none",
                        md: "block",
                        lg: "block",
                        xl: "block",
                      }
                    }}
                  >
                  <Button
                    variant="contained"
                    onClick={handleManageAppointmentClick}
                    disabled={isManageAppointmentLoading}
                    sx={{
                      backgroundColor: "#C5A572",
                      color: "#FDF9F3",
                      border: "1px solid #C5A572",
                      padding: "10px 20px",
                      borderRadius: "25px",
                      cursor: isManageAppointmentLoading ? "not-allowed" : "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      textTransform: "none",
                      fontWeight: "bold",
                      fontSize: "14px",
                      "&:hover": {
                        backgroundColor: "#B8955A",
                        borderColor: "#B8955A",
                      },
                      "&:disabled": {
                        backgroundColor: "#E0D6C3",
                        borderColor: "#E0D6C3",
                        color: "#999",
                      },
                    }}
                  >
                    {isManageAppointmentLoading ? (
                      <>
                        <CircularProgress size={16} sx={{ color: "#FDF9F3" }} />
                        <span>Manage Appointment...</span>
                      </>
                    ) : (
                      "Manage Appointment"
                    )}
                  </Button>
                  </Box>

                </Stack>

              </Stack>

            </Box>
          )} 
        
        </>
      )}

    </div>
  );
};

export default HeaderLoggedIn;