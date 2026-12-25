# Component E. Architecture decision records

Each team member defends one record in the design review. All records are dated 25 December 2026 and are proposed until the team approves them.

## ADR-1. Assess urgency in a separate rule-based module

**Defended by:** Aruzhan Sabyr

**Context.** FR-6 requires one urgency level, separate from the condition list. NFR-2 requires every highest-urgency case to be recognized. FR-10 requires urgency guidance even when ranking fails.

**Options.**

| Option | Advantage | Disadvantage |
|---|---|---|
| Separate rule-based module | Each level can be traced to a stored rule and tested alone. A ranking failure has no effect on it. | Every rule must be written and reviewed by hand. |
| Derive urgency from the top-ranked condition | One module and one set of rules. | A wrong first condition gives a wrong urgency level. FR-10 cannot be met. |
| Learned classifier | Could find patterns that the rules miss. | The project has no labeled pediatric data, and a missed case is harder to explain. |

**Decision.** Use a separate rule-based UrgencyAssessmentModule. It meets FR-10 by design, and each NFR-2 failure points to a specific rule. The proof of concept matched 10 of 10 highest-urgency runs.

**Consequences.** The module recognizes only signs that have a rule. A clinician must review 74 rules, and one sign is enough to raise the level, so over-triage is likely. NFR-2 therefore reports the over-triage rate.

## ADR-2. Rank conditions with weighted rules

**Defended by:** Zhanat Sagynbayeva

**Context.** FR-5 requires up to three conditions in a repeatable order. FR-18 requires the supporting symptoms. NFR-1 sets the 80% target.

**Options.**

| Option | Advantage | Disadvantage |
|---|---|---|
| Weighted rules from the knowledge base | Repeatable, and each point in the score comes from a named symptom. | Weights are set by hand and may miss the 80% target. |
| Gradient boosting on a public dataset such as DDXPlus | Learns weights from many cases. | The data is synthetic and is not specific to children. FR-18 needs an extra explanation method. |

**Decision.** Use weighted rules in ConditionRankingModule. They meet FR-5 and FR-18 directly and need no training data. The October comparison proposed a hybrid with gradient boosting. The 90 available hours do not cover both a rule base and a trained model.

**Consequences.** Accuracy depends on hand-set weights (risk R-4), and adding a condition takes manual work. If NFR-1 fails after one revision, the result is reported as a limitation.

## ADR-3. Store rules in SQLite and keep answers in session memory

**Defended by:** Symbat Nogaibay

**Context.** NFR-4 forbids permanent storage of health answers. NFR-7 requires rules to change without code changes. FR-16 requires attachments to be deleted on expiry.

**Options.**

| Option | Advantage | Disadvantage |
|---|---|---|
| SQLite for rules, session memory for answers | One local file and no database server. Health answers never reach the database. | A server restart ends all sessions, and only one server process can be used. |
| PostgreSQL for rules and answers | Supports many users, stored history, and several server processes. | Health data is stored, so access control, encryption, and deletion must be built. |

**Decision.** Use SQLite and session memory. NFR-4 is met by not writing answers at all, and NFR-7 is met by storing rules as data. PostgreSQL was chosen in October for history and accounts, which are outside the MVP.

**Consequences.** A caregiver cannot return to an earlier result, and answers are lost if the server restarts. Adding history later requires a new storage decision.
