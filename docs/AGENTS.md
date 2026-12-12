# Agent pipeline

Work moves through stages. Each stage has one role, a model suited to it, and a gate. Agents never push to `main`, never deploy, and never see production secrets.

| Stage | Role | Model | Owns | Gate to pass |
|---|---|---|---|---|
| 1 Design | Architect | Opus | `docs/PLAN.md`, API contract | Owner approves |
| 2 Security and legal | Security reviewer | Opus | `docs/security/`, `docs/legal/`, `public/privacidad/` | Lawyer review before launch |
| 3 Build | Builder | Sonnet | `functions/`, `migrations/`, `public/`, tests | `npm test` green, tests written first |
| 4 Checks | Checkers | Haiku | links, spelling (es-MX), accessibility, placeholder scan | No new findings |
| 5 Review | Whole-branch reviewer | Opus | read-only review of the PR | Critical and Important fixed |
| 6 Launch | Owner (human) | n/a | `deploy.yml` approval | `npm run gate` passes, checklist done |

**Rules**
- Tests first, watch them fail, then implement.
- Unknown business facts stay `[[PLACEHOLDER: ...]]`. Never invent prices, cases, certifications or testimonials.
- Personal data never goes into logs, tests fixtures with real people, prompts or commits.
- Humans approve: merging to `main`, running Deploy, rotating secrets, answering ARCO requests.
