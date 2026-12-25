# Component I. Standards mapping and AI Use Statement

## ISO/IEC/IEEE 29148:2018, requirements engineering

The mapping uses the [public overview](https://www.iso.org/standard/72089.html), not the full text of the standard.

| Guidance | Requirements | How PA2 applies it |
|---|---|---|
| Requirements are verifiable | FR-4, FR-13, NFR-5 | Each has a pass or fail condition and a test identifier |
| Requirements are unambiguous | FR-6, FR-9 | The three levels are named, and the handling of "unsure" is stated |
| Requirements are traceable | All | Component H links each one to a backlog item, a component, and a test |
| Requirements reflect stakeholder needs | FR-1 to FR-7 | Each comes from a caregiver goal in Sketch 1 |

## ISO/IEC/IEEE 42010:2022, architecture description

The mapping uses the [public overview](https://www.iso.org/standard/74393.html).

| Architecture view | Stakeholder | Concern |
|---|---|---|
| Context | Caregiver, supervisor | What the system does and where its boundary lies |
| Containers | Development team | How the parts communicate and where data is stored |
| Components | Development team, clinician | Where urgency is decided, separately from ranking |
| Sequence | Caregiver, testers | What happens from the first question to the result |
| Data model | Development team, supervisor | Which data is stored and which is temporary |
| Decision records | Supervisor, instructor | Why each option was chosen |

## Check of national requirements

**Status: prepared by the team, not yet carried out with the supervisor.** This table lists questions and is not legal advice.

| Source | Relevance | Question for the supervisor | Supervisor's answer |
|---|---|---|---|
| Law No. 94-V of 21 May 2013, [On Personal Data and Their Protection](https://adilet.zan.kz/rus/docs/Z1300000094) | Usability sessions may involve data about caregivers and children | What consent is needed, and who gives it for a child? Is invented data enough for all tests? | **To be completed** |
| Code No. 360-VI of 7 July 2020, [On Public Health and the Healthcare System](https://adilet.zan.kz/rus/docs/K2000000360), Chapter 7 | The Code defines personal medical data as personal data about a person's health and medical services | Do answers held only in session memory fall under these rules? | **To be completed** |
| The same Code, provisions on medical devices | The product suggests conditions and urgency | Could a public release count as a medical device? Is a student prototype exempt? | **To be completed** |
| Clinical protocols of the Ministry of Health | Current rules come from NICE and WHO | Which protocols must the rules be checked against? | **To be completed** |

Supervisor: Yermaganbetova Madina Askarovna. Date of the check: **to be completed**.

## AI Use Statement

| Tool | Purpose | Parts of the work |
|---|---|---|
| Claude (Anthropic), used through Claude Code | Drafting documents, writing code and tests, drawing diagrams, and checking consistency | First drafts of components A to I, the proof of concept, the report, and the slides |
| **Other tools used by the team** | **To be completed** | **To be completed** |

The drafts are based on the team's PA1, Project Sketch, repository, and knowledge base. The key prompts are in [`docs/ai-log.md`](../ai-log.md).

OpenAI Codex assisted with adapting the PA2 package to this repository and ran the published API experiment and backend tests.

**Team review: to be completed.** Each member states which parts they checked and what they changed.
