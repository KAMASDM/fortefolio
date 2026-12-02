import { Box, Button, Typography, Tooltip } from "@mui/material";
import {
  ArrowBack,
  FormatColorFill,
  Download,
  KeyboardArrowDown,
  AutoFixHigh as EnhanceIcon,
} from "@mui/icons-material";
import { lavenderPalette } from "../lavenderPalette";


export const ResumeToolbar = ({
  onBack,
  isMobile,
  handleColorMenuOpen,
  handleExportMenuOpen,
  onEnhanceResume,
}) => {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: { xs: "column", sm: "row" },
        justifyContent: "space-between",
        alignItems: { xs: "stretch", sm: "center" },
        p: { xs: 0, sm: 2 },
        pb: { xs: 1.5, sm: 2 },
        borderColor: "divider",
        gap: { xs: 1, sm: 2 },
      }}
      className="no-print"
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
        <Button
          variant="outlined"
          startIcon={<ArrowBack />}
          onClick={onBack}
          size={isMobile ? "small" : "medium"}
        >
          {isMobile ? "Back" : "Edit Resume"}
        </Button>
        {/* <Typography
          variant={isMobile ? "h6" : "h5"}
          component="h1"
          sx={{
            fontWeight: 600,
            color: "text.primary",
            display: { xs: "none", md: "block" },
          }}
        >
          Resume Preview
        </Typography> */}
      </Box>

      <Box
        sx={{
          // Three equal buttons in one row on phones, instead of wrapping.
          display: { xs: "grid", sm: "flex" },
          gridTemplateColumns: "1fr 1.2fr 1.2fr",
          gap: { xs: 1, sm: 1.5 },
          alignItems: "center",
          flexWrap: "wrap",
          justifyContent: "flex-end",
          "& .MuiButton-root": { px: { xs: 1, sm: 2 }, whiteSpace: "nowrap" },
          "& .MuiButton-endIcon": { display: { xs: "none", sm: "inherit" } },
        }}
      >
        <Button
          variant="outlined"
          startIcon={<FormatColorFill />}
          onClick={handleColorMenuOpen}
          size={isMobile ? "small" : "medium"}
          sx={{ color: "text.primary" }}
        >
          Color
        </Button>
        <Tooltip title="Get AI suggestions to improve your resume">
          <Button
            variant="contained"
            startIcon={<EnhanceIcon />}
            onClick={onEnhanceResume}
            size={isMobile ? "small" : "medium"}
            sx={{
              color: "#fff",
              background: lavenderPalette.accentGradient,
              boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
              "&:hover": {
                opacity: 0.9,
                boxShadow: "0 6px 16px rgba(0,0,0,0.2)",
              },
            }}
          >
            {isMobile ? "Enhance" : "Enhance with AI"}
          </Button>
        </Tooltip>
        <Button
          variant="contained"
          onClick={handleExportMenuOpen}
          endIcon={<KeyboardArrowDown />}
          startIcon={<Download />}
          size={isMobile ? "small" : "medium"}
          sx={{
            bgcolor: lavenderPalette.primary,
            "&:hover": {
              bgcolor: lavenderPalette.deep,
            },
          }}
        >
          {isMobile ? "Export" : "Export / Print"}
        </Button>
      </Box>
    </Box>
  );
};