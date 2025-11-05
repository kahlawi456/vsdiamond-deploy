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
  placeholder,
  onChange,
  state,
  special,
  search,
  requires,
  maxLength,
  readOnly,
  onBlur,
  error,
  helperText,
  nonClickable,
  grayWhenReadOnly,
  showPasswordToggle,
  showPassword,
  onTogglePassword,
}) => {
 
  // Initialization
  const [input, setInput] = useState(value);
  const [inputError, setInputError] = useState(false);
  const [errorText, setErrorText] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")

  // 🔹 Validate on blur or change
  const handleBlurInternal = () => {
    if (onBlur) {
      onBlur();
    }
    
    // Fallback validation if no external validation provided
    if (!error && !helperText) {
      const raw = (value === undefined || value === null) ? input : value;
      const str = typeof raw === "string" ? raw : String(raw || "");
      if (requires && str.trim() === "") {
        setInputError(true);
        setErrorText(`${label || "This field"} is required`);
      } else {
        setInputError(false);
        setErrorText("");
      }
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
                placeholder={placeholder}
                readOnly={readOnly}
                maxLength={maxLength}
                required={requires}
                onBlur={handleBlurInternal}
                error={Boolean(error || inputError)}
                id={id}
                type={type}
                value={value}
                variant="outlined"
                helperText={helperText || errorText}
                color={color}
                FormHelperTextProps={{
                  sx: { color: 'error.main' }
                }}
                InputProps={{
                  maxLength: maxLength,
                  readOnly: state,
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
                    color: special ? "rgba(44, 37, 30, .7)" : null,
                    backgroundColor: (state || grayWhenReadOnly) ? "#f4f4f4" : "#ffffff",
                   // slightly darker text when gray
                    '& input': {
                      color: (state || grayWhenReadOnly) ? "#666666" : undefined
                    },
                    '& .MuiOutlinedInput-notchedOutline': {
                      borderColor: 
                        special ? "rgba(222, 171, 120, 0.4)" : 
                        'rgba(197, 165, 114, 0.4)',
                      borderWidth: '2px',
                    },
                    '&:hover .MuiOutlinedInput-notchedOutline': {
                      borderColor: 
                        special ? "rgba(44, 37, 30, .4)" :
                        (error || inputError) ? 'error.main' :
                        'rgba(197, 165, 114, 0.4)',
                    },
                    '&:hover': {
                      bgcolor: 
                        special ? "none" : '#f0f0f0ff',
                    },
                    pointerEvents: nonClickable ? "none" : undefined,
                  },
                }}
                inputProps={{
                  maxLength: maxLength,
                  tabIndex: nonClickable ? -1 : undefined,
                  readOnly: nonClickable ? true : undefined,
                }}
                onChange={onChange}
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
