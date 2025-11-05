/*
-------------------------------------------------------------------------------------
Authors         : Alinsonorin, John Myl B., Awi, Joseph Kahl L., Gozon, Daniel Allan
Date Created    : Jul 27, 2025
Folder          : src/components
File            : HoverableLogoName.tsx
Description     : 
    This reusable component can display the logo and name with a hover effect.
Copyright © 2025. All rights reserved.
-------------------------------------------------------------------------------------
*/


// Import React Systems
import React from 'react'

// Imports MUI Components
import {  Box, 
          Stack,
          Typography,} from "@mui/material"

// Imports Style CSS
import "../style/Homepage.css"

// Imports Assets
import logo from "../assets/logo.png"

/**
 * Dashboard for displaying patient info.
 *
 * @component
 * @param {Object} props - Component props.
 * @param {string} props.patientName - The name of the patient.
 * @param {number} props.age - The age of the patient.
 * @returns {JSX.Element} The rendered dashboard.
 */
const HoverableLogoName = ({}) => {

  // Styling
  const styleLogoNameWrapper = {
    // border: "1px solid black",
    position: "relative",
    display: "flex",
    alignItems: "center",
    cursor: "pointer",
    "&:hover .logo-name-slide": {
        opacity: 1,
        visibility: "visible",
        transition: "opacity 0.3s",
    },
  }

  const styleStackLogoTypography = {
    textAlign: "center",
    alignItems: "center",
  }

  const styleStackTypography = {
    opacity: 0,
    visibility: "hidden",
    transition: "opacity 0.3s",
  }

  const styleTypographyLabelTop = {
    fontSize: "24px",
    color: "#C29E38",
    fontWeight: "600",
    letterSpacing: "1px",
    padding: "0px 5px",
  }

  const styleTypographyLabelBottom = {
    fontSize: "17px",
    color: "#C29E38",
    fontWeight: "500",
    letterSpacing: "2.5px",
    padding: "0px 5px",
  }

  return (
    <div>
      
      {/* Logo Name Wrapper */}
      <Box
        sx={styleLogoNameWrapper}
        className="logo-hover-container">
        
        {/* Logo & Typographies Wrapper */}
        <Stack
          direction="row"
          sx={styleStackLogoTypography}>
        
          {/* Logo */}
          <img
            src={logo}
            alt="logo"
            className="logo-animation"/>

          {/* Typography Wrapper */}
          <Stack
            className="logo-name-slide"
            sx={styleStackTypography}>

            {/* Label */}
            <Typography
              gutterBottom
              variant="h3"
              component="div"
              sx={styleTypographyLabelTop}
            >VSDIAMOND</Typography>

            {/* Label */}
            <Typography
              gutterBottom
              variant="h3"
              component="div"
              sx={styleTypographyLabelBottom}
            >DENTAL CLINIC</Typography>

          </Stack>

        </Stack>

      </Box>
    </div>
  )
}

export default HoverableLogoName
