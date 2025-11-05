/*
-------------------------------------------------------------------------------------
Authors         : Alinsonorin, John Myl B., Awi, Joseph Kahl L., Gozon, Daniel Allan
Date Created    : April 30, 2025
Folder          : src/components/homepage/index
File            : Homepage.tsx
Description     : 
    This component allows the user to access the homepage of the web app.
Copyright © 2025. All rights reserved.
-------------------------------------------------------------------------------------
*/



// Import React Systems
import { useState } from 'react'

// Imports MUI Components
import {
  Box,
  Grid,
  Stack,
  Card,
  CardMedia,
  CardContent,
  Rating
} from "@mui/material"

import Text from "../../../atoms/text/Text"
import AccordionComp from "../../../atoms/accordion/AccordionComp"

import heart from "../../../../../assets/heart.png"
import shield from "../../../../../assets/shield.png"
import ribbon from "../../../../../assets/ribbon.png"
import clock from "../../../../../assets/clock_hollow.png"
import Icon from '../../../atoms/icon/Icon'
import julianne from "../../../../../assets/profile_julianne.png"
import jacky from "../../../../../assets/profile_jacky.png"
import clinic from "../../../../../assets/images/clinic2.jpg"

// import "./styles.css"

const Section = ({
  section,
  title,
  card
}) => {

  const gridStylesContainer = {
    backgroundColor: "transparent",
    justifyContent: "center",
    padding: {
      xs: "80px 20px 80px 20px", 
      sm: "80px 30px 80px 30px", 
      md: "80px 110px 80px 110px", 
      lg: "80px 110px 80px 110px", 
      xl: "80px 110px 80px 110px" 
    },
    width: "100%",
    "& .MuiGrid-item": {
      display: "flex",
      justifyContent: "center",
    },
  }

  const boxStylesWrapper = {
    width: "100%",
    display: "flex",
    justifyContent: "space-evenly",
    flexDirection: "column",
  }
  
  const boxStylesContainer = {
    height: "100%",
    justifyContent: "center",
    textAlign: 
      section === "team" ? "center": 
      null,
    borderRadius: "20px",
    backgroundColor: "transparent",
  }

  const cardStyleContainer = {
    padding: 
      section === "team" ? "20px 10px":
      "10px",
    borderRadius: "20px",
    backgroundColor: "#FEFEFE",
    boxShadow: "0 2px 5px rgba(0, 0, 0, 0.2)",
  }

  const cardStylesStory = {
    borderRadius: "20px",
    backgroundColor: "transparent",
  }

  const stackStylesRating = {
    padding: "10px 0 0 10px"
  }

  return (
    <>
      {/*Grids */}
      <Grid
        container
        rowSpacing={4}
        columnSpacing={6}
        sx={gridStylesContainer}
      >

        <Box
          sx={boxStylesWrapper}
        >

          <Text
            text={title}
            variant="h2"/>
                     
        </Box>

        {section === "story" ? (
          <>
            {/* Title Wrapper */}
            <Grid 
              size={{
                xs: 12,
                sm: 12,
                md: 12,
                lg: 6,
                xl: 6
              }}
              item
            >

              <Box
                sx={boxStylesWrapper}
              >
  
                <Card
                  elevation={0}
                  sx={cardStylesStory}
                >
                        
                  <CardContent>

                    <Stack
                      direction="column"
                      spacing={3}
                    >

                    <Text
                      text="Lorem ipsum dolor sit amet consectetur adipiscing elit. Quisque faucibus ex sapien vitae pellentesque sem placerat. In id cursus mi pretium tellus duis convallis. Tempus leo eu aenean sed diam urna tempor. Pulvinar vivamus fringilla lacus nec metus bibendum egestas. Iaculis massa nisl malesuada lacinia integer nunc posuere. Ut hendrerit semper vel class aptent taciti sociosqu. Ad litora torquent per conubia nostra inceptos himenaeos."
                      variant="body1"/>

                    <Text
                      text="Lorem ipsum dolor sit amet consectetur adipiscing elit. Quisque faucibus ex sapien vitae pellentesque sem placerat. In id cursus mi pretium tellus duis convallis. Tempus leo eu aenean sed diam urna tempor. Pulvinar vivamus fringilla lacus nec metus bibendum egestas. Iaculis massa nisl malesuada lacinia integer nunc posuere. Ut hendrerit semper vel class aptent taciti sociosqu. Ad litora torquent per conubia nostra inceptos himenaeos."
                      variant="body1"/>

                    </Stack>

                  </CardContent>
                                
                </Card>
              </Box>
            </Grid>

            {/* Image Wrapper */}
            <Grid 
              size={{
                xs: 12,
                sm: 12,
                md: 12,
                lg: 6,
                xl: 6
              }}
              item
            >

              <Box
                sx={boxStylesWrapper}
              >
  
                <Card
                  elevation={0}
                  sx={{
                    ...cardStylesStory,
                    position: "relative",
                    overflow: "hidden",
                    minHeight: 350,
                  }}
                >
                  <CardMedia
                    component="img"
                    image={clinic}
                    alt="Clinic"
                    sx={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      position: "absolute",
                      top: 0,
                      left: 0,
                      zIndex: 0,
                    }}
                  />

                </Card>    
              </Box>
            </Grid>
          </>
        ) : (null)}

        {/* Content */}
        {[
          { 
            img: 
              section === "team" ? julianne:
              heart,
            title: 
              section === "team" ? "Dr. Julianne Valle-So":
              "Patient-Centered", 
            caption: 
              section === "team" ? "Lorem ipsum dolor sit amet consectetur adipiscing elit. Quisque faucibus ex sapien vitae pellentesque sem placerat. In id cursus mi pretium tellus duis convallis. ":
              "Lorem ipsum dolor sit amet consectetur adipiscing elit",
            author: 
              section === "testimonials" ? "Michael R." :
              null
          },
          { 
            img: 
              section === "team" ? jacky:
              shield,
            title: 
              section === "team" ? "Dr. Jacky Anthony So":
              "Excellence", 
            caption: 
              section === "team" ? "Lorem ipsum dolor sit amet consectetur adipiscing elit. Quisque faucibus ex sapien vitae pellentesque sem placerat. In id cursus mi pretium tellus duis convallis. ":
              "Lorem ipsum dolor sit amet consectetur adipiscing elit",
            author: 
              section === "testimonials" ? "Sarah L." :
              null 
          },
          ...(section !== "team"
             ? [{ 
            img: ribbon,
            title: "Expertise", 
            caption: "Lorem ipsum dolor sit amet consectetur adipiscing elit", 
            author: 
              section === "testimonials" ? "Eugene D." :
              null 
          }]
          : []),
          ...(section !== "testimonials" && section !== "team"
            ? [{
              img: clock,
              title: "Reliability", 
              caption: "Lorem ipsum dolor sit amet consectetur adipiscing elit",
            }]
          : [])
        ].map((content) => (
                
          <Grid 
            size={{
              xs: 
                section === "team" ? 12 : 
                12,
              sm: 
                section === "team" ? 12 : 
                12,
              md: 
                section === "story" ? 6 : 
                section === "testimonials" ? 12 : 
                section === "team" ? 5 : 
                12,
              lg: 
                section === "story" ? 6 : 
                section === "testimonials" ? 4 : 
                section === "team" ? 6 : 
                4,
              xl: 
                section === "story" ? 3 : 
                section === "testimonials" ? 4 : 
                section === "team" ? 4 : 
                4
            }} 
            item
          >

            <Box
              sx={boxStylesContainer}
            >

              <Card
                elevation={0}
                sx={cardStyleContainer}
              >

                {section !== "testimonials" ? (
                  <Icon
                    src={content.img}
                    size=
                      {section === "team" ? "profilePics" : 
                        "large"}/>
                ) : (
                  <Stack
                    spacing={1}
                    sx={stackStylesRating}
                  >

                      <Rating
                        value={5}
                        readOnly/>

                  </Stack>
                )}
                    
                <CardContent>

                  <Stack
                    direction="column"
                    spacing={2}>

                    {section !== "testimonials" ? (
                      <>
                        <Text
                          text={content.title}
                          variant="h3"/>

                        <Text
                          text={content.caption}
                          variant="body1"/>
                      </>
                    ) : (
                      <>
                        <Text
                          text={content.caption}
                          variant="body1"/>

                        <Text
                          text={content.author}
                          variant="testimonialsH3"/>

                      </>
                    )}
                            

                  </Stack>

                </CardContent>
                            
              </Card>
            
            </Box>

          </Grid>

        ))}

      </Grid>
    </>
  )

}

export default Section;