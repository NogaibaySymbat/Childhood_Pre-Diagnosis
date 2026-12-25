# PA2 design-review package

This package records the PA2 requirements and design baseline. The
[repository README](../../README.md) gives the commands for running the current PreDiagnose
demo and its tests.

| Component | Evidence |
| --- | --- |
| A. Software requirements specification | [A-srs.md](A-srs.md) |
| B. Product backlog | [B-backlog.md](B-backlog.md) and [backlog.csv](backlog.csv) |
| C. Risk register | [C-risk-register.md](C-risk-register.md) |
| D. Architecture | [D-architecture.md](D-architecture.md) and [diagrams](diagrams/) |
| E. Architecture decisions | [E-decision-records.md](E-decision-records.md) |
| F. Proof of concept | [F-proof-of-concept.md](F-proof-of-concept.md) and [published experiment](../../backend/experiments/urgency.py) |
| G. Sprint plan | [G-sprint-plan.md](G-sprint-plan.md) |
| H. Requirements traceability | [H-traceability.md](H-traceability.md) |
| I. Standards and AI use | [I-standards-and-ai-use.md](I-standards-and-ai-use.md) and [AI log](../ai-log.md) |

The current demo includes experimental features beyond the PA2 baseline. The API model
accepts a broader age range than the proposed 0–59-month PA2 scope. The demo also includes
opt-in record storage, simulated visit booking, and a rule-based assistant. See Component D
for the mapping and gaps. Product acceptance and clinician review are tracked separately
from the engineering experiment.
