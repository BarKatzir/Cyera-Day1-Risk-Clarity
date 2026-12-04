# Cyera DSPM · Day-1 Risk Clarity

Interactive product management prototype demonstrating how Cyera turns a 14-day blind scan of **350,000+ data stores** into actionable, honest Day-1 risk posture within **24 hours**.

It shows what we verified, what we guessed from metadata, and what we haven't looked at yet.

---

## Core Architecture: 4 Shared Concepts

To keep executives and security engineers aligned on Day 1, both the product UI and strategy narrative use four shared terms:

1. **Metadata Map (Hours 0–2)**
   Zero-copy control-plane sweep across cloud and SaaS APIs (IAM policies, bucket ACLs, network reachability, encryption status, ownership tags). Inventories and exposure-scores all 350,000+ stores in two hours before reading a single file payload.
2. **Highest-Risk First (85% Worker Pool)**
   Directs 85% of content-sampling workers to the highest-exposure cohorts (public ACLs, cross-account roles, unauthenticated endpoints) using schema fingerprinting and stratified micro-sampling (250–1,000 rows per store) with fair caps on mega-stores.
3. **Spot-Check (10% Worker Pool)**
   Probes seemingly private or untagged cohorts across accounts, regions, and engines to catch shadow-prod data and compute an explicit **Uncertainty on unscanned estate** bound (max estimated share of unscanned stores likely holding hidden sensitive risk, narrowed to **±4.2%** by Hour 12). When a Spot-Check probe uncovers regulated data, sibling stores sharing that IAM role or Terraform prefix are automatically promoted into **Highest-Risk First**.
4. **Customer-Pinned (5% Worker Pool)**
   Guaranteed fast-lane capacity (up to 3 active workspace pins, with CISO override) so leadership and SecOps can inspect M&A environments, compliance zones, or incident scopes immediately without waiting behind the main queue.

---

## Prototype Views & Left Navigation Order

The collapsible left navigation follows the analyst and executive workflow from daily posture and triage through inventory inspection and export/setup:

1. **Command Center (`CISO View`)**: Separates **Verified now** (content-sampled toxic exposures, 1:1 inspectable drill-down), **Likely, not verified** (metadata-only hotspots), and **Not yet looked at** (remaining unscanned estate bounded by the Spot-Check uncertainty figure), with a direct shortcut to **Reports**.
2. **Decision Queue (`SecOps Queue`)**: Interactive `85 / 10 / 5` worker allocation sliders and presets (`Balanced Hybrid (85/10/5)`, `100% Highest-Risk Only`, `Wide Spot-Check (70/25/5)`), `Simulate Spot-Check Hit` sibling promotion, explainable priority driver badges, and per-account API rate-limit guardrails.
3. **Datastores**: Filterable estate inventory showing verification depth (`Metadata-Only`, `Micro-Sampled`, `Full-Depth Verified`) and real-time scan progress. Clicking any datastore opens the **Issue Summary & Remediation Drawer**.
4. **Data Classes**: Sensitivity discovery rollup across PII, Financial/PCI, Health/PHI, and Secrets/Credentials.
5. **Reports (`Day-1 Executive Brief`)**: Houses the executive risk & compliance brief, explicit coverage assumptions, and a copyable board memo.
6. **Connectors**: Cloud & SaaS connector onboarding (`Read-Only Discovery` vs. `Full Remediation Access` scopes wired to write-action locks in the Datastore Drawer) and Jira Cloud / ServiceNow / Slack ITSM ticket routing.

---

## Interactive Scenarios to Try

1. **Scrub the Day-1 Timeline (`Hr 0` → `Hr 2` → `Hr 6` → `Hr 12` → `Hr 24`)**: Watch **Metadata Map** complete by Hour 2, **Verified now** rise to `27` at Hour 12 and `45` by Hour 24 with 1:1 inspectable store drill-down, and **Action Rate** scale past `>65%`.
2. **Test `100% Highest-Risk Only` vs. `Balanced Hybrid (85/10/5)`**: Set Spot-Check to `0%` in **Decision Queue** to observe **Uncertainty on unscanned estate** widen sharply and trigger blind-spot warnings.
3. **Trigger a Spot-Check Promotion**: Click **Simulate Spot-Check Hit** in **Decision Queue** to watch shadow-prod sibling Terraform stores promote into **Highest-Risk First**.
4. **Test Connector Permission Gating**: Switch a connector (such as AWS or Azure) between **Read-Only Discovery** and **Full Remediation Access** in **Connectors**, then open a matching store drawer to see direct remediation actions lock/unlock while Jira/ServiceNow routing stays active.
5. **Collapse Navigation / Presenter Notes**: Click the sidebar toggle to collapse/expand the left navigation, open **Presenter Notes** (`P`) to jump across deck milestones (`1`–`5`), or press `R` to reset.

---

## Local Development & Verification

```bash
npm install
npm run dev          # Starts Vite dev server on http://localhost:3000
npm run lint         # TypeScript check (tsc --noEmit)
npm run build        # Production Vite bundle
npm run build:html   # Generates self-contained public/cyera-day1-prototype.html (works via file://)
npx tsx --test src/engine/simulation.test.ts   # Simulation & parity unit tests
```

Opening `public/cyera-day1-prototype.html` directly in any modern desktop browser runs the complete clickable prototype offline with zero server setup.
