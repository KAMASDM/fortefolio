import { documentData } from "../../../services/resumeDocument";
import { hasSectionContent } from "../../../services/resumeInsights";
import { Box } from "@mui/material";
import { ThemeProvider } from "@mui/material/styles";
import { documentTheme } from "../../../theme/documentTheme";
import { ModernTemplate } from "../Templates/ModernTemplate";
import {
  ModernNeoTemplate,
  ModernSlateTemplate,
  ModernAuroraTemplate,
  ModernMetroTemplate,
  ModernZenTemplate,
  ModernNovaTemplate,
  ModernEdgeTemplate,
  ModernPrismTemplate,
  ModernSummitTemplate,
  ModernFlowTemplate,
} from "../Templates/ModernVariantsTemplate";
import { MinimalTemplate } from "../Templates/MinimalTemplate";
import { CreativeTemplate } from "../Templates/CreativeTemplate";
import IndiaTemplate from "../Templates/IndiaTemplate";
import { ProfessionalTemplate } from "../Templates/ProfessionalTemplate";
import { ExecutiveTemplate } from "../Templates/ExecutiveTemplate";
import { ClassicTemplate } from "../Templates/ClassicTemplate";
import { TimelineTemplate } from "../Templates/TimelineTemplate";
import { SidebarTemplate } from "../Templates/SidebarTemplate";
import { CanadaTemplate } from "../Templates/CanadaTemplate";
import EuropeanUnionTemplate from "../Templates/EuropenUnionTemplate";
import { EuropassTemplate } from "../Templates/NewTemplate";
import { AustraliaTemplate } from "../Templates/AustraliaTemplate";
import { UsaTemplate } from "../Templates/UsaTemplate";
import { constants } from "../ResumePreview/constants";

const { TEMPLATES } = constants;

export const ResumeTemplateContent = ({
  resumeData,
  activeTemplate,
  fontFamily,
  colorScheme,
  getInitials,
  formatDate,
  isMobile,
  isSmallMobile,
  starredSections = [],
  toggleStarSection = () => {},
  sectionOrder = [
    "experience",
    "education",
    "projects",
    "skills",
    "references",
  ], // Default order
  fontSize = 10,
  hiddenSections = [],
  editMode = false,
  onEditPersonalInfo,
  onEditListItem,
}) => {
  const TemplateComponent =
    {
      [TEMPLATES.MODERN]: ModernTemplate,
      [TEMPLATES.MODERN_NEO]: ModernNeoTemplate,
      [TEMPLATES.MODERN_SLATE]: ModernSlateTemplate,
      [TEMPLATES.MODERN_AURORA]: ModernAuroraTemplate,
      [TEMPLATES.MODERN_METRO]: ModernMetroTemplate,
      [TEMPLATES.MODERN_ZEN]: ModernZenTemplate,
      [TEMPLATES.MODERN_NOVA]: ModernNovaTemplate,
      [TEMPLATES.MODERN_EDGE]: ModernEdgeTemplate,
      [TEMPLATES.MODERN_PRISM]: ModernPrismTemplate,
      [TEMPLATES.MODERN_SUMMIT]: ModernSummitTemplate,
      [TEMPLATES.MODERN_FLOW]: ModernFlowTemplate,
      [TEMPLATES.MINIMAL]: MinimalTemplate,
      [TEMPLATES.CREATIVE]: CreativeTemplate,
      [TEMPLATES.PROFESSIONAL]: ProfessionalTemplate,
      [TEMPLATES.EXECUTIVE]: ExecutiveTemplate,
      [TEMPLATES.CLASSIC]: ClassicTemplate,
      [TEMPLATES.TIMELINE]: TimelineTemplate,
      [TEMPLATES.SIDEBAR]: SidebarTemplate,
      [TEMPLATES.EUROPASS]: EuropassTemplate,
      [TEMPLATES.CANADA]: CanadaTemplate,
      [TEMPLATES.EUROPE]: EuropeanUnionTemplate,
      [TEMPLATES.AUSTRALIA]: AustraliaTemplate,
      [TEMPLATES.USA]: UsaTemplate,
      [TEMPLATES.INDIA]: IndiaTemplate,
    }[activeTemplate] || ModernTemplate;

  const visibleData = documentData(resumeData, { hiddenSections });
  const commonProps = {
    resumeData: visibleData,
    formatDate,
    colorScheme,
    fontFamily,
    isSectionEmpty: (section) => !hasSectionContent(visibleData[section]),
    toggleStarSection,
    starredSections,
    getInitials,
    isMobile,
    isSmallMobile,
    sectionOrder, // Pass the order to the template
    fontSize, // Pass font size to the template
    editMode,
    onEditPersonalInfo,
    onEditListItem: onEditListItem
      ? (section, index, field, value) => {
          const originalIndex = (resumeData[section] || []).findIndex(
            (item) => item.id === visibleData[section][index].id,
          );
          onEditListItem(
            section,
            originalIndex >= 0 ? originalIndex : index,
            field,
            value,
          );
        }
      : undefined,
  };

  return (
    <Box
      sx={{
        fontFamily,
        fontSize: `${fontSize}pt`,
        bgcolor: "white",
        color: "#1f2937",
        "& .MuiTypography-body1, & .MuiTypography-body2": {
          fontSize: "inherit",
          fontFamily: "inherit",
        },
        "& a": { overflowWrap: "anywhere" },
        ...(!editMode ? { "& button": { display: "none" } } : {}),
      }}
    >
      {/* Resume documents never inherit the app's look. */}
      <ThemeProvider theme={documentTheme}>
        <TemplateComponent {...commonProps} />
      </ThemeProvider>
    </Box>
  );
};
