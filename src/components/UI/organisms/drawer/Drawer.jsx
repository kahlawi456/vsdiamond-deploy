import * as React from 'react';
import PropTypes from 'prop-types';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Box from '@mui/material/Box';

function CustomTabPanel(props) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      // hidden={value !== index}
      id={`simple-tabpanel-${index}`}
      aria-labelledby={`simple-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

CustomTabPanel.propTypes = {
  children: PropTypes.node,
  index: PropTypes.number.isRequired,
  value: PropTypes.number.isRequired,
};

function a11yProps(index) {
  return {
    id: `simple-tab-${index}`,
    'aria-controls': `simple-tabpanel-${index}`,
  };
}

export default function BasicTabs() {
  const [value, setValue] = React.useState(0);

  const handleChange = (event, newValue) => {
    setValue(newValue);
  };

  return (
    <Box sx={{ width: '100%' }}>
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs
  value={value}
  onChange={handleChange}
  aria-label="basic tabs example"
  TabIndicatorProps={{ style: { display: "none" } }} // Hide default indicator
>
  {[0, 1].map((idx) => (
    <Tab
      key={idx}
      label={`Item ${["One", "Two"][idx]}`}
      {...a11yProps(idx)}
      sx={{
        backgroundColor: value === idx ? "rgba(46, 45, 45, 0.5)" : "transparent",
        color: value === idx ? "#fff" : "inherit",
        borderRadius: 2,
        minHeight: 48,
        transition: "background-color 0.3s",
      }}
    />
  ))}
</Tabs>
      </Box>
      <CustomTabPanel value={value} index={0}>
        Item One
      </CustomTabPanel>
      <CustomTabPanel value={value} index={1}>
        Item Two
      </CustomTabPanel>
    </Box>
  );
}