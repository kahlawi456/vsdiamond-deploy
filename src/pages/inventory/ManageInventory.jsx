import React, { useState, useEffect } from "react";
import { getFirestore, doc, setDoc, onSnapshot, deleteDoc, getDoc, collection } from "firebase/firestore";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { getAuth, signOut, onAuthStateChanged } from "firebase/auth";
import { FaEllipsisV, FaEdit, FaTrash, FaEye } from "react-icons/fa";
import useUserRole from "../../hooks/useUserRole";

// Import Atoms
import ButtonComp from "../../components/UI/atoms/button/Button"
import SplashScreen from "../../components/UI/atoms/splash/SplashScreen"
import TextFieldComp from "../../components/UI/atoms/text-fields/TextField";

// Import Organisms
import Header from "../../components/UI/organisms/header/logged-in/HeaderLoggedIn"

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
          TableContainer,
          Table,
          TableHead,
          TableRow,
          TableCell,
          Paper,
          TableBody, 
          TableFooter,
          Pagination,
          Dialog,
          DialogTitle,
          DialogContent,
          DialogActions,
          IconButton,
          Snackbar,
          Alert } from "@mui/material"

// Import Organisms
import Sidebar from "../../components/UI/organisms/sidebar/Sidebar"

// Import Functions
import { fetchUserDetails } from "../../components/functions/fetchUserDetails";
import { notifyFirstUser } from "../../components/functions/notifyFirstUser";
import { redirectIfNotLoggedIn } from "../../components/functions/redirectIfNotLoggedIn";
import Icon from "../../components/UI/atoms/icon/Icon";

import instagram from "../../assets/caution.png"
import menu from "../../assets/burger_menu.png"

