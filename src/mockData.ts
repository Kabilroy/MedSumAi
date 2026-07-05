/**
 * Mock data for MedSum AI Sandbox mode
 */

import { ExtractResult, TimelineItem } from "./types";

export interface SampleReport {
  name: string;
  text: string;
  summarize_patient_en: string;
  summarize_clinician_en: string;
  extract_json: ExtractResult;
  trend_patient_en?: string;
  trend_clinician_en?: string;
  timeline?: TimelineItem[];
  qa_suggestions: string[];
}

export const GLOSSARY_DB: Record<string, string> = {
  "WBC": "White Blood Cells. Cells of the immune system that defend the body against infections and foreign substances.",
  "HEMOGLOBIN": "An iron-rich protein in red blood cells that carries oxygen from the lungs to organs and tissues.",
  "HEMATOCRIT": "The percentage of blood volume occupied by red blood cells. Low values indicate anemia.",
  "PLATELETS": "Blood cells responsible for clotting. Low counts (thrombocytopenia) can cause bleeding issues.",
  "NEUTROPHILS": "The most common type of white blood cell, primarily responsible for fighting bacterial infections.",
  "LYMPHOCYTES": "White blood cells that handle viral infections and produce antibodies for long-term immunity.",
  "MRI": "Magnetic Resonance Imaging. A medical imaging scan that utilizes strong magnetic fields to view body tissues.",
  "T2/FLAIR HYPERINTENSITIES": "Small bright patches on MRI scans representing minor scarring or fluid, usually from aging small blood vessels.",
  "MICROVASCULAR ISCHEMIC CHANGES": "Minor structural wear-and-tear in brain tissue caused by decreased flow in the smallest blood vessels.",
  "ACUTE PROCESS": "A sudden and potentially critical change in health (such as a stroke or bleeding) requiring immediate care.",
  "MUCOSAL THICKENING": "Swelling or irritation in the tissue lining of sinuses, often caused by infection, allergies, or a cold.",
  "TSH": "Thyroid Stimulating Hormone. A hormone made by the pituitary gland that tells the thyroid gland how much thyroid hormone to produce.",
  "FREE T4": "Thyroxine. The active thyroid hormone circulating in the blood. Critical for metabolism and cell energy."
};

