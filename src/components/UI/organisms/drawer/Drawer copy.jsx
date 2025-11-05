import * as React from 'react';
import { styled, useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import MuiDrawer from '@mui/material/Drawer';
import MuiAppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import List from '@mui/material/List'
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import MenuIcon from '@mui/icons-material/Menu';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import InboxIcon from '@mui/icons-material/MoveToInbox';
import MailIcon from '@mui/icons-material/Mail';
import { Button, CssBaseline, Stack } from '@mui/material';
import Logo from '../../atoms/logo/Logo';
import Icon from '../../atoms/icon/Icon';
import Text from '../../atoms/text/Text';
import { Link } from "react-router-dom";

import ButtonComp from "../../atoms/button/Button"

// Import Molecule
import SidebarUserProfile from "../../molecules/sidebar/SidebarUserProfile";

const drawerWidth = 300;

const openedMixin = (theme) => ({
  width: drawerWidth,
  backgroundColor: "#2E2D2D",
  transition: theme.transitions.create('width', {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.enteringScreen,
  }),
  overflowX: 'hidden',
});

const closedMixin = (theme) => ({
  transition: theme.transitions.create('width', {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.leavingScreen,
  }),
  overflowX: 'hidden',
  backgroundColor: "#2E2D2D",
  width: `calc(${theme.spacing(7)} + 50px)`,
  [theme.breakpoints.up('sm')]: {
    width: `calc(${theme.spacing(10)} + 20px)`,
  },
});

const DrawerHeader = styled('div')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-end',
  padding: theme.spacing(0, 1),
  // necessary for content to be below app bar
  // ...theme.mixins.toolbar,
}));

const AppBar = styled(MuiAppBar, {
  shouldForwardProp: (prop) => prop !== 'open',
})(({ theme }) => ({
  zIndex: theme.zIndex.drawer + 1,
  transition: theme.transitions.create(['width', 'margin'], {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.leavingScreen,
  }),
  variants: [
    {
      props: ({ open }) => open,
      style: {
        marginLeft: drawerWidth,
        width: `calc(100% - ${drawerWidth}px)`,
        transition: theme.transitions.create(['width', 'margin'], {
          easing: theme.transitions.easing.sharp,
          duration: theme.transitions.duration.enteringScreen,
        }),
      },
    },
  ],
}));

const Drawer = styled(MuiDrawer, { shouldForwardProp: (prop) => prop !== 'open' })(
  ({ theme }) => ({
    width: drawerWidth,
    flexShrink: 0,
    whiteSpace: 'nowrap',
    boxSizing: 'border-box',
    variants: [
      {
        props: ({ open }) => open,
        style: {
          ...openedMixin(theme),
          '& .MuiDrawer-paper': openedMixin(theme),
        },
      },
      {
        props: ({ open }) => !open,
        style: {
          ...closedMixin(theme),
          '& .MuiDrawer-paper': closedMixin(theme),
        },
      },
    ],
  }),
);

