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
            useState, useRef, useEffect } from 'react';
import { Link } from "react-router-dom";

// Imports MUI Components
import { TextField, Typography, Box, Stack, IconButton, InputAdornment } from '@mui/material';
import { Visibility, VisibilityOff } from '@mui/icons-material';

// Imports Functions
import { textfieldErrors } from "../../../functions/textfieldErrors";

const TextFieldComp = ({ 
  id,
  label,
  type,
  value,
  color,
  onChange,
  state,
  special,
  search,
  requires,
  maxLength,
  readOnly,
  check,
  showPasswordToggle,
  showPassword,
  onTogglePassword,
}) => {
 
  // Initialization
  const [input, setInput] = useState(value);
  const [inputError, setInputError] = useState(false);
  const [errorText, setErrorText] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")

  // Handle external validation trigger (check prop)
  useEffect(() => {
    if (check && requires && (!value || value.trim() === "")) {
      setInputError(true);
      setErrorText(`${label || "This field"} is required`);
    } else if (check && value && value.trim() !== "") {
      // Clear error if field has value when check is triggered
      setInputError(false);
      setErrorText("");
    }
  }, [check, requires, value, label]);

  // Handle change event for the text field
  const handleChange = (event) => {
    const newValue = event.target.value;
    setInput(newValue); // Update local state
    onChange(newValue); // Call the parent onChange handler
    
    // Clear external validation error when user starts typing
    if (check && newValue.trim() !== "") {
      setInputError(false);
      setErrorText("");
    }
    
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
        {/* TextField Container */}
        <Stack direction="column">
            {/* Text */}
            <Typography variant="h3" sx={styleText}>
                {label}
            </Typography>
      
            {/* TextField */}
            <TextField
                required={requires}
                error={Boolean(inputError)}
                id={id}
                type={type}
                value={value}
                variant="outlined"
                helperText={errorText}
                color={color}
                FormHelperTextProps={{
                  sx: { color: 'error.main' }
                }}
                InputProps={{
                  readOnly: readOnly || state,
                  endAdornment: showPasswordToggle && (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label="toggle password visibility"
                        onClick={onTogglePassword}
                        edge="end"
                        sx={{
                          color: '#2C251E',
                          '&:hover': {
                            backgroundColor: 'rgba(197, 165, 114, 0.1)',
                          },
                        }}
                      >
                        {showPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                  sx: {
                    borderRadius: '10px',
                    fontSize: '14px',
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
                    '&:hover': {
                      bgcolor: 
                        special ? "none" :
                        '#f0f0f0ff',
                    },
                  },
                }}
                onChange={handleChange}
                sx={{
                    width: '100%',
                    borderRadius: '10px',
                }}
            />
      
            </Stack>
        </Box>
    </div>
  )
}

export default TextFieldComp
