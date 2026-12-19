# Vercel deployment policy

The recorded Vercel plan is Hobby, without Advanced Deployment Protection.
Docsite and Storybook now include application-level shared-password protection;
it takes effect only after both projects receive the code and environment configuration.
Canvas remains public. Standard Protection continues to cover eligible Preview
URLs but does not itself make Production aliases private.
See [password setup and deployment verification](./site-password.md).

| Project | Root directory | Production alias | Release policy |
| --- | --- | --- | --- |
| `yds-prototype` | `apps/canvas` | `yds-prototype.vercel.app` | Public, CI-gated deployment |
| `yds-storybook` | `apps/storybook` | `yds-storybook.vercel.app` | Password gate after rollout, CI-gated deployment |
| `yds-docsite` | `apps/docsite` | `yds-docsite.vercel.app` | Password gate after rollout, CI-gated deployment |

## Publishing after CI

The three projects connect to `divikw/yami-design-system`. Set each project's
Production Branch Tracking to `production/<project>`, using the exact project
name in the table. Its `vercel.json` also accepts `preview/<project>`. Keep
these six refs reserved for the Deploy affected sites workflow. Ordinary pushes
to `main`, PRs and Dependabot branches do not request a build.

After a successful CI push run on the current `main`, GitHub Actions compares
each site to its latest successful Vercel production deployment. It follows
pnpm workspace links and dependency snapshots. A missing baseline triggers an
initial release. Shared inputs can affect several sites. A failed CI run or a
newer main commit prevents publication of the older revision.

For a preview, open **Actions → Deploy affected sites → Run workflow** on
`main`. Enter an open PR number from this repository. Choose `changed` or one
affected site. The PR head must have passed CI. Each site has a single preview
branch reused across PRs. The workflow compares Git objects without executing
the PR's scripts. Fork PRs cannot use the write-enabled preview workflow.

A successful workflow updates Git refs. Confirm the matching source SHA and
Ready state in Vercel before announcing a release. If Vercel rejects the
build, the next successful main CI compares against the last live deployment.
For the same SHA, retry the affected deployment in Vercel after the issue is
resolved. No Vercel API token is stored in GitHub Actions.

No project receives an AI provider secret: Codex or Kiro creates a Direction
Manifest locally, and Canvas validates imported JSON. Docsite and Storybook
require server-only access-password and session-secret environment variables.

The public deployments currently include assets whose migration records permit
private protected distribution only. Public deployment does not establish
redistribution rights. This remains an unresolved release risk until the assets
are replaced, split from the public repository and deployment, or separately
cleared by the rights holder. See
[`ADR 003`](../adr/003-public-production-and-manual-deployments.md).

Creating or linking projects and setting secrets require their own authorization.
For automatic deployments, confirm the destination and release intent before the
push or merge that triggers deployment; honor existing explicit authorization.
Changing local configuration does not establish that a hosted deployment has run.