const ManageInventory = () => {
  // state variables
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingKey, setEditingKey] = useState(null);
  const [itemName, setItemName] = useState("");
  const [itemNo, setItemNo] = useState(null);
  const [pricePerUnit, setPricePerUnit] = useState("");
  const [quantity, setQuantity] = useState("");
  const [category, setCategory] = useState("");
  const [supplier, setSupplier] = useState("");
  const [status, setStatus] = useState("In Stock");
  const [inventoryList, setInventoryList] = useState([]);
  const [sortField, setSortField] = useState("itemNo");
  const [sortOrder, setSortOrder] = useState("asc");
  const [errorMessage, setErrorMessage] = useState("");
  const [errorOpen, setErrorOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
   setErrorOpen(Boolean(errorMessage));
 }, [errorMessage]);

  const [userDetails, setUserDetails] = useState(null);
  const navigate = useNavigate();
  const userRoleFromHook = useUserRole();
  const userRole = location.state?.userRole || userRoleFromHook || "DentistOwner";
  const auth = getAuth();
  const [openMenuKey, setOpenMenuKey] = useState(null);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [successItemKey, setSuccessItemKey] = useState(null);
  const [successMessageType, setSuccessMessageType] = useState(""); // "added" or "updated"
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);
  const [deletedItemName, setDeletedItemName] = useState("");

  const [showCustomAlert, setShowCustomAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [alertTitle, setAlertTitle] = useState("")
  const [alertImage, setAlertImage] = useState("");
  const [alertButton, setAlertButton] = useState("")
  const [alertButtonType, setAlertButtonType] = useState("false")
  const [alertLink, setAlertLink] = useState("")

  // Calculate total cost based on price per unit and quantity
  const totalCost = (parseFloat(pricePerUnit) || 0) * (parseInt(quantity) || 0);
  const db = getFirestore();

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  
  // Store unsubscribe functions for manual cleanup
  const [unsubscribeFunctions, setUnsubscribeFunctions] = useState([]);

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

  // Function to check if item name already exists (case-insensitive)
  const isItemNameExists = (name, excludeKey = null) => {
    return inventoryList.some(item => {
      const existingName = item.itemName.toLowerCase().trim();
      const newName = name.toLowerCase().trim();
      return existingName === newName && item.key !== excludeKey;
    });
  };

  // Fetch inventory data from Firebase on component mount
  useEffect(() => {
    const inventoryRef = collection(db, "inventory");
    const unsubscribe = onSnapshot(inventoryRef, (snapshot) => {
      const formatted = [];
      snapshot.forEach((doc) => {
        formatted.push({
          key: doc.id,
          ...doc.data(),
        });
      });
      // Sort by creation date (newest first) and then by update date
      formatted.sort((a, b) => {
        const aDate = a.updatedAt || a.createdAt || '';
        const bDate = b.updatedAt || b.createdAt || '';
        
        // If both have dates, compare them
        if (aDate && bDate) {
          return bDate.localeCompare(aDate); // Descending order (newest first)
        }
        
        // If only one has a date, prioritize the one with date
        if (aDate && !bDate) return -1; // a comes first
        if (!aDate && bDate) return 1;  // b comes first
        
        // If neither has a date, maintain original order (keep existing items at bottom)
        return 0;
      });
      setInventoryList(formatted);
    }, (error) => {
      // Silently handle permission errors during sign-out
      if (error.code === 'permission-denied') {
        console.log('Inventory listener stopped due to sign-out');
        return;
      }
      console.error('Error fetching inventory:', error);
    });
    
    // Store unsubscribe function for manual cleanup
    setUnsubscribeFunctions(prev => [...prev, unsubscribe]);
    
    return unsubscribe;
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

  // Handle form submission for adding or editing items
  const handleSubmit = async () => {
    // Clear any previous error messages
    setErrorMessage("");

    // Validate required fields
     if (!itemName.trim()) {
      setErrorMessage("Item name is required.");
      return;
    }

    if (!pricePerUnit || parseFloat(pricePerUnit) <= 0) {
      setErrorMessage("Price per unit must be greater than 0.");
      return;
    }

    if (!quantity || parseInt(quantity) <= 0) {
      setErrorMessage("Quantity must be greater than 0.");
      return;
    }

    // Check for duplicate item names
    if (isItemNameExists(itemName, editingKey)) {
      setErrorMessage("An item with this name already exists in the inventory.");
      return;
    }

    const keyFromName = itemName
      .trim()
      .replace(/[\/\s]+/g, "_")
      .replace(/[.#\[\]]/g, "")
      .toLowerCase();

    if (!keyFromName && !editingKey) {
      setErrorMessage("Item name produces an invalid key, please use a different name.");
      return;
    }


     const docId = editingKey ? editingKey : String(itemNo);

    try {
      // If creating, ensure the itemNo doc id doesn't already exist
      if (!editingKey) {
        const existing = await getDoc(doc(db, "inventory", docId));
        if (existing.exists()) {
          setErrorMessage(`An item with Item No ${docId} already exists.`);
          return;
        }
      }

      const itemData = {
        itemName: itemName.trim(),
        pricePerUnit: parseFloat(pricePerUnit),
        quantity: parseInt(quantity),
        totalCost,
        itemNo: itemNo !== null ? Number(itemNo) : undefined,
      };

      // Add timestamp fields
      if (!editingKey) {
        itemData.createdAt = new Date().toISOString(); // new item
      } else {
        itemData.updatedAt = new Date().toISOString(); // update
      }

      // Write to Firestore using itemNo as document id for new items (editingKey for updates)
      await setDoc(doc(db, "inventory", docId), itemData);

      // Close dialog and reset
      setIsModalOpen(false);
      resetForm();

      // Show success message
      setSuccessItemKey(docId);
      setSuccessMessageType(editingKey ? "updated" : "added");
      setShowSuccessMessage(true);
      setTimeout(() => {
        setShowSuccessMessage(false);
        setSuccessItemKey(null);
        setSuccessMessageType("");
      }, 3000);
    } catch (error) {
      console.error("Error saving inventory item:", error);
      setErrorMessage(error?.message || "Failed to save item. Check console for details.");
    }
  };

  // Handle edit button click
  const handleEdit = (item) => {
    setEditingKey(item.key);
    setItemName(item.itemName);
    setPricePerUnit(item.pricePerUnit.toString());
    setQuantity(item.quantity.toString());
    setItemNo(item.itemNo !== undefined ? item.itemNo : null);
    setErrorMessage("");
    setIsModalOpen(true);
  };

  // Handle delete button click
  const handleDelete = (key) => {
    const item = inventoryList.find(item => item.key === key);
    setItemToDelete(item);
    setShowDeleteConfirm(true);
    handleMenuClose();
  };

  // Handle actual deletion
  const confirmDelete = () => {
    if (itemToDelete) {
      deleteDoc(doc(db, "inventory", itemToDelete.key));
      setShowDeleteConfirm(false);
      setDeletedItemName(itemToDelete.itemName);
      setItemToDelete(null);
      
      // Show success message
      setShowDeleteSuccess(true);
      // Hide success message after 3 seconds
      setTimeout(() => {
        setShowDeleteSuccess(false);
        setDeletedItemName("");
      }, 3000);
    }
  };

  // Handle cancel deletion
  const cancelDelete = () => {
    setShowDeleteConfirm(false);
    setItemToDelete(null);
  };

  // Reset form fields
  const resetForm = () => {
    setItemName("");
    setPricePerUnit("");
    setQuantity("");
    setItemNo(null);
    setEditingKey(null);
    setErrorMessage("");
  };

  // Handle modal close
  const handleModalClose = () => {
    setIsModalOpen(false);
    resetForm();
  };

  // Handle logout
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
    setInventoryList([]);
    setUserDetails(null);
    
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

  const handleMenuOpen = (key) => setOpenMenuKey(key);
  const handleMenuClose = () => setOpenMenuKey(null);
  
  // sorting helper
  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(prev => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
    setCurrentPage(1);
  };

  // derive sorted inventory (memoized)
  const sortedInventory = React.useMemo(() => {
    const arr = [...inventoryList];
    arr.sort((a, b) => {
      const getVal = (item) => {
        if (sortField === "itemNo") return Number(item.itemNo ?? 0);
        if (sortField === "itemName") return (item.itemName || "").toLowerCase();
        if (sortField === "pricePerUnit") return Number(item.pricePerUnit || 0);
        if (sortField === "quantity") return Number(item.quantity || 0);
        if (sortField === "totalCost") return Number(item.totalCost || 0);
        return item[sortField] ?? "";
      };
      const va = getVal(a);
      const vb = getVal(b);
      if (va < vb) return sortOrder === "asc" ? -1 : 1;
      if (va > vb) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });
    return arr;
  }, [inventoryList, sortField, sortOrder]);

  // Pagination logic (use sortedInventory)
  const totalPages = Math.ceil(sortedInventory.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentItems = sortedInventory.slice(startIndex, endIndex);
  
  // Handle page change
  const handlePageChange = (page) => {
    setCurrentPage(page);
    handleMenuClose(); // Close any open menus when changing pages
  };
  
  // Reset to first page when inventory list changes
  useEffect(() => {
    setCurrentPage(1);
  }, [inventoryList.length]);
  useEffect(() => {
    if (isModalOpen && !editingKey) {
      // Find the lowest positive integer (starting at 1) not currently used as an itemNo.
      // This fills any gaps (e.g. if 1,2,4 exist, new itemNo => 3).
      const used = new Set(
        inventoryList
          .map(i => i.itemNo)
          .filter(n => n !== undefined && n !== null && !Number.isNaN(Number(n)))
          .map(Number)
      );
      let candidate = 1;
      while (used.has(candidate)) candidate += 1;
      setItemNo(candidate);
    }
  }, [isModalOpen, editingKey, inventoryList]);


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
                    page="Inventory"
                    setIsModalOpen={setIsModalOpen}
                  />

                  {/* Main Content Area */}
                  <Box 
                    sx={{
                      flex: 1,
                      background: "#FDF9F3",
                      // padding: "0px 0 20px 0"
                    }}>

                      <Box
                        sx={{
                          maxWidth: "100%",
                          margin: "0 auto",
                          padding: "0 20px"
                        }}>

                        {/* Table Container */}
                      <TableContainer
                        component={Paper}
                          sx={{
                            // borderRadius: "10px",
                            boxShadow: "0px 2px 8px .5px #59544A",
                            maxHeight: "650px",
                            minHeight:"650px",
                            // padding: "20px",
                            marginTop: "20px",
                            borderRadius: "20px",
                            // backgroundColor: "#C5A572",
                        }}>

                        <Table
                          aria-label="simple table"
                          stickyHeader
                          stickyFooter
                          sx={{
                            padding: "0 20px 0 20px",
                            tableLayout: "fixed",
                            width: "100%",
                          }}
                        >

                          {/* Table Head */}
                          <TableHead>
                            <TableRow
                            sx={{
                              // backgroundColor: "mediumaquamarine"
                              // padding: "20px"
                            }}>
                              <TableCell
                                onClick={() => handleSort("itemNo")}
                                sx={{
                                 borderBottom : "2px solid rgba(89, 84, 74, 1)",
                                  color: "rgba(44, 37, 30, .8)",
                                  padding: "30px 10px 20px 10px",
                                  fontWeight: "600",
                                  cursor: "pointer",
                                  userSelect: "none",
                                  gap: 1
                                }}
                              >
                                Item No
                                <Box component="span" sx={{ fontSize: 12, color: "text.secondary" }}>
                                  {sortField === "itemNo" ? (sortOrder === "asc" ? " ▲" : " ▼") : ""}
                                </Box>
                              </TableCell>

                              <TableCell
                                onClick={() => handleSort("itemName")}
                                sx={{
                                  borderBottom : "2px solid rgba(89, 84, 74, 1)",
                                  color: "rgba(44, 37, 30, .8)",
                                  padding: "30px 10px 20px 10px",
                                  fontWeight: "600",
                                  cursor: "pointer",
                                  userSelect: "none",
                                  gap: 1
                                }}
                              >
                                Item Name
                                <Box component="span" sx={{ fontSize: 12, color: "text.secondary" }}>
                                  {sortField === "itemName" ? (sortOrder === "asc" ? " ▲" : " ▼") : ""}
                                </Box>
                              </TableCell>


                              <TableCell
                                onClick={() => handleSort("pricePerUnit")}
                                sx={{
                                  borderBottom : "2px solid rgba(89, 84, 74, 1)",
                                  color: "rgba(44, 37, 30, .8)",
                                  padding: "30px 10px 20px 10px",
                                  fontWeight: "600",
                                  cursor: "pointer",
                                  userSelect: "none",
                                  gap: 1
                                }}
                              >
                                Price per Unit
                                <Box component="span" sx={{ fontSize: 12, color: "text.secondary" }}>
                                  {sortField === "pricePerUnit" ? (sortOrder === "asc" ? " ▲" : " ▼") : ""}
                                </Box>
                              </TableCell>

                              <TableCell
                                onClick={() => handleSort("quantity")}
                                sx={{
                                  borderBottom : "2px solid rgba(89, 84, 74, 1)",
                                  color: "rgba(44, 37, 30, .8)",
                                  padding: "30px 10px 20px 10px",
                                  fontWeight: "600",
                                  cursor: "pointer",
                                  userSelect: "none",
                                  gap: 1
                                }}
                              >
                                Quantity
                                <Box component="span" sx={{ fontSize: 12, color: "text.secondary" }}>
                                  {sortField === "quantity" ? (sortOrder === "asc" ? " ▲" : " ▼") : ""}
                                </Box>
                              </TableCell>


                              <TableCell
                                onClick={() => handleSort("totalCost")}
                                sx={{
                                  borderBottom : "2px solid rgba(89, 84, 74, 1)",
                                  color: "rgba(44, 37, 30, .8)",
                                  padding: "30px 10px 20px 10px",
                                  fontWeight: "600",
                                  cursor: "pointer",
                                  userSelect: "none",
                                  gap: 1
                                }}
                              >
                                Cost
                                <Box component="span" sx={{ fontSize: 12, color: "text.secondary" }}>
                                  {sortField === "totalCost" ? (sortOrder === "asc" ? " ▲" : " ▼") : ""}
                                </Box>
                              </TableCell>


                              <TableCell
                                sx={{
                                  borderBottom : "2px solid rgba(89, 84, 74, 1)",
                                  color: "rgba(44, 37, 30, .8)",
                                  padding: "30px 10px 20px 10px",
                                  fontWeight: "600"
                                }}>
                              </TableCell>
                            </TableRow>
                          </TableHead>

                           <TableBody>
                            {currentItems.map((item) => (
                              <TableRow
                                key={item.key}
                                sx={{
                                  ":hover": {
                                    backgroundColor: "rgba(46, 45, 45, 0.1)"
                                  }
                                }}>
                                <TableCell
                                  sx={{
                                    borderBottom: "none",
                                    padding: '20px 10px 10px 10px',
                                    width: 80,
                                    fontWeight: 600
                                  }}>
                                  {item.itemNo !== undefined && item.itemNo !== null
                                    ? String(Number(item.itemNo)).padStart(4, "0")
                                    : "-"}
                                </TableCell>

                                <TableCell
                                  sx={{
                                    borderBottom: "none",
                                    padding: '20px 10px 10px 10px',
                                  }}>{item.itemName}
                                </TableCell>
                                <TableCell
                                  sx={{
                                    borderBottom: "none",
                                    padding: '20px 10px 10px 10px',
                                  }}>₱ {Number(item.pricePerUnit).toLocaleString("en-US", {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })}
                                </TableCell>
                                <TableCell
                                  sx={{
                                    borderBottom: "none",
                                    padding: '20px 10px 10px 10px',
                                  }}>{item.quantity}
                                </TableCell>
                                <TableCell
                                  sx={{
                                    borderBottom: "none",
                                    padding: '20px 10px 10px 10px',
                                  }}>₱ {Number(item.totalCost).toLocaleString("en-US", {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })}
                                </TableCell>
                                <TableCell
                                  sx={{
                                    borderBottom: "none",
                                    padding: '20px 10px 10px 10px',
                                    display: "flex",
                                    justifyContent: "flex-end",
                                    gap: 1,
                                    alignItems: "center"
                                  }}>

                                  {/* Edit */}
                                  <button
                                    onClick={() => handleEdit(item)}
                                    title="Edit"
                                    style={{
                                      width: 36,
                                      height: 36,
                                      borderRadius: "50%",
                                      border: "1px solid rgba(89,84,74,0.12)",
                                      background: "#fff",
                                      display: "inline-flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      cursor: "pointer"
                                    }}
                                  >
                                    <FaEdit size={14} color="#2E2D2D" />
                                  </button>

                                  {/* Delete */}
                                  <button
                                    onClick={() => handleDelete(item.key)}
                                    title="Delete"
                                    style={{
                                      width: 36,
                                      height: 36,
                                      borderRadius: "50%",
                                      border: "1px solid rgba(89,84,74,0.12)",
                                      background: "#fff",
                                      display: "inline-flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      cursor: "pointer"
                                    }}
                                  >
                                    <FaTrash size={14} color="#d32f2f" />
                                  </button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>

                          {/* Table Footer */}
                          <TableFooter>
                            <TableRow
                            sx={{
                              position: "sticky",  
                              bottom: 0,            
                              backgroundColor: "#FEFEFE",
                              zIndex: 2,            
                            }}>
                              <TableCell
                                colSpan={6}
                                align="center"
                                sx={{
                                  borderBottom: "none",
                                  borderTop : "1px solid rgba(89, 84, 74, 1)",
                                  color: "rgba(44, 37, 30, .8)",
                                  padding: "30px 10px",
                                  fontWeight: "600",
                                  fontSize: "14px"
                                }}>Grand Total: ₱ {inventoryList
                                    .reduce((acc, item) => acc + (item.totalCost || 0), 0)
                                    .toLocaleString("en-US", {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })}
                              </TableCell>
                            </TableRow>
                          </TableFooter>
                          
                        </Table>  

                      </TableContainer>
 <div style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                gap: "8px",
                marginTop: "20px",
                padding: "20px 0"
              }}>

                <Pagination
                  count={totalPages}
                  page={currentPage}
                  onChange={(e, page) => handlePageChange(page)}
                  shape="rounded"
                  variant="outlined"
                  siblingCount={1}
                  boundaryCount={2}
                  color="primary"
                  sx={{
                    "& .MuiPaginationItem-root": {
                      fontWeight: 600,
                      fontSize: "16px",
                      borderRadius: "6px",
                      minWidth: "40px",
                      border: "1px solid #C5A572",
                      backgroundColor: "#FEFEFE",
                                  minHeight: "40px",  
                    "&.Mui-selected": {
                      backgroundColor: "#2E2D2D"
                    },
                    },
                  }}
                />
</div>
                        {/* Delete Success Message Banner */}
                        {showDeleteSuccess && (
                          <div style={{
                            background: "#d4edda",
                            color: "#155724",
                            padding: "12px 24px",
                            borderRadius: "8px",
                            fontSize: "16px",
                            fontWeight: "500",
                            boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                            textAlign: "center",
                            margin: "20px 0",
                            border: "1px solid #c3e6cb"
                          }}>
                            "{deletedItemName}" Deleted Successfully!
                          </div>
                        )}

                     {isModalOpen && (
  <Dialog
    open={isModalOpen}
    onClose={handleModalClose}
    fullWidth
    maxWidth="xs"
    sx={{
      "& .MuiDialog-paper": {
        mt: "80px",                      
        width: "min(84vw, 480px)",       
        maxWidth: "480px",
      }
    }}
    PaperProps={{
      sx: {
        borderRadius: 3,
        overflow: "visible",
        bgcolor: "#FDF9F3",
        boxShadow: "0 18px 60px rgba(44,37,30,0.14)",
        p: 0,
        minHeight: "520px",
      },
    }}
    aria-labelledby="inventory-dialog-title"
  >
    <DialogTitle
      id="inventory-dialog-title"
      sx={{
        bgcolor: "#FDF9F3",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        px: 3,
        py: 2,
      }}
    >
      <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
        <Avatar sx={{ bgcolor: "#C5A572", width: 56, height: 56 }}>
          <Icon src={instagram} size="small" />
        </Avatar>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700, fontSize: 18 }}>
            {editingKey ? "Edit Item" : "Add Item"}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            {editingKey ? "Update this inventory item" : "Enter item details to add to inventory"}
          </Typography>
        </Box>
      </Box>

      <IconButton
        onClick={handleModalClose}
        size="small"
        sx={{
          width: 36,
          height: 36,
          border: "1px solid rgba(44,37,30,0.06)",
          bgcolor: "#fff",
          color: "#2E2D2D",
          "&:hover": { bgcolor: "#C5A572", color: "#FEFEFE" },
        }}
        aria-label="close"
      >
        ✕
      </IconButton>
    </DialogTitle>

    <DialogContent
      sx={{
        pt: 2,
        px: 3,
        pb: 3,
        bgcolor: "#FEFEFE",
        display: "flex",
     flexDirection: { xs: "column", sm: "row" }, // column on mobile, row on wider screens
       alignItems: { xs: "stretch", sm: "flex-start" },
       justifyContent: "space-between",
       gap: 3,
       minHeight: "420px",
       overflowX: "auto",
      }}
    >
      <Box
        component="form"
        onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}
        sx={{
          width: "100%",
          maxWidth: 420,
          mx: "auto",
        }}
      >
        <Grid container spacing={2} direction="column">
          <Grid item xs={12}>
            <TextFieldComp
              label="Item No"
              value={itemNo !== null ? String(itemNo).padStart(4, "0") : ""}
              readOnly
              state={true}
              onChange={() => {}} // readOnly - no-op
              nonClickable={true}
            />
          </Grid>

          <Grid item xs={12}>
            <TextFieldComp
              label="Item Name"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              requires
            />
          </Grid>

          <Grid item xs={12}>
            <TextFieldComp
              label="Price per Unit"
              type="number"
              value={pricePerUnit}
              onChange={(e) => setPricePerUnit(e.target.value)}
              requires
              helperText="₱ per unit"
            />
          </Grid>

          <Grid item xs={12}>
            <TextFieldComp
              label="Quantity"
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              requires
            />
          </Grid>

          <Grid item xs={12}>
            <Box sx={{ mt: 0.5, p: 2, borderRadius: 1, bgcolor: "#FBFAF7", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Typography variant="subtitle2" color="text.secondary">Total Cost</Typography>
              <Typography variant="h6" sx={{ fontWeight: 700, color: "#2E2D2D" }}>
                ₱ {Number(totalCost || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </Box>
    </DialogContent>

    <DialogActions sx={{ px: 3, pb: 3, pt: 0, bgcolor: "#FEFEFE", justifyContent: "center", gap: 2 }}>
      <Button
        onClick={handleSubmit}
        variant="contained"
        sx={{
          backgroundColor: "#C5A572",
          color: "#FEFEFE",
          textTransform: "none",
          minWidth: 120,
          py: 1,
          "&:hover": { backgroundColor: "#A68B6E" }
        }}
      >
        {editingKey ? "Update" : "Submit"}
      </Button>

      <Button
        onClick={handleModalClose}
        variant="outlined"
        sx={{
          textTransform: "none",
          borderColor: "rgba(44,37,30,0.12)",
          color: "#2E2D2D",
          minWidth: 120,
          bgcolor: "#fff",
          py: 1
        }}
      >
        Cancel
      </Button>
    </DialogActions>
  </Dialog>
)}
                       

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
                                Are you sure you want to delete <strong>"{itemToDelete?.itemName}"</strong>?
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

                      </Box>

                    </Box>
                  
                </Stack>

              </Box>

            </Grid>

          </Grid>  

      </Box>

    
    <Snackbar
     open={errorOpen}
     autoHideDuration={4000}
     onClose={() => { setErrorOpen(false); setErrorMessage(""); }}
     anchorOrigin={{ vertical: "top", horizontal: "center" }}
   >
     <Alert
       onClose={() => { setErrorOpen(false); setErrorMessage(""); }}
       severity="error"
       sx={{ width: "100%" }}
       variant="filled"
     >
       {errorMessage}
     </Alert>
   </Snackbar>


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

export default ManageInventory;