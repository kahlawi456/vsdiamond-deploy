/*
-------------------------------------------------------------------------------------
Authors         : Alinsonorin, John Myl B., Awi, Joseph Kahl L., Gozon, Daniel Allan
Date Created    : Jul 27, 2025
Folder          : src/components/button
File            : ButtonCompDark.tsx
Description     : 
    This reusable component is a dark button.
Copyright © 2025. All rights reserved.
-------------------------------------------------------------------------------------
*/


// Import React Systems
import React, 
        {   ChangeEvent, 
            useState,useRef } from 'react';
import { Link } from "react-router-dom";

// Imports MUI Components
import { 
  TextField,
  Typography,
  Box, 
  Stack,
  Input,
  InputLabel,
  InputAdornment,
  FormControl,
  Tooltip
} from '@mui/material';

// Imports Functions
import { textfieldErrors } from "../../../functions/textfieldErrors";
import Icon from '../../atoms/icon/Icon'

// Imports Assets
import icon from "../../../../assets/search.png"

const Search = ({
  id,
  label,
  type,
  value,
  color,
  onChange,
  state,
  special,
  search,
  handleSearch,
  searchTerm
}) => {

  return (
    <div>
      <Tooltip
              title="Search"
              // placement="top"
              arrow
            >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-end',
          // border: "1px solid black",
          // padding: "10px",
          // borderRadius: "10px"
        }}>

        <Icon
          src={icon}
          size="small"/>

        <TextField 
          id="input-with-sx"
          value={searchTerm}
          onChange={handleSearch}
          label="Search"
          variant="standard"
          color="search"
          // focused
          InputProps={{
            sx: {
              fontSize: '17px',
              color: "rgba(30, 32, 44, 1)",
            },
          }}/>

      </Box>
      </Tooltip>
    
    </div>
  )
}

export default Search
