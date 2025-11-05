import React, { useRef } from "react";
import { Select, MenuItem } from "@mui/material";

// Imports MUI Components
import { TextField, Typography, Box, Stack, FormControl } from '@mui/material';

const ServicesSelect = ({
  id,
  label,
  labelId,
  onChange,
  value,
  menu,
  option1,
  option2,
  requires
}) => {

  const containerRef = useRef(null);

  // Styling for the text field label
  const styleText = {
    color: '#2C251E',
    fontWeight: '100',
    fontSize: '14px',
    padding: '3px 0',
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', overflow: 'visible' }}>
      <Box textAlign="start" sx={{ position: 'relative', overflow: 'visible' }}>
        {/* TextField Container */}
        <Stack direction="column" sx={{ position: 'relative', overflow: 'visible' }}>
            {/* Text */}
            <Typography variant="h3" sx={styleText}>
                {label}
            </Typography>
      
            <FormControl fullWidth sx={{ position: 'relative', overflow: 'visible' }}>
              <Select
                required={requires}
                labelId={labelId}
                id={id}
                value={value}
                onChange={onChange}
                MenuProps={{
                  PaperProps: {
                    style: {
                      maxHeight: 200,
                      zIndex: 10002,
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      width: '100%',
                    },
                  },
                  anchorOrigin: {
                    vertical: "bottom",
                    horizontal: "left",
                  },
                  transformOrigin: {
                    vertical: "top",
                    horizontal: "left",
                  },
                  disablePortal: true,
                  disableScrollLock: true,
                }}
              >
                {option1 || option2 ? (
                  <>
                    <MenuItem
                        key={option1}
                      >
                        {option1}
                      </MenuItem>
                    <MenuItem
                        key={option2}
                      >
                        {option2}
                      </MenuItem>
                  </>
                ) : (
                  <>
                    {menu.map((menus) => (
                      <MenuItem
                        key={menus.id}
                        value={menus.name}
                      >
                        {menus.name}
                      </MenuItem>
                    ))}
                  </>
                )}
                
              </Select>
            </FormControl>
      
          </Stack>
        </Box>
    </div>
  )
};

export default ServicesSelect;