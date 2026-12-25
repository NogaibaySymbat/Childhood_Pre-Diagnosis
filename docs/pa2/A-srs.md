# Component A. Software requirements specification

The MVP is a web questionnaire for caregivers of children aged 0 to 59 months. It suggests up to three possible conditions and gives separate urgency guidance. The specification follows the Project Sketch of 21 December 2026.

The requirements in this file define the PA2 design baseline. Component D records where
the current PreDiagnose demo differs from that baseline.

## Scope

**Supported conditions (proposed, to be confirmed by a clinician):** gastroenteritis, pneumonia, urinary tract infection, ear infection, measles, Kawasaki disease, septic arthritis or osteomyelitis, and bacterial meningitis or meningococcal disease.

**Urgency levels:** `emergency` (call 103 or 112 now), `urgent_today` (contact a doctor today), and `home_care` (no urgent sign reported, watch the child and seek help if the condition worsens).

**Outside the MVP:** definitive diagnosis, treatment advice, attachment analysis, accounts, stored history, a pediatrician dashboard, and third-party integrations.

**Why 0 to 59 months:** the main source for the fever rules, NICE NG143, covers children under five.

## Requirements

| ID | Type | Requirement | Priority | Acceptance criterion | Test ID | Source |
|---|---|---|---|---|---|---|
| FR-1 | Functional | The caregiver can enter the child's age in months, from 0 to 59. | Must | Ages 0 and 59 are accepted. Ages -1 and 60, a blank value, and 2.5 are rejected. | TC-FR-1 | R1 |
| FR-2 | Functional | The caregiver can report symptoms by answering questionnaire prompts with yes, no, unsure, or a number. | Must | For a 24-month-old child, every question stored for that age is shown once, and each submitted answer reaches the server unchanged. | TC-FR-2 | R2 |
| FR-3 | Functional | The caregiver can review and edit every answer before submitting. | Must | After one answer is changed on the review page, the submitted data contains the new value and all other answers are unchanged. | TC-FR-3 | R3 |
| FR-4 | Functional | The caregiver sees which required answer is missing or invalid. | Must | A submission with one missing answer and a temperature of 380 °C is refused, and the message names exactly those two fields. | TC-FR-4 | R4 |
| FR-5 | Functional | The caregiver receives a ranked list of up to three supported conditions for an in-scope case. | Must | For each in-scope test case the list holds one to three conditions in descending score, and the same answers always give the same order. | TC-FR-5 | R5 |
| FR-6 | Functional | The caregiver sees one urgency level in its own section of the results page. | Must | Each result shows exactly one of three levels (emergency, urgent today, home care) under a heading separate from the condition list. | TC-FR-6 | R6 |
| FR-7 | Functional | The results page identifies the suggested conditions as preliminary. | Must | The text "Preliminary result, not a diagnosis" is visible beside the condition list at a width of 360 px without opening another element. | TC-FR-7 | R7 |
| FR-8 | Functional | An emergency result shows the emergency numbers 103 and 112. | Must | Both numbers appear in the urgency section for every emergency result and for no other level. | TC-FR-8 | New |
| FR-9 | Functional | An "unsure" answer to a danger-sign question is never treated as "no". | Must | For each danger-sign question, "unsure" with all other signs absent gives at least "urgent today". | TC-FR-9 | New |
| FR-10 | Functional | The caregiver still sees urgency guidance when condition ranking fails. | Should | With ConditionRankingModule forced to raise an error, the page shows the urgency level and the text "Condition list unavailable". | TC-FR-10 | New |
| FR-11 | Functional | The caregiver can attach JPEG, PNG, or PDF files of up to 10 MB each. | Should | One valid file of each type and a file of exactly 10 MB are accepted. | TC-FR-11 | R11 |
| FR-12 | Functional | The caregiver can see attachment filenames and remove files before submitting. | Should | Each accepted filename is listed. After removal the name disappears and the file is absent from temporary storage. | TC-FR-12 | R12 |
| FR-13 | Functional | The caregiver sees why a file was rejected. | Should | A TXT file renamed to .jpg is rejected with the type rule, and a file of 10 MB plus 1 byte with the size rule. | TC-FR-13 | R13 |
| FR-14 | Functional | The caregiver can submit the questionnaire without attachments. | Must | A valid questionnaire with zero files returns a result. Adding a valid file to the same answers does not change that result. | TC-FR-14 | R14 |
| FR-15 | Functional | A child outside the supported age range gets an explanation instead of an assessment. | Must | For age 60 months no condition or urgency level is returned, and the message states the range 0 to 59 months. | TC-FR-15 | New |
| FR-16 | Functional | Attachments are deleted when the session expires. | Should | 31 minutes after the last activity, the session's files are absent from temporary storage. | TC-FR-16 | Sketch 5 |
| FR-17 | Functional | The caregiver is told when no supported condition matches the answers. | Must | For a case that matches no ranking rule, the page shows "No supported condition matches" and still shows the urgency level. | TC-FR-17 | New |
| FR-18 | Functional | Each suggested condition lists the reported symptoms that support it. | Should | Every listed symptom was answered "yes" or meets a stored numeric rule, and every suggestion lists at least one. | TC-FR-18 | New |
| NFR-1 | Non-functional | Ranking quality: the reference condition appears in the top three. | Must | The reference condition is in the top three in at least 80% of at least 20 clinician-reviewed in-scope cases. | TC-NFR-1 | R8 |
| NFR-2 | Non-functional | Urgency safety: all highest-urgency cases are recognized. | Must | 100% of at least 10 clinician-reviewed highest-urgency cases return "emergency". Over-triage and under-triage rates are reported for the full set. | TC-NFR-2 | R9 |
| NFR-3 | Non-functional | Usability: caregivers finish unaided and understand both outputs. | Must | At least 80% of at least 5 participants finish without help and explain both outputs in their own words. | TC-NFR-3 | R10 |
| NFR-4 | Non-functional | Privacy: health answers are not stored permanently or sent to third parties. | Must | After 10 submissions the SQLite database contains no age, answer, or filename, and the browser network log shows 0 requests to other hosts. | TC-NFR-4 | New |
| NFR-5 | Non-functional | Response time: results appear quickly enough for interactive use. | Should | The 95th percentile over 100 consecutive local submissions without attachments is at most 2 seconds. | TC-NFR-5 | New |
| NFR-6 | Non-functional | Compatibility: the interface works on phones and desktops. | Should | At widths of 360, 768, and 1920 px in current Chrome, Safari, and Firefox, no page scrolls horizontally. | TC-NFR-6 | New |
| NFR-7 | Non-functional | Maintainability: medical rules are data, separate from code. | Should | Changing one rule in the seed file changes the matching test result with no change to a source file. | TC-NFR-7 | New |

Total: 18 functional and 7 non-functional requirements. R1 to R14 are the rough requirements of Sketch 2. "New" marks a requirement added in PA2.

The thresholds that the Sketch does not state (sample sizes, the 30-minute session limit, 2 seconds, and screen widths) are team proposals.

## Coverage of the user goals in Sketch 1

| User goal | Requirements |
|---|---|
| Enter the child's age | FR-1, FR-15 |
| Report observed symptoms | FR-2, FR-9 |
| Attach photos, lab results, or documents | FR-11, FR-13, FR-14, FR-16 |
| Review and correct answers and check attachments | FR-3, FR-4, FR-12 |
| Review the conditions and read separate urgency guidance | FR-5, FR-6, FR-7, FR-8, FR-10, FR-17, FR-18 |