export const SAMPLE_REPORTS: Record<string, SampleReport> = {
  cbc_abnormal: {
    name: "Complete Blood Count (CBC) Panel - Abnormal Values",
    text: `PATIENT DEMOGRAPHICS
Name: Jane Doe
DOB: 10/14/1978
MRN: 987-654-321
Date of Report: 05/20/2026

TEST PANEL: COMPLETE BLOOD COUNT WITH DIFFERENTIAL
Lab Location: City Central Laboratories

WBC Count: 14.5 x10^3/uL   (Normal Range: 4.5 - 11.0 x10^3/uL)   [HIGH]
RBC Count: 4.20 x10^6/uL   (Normal Range: 3.80 - 5.10 x10^6/uL)  [NORMAL]
Hemoglobin: 11.2 g/dL      (Normal Range: 11.7 - 15.5 g/dL)      [LOW]
Hematocrit: 34.1 %         (Normal Range: 35.0 - 45.0 %)         [LOW]
MCV: 81.2 fL               (Normal Range: 80.0 - 100.0 fL)       [NORMAL]
Platelets: 95 x10^3/uL     (Normal Range: 150 - 450 x10^3/uL)    [LOW - CRITICAL]

DIFFERENTIAL:
Neutrophils: 78 %          (Normal Range: 40 - 70 %)             [HIGH]
Lymphocytes: 15 %          (Normal Range: 20 - 44 %)             [LOW]
Monocytes: 5 %             (Normal Range: 2 - 9 %)               [NORMAL]
Eosinophils: 1 %           (Normal Range: 1 - 4 %)               [NORMAL]
Basophils: 1 %             (Normal Range: 0 - 2 %)               [NORMAL]

Notes: Platelet clumping was not observed. Repeat testing recommended.`,
    summarize_patient_en: `## **Report Type & Date**
- **Report Type**: Complete Blood Count (CBC) Lab Panel
- **Date**: May 20, 2026

## **Key Findings**
The Complete Blood Count (CBC) report shows that your red blood cell count is within the healthy range, but your body is displaying signs of a possible immune response or infection, combined with mild anemia and low platelet counts.
- Your immune cells (White Blood Cells and Neutrophils) are elevated.
- Your oxygen-carrying proteins (Hemoglobin) are slightly low.
- Your blood-clotting cells (Platelets) are significantly low, which is marked as a critical value in this report.

## **Values Outside Normal Range**
The following values are higher or lower than the laboratory's standard healthy reference ranges:
- **White Blood Cell (WBC) Count**: **14.5 x10^3/uL** (Normal: 4.5 - 11.0 x10^3/uL) — **[HIGH]**
- **Hemoglobin**: **11.2 g/dL** (Normal: 11.7 - 15.5 g/dL) — **[LOW]**
- **Hematocrit**: **34.1 %** (Normal: 35.0 - 45.0 %) — **[LOW]**
- **Platelets**: **95 x10^3/uL** (Normal: 150 - 450 x10^3/uL) — **[LOW - CRITICAL]**
- **Neutrophils**: **78 %** (Normal: 40 - 70 %) — **[HIGH]**
- **Lymphocytes**: **15 %** (Normal: 20 - 44 %) — **[LOW]**

## **Terms Explained**
- <span class="glossarized-term" data-term="WBC">WBC (White Blood Cells)</span>: Cells of the immune system involved in defending the body against both infectious disease and foreign materials.
- <span class="glossarized-term" data-term="Hemoglobin">Hemoglobin</span>: The protein in red blood cells that carries oxygen from your lungs to the rest of your body.
- <span class="glossarized-term" data-term="Hematocrit">Hematocrit</span>: The proportion of your total blood volume that is made up of red blood cells. Low levels indicate anemia.
- <span class="glossarized-term" data-term="Platelets">Platelets</span>: Small blood cell fragments that help your body form clots to stop bleeding. A low count can lead to bruising or bleeding.
- <span class="glossarized-term" data-term="Neutrophils">Neutrophils</span>: A type of white blood cell that specifically helps fight off bacterial infections.
- <span class="glossarized-term" data-term="Lymphocytes">Lymphocytes</span>: A type of white blood cell that is key to the immune system, helping fight viral infections and make antibodies.

## **Missing/Unclear Sections**
- None. The report is fully readable, clear, and complete.

***
**This is a summary for informational purposes only. It is not a diagnosis or medical advice. Please discuss this report with your doctor or healthcare provider.**`,
    summarize_clinician_en: `## **Report Type & Date**
- **Report Type**: Complete Blood Count (CBC) with Differential
- **Date**: May 20, 2026

## **Key Findings**
- Leukocytosis (WBC 14.5 x10^3/uL) with neutrophilic predominance (78%), indicating acute inflammatory or infectious state.
- Mild microcytic/normocytic anemia (Hemoglobin 11.2 g/dL, Hematocrit 34.1%, MCV 81.2 fL).
- Significant thrombocytopenia (Platelets 95 x10^3/uL), flagged as a critical value in this report.
- Lymphopenia (15%) secondary to granulocytic shift.

## **Values Outside Normal Range**
- **WBC**: **14.5 x10^3/uL** (Ref: 4.5 - 11.0) — **[HIGH]**
- **Hgb**: **11.2 g/dL** (Ref: 11.7 - 15.5) — **[LOW]**
- **Hct**: **34.1 %** (Ref: 35.0 - 45.0) — **[LOW]**
- **Plt**: **95 x10^3/uL** (Ref: 150 - 450) — **[LOW - CRITICAL]**
- **Neutrophils**: **78 %** (Ref: 40 - 70) — **[HIGH]**
- **Lymphocytes**: **15 %** (Ref: 20 - 44) — **[LOW]**

## **Missing/Unclear Sections**
- None. Report is complete.

***
**This is a summary for informational purposes only. It is not a diagnosis or medical advice. Please discuss this report with your doctor or healthcare provider.**`,
    extract_json: {
      report_type: "Complete Blood Count (CBC) Panel",
      report_date: "2026-05-20",
      tests: [
        { name: "WBC Count", value: "14.5", unit: "x10^3/uL", normal_range: "4.5 - 11.0", flag: "High" },
        { name: "RBC Count", value: "4.20", unit: "x10^6/uL", normal_range: "3.80 - 5.10", flag: "Normal" },
        { name: "Hemoglobin", value: "11.2", unit: "g/dL", normal_range: "11.7 - 15.5", flag: "Low" },
        { name: "Hematocrit", value: "34.1", unit: "%", normal_range: "35.0 - 45.0", flag: "Low" },
        { name: "MCV", value: "81.2", unit: "fL", normal_range: "80.0 - 100.0", flag: "Normal" },
        { name: "Platelets", value: "95", unit: "x10^3/uL", normal_range: "150 - 450", flag: "Critical" },
        { name: "Neutrophils", value: "78", unit: "%", normal_range: "40 - 70", flag: "High" },
        { name: "Lymphocytes", value: "15", unit: "%", normal_range: "20 - 44", flag: "Low" }
      ],
      narrative_findings: [
        "White blood cell and neutrophil counts are elevated, suggestive of immune response.",
        "Hemoglobin and hematocrit are low, indicating mild anemia.",
        "Thrombocytopenia is flagged as critical."
      ],
      unclear_or_missing: []
    },
    qa_suggestions: [
      "What is my Platelet value, and why is it marked critical?",
      "Is my Red Blood Cell (RBC) count normal?",
      "Does this report suggest I have an infection?",
      "Are there any values in this report that are too low?"
    ]
  },
  mri_brain: {
    name: "Brain MRI Radiology Report - Clinical Findings",
    text: `CENTRAL RADIOLOGY IMAGING SERVICES
Study: Magnetic Resonance Imaging (MRI) of the Brain
Date: 03/12/2026
Patient ID: 555-1234
DOB: 12/05/1960

CLINICAL INDICATIONS: Chronic headaches and mild memory complaints.

COMPARISON: CT Brain dated 10/24/2024.

TECHNIQUE: Multiplanar, multisequence MRI of the brain without intravenous contrast.

FINDINGS:
1. Brain Parenchyma: No evidence of acute intracranial hemorrhage, large territorial acute cortical infarction, or mass effect. 
2. White Matter: There are scattered, patchy T2/FLAIR hyperintensities within the bilateral cerebral subcortical and deep white matter. These findings are chronic and typical for mild microvascular ischemic changes (small vessel disease).
3. Ventricles & Sulci: Ventricular system and sulci are normal in size and configuration for age. No hydrocephalus.
4. Cranial Nerves: Intracranial courses of cranial nerves are grossly unremarkable.
5. Paranasal Sinuses: Minimal mucosal thickening in the left maxillary sinus. Right maxillary, frontal, and ethmoid sinuses are clear.
6. Calvarium: Unremarkable.

IMPRESSION:
- No acute intracranial process (no hemorrhage or large acute stroke).
- Scattered T2/FLAIR hyperintensities, consistent with mild, chronic microvascular ischemic changes.
- Minimal left maxillary sinus mucosal thickening.`,
    summarize_patient_en: `## **Report Type & Date**
- **Report Type**: Magnetic Resonance Imaging (MRI) of the Brain
- **Date**: March 12, 2026

## **Key Findings**
Your brain MRI shows that there are no urgent or life-threatening problems, like a brain bleed (hemorrhage) or a fresh stroke.
- **Healthy Findings**: The overall structure of your brain, including the fluid chambers (ventricles) and cranial nerves, appears normal and healthy.
- **Notable Findings**: There are small, scattered areas of chronic wear-and-tear in the deep parts of the brain tissue. These are called "microvascular ischemic changes" or small vessel disease. They are very common as people age and are often related to minor circulation changes in tiny blood vessels.
- **Minor Findings**: There is very minor swelling or congestion in one of your sinuses (the left maxillary sinus).

## **Values Outside Normal Range**
Radiology reports generally describe structural findings rather than numeric test values. The report highlights the following non-normal structural findings:
- **White Matter**: **Scattered, patchy T2/FLAIR hyperintensities** — **[HIGH]** *(representing mild, chronic microvascular changes)*
- **Paranasal Sinuses**: **Minimal mucosal thickening in the left maxillary sinus** — **[LOW]** *(representing very mild sinus irritation)*

## **Terms Explained**
- <span class="glossarized-term" data-term="MRI">MRI</span>: A medical imaging technique that uses a strong magnetic field and radio waves to create detailed images of the organs and tissues within your body.
- <span class="glossarized-term" data-term="T2/FLAIR hyperintensities">T2/FLAIR hyperintensities</span>: Small bright spots seen on MRI scans. They represent tiny scars or localized areas of fluid accumulation, commonly caused by age-related microvascular changes.
- <span class="glossarized-term" data-term="Microvascular ischemic changes">Microvascular ischemic changes</span>: Structural changes caused by reduced blood flow in the smallest blood vessels of the brain. They are common in older adults and often linked to blood pressure or aging.
- <span class="glossarized-term" data-term="Acute process">Acute process</span>: A sudden, rapid-onset medical condition (like a sudden bleed or stroke) that requires immediate intervention. The report notes "No acute process".
- <span class="glossarized-term" data-term="Mucosal thickening">Mucosal thickening</span>: Mild swelling or irritation of the lining of the sinuses, similar to what occurs during a cold or allergies.

## **Missing/Unclear Sections**
- None. The report is clear and legible.

***
**This is a summary for informational purposes only. It is not a diagnosis or medical advice. Please discuss this report with your doctor or healthcare provider.**`,
    summarize_clinician_en: `## **Report Type & Date**
- **Report Type**: Magnetic Resonance Imaging (MRI) of the Brain (without contrast)
- **Date**: March 12, 2026

## **Key Findings**
- No evidence of acute intracranial pathology (no acute hemorrhage, large acute ischemia, or mass effect).
- Scattered, non-specific T2/FLAIR hyperintensities in bilateral subcortical and deep white matter, indicative of mild, chronic cerebral microvascular ischemic changes (small vessel disease).
- Normal ventricular system and cerebrospinal fluid spaces for age.
- Minimal left maxillary sinus mucosal thickening.

## **Values Outside Normal Range**
- **White Matter**: Scattered T2/FLAIR hyperintensities — **[HIGH]** *(consistent with small vessel ischemia)*
- **Left Maxillary Sinus**: Mucosal thickening — **[LOW]** *(chronic mild inflammatory change)*

## **Missing/Unclear Sections**
- None.

***
**This is a summary for informational purposes only. It is not a diagnosis or medical advice. Please discuss this report with your doctor or healthcare provider.**`,
    extract_json: {
      report_type: "Brain MRI",
      report_date: "2026-03-12",
      tests: [
        { name: "Acute Intracranial Hemorrhage", value: "Not present", unit: null, normal_range: "Not present", flag: "Normal" },
        { name: "Acute Cortical Infarction", value: "Not present", unit: null, normal_range: "Not present", flag: "Normal" },
        { name: "T2/FLAIR Hyperintensities", value: "Scattered, patchy", unit: null, normal_range: "None", flag: "High" },
        { name: "Maxillary Sinus Mucosal Thickening", value: "Minimal (left)", unit: null, normal_range: "None", flag: "Low" }
      ],
      narrative_findings: [
        "Bilateral subcortical and deep white matter scattered hyperintensities consistent with chronic microvascular ischemic changes.",
        "No acute stroke or mass effect.",
        "Minimal left maxillary sinus mucosal thickening."
      ],
      unclear_or_missing: []
    },
    qa_suggestions: [
      "Did I have a stroke or a brain bleed according to this MRI?",
      "What are 'T2/FLAIR hyperintensities'?",
      "Is my sinus condition serious?",
      "Why was the MRI performed?"
    ]
  },
  thyroid_trends: {
    name: "Thyroid Panels (3 Reports over time) - Trend Analysis",
    text: `REPORT 1:
Date: 10/12/2025
TSH (Thyroid Stimulating Hormone): 5.2 uIU/mL (Normal Range: 0.45 - 4.50 uIU/mL) [HIGH]
Free T4: 1.2 ng/dL (Normal Range: 0.8 - 1.8 ng/dL) [NORMAL]

REPORT 2:
Date: 01/15/2026
TSH (Thyroid Stimulating Hormone): 7.8 uIU/mL (Normal Range: 0.45 - 4.50 uIU/mL) [HIGH]
Free T4: 1.0 ng/dL (Normal Range: 0.8 - 1.8 ng/dL) [NORMAL]

REPORT 3:
Date: 04/20/2026
TSH (Thyroid Stimulating Hormone): 12.1 uIU/mL (Normal Range: 0.45 - 4.50 uIU/mL) [CRITICAL]
Free T4: 0.7 ng/dL (Normal Range: 0.8 - 1.8 ng/dL) [LOW]`,
    summarize_patient_en: `## **Report Type & Date**
- **Report Type**: Serial Thyroid Function Panels (TSH & Free T4)
- **Timeframe**: October 12, 2025 to April 20, 2026 (3 reports)

## **Values Timeline**
Here is how your lab results developed over time:
- **October 12, 2025**:
  - TSH: **5.2 uIU/mL** — **[HIGH]** (Normal: 0.45 - 4.50 uIU/mL)
  - Free T4: **1.2 ng/dL** — **[NORMAL]** (Normal: 0.8 - 1.8 ng/dL)
- **January 15, 2026**:
  - TSH: **7.8 uIU/mL** — **[HIGH]** (Normal: 0.45 - 4.50 uIU/mL)
  - Free T4: **1.0 ng/dL** — **[NORMAL]** (Normal: 0.8 - 1.8 ng/dL)
- **April 20, 2026**:
  - TSH: **12.1 uIU/mL** — **[CRITICAL]** (Normal: 0.45 - 4.50 uIU/mL)
  - Free T4: **0.7 ng/dL** — **[LOW]** (Normal: 0.8 - 1.8 ng/dL)

## **Directional Trends (Factual)**
- **TSH (Thyroid Stimulating Hormone)**: **Rose steadily** from 5.2 uIU/mL to 12.1 uIU/mL, moving from elevated to a critical level.
- **Free T4**: **Fell continuously** from 1.2 ng/dL to 0.7 ng/dL, eventually dropping below the normal threshold.

## **Timeline Gaps**
- The tests were done at roughly 3-month intervals (Oct 2025, Jan 2026, Apr 2026). No significant gaps are identified in this tracking period.

***
**This is a summary for informational purposes only. It is not a diagnosis or medical advice. Please discuss this report with your doctor or healthcare provider.**`,
    summarize_clinician_en: `## **Report Type & Date**
- **Report Type**: Serial Thyroid Function Panels
- **Timeframe**: 10/12/2025 to 04/20/2026

## **Values Timeline**
- **10/12/2025**: TSH **5.2** [HIGH] | Free T4 **1.2** [NORMAL]
- **01/15/2026**: TSH **7.8** [HIGH] | Free T4 **1.0** [NORMAL]
- **04/20/2026**: TSH **12.1** [CRITICAL] | Free T4 **0.7** [LOW]

## **Directional Trends (Factual)**
- **TSH**: Increased from 5.2 to 12.1 uIU/mL (upward trend, escalating to critical range).
- **Free T4**: Decreased from 1.2 to 0.7 ng/dL (downward trend, ending below standard threshold).

## **Timeline Gaps**
- Serial follow-up intervals consistent at ~90 days. No gaps noted.

***
**This is a summary for informational purposes only. It is not a diagnosis or medical advice. Please discuss this report with your doctor or healthcare provider.**`,
    trend_patient_en: `## **Report Type & Date**
- **Report Type**: Serial Thyroid Function Panels (TSH & Free T4)
- **Timeframe**: October 12, 2025 to April 20, 2026 (3 reports)

## **Values Timeline**
Here is how your lab results developed over time:
- **October 12, 2025**:
  - TSH: **5.2 uIU/mL** — **[HIGH]** (Normal: 0.45 - 4.50 uIU/mL)
  - Free T4: **1.2 ng/dL** — **[NORMAL]** (Normal: 0.8 - 1.8 ng/dL)
- **January 15, 2026**:
  - TSH: **7.8 uIU/mL** — **[HIGH]** (Normal: 0.45 - 4.50 uIU/mL)
  - Free T4: **1.0 ng/dL** — **[NORMAL]** (Normal: 0.8 - 1.8 ng/dL)
- **April 20, 2026**:
  - TSH: **12.1 uIU/mL** — **[CRITICAL]** (Normal: 0.45 - 4.50 uIU/mL)
  - Free T4: **0.7 ng/dL** — **[LOW]** (Normal: 0.8 - 1.8 ng/dL)

## **Directional Trends (Factual)**
- **TSH (Thyroid Stimulating Hormone)**: **Rose steadily** from 5.2 uIU/mL to 12.1 uIU/mL, moving from elevated to a critical level.
- **Free T4**: **Fell continuously** from 1.2 ng/dL to 0.7 ng/dL, eventually dropping below the normal threshold.

## **Timeline Gaps**
- The tests were done at roughly 3-month intervals (Oct 2025, Jan 2026, Apr 2026). No significant gaps are identified in this tracking period.

***
**This is a summary for informational purposes only. It is not a diagnosis or medical advice. Please discuss this report with your doctor or healthcare provider.**`,
    trend_clinician_en: `## **Report Type & Date**
- **Report Type**: Serial Thyroid Function Panels
- **Timeframe**: 10/12/2025 to 04/20/2026

## **Values Timeline**
- **10/12/2025**: TSH **5.2** [HIGH] | Free T4 **1.2** [NORMAL]
- **01/15/2026**: TSH **7.8** [HIGH] | Free T4 **1.0** [NORMAL]
- **04/20/2026**: TSH **12.1** [CRITICAL] | Free T4 **0.7** [LOW]

## **Directional Trends (Factual)**
- **TSH**: Increased from 5.2 to 12.1 uIU/mL (upward trend, escalating to critical range).
- **Free T4**: Decreased from 1.2 to 0.7 ng/dL (downward trend, ending below standard threshold).

## **Timeline Gaps**
- Serial follow-up intervals consistent at ~90 days. No gaps noted.

***
**This is a summary for informational purposes only. It is not a diagnosis or medical advice. Please discuss this report with your doctor or healthcare provider.**`,
    timeline: [
      { date: "Oct 2025", value: 5.2, unit: "uIU/mL", flag: "High" },
      { date: "Jan 2026", value: 7.8, unit: "uIU/mL", flag: "High" },
      { date: "Apr 2026", value: 12.1, unit: "uIU/mL", flag: "Critical" }
    ],
    extract_json: {
      report_type: "Serial Thyroid Panel",
      report_date: "2026-04-20",
      tests: [
        { name: "TSH (Oct 2025)", value: "5.2", unit: "uIU/mL", normal_range: "0.45 - 4.50", flag: "High" },
        { name: "Free T4 (Oct 2025)", value: "1.2", unit: "ng/dL", normal_range: "0.8 - 1.8", flag: "Normal" },
        { name: "TSH (Jan 2026)", value: "7.8", unit: "uIU/mL", normal_range: "0.45 - 4.50", flag: "High" },
        { name: "Free T4 (Jan 2026)", value: "1.0", unit: "ng/dL", normal_range: "0.8 - 1.8", flag: "Normal" },
        { name: "TSH (Apr 2026)", value: "12.1", unit: "uIU/mL", normal_range: "0.45 - 4.50", flag: "Critical" },
        { name: "Free T4 (Apr 2026)", value: "0.7", unit: "ng/dL", normal_range: "0.8 - 1.8", flag: "Low" }
      ],
      narrative_findings: [
        "TSH demonstrated a persistent upward trend over 6 months.",
        "Free T4 demonstrated a persistent downward trend, terminating below standard reference values."
      ],
      unclear_or_missing: []
    },
    qa_suggestions: [
      "What were my TSH levels over time?",
      "Did my Free T4 levels go up or down?",
      "Are any of my thyroid values marked critical?",
      "Is there a gap in my testing timeline?"
    ]
  },
  non_medical_err: {
    name: "Non-Medical / Incomplete Text - Error Demo",
    text: `CHOCOLATE CHIP COOKIE RECIPE
Prep time: 15 mins | Bake time: 10 mins
Ingredients:
- 2 1/4 cups all-purpose flour
- 1/2 cup butter, softened
- 3/4 cup white sugar
- 3/4 cup packed brown sugar
- 2 eggs
- 2 cups semi-sweet chocolate chips

Instructions:
Preheat oven to 375 degrees F. Mix ingredients together. Drop by rounded spoonfuls onto ungreased baking sheets. Bake 9-11 minutes.`,
    summarize_patient_en: `## **Report Type & Date**
- **Report Type**: Invalid Document / Non-Medical
- **Date**: N/A

## **Missing/Unclear Sections**
The uploaded text does not appear to be a medical report, clinical lab result, radiology findings, pathology report, or prescription.
Consequently, MedSum AI cannot safely extract medical data, summarize clinical findings, or construct clinical timelines.

Please upload a complete, valid medical report (such as blood tests, imaging reports, or doctor summaries).

***
**This is a summary for informational purposes only. It is not a diagnosis or medical advice. Please discuss this report with your doctor or healthcare provider.**`,
    summarize_clinician_en: `## **Report Type & Date**
- **Report Type**: Invalid Document (Non-Medical Text)
- **Date**: N/A

## **Missing/Unclear Sections**
- **Error**: The input text is non-clinical or insufficient for evaluation. Analysis aborted.

***
**This is a summary for informational purposes only. It is not a diagnosis or medical advice. Please discuss this report with your doctor or healthcare provider.**`,
    extract_json: {
      report_type: "Invalid / Non-Medical Document",
      report_date: null,
      tests: [],
      narrative_findings: [],
      unclear_or_missing: ["The entire input document is not a medical report and cannot be analyzed."]
    },
    qa_suggestions: [
      "Why was this report rejected?",
      "What documents can MedSum AI analyze?"
    ]
  }
};

export const TRANSLATIONS: Record<string, Record<string, string>> = {
  es: {
    title: "Resumen del Informe Médico",
    disclaimer: "Esta es una síntesis con fines informativos únicamente. No constituye un diagnóstico ni consejo médico. Por favor, analice este informe con su médico o proveedor de atención médica.",
    type_date: "Tipo de Informe y Fecha",
    findings: "Hallazgos Clave",
    outside_range: "Valores Fuera del Rango Normal",
    terms: "Términos Explicados",
    missing: "Secciones Faltantes o Poco Claras",
    high: "ALTO",
    low: "BAJO",
    critical: "CRÍTICO",
    normal: "NORMAL"
  },
  fr: {
    title: "Synthèse de Rapport Médical",
    disclaimer: "Ceci est un résumé à titre d'information uniquement. Il ne s'agit pas d'un diagnostic ou d'un avis médical. Veuillez discuter de ce rapport avec votre médecin ou professionnel de la santé.",
    type_date: "Type et Date du Rapport",
    findings: "Principales Conclusions",
    outside_range: "Valeurs en dehors de la plage normale",
    terms: "Glossaire des Termes",
    missing: "Sections Manquantes ou Floues",
    high: "ÉLEVÉ",
    low: "BAS",
    critical: "CRITIQUE",
    normal: "NORMAL"
  },
  de: {
    title: "Zusammenfassung des medizinischen Berichts",
    disclaimer: "Dies ist eine Zusammenfassung, die ausschließlich zu Informationszwecken dient. Sie stellt keine Diagnose oder medizinische Beratung dar. Bitte besprechen Sie diesen Bericht mit Ihrem Arzt oder Gesundheitsdienstleister.",
    type_date: "Berichtstyp & Datum",
    findings: "Wichtigste Ergebnisse",
    outside_range: "Werte außerhalb des Normalbereichs",
    terms: "Erklärte Begriffe",
    missing: "Fehlende/Unklare Abschnitte",
    high: "HOCH",
    low: "NIEDRIG",
    critical: "KRITISCH",
    normal: "NORMAL"
  },
  zh: {
    title: "医疗报告摘要",
    disclaimer: "本摘要仅供参考。它不是诊断或医疗建议。请与您的医生或医疗服务提供者讨论此报告。",
    type_date: "报告类型与日期",
    findings: "主要发现",
    outside_range: "超出正常范围的值",
    terms: "术语解释",
    missing: "缺失/不明确的部分",
    high: "高",
    low: "低",
    critical: "危急",
    normal: "正常"
  }
};
