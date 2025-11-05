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
import { TextField, Typography, Box, Stack } from '@mui/material';

// Imports Functions
import { textfieldErrors } from "../../../functions/textfieldErrors";
import Icon from '../../atoms/icon/Icon'

// Imports Assets
import profile from "../../../../assets/user.png"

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
 
  // Initialization
  const [input, setInput] = useState(value);
  const [inputError, setInputError] = useState(false);
  const [errorText, setErrorText] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")

  // Handle change event for the text field
  const handleChange = (event) => {
    const newValue = event.target.value;
    setInput(newValue); // Update local state
    onChange(newValue); // Call the parent onChange handler
    if (id === 'password' || id === 'confirmPassword') {
      setConfirmPassword(newValue);
      textfieldErrors(newValue, setInputError, setErrorText, id, confirmPassword);
    } else {
      textfieldErrors(newValue, setInputError, setErrorText, id);
    }
  };

  // Styling for the text field label
  const styleText = {
    color: '#2C251E',
    fontWeight: '100',
    fontSize: '14px',
    padding: '5px 0',
  };

  return (
    <div>
      <Box textAlign="start">
      
            {/* TextField */}
            <TextField
                id={id}
                type="text"
                value={searchTerm}
                placeholder='Search'
                variant="standard"
                color={color}
                FormHelperTextProps={{
                  sx: { color: 'error.main' }
                }}
                InputProps={{
                  readOnly: state,
                  sx: {
                    // borderRadius: '10px',
                    fontSize: '17px',
                    padding: "5px 10px",
                    color: 
                      special ? "rgba(44, 37, 30, .7)" : 
                      null,
                    '& .MuiOutlinedInput-notchedOutline': {
                      borderColor: 
                        special ? "rgba(44, 37, 30, .4)" : 
                        'rgba(197, 165, 114, 0.4)',
                      borderWidth: '2px',
                    },
                    '&:hover .MuiOutlinedInput-notchedOutline': {
                      borderColor: 
                        special ? "rgba(44, 37, 30, .4)" :
                        inputError ? 'error.main' :
                        'rgba(197, 165, 114, 0.4)',
                    },
                    // '&:hover': {
                    //   bgcolor: 
                    //     special ? "none" :
                    //     '#f0f0f0ff',
                    // },
                  },
                }}
                onChange={handleSearch}
                sx={{
                    // width: '100%',
                    // borderRadius: '10px',
                }}
            >
              <Icon
                src={profile}
                size="small"/>
                
            </TextField>
        </Box>
    </div>
  )
}

export default Search
