import React, { useState, useEffect } from "react";
import {
  Box,
  Stack,
  Typography,
  Button,
  TableContainer,
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Pagination,
} from "@mui/material";
import Icon from "./UI/atoms/icon/Icon";
import Text from "./UI/atoms/text/Text";

function formatDateMMDDYYYY(dateStr) {
  if (!dateStr) return "";
  const [year, month, day] = String(dateStr).split("-");
  return `${month}-${day}-${year}`;
}

const parseTimeToMinutes = (time) => {
  if (!time || typeof time !== "string") return null;
  const parts = time.split(":").map((p) => p.replace(/\D/g, ""));
  const hh = parseInt(parts[0], 10) || 0;
  const mm = parseInt(parts[1] || "0", 10) || 0;
  return hh * 60 + mm;
};
const formatTime = (minutes) => {
  if (minutes === null || minutes === undefined) return "";
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  const ampm = hour >= 12 ? "PM" : "AM";
  const formattedHour = hour % 12 || 12;
  const formattedMinute = minute < 10 ? `0${minute}` : minute;
  return `${formattedHour}:${formattedMinute} ${ampm}`;
};

const PersonnelTreatmentHistoryPanel = ({
  appointments = [],
  handleViewInsuranceDetails = () => {},
  patientName = "",
  patientUid = null,
  onRemarksSaved = () => {},
}) => {
  const [page, setPage] = useState(1);
  const perPage = 10;
  useEffect(() => setPage(1), [appointments]);
  const totalPages = Math.max(1, Math.ceil((appointments || []).length / perPage));
  const start = (page - 1) * perPage;
  const currentItems = (appointments || []).slice(start, start + perPage);

  const [selectedAppointment, setSelectedAppointment] = useState(null);

  useEffect(() => {
    if (!selectedAppointment) return;
    const found = currentItems.find((a) => a.id === selectedAppointment.id);
    if (!found) setSelectedAppointment(null);
    // eslint-disable-next-line
  }, [page, appointments]);

  return (
    <Box sx={{ display: "flex", gap: 3, height: "100%", pb: 2 }}>
      {/* Left: Table-like treatment list */}
      <Box sx={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 480 }}>
        <Typography variant="h6" sx={{ mb: 1, fontWeight: 700 }}>
          Treatment History — {patientName}
        </Typography>

        <TableContainer
          component={Paper}
          sx={{
            width: "100%",
            boxShadow: "0px 2px 8px rgba(89,84,74,0.3)",
            borderRadius: 2,
            maxHeight: "60vh",
            overflow: "auto",
          }}
        >
          <Table stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>Date</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Time</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Services</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Dentist</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {currentItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} sx={{ textAlign: "center", py: 4 }}>
                    No treatment history.
                  </TableCell>
                </TableRow>
              ) : (
                currentItems.map((appt) => {
                  const isSelected = selectedAppointment && selectedAppointment.id === appt.id;
                  const servicesLabel = Array.isArray(appt.services)
                    ? appt.services
                        .map((s) => (typeof s === "object" && s.name ? s.name : s))
                        .join(", ")
                    : appt.services || "";
                  return (
                    <TableRow
                      key={appt.id || `${appt.date}-${appt.startTime || appt.time || ""}`}
                      onClick={() => setSelectedAppointment(appt)}
                      sx={{
                        cursor: "pointer",
                        backgroundColor: isSelected ? "#2E2D2D" : "transparent",
                        "& td": { color: isSelected ? "#FDF9F3" : "#2C251E" },
                      }}
                    >
                      <TableCell>{appt.date || "N/A"}</TableCell>
                      <TableCell>{appt.startTime || appt.time || "N/A"}</TableCell>
                      <TableCell>{servicesLabel}</TableCell>
                      <TableCell>{appt.dentistName || appt.dentist || "N/A"}</TableCell>
                      <TableCell>{appt.status || "N/A"}</TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Pagination under the table */}
        <Box sx={{ display: "flex", justifyContent: "center", mt: 1 }}>
          <Pagination
            count={totalPages}
            page={page}
            onChange={(e, p) => setPage(p)}
            shape="rounded"
            variant="outlined"
            color="primary"
            siblingCount={1}
            boundaryCount={1}
          />
        </Box>
      </Box>

      {/* Right: treatment details (preserve existing UI/logic) */}
      <Box
        sx={{
          width: 420,
          minWidth: 320,
          borderRadius: 2,
          background: "#FDF9F3",
          boxShadow: "0px 2px 8px rgba(89,84,74,0.25)",
          padding: 2,
          maxHeight: "70vh",
          overflow: "auto",
        }}
      >
        {selectedAppointment ? (
          <>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
              Treatment Details
            </Typography>

            <Typography sx={{ fontWeight: 600 }}>Date</Typography>
            <Typography sx={{ mb: 1 }}>{selectedAppointment.date || "N/A"}</Typography>

            <Typography sx={{ fontWeight: 600 }}>Time</Typography>
            <Typography sx={{ mb: 1 }}>{selectedAppointment.startTime || selectedAppointment.time || "N/A"}</Typography>

            <Typography sx={{ fontWeight: 600 }}>Services</Typography>
            <Typography sx={{ mb: 1 }}>
              {Array.isArray(selectedAppointment.services)
                ? selectedAppointment.services
                    .map((s) => (typeof s === "object" && s.name ? s.name : s))
                    .join(", ")
                : selectedAppointment.services || "N/A"}
            </Typography>

            <Typography sx={{ fontWeight: 600 }}>Dentist Remarks</Typography>
            <Typography sx={{ mb: 2, whiteSpace: "pre-wrap" }}>
              {selectedAppointment.dentistRemarks || selectedAppointment.remarks || "No remarks"}
            </Typography>

            <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
              <Button
                variant="contained"
                size="small"
                onClick={() => handleViewInsuranceDetails(selectedAppointment)}
              >
                View Insurance
              </Button>

              <Button
                variant="outlined"
                size="small"
                onClick={() => {
                  onRemarksSaved({
                    id: selectedAppointment.id,
                    date: selectedAppointment.date,
                    dentistRemarks: selectedAppointment.dentistRemarks || selectedAppointment.remarks || "",
                    images: selectedAppointment.images || [],
                  });
                }}
              >
                Save Remarks
              </Button>
            </Stack>
          </>
        ) : (
          <Typography sx={{ textAlign: "center", mt: 6, color: "#666" }}>
            Select a treatment on the left to view details.
          </Typography>
        )}
      </Box>
    </Box>
  );
};

export default PersonnelTreatmentHistoryPanel;