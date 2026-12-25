# Component H. Traceability table

| Requirement | Backlog item | Architecture component | Test ID | Test status |
|---|---|---|---|---|
| FR-1 | PB-01 | Browser client, AnswerValidator | TC-FR-1 | PA2 0–59 month boundary differs from current API; acceptance pending |
| FR-2 | PB-02 | Browser client, QuestionnaireController, RuleRepository, Local data store (SQLite) | TC-FR-2 | Planned, Sprint 1 |
| FR-3 | PB-03 | Browser client, SessionManager | TC-FR-3 | Planned, Sprint 3 |
| FR-4 | PB-04 | Browser client, AnswerValidator | TC-FR-4 | API validation exists; PA2 acceptance pending |
| FR-5 | PB-05 | ConditionRankingModule, RuleRepository, Local data store (SQLite), QuestionnaireController, Browser client | TC-FR-5 | Planned, Sprint 2 |
| FR-6 | PB-06 | UrgencyAssessmentModule, RuleRepository, Local data store (SQLite), QuestionnaireController, Browser client | TC-FR-6 | Partial API evidence for returned category; UI acceptance pending |
| FR-7 | PB-07 | Browser client | TC-FR-7 | Planned, Sprint 2 |
| FR-8 | PB-08 | Browser client | TC-FR-8 | Planned, Sprint 2 |
| FR-9 | PB-09 | UrgencyAssessmentModule, RuleRepository | TC-FR-9 | PA2 acceptance pending against current demo |
| FR-10 | PB-10 | QuestionnaireController, Browser client | TC-FR-10 | Planned, Sprint 6 |
| FR-11 | PB-11 | Browser client, AttachmentService, Temporary attachment storage | TC-FR-11 | Planned, Sprint 5 |
| FR-12 | PB-12 | Browser client, AttachmentService, Temporary attachment storage | TC-FR-12 | Planned, Sprint 5 |
| FR-13 | PB-13 | Browser client, AttachmentService | TC-FR-13 | Planned, Sprint 5 |
| FR-14 | PB-14 | Browser client, QuestionnaireController | TC-FR-14 | Planned, Sprint 2 |
| FR-15 | PB-15 | AnswerValidator, QuestionnaireController, Browser client | TC-FR-15 | PA2 0–59 month boundary differs from current API; acceptance pending |
| FR-16 | PB-16 | SessionManager, AttachmentService, Temporary attachment storage | TC-FR-16 | Planned, Sprint 5 |
| FR-17 | PB-17 | ConditionRankingModule, QuestionnaireController, Browser client | TC-FR-17 | Planned, Sprint 3 |
| FR-18 | PB-18 | ConditionRankingModule, Browser client | TC-FR-18 | Planned, Sprint 6 |
| NFR-1 | PB-19 | ConditionRankingModule, RuleRepository, Local data store (SQLite) | TC-NFR-1 | Planned, Sprint 4 |
| NFR-2 | PB-20 | UrgencyAssessmentModule, RuleRepository, Local data store (SQLite) | TC-NFR-2 | Partial API evidence on 5 synthetic cases run twice; clinician review pending |
| NFR-3 | PB-21 | Browser client | TC-NFR-3 | Planned, Sprint 4, 5 |
| NFR-4 | PB-22 | SessionManager, Local data store (SQLite), Browser client | TC-NFR-4 | Planned, Sprint 3 |
| NFR-5 | PB-23 | QuestionnaireController, ConditionRankingModule, UrgencyAssessmentModule | TC-NFR-5 | Planned, Sprint 6 |
| NFR-6 | PB-24 | Browser client | TC-NFR-6 | Planned, Sprint 6 |
| NFR-7 | PB-25 | RuleRepository, Local data store (SQLite) | TC-NFR-7 | Planned, Sprint 6 |

No cell is empty. Every test has an acceptance criterion in [Component A](A-srs.md). Component labels refer to the PA2 target architecture. See [Component D](D-architecture.md)
for the current implementation mapping and [backend tests](../../backend/tests/) for test
evidence in this repository. An automated smoke check does not mark an acceptance
criterion complete unless it exercises the full condition.

## Reverse check: every component serves a requirement

| Architecture component | Requirements |
|---|---|
| Browser client | FR-1, FR-2, FR-3, FR-4, FR-5, FR-6, FR-7, FR-8, FR-10, FR-11, FR-12, FR-13, FR-14, FR-15, FR-17, FR-18, NFR-3, NFR-4, NFR-6 |
| QuestionnaireController | FR-2, FR-5, FR-6, FR-10, FR-14, FR-15, FR-17, NFR-5 |
| AnswerValidator | FR-1, FR-4, FR-15 |
| AttachmentService | FR-11, FR-12, FR-13, FR-16 |
| SessionManager | FR-3, FR-16, NFR-4 |
| ConditionRankingModule | FR-5, FR-17, FR-18, NFR-1, NFR-5 |
| UrgencyAssessmentModule | FR-6, FR-9, NFR-2, NFR-5 |
| RuleRepository | FR-2, FR-5, FR-6, FR-9, NFR-1, NFR-2, NFR-7 |
| Local data store (SQLite) | FR-2, FR-5, FR-6, NFR-1, NFR-2, NFR-4, NFR-7 |
| Temporary attachment storage | FR-11, FR-12, FR-16 |
