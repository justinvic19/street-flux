# Domain docs

StreetFlux is a single-context repository. The engineering skills use the existing root `GLOSSARY.md` and `docs/adr/`; do not duplicate or move them.

## Before exploring, read these

- `GLOSSARY.md` at the repository root for shared domain meanings.
- Relevant decisions in `docs/adr/` before working in the affected area.
- `docs/product.md` before product work, `docs/data-contract.md` for ingestion, geometry, status or presentation work, and `docs/architecture.md` for module boundaries.

If a domain file does not exist, proceed silently. Do not suggest creating it up front: `/domain-modeling` creates domain documents when terms or decisions are actually resolved.

## Use the glossary's vocabulary

Use the terms defined in `GLOSSARY.md` in issues, proposals, hypotheses and tests. Do not drift to synonyms the glossary avoids. If a concept is missing, reconsider invented language or note a genuine gap for `/domain-modeling`.

## Flag ADR conflicts

Surface conflicts with an existing ADR explicitly rather than silently overriding it. Record a significant, costly-to-reverse trade-off as an ADR only when warranted; ordinary implementation decisions stay with their spec/ticket.
