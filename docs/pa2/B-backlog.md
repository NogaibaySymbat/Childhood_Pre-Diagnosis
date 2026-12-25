# Component B. Product backlog

Items are listed in delivery order. The 16 Must items form the MVP.

| Order | Item | Requirement | Title | Priority | Estimate (h) | Sprint | Assignee |
|---|---|---|---|---|---|---|---|
| 1 | PB-01 | FR-1 | The caregiver can enter the child's age in months, from 0 to 59. | Must | 2 | 1 | Aruzhan |
| 2 | PB-02 | FR-2 | The caregiver can report symptoms by answering questionnaire prompts with yes, no, unsure, or a number. | Must | 5 | 1 | Aruzhan, Symbat |
| 3 | PB-04 | FR-4 | The caregiver sees which required answer is missing or invalid. | Must | 3 | 1 | Symbat |
| 4 | PB-06 | FR-6 | The caregiver sees one urgency level in its own section of the results page. | Must | 3 | 1 | Zhanat |
| 5 | PB-05 | FR-5 | The caregiver receives a ranked list of up to three supported conditions for an in-scope case. | Must | 8 | 2 | Zhanat, Symbat |
| 6 | PB-07 | FR-7 | The results page identifies the suggested conditions as preliminary. | Must | 1 | 2 | Aruzhan |
| 7 | PB-08 | FR-8 | An emergency result shows the emergency numbers 103 and 112. | Must | 1 | 2 | Aruzhan |
| 8 | PB-09 | FR-9 | An "unsure" answer to a danger-sign question is never treated as "no". | Must | 1 | 2 | Symbat |
| 9 | PB-14 | FR-14 | The caregiver can submit the questionnaire without attachments. | Must | 1 | 2 | Aruzhan |
| 10 | PB-03 | FR-3 | The caregiver can review and edit every answer before submitting. | Must | 3 | 3 | Aruzhan |
| 11 | PB-15 | FR-15 | A child outside the supported age range gets an explanation instead of an assessment. | Must | 1 | 3 | Symbat |
| 12 | PB-17 | FR-17 | The caregiver is told when no supported condition matches the answers. | Must | 2 | 3 | Zhanat |
| 13 | PB-20 | NFR-2 | Urgency safety: all highest-urgency cases are recognized. | Must | 5 | 3 | Zhanat, Symbat |
| 14 | PB-22 | NFR-4 | Privacy: health answers are not stored permanently or sent to third parties. | Must | 2 | 3 | Symbat |
| 15 | PB-19 | NFR-1 | Ranking quality: the reference condition appears in the top three. | Must | 7 | 4 | Zhanat, Symbat |
| 16 | PB-21 | NFR-3 | Usability: caregivers finish unaided and understand both outputs. | Must | 8 | 4, 5 | Aruzhan |
| 17 | PB-11 | FR-11 | The caregiver can attach JPEG, PNG, or PDF files of up to 10 MB each. | Should | 4 | 5 | Symbat |
| 18 | PB-12 | FR-12 | The caregiver can see attachment filenames and remove files before submitting. | Should | 2 | 5 | Aruzhan |
| 19 | PB-13 | FR-13 | The caregiver sees why a file was rejected. | Should | 1 | 5 | Symbat |
| 20 | PB-16 | FR-16 | Attachments are deleted when the session expires. | Should | 3 | 5 | Zhanat |
| 21 | PB-10 | FR-10 | The caregiver still sees urgency guidance when condition ranking fails. | Should | 2 | 6 | Zhanat |
| 22 | PB-18 | FR-18 | Each suggested condition lists the reported symptoms that support it. | Should | 2 | 6 | Zhanat, Aruzhan |
| 23 | PB-23 | NFR-5 | Response time: results appear quickly enough for interactive use. | Should | 1 | 6 | Symbat |
| 24 | PB-24 | NFR-6 | Compatibility: the interface works on phones and desktops. | Should | 2 | 6 | Aruzhan |
| 25 | PB-25 | NFR-7 | Maintainability: medical rules are data, separate from code. | Should | 1 | 6 | Symbat |

| Priority | Items | Hours |
|---|---|---|
| Must | 16 | 53 |
| Should | 9 | 18 |
| **Total** | **25** | **71** |

**Not in this release (Won't):** pediatrician dashboard, user accounts, check history, and a machine-learning ranking model. These features appear in the October documents but not in the Project Sketch, so they have no PA2 requirement identifier.

**Task board:** <https://powerpuff.youtrack.cloud/projects/DIP>. The file `backlog.csv` holds the same items for import. The items must be on the board before submission.
