# Component D. Architecture diagrams

The five diagrams describe the PA2 target design. Their responsibility labels are used
throughout the PA2 traceability table. The implementation mapping below identifies the
corresponding files in the current web demo. Editable SVGs accompany the PNGs.

## Context
![System context](diagrams/1-context.png)

## Containers
![Containers](diagrams/2-container.png)

## Components
![Components](diagrams/3-component.png)

### Current implementation mapping

| PA2 responsibility | Current demo implementation |
| --- | --- |
| Browser client | [React and TypeScript frontend](../../frontend/src/) |
| QuestionnaireController | [FastAPI question and check routes](../../backend/app/main.py) |
| AnswerValidator | [Request models](../../backend/app/models.py) and validation in [checker.py](../../backend/app/checker.py) |
| UrgencyAssessmentModule and ConditionRankingModule | Independent assessment functions in [checker.py](../../backend/app/checker.py) |
| RuleRepository | [JSON knowledge base](../../backend/app/data/knowledge.json) |
| SessionManager | [Session and persistence helpers](../../backend/app/storage.py) |
| AttachmentService | [Browser-side photo handling](../../frontend/src/photo.ts) is demo functionality. The PA2 document upload flow remains planned. |


## Core scenario
![Sequence diagram](diagrams/4-sequence.png)

## Data model
![Data model](diagrams/5-data-model.png)

The PA2 data model proposes session-only health inputs (NFR-4) and temporary
attachments with expiry (FR-16). In the current demo, rules are loaded from JSON and
SQLite supports opt-in saved records, simulated visits and chat metadata. The demo photo
flow keeps image bytes in the browser. Real document attachment, expiry acceptance and
the PA2 privacy criterion remain open for verification.

## Changes from earlier versions

The diagrams develop Sketch 5. The target excludes accounts, persistent histories, and the pediatrician dashboard.
The current demo implements optional records and simulated booking as additional
demonstration flows. Agree with the supervisor on how these features affect the product scope.
