import { createTheme } from "@mui/material";
import { blue, purple, red} from "@mui/material/colors";

const Theme = createTheme({
    palette: {
        primary: {
            main: "rgba(197, 165, 114, 0.6)",
            light: "rgba(17, 152, 38, 1)"
        },

        secondary: {
            main: "#FEFEFE",
            light: red[800],
            dark: "#FEFEFE",
        },
        
        success: {
            main: purple[500],
        },

        error: {
            main: "#CC0000",
            light: "#CC0000",
            dark: "#CC0000",
        },

        special: {
            main: "rgba(0, 0, 0, 0.4)",
            light: "rgba(0, 0, 0, 0.6)"
        },
        
        search: {
            main: "#C5A572",
            light: "#C5A572"
        },
    },

    components: {
        MuiButton: {
            styleOverrides: {
                textPrimary: {
                    main: blue[500],
                    light: blue[500],
                    dark: blue[500],
                },

                containedPrimary: {
                    main: blue[500],
                    light: blue[500],
                    dark: blue[500],
                },
            }
        },

        MuiFab: {
            styleOverrides: {
                root: {
                    backgroundColor: "black",
                }
            }
        },

        MuiTypography: {
            styleOverrides: {
                root: {
                    fontFamily: '"Open Sans", sans-serif',
                },
                indexHeroH1: {
                    color: "#2C251E",
                    fontSize: "50px",
                    fontWeight: "bold",
                    padding: "5px 10px",
                },
                indexHeroH2: {
                    color: "#C5A572",
                    fontSize: "30px",
                    fontWeight: "bold",
                    padding: "5px 10px",
                },
                indexHeroH3: {
                    color: "#59544A",
                    fontSize: "17px",
                    fontWeight: "300",
                    padding: "5px 10px",
                    color: "#59544A",
                },
                indexLearnMore: {
                    color: "#C5A572",
                    fontSize: "14px",
                    fontWeight: "300",
                    padding: "5px 10px",
                },
                otherPagesH1: {
                    color: "#FEFEFE",
                    fontSize: "36px",
                    fontWeight: "bold",
                    // padding: "5px 10px",
                },
                otherPagesH2: {
                    color: "rgba(253, 249, 243, 0.70)",
                    fontSize: "24px",
                    fontWeight: "300",
                    // padding: "",
                    // backgroundColor: "mediumaquamarine"
                },
                indexH3: {
                    color: "#C5A572",
                    fontSize: "17px",
                    fontWeight: "600",
                },
                insuranceH3: {
                    color: "#2C251E",
                    fontSize: "24px",
                    fontWeight: "600",
                },
                h1: {
                    color: "#2C251E",
                    fontSize: "50px",
                    fontWeight: "bold",
                    padding: "5px 10px",
                },
                headerh1: {
                    color: "#2C251E", 
                    // border: "1px solid black",
                    fontSize: "24px",
                    padding: "15px 10px",
                    fontWeight: "bold", 
                },
                serviceTitle: {
                    color: "#2C251E", 
                    fontSize: "24px",
                    padding: "15px 10px",
                    fontWeight: "bold", 
                },
                serviceSubtitle: {
                    color: "#59544A", 
                    fontSize: "17px",
                    padding: "15px 10px",
                    fontWeight: "300", 
                },
                serviceTableLable: {
                    color: "#FDF9F3", 
                    fontSize: "17px",
                    // padding: "15px 10px",
                    fontWeight: "600", 
                    letterSpacing: 0.3
                },
                headerh2: {
                    color: "#2C251E",
                    // border: "1px solid black",
                    fontSize: "20px",
                    padding: "15px 0",
                    fontWeight: "bold",
                },
                success: {
                    color: "#558363",
                    // border: "1px solid black",
                    fontSize: "20px",
                    padding: "15px 0",
                    fontWeight: "bold",
                },
                testimonialsH3: {
                    color: "#2C251E",
                    fontSize: "14px",
                    fontWeight: "600",
                },
                servicesCost: {
                    color: "#2C251E",
                    fontSize: "14px",
                    fontWeight: "600",
                    letterSpacing: ".5px",
                },
                contactHours: {
                    color: "#C5A572",
                    fontSize: "14px",
                    fontWeight: "600",
                },
                historyService: {
                    color: "#2C251E",
                    fontSize: "17px",
                    fontWeight: "600",
                    padding: "10px"
                },
                settingsEmail: {
                    color: "#59544A",
                    fontSize: "14px",
                    fontWeight: "300",
                    padding: "10px"
                },
                signUpModalText: {
                    color: "#59544A",
                    fontSize: "14px",
                    fontWeight: "300",
                },
                signUpModalResend: {
                    color: "#2C6785",
                    fontSize: "14px",
                    fontWeight: "600",
                    padding: "0 4px"
                },
                signUpModalResendDisabled: {
                    color: "#2c251e",
                    fontSize: "14px",
                    fontWeight: "600",
                    padding: "0 4px",
                    opacity: 0.3
                },
                historyDateTime: {
                    color: "#2C251E",
                    fontSize: "14px",
                    fontWeight: "300",
                    padding: "10px"
                },
                appointmentLabels: {
                    color: "#FEFEFE",
                    fontSize: "14px",
                    fontWeight: "300",
                    padding: "10px 10px 10px 0"
                },
                timeSlotReserved: {
                    color: "#FEFEFE",
                    fontSize: "14px",
                    fontWeight: "300",
                    padding: "10px"
                },
                historyRemarks: {
                    color: "#2C251E",
                    fontSize: "14px",
                    fontWeight: "300",
                },
                historyContent: {
                    color: "#2C251E",
                    fontSize: "14px",
                    fontWeight: "600",
                },
                historyLabels: {
                    color: "rgba(44, 37, 30, 0.7)",
                    fontSize: "14px",
                    fontWeight: "300",
                },
                serviceLabels: {
                    color: "rgba(44, 37, 30, 0.7)",
                    fontSize: "14px",
                    fontWeight: "300",
                    padding: "10px"
                },
                successfullAlert: {
                    color: "#2C251E",
                    fontSize: "17px",
                    fontWeight: "300",
                    letterSpacing: ".3px",
                },
                h2: {
                    color: "#2C251E",
                    fontSize: "30px",
                    fontWeight: "bold",
                    padding: "5px 10px",
                },
                h3: {
                    color: "#2C251E",
                    fontSize: "17px",
                    fontWeight: "600",
                },
                notificationH3: {
                    color: "#2C251E",
                    fontSize: "14px",
                    fontWeight: "600",
                    fontFamily: "Inter"
                    // letterSpacing: .8
                },
                notificationNumber: {
                    color: "#9F4223",
                    fontSize: "14px",
                    fontWeight: "600",
                },
                h3Header: {
                    fontWeight: "300",
                    padding: "5px 10px",
                    fontSize: "14px",
                    alignContent: "center",
                },
                // h4: {
                //     color: "#FDF9F3",
                //     fontSize: "16px",
                //     fontWeight: "600",
                // },
                h4: {
                    color: "#FDF9F3",
                    fontSize: "17px",
                },
                h4Light: {
                    color: "#FDF9F3",
                    fontSize: "17px",
                },
                h4Dark: {
                    color: "#2C251E",
                    fontSize: "17px",
                    fontFamily: "Inter",
                    fontWeight: "600",
                    letterSpacing: 0.2
                },
                h5: {
                    color: "#FDF9F3",
                    fontSize: "14px",
                    opacity: "0.5"
                },
                body1: {
                    color: "#59544A",
                    fontSize: "14px",
                    fontWeight: "300",
                },
                body2: {
                    color: "#FDF9F3",
                    fontSize: "14px",
                    opacity: 0.5,
                    fontWeight: "300",
                },
                body3: {
                    color: "#FEFEFE",
                    fontSize: "12px",
                    fontWeight: "300",
                    letterSpacing: 0.2
                },
                signout: {
                    color: "#FDF9F3",
                    fontWeight: "300",
                    fontSize: "14px",
                    padding: "10px 15px",
                    transition: "font-size 0.2s",
                },
                signoutButton: {
                    color: "#FDF9F3",
                    fontWeight: "300",
                    fontSize: "14px",
                    padding: "10px 15px 10px 10px",
                },
                personnel: {
                    color: "#FDF9F3",
                    fontWeight: "300",
                    fontSize: "14px",
                    padding: "10px 15px 10px 5px",
                    transition: "font-size 0.2s",
                },
                spacer: {
                    color: "transparent",
                    fontSize: "14px",
                    fontWeight: "300",
                }
            }
        }
    }
});

export default Theme;