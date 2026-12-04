import { useMemo, useRef, useState } from "react";
import { Alert, Box, Button, Paper } from "@mui/material";
import Print from "@mui/icons-material/Print";
import { ResumeTemplateContent } from "../ResumeBuilderPage/DisplayResume/ResumeTemplateContent";
import PreviewWrapper from "../ResumeBuilderPage/Templates/PreviewWrapper";
import { constants } from "../ResumeBuilderPage/ResumePreview/constants";
import { formatDate, getInitials, isSectionEmpty } from "../ResumeBuilderPage/utils/resumeUtils";
import { openTemplatePrintPreview } from "../ResumeBuilderPage/utils/advancedPDFGenerator";
import { normalizePresentation, normalizeResumeData } from "../../services/resumeModel";

/** The resume copy an applicant sent, drawn in the template they chose. */
export default function ApplicantResume({ copy }) {
  const resumeRef = useRef(null);
  const [notice, setNotice] = useState("");
  const { resumeData, presentation } = useMemo(
    () => ({
      resumeData: normalizeResumeData(copy.resumeData),
      presentation: normalizePresentation({ presentation: copy.presentation }),
    }),
    [copy],
  );

  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 1 }}>
        <Button
          startIcon={<Print />}
          onClick={async () => {
            try {
              await openTemplatePrintPreview(resumeRef.current, resumeData.personalInfo);
            } catch (error) {
              setNotice(error.message);
            }
          }}
        >
          Print or save as PDF
        </Button>
      </Box>
      {notice && (
        <Alert severity="info" onClose={() => setNotice("")} sx={{ mb: 1 }}>
          {notice}
        </Alert>
      )}
      <Paper variant="outlined" sx={{ overflow: "hidden", bgcolor: "white" }}>
        <PreviewWrapper>
          <div ref={resumeRef} id="print-resume-root" style={{ width: 794 }}>
            <ResumeTemplateContent
              resumeData={resumeData}
              activeTemplate={presentation.template}
              fontFamily={presentation.fontFamily}
              fontSize={presentation.fontSize}
              colorScheme={
                constants.COLOR_SCHEMES[presentation.colorScheme.toUpperCase()] ||
                constants.COLOR_SCHEMES.BLUE
              }
              hiddenSections={presentation.hiddenSections}
              sectionOrder={presentation.sectionOrder}
              starredSections={presentation.starredSections}
              isSectionEmpty={(section) => isSectionEmpty(section, resumeData)}
              formatDate={formatDate}
              getInitials={getInitials}
              isMobile={false}
              isSmallMobile={false}
            />
          </div>
        </PreviewWrapper>
      </Paper>
    </Box>
  );
}
