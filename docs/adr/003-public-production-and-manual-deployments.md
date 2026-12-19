# ADR 003 — Public Production and deployment policies

## Status

Accepted by the repository owner on 2026-08-07. Extended to the Docsite target
on 2026-08-29 as part of the approved phase-one implementation plan, then
updated on 2026-09-02 to enable automatic Git deployments for Docsite.
Extended on 2026-09-03 at the owner's request to enable automatic Git
deployments for Canvas and Storybook as well. On 2026-12-19, the owner chose
CI-gated releases for affected sites and manual PR previews.

## Context

ADR 001 originally limited Vercel to protected Preview deployments because the
Hobby plan does not protect Production aliases. The owner subsequently chose a
public repository and public hosted environments without a paid-plan upgrade.

The deployed application does not call an AI provider and stores no server-side
drafts, so public hosting does not introduce an AI key, account or database
boundary. The migrated fonts, brand marks and product photography remain a
separate rights boundary.

## Decision

- Canvas, Storybook and Docsite may run as separate public Vercel Production
  deployments.
- GitHub Actions publishes affected sites only after CI succeeds on the current
  `main` commit. Each Vercel project follows its own production branch.
  Maintainers can request previews of same-repository PRs that pass CI.
  See the [deployment policy](../deployment/vercel-protection.md).
- Approval for publishing belongs before the push or merge that triggers it.
  Once that action is authorized, the automatic build needs no separate manual
  deployment. Report the deployment status and source commit before declaring
  the site updated.
- A downstream Fork needs its own hosting connection. External-fork PRs may
  require maintainer approval under Vercel's Git integration policy; automatic
  deployment does not bypass that control.
- Vercel must identify the source commit. Changes merged to `main` must pass the
  repository's required CI checks.
- None of the Vercel projects receives `OPENAI_API_KEY` or another model-provider
  secret. Direction manifests are generated in Codex or Kiro and imported by
  the user.
- Public availability is not asset-rights clearance. The restrictions in
  `docs/migration/asset-rights.csv` and asset-specific notices remain active.
- Docsite uses the Vercel project name `yds-docsite` with Root
  Directory `apps/docsite` and the public Production alias
  `yds-docsite.vercel.app`.

## Unresolved release risk

The public repository and current Production artifacts expose assets recorded
for private protected distribution only. The long-term release must use one of
these paths:

1. replace restricted assets with redistributable equivalents;
2. remove restricted assets from the public repository and deployment and load
   them only from an approved private source; or
3. record explicit public-distribution clearance from the rights holder.

Until one path is completed, CI and successful deployment prove technical
quality only; they do not prove asset-rights compliance.