export default function MiniDrawer() {
  const theme = useTheme();
  const [open, setOpen] = React.useState(true);

  const handleDrawerOpen = () => {
    setOpen(true);
  };

  const handleDrawerClose = () => {
    setOpen(false);
  };

  const boxStylesLogo = {
    margin: 
        open ? null : 
        "10px 0",
    width: "100%",
    textAlign: 
        !open ? "center" : 
        null,
  }

  const stackStylesProfile = {
    margin: "25px 20px"
  }

  return (
    <Box sx={{ display: 'flex', backgroundColor: "#2E2D2D" }}>
      <CssBaseline />
      <AppBar position="fixed" open={open}>
        <Toolbar>
            <IconButton
                disableRipple
                // color="inherit"
                aria-label="open drawer"
                // onClick={handleDrawerOpen}
                edge="start"
                sx={[
                {
                    cursor: "default",
                    ":hover": {
                        backgroundColor: "#FDF9F3",
                    },
                    marginRight: 5,
                },
                open && { display: 'none' },
                ]}
            >
            <Logo 
              src={require('../../../../assets/logo.png')}
            />
          </IconButton>
          <Typography variant="h6" noWrap component="div">
            Mini variant drawer
          </Typography>
        </Toolbar>
      </AppBar>
      
      <Drawer variant="permanent" open={open}>

        <DrawerHeader
            sx={{
                position: 'sticky',
                top: 0,
                zIndex: 1,
                backgroundColor: '#5f2e2eff',
            }}>
            {/* Top Part Sidebar */}
          <Box
            sx={boxStylesLogo}
          >
            <Stack
              direction="row">
            {open ? (

                <Logo 
              src={require('../../../../assets/logo.png')}/>
                
            
            ) : (
              <Box
            sx={boxStylesLogo}
          >
                <IconButton onClick={handleDrawerClose} sx={[
                {
                    color: "#2E2D2D"
                }
                ]}>
                    {theme.direction === 'rtl' ? <ChevronRightIcon /> : <ChevronLeftIcon />}
                </IconButton>
                </Box>
            )}
            <Box sx={{ p: 2, justifyItems: "end"}}> {/* Footer area */}
            
                <IconButton onClick={handleDrawerOpen} disableRipple
                    sx={[
                {
                    color: "#C5A572"
                },
                open && { display: 'none' },
                ]}>
                    <ChevronRightIcon />
                </IconButton>
            
                <IconButton onClick={handleDrawerClose} disableRipple
                    sx={[
                {
                    color: "#2E2D2D"
                },
                open && { display: 'block', color: "#C5A572" },
                ]}>
                    
                    <ChevronLeftIcon />
                </IconButton>
        </Box>
        </Stack>
          
          </Box>
        </DrawerHeader>

        <List
          sx={{
            // maxHeight: "50%",
            // overflow: "auto"
          }}>
          {[
            { to: "/drawer", text: "Dashboard", img: require("../../../../assets/dashboard.png") },
            { to: "/patient-record", text: "Patient Record", img: require("../../../../assets/treatment_history.png") },
            { to: "/inventory", text: "Inventory", img: require("../../../../assets/invent.png") },
            { to: "/services", text: "Services", img: require("../../../../assets/invent.png") },
            { to: "/analytics", text: "Analytics", img: require("../../../../assets/analytics.png") },
            { to: "/manage-personnel", text: "Manage Personnel", img: require("../../../../assets/manage.png") },
            { to: "/settings", text: "Settings", img: require("../../../../assets/settings.png") },
          ].map((button, index) => (
            // Link
            <Link key={index} to={button.to} style={{textDecoration: "none"}}>
                <ListItem 
                    key={index} 
                    disablePadding 
                    sx={{ 
                        display: 'block',
                        margin: 
                            open ? "20px" : 
                            "20px 0",
                    }}>
                <ListItemButton
                    disableRipple
                    sx={[
                    {
                        borderRadius: 
                            open ? "50px 0 0 50px" : 
                            "10px",
                        backgroundColor: window.location.pathname === button.to ? "rgba(253, 249, 243, .2)" : "#2E2D2D",
                        ":hover": {
                            backgroundColor: "rgba(253, 249, 243, .1)"
                        },
                        minHeight: 48,
                        px: 2.5,
                    },
                    open
                        ? {
                            justifyContent: 'initial',
                        }
                        : {
                            justifyContent: 'center',
                        },
                    ]}
                >
                    <ListItemIcon
                    sx={[
                        {
                        minWidth: 0,
                        justifyContent: 'center',
                        },
                        open
                        ? {
                            mr: 3,
                            }
                        : {
                            mr: 'auto',
                            },
                    ]}
                    >
                        <Icon
                            src={button.img}
                            size="small"/>
                    </ListItemIcon>

                    <ListItemText
                    primary={button.text}
                    primaryTypographyProps={{ 
                      sx: { 
                        color: "#FEFEFE",
                        padding: "10px 0" 
                      } 
                    }}
                    sx={[
                        {
                            color: "#FEFEFE"
                        },
                        open
                        ? {
                            opacity: 1,
                            }
                        : {
                            opacity: 0,
                            },
                    ]}
                    />

                </ListItemButton>
                </ListItem>
            </Link>
          ))}
        </List>

        <Divider
            sx={{
                padding: "1px",
                backgroundColor: "rgba(89, 84, 74, .2)"
            }}/>

        
          
          {/* Bottom Part Sidebar */}
        
          <Stack
            direction="column"
            spacing={2}
            sx={stackStylesProfile}
          >
        
            {/* Sidebar User Profile */}
            {/* <SidebarUserProfile
              name={`${fName} ${lName}`}
              email={`${email}`}/> */}


            {/* Sidebar User Profile */}
            <SidebarUserProfile
              name="Dentist Owner"
              email="dentistowner2@gmail.com"
              openned={
                open ? true : false
              }/>
        
            {/* Sign Out Button */}
            <ButtonComp
              buttonId="signOut"
              variant="contained"
              noElevate={true}
              noRipple={true}
              label="Sign Out"
              color="light"
              paddings="medium"
              background="dark"
              font="default"
              weight="default"
              border="default"
              transform="default"
              hoverTextColor="light"
              hoverBackground="special"
              hoverBorder="default"
              noRead={false}
              iconned={true}
              source={require("../../../../assets/logout.png")}
              size="small"
              type="default"
              justify="default"/>
              
          </Stack>
        

      </Drawer>
    </Box>
  );
}