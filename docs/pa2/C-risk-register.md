# Component C. Risk register

## Rate and calculation

- **Source:** the average monthly nominal wage in Kazakhstan was 486,388 KZT in the second quarter of 2026 ([Bureau of National Statistics](https://stat.gov.kz/ru/industries/labor-and-income/stat-wags/publications/514625/), published 2 September 2026).
- **Hourly rate:** 486,388 KZT ÷ 160 hours = 3,039.93, rounded to **3,040 KZT per hour**. The 160 hours are an assumption of four 40-hour weeks.
- **Cost impact:** lost hours × 3,040 KZT.
- **Financial estimate:** probability × cost impact.

The team is unpaid, so these figures express the value of lost time. Probabilities are team judgments. The lost hours for R-1 to R-3 come from Sketch 3.

## Register, ordered by financial estimate

| ID | Risk | Cause | Consequence | Probability | Impact | Cost impact (KZT) | Probability × cost (KZT) | Owner | Response |
|---|---|---|---|---|---|---|---|---|---|
| R-1 | Test-case review slips | No clinician has yet confirmed a date for reviewing the expected results. | Less time remains for evaluation and fixes. | 0.5 | High | 8 h × 3,040 = 24,320 | 0.5 × 24,320 = **12,160** | Aruzhan Sabyr | Mitigate (plan below) |
| R-4 | Ranking misses the 80% target | Conditions share symptoms such as fever, and rule weights are set by hand. | Weights and questions are revised, and the evaluation is repeated. | 0.4 | High | 8 h × 3,040 = 24,320 | 0.4 × 24,320 = **9,728** | Zhanat Sagynbayeva | Mitigate (plan below) |
| R-2 | Urgency results diverge from reviewed cases | Rules were transcribed by students, and a clinician may correct a rule or an expected level. | Rules are corrected and retested. A missed emergency could mislead a caregiver. | 0.4 | High | 6 h × 3,040 = 18,240 | 0.4 × 18,240 = **7,296** | Symbat Nogaibay | Mitigate (plan below) |
| R-5 | Scope conflict with the October proposal | The repository still describes a pediatrician dashboard, accounts, and ages 0 to 14. | Documents are reworked, or the supervisor asks for features outside the MVP. | 0.4 | Medium | 5 h × 3,040 = 15,200 | 0.4 × 15,200 = **6,080** | Aruzhan Sabyr | Avoid: confirm the PA2 scope with the supervisor in writing before Sprint 1. |
| R-6 | A team member is unavailable for a week | Illness, or exams in other courses. | One week of that member's planned work is lost. | 0.3 | Medium | 5 h × 3,040 = 15,200 | 0.3 × 15,200 = **4,560** | Zhanat Sagynbayeva | Accept: use the 8-hour reserve, then drop Should items. |
| R-8 | Health data is exposed | Answers or files reach logs, the repository, or permanent storage. | Data is removed, logging is fixed, and affected people are informed. | 0.1 | High | 12 h × 3,040 = 36,480 | 0.1 × 36,480 = **3,648** | Symbat Nogaibay | Avoid: use invented test data only and verify NFR-4. |
| R-7 | Too few usability participants | Caregivers of children under five are hard to schedule. | Sessions are repeated or the sample stays below five. | 0.3 | Medium | 4 h × 3,040 = 12,160 | 0.3 × 12,160 = **3,648** | Aruzhan Sabyr | Mitigate: invite eight people two weeks before Sprint 4. |
| R-3 | Uploads interrupt submission | A rejected or removed file blocks a valid questionnaire. | The submission flow is fixed and retested. | 0.2 | Medium | 4 h × 3,040 = 12,160 | 0.2 × 12,160 = **2,432** | Symbat Nogaibay | Mitigate: keep attachments out of the assessment call and test FR-14 first. |

Total financial estimate: **49,552 KZT**.

## Response plans for the three most serious risks

| ID | Trigger | Action | Owner |
|---|---|---|---|
| R-1 | No clinician has confirmed a review date by 8 January 2027. | Aruzhan asks the supervisor for a contact, sends the first 10 highest-urgency cases separately, and moves the remaining cases to Sprint 4. | Aruzhan Sabyr |
| R-4 | Fewer than 16 of the first 20 cases have the reference condition in the top three. | Zhanat lists the confused condition pairs, adds or reweights distinguishing symptoms, and repeats the run on cases not used for tuning. If the result is still below 80%, the team reports it as a limitation. | Zhanat Sagynbayeva |
| R-2 | Any highest-urgency case returns a lower level, or a clinician rejects a rule. | Symbat blocks the release, corrects the rule in the seed file, adds the case as a regression test, and asks the clinician to confirm the change. | Symbat Nogaibay |

The money value of R-2 covers rework only. It does not price possible harm to a child, so the release rule for R-2 is absolute: no highest-urgency case may fail.
