# GE Vernova | Component Intelligence — Proof of Concept

Global Procurement & Supply Risk Management. Fabric App (Rayfin 2.1, React + Vite)
reading and writing the Fabric SQL table `dbo.ComponentsPOC` (database `DB`,
workspace `salut`) through the native `fabric-sqldatabase` connector.
Synthetic data. No logo is used; colors are an approximation of the GE Vernova
"evergreen" palette (no official hex codes are published).

## Pages

- **Dashboard**: KPIs, risk / category / country breakdowns, lead-time distribution, shortages, ten highest-risk components.
- **Components**: searchable, sortable, filterable, paginated grid; CSV export; refresh; view / edit / delete; add.
- **Suppliers**: manufacturers and distributors derived from the table; select one to see its components.
- **Supply Risks**: High/Critical risk, Delayed, End of Life or StockQty < DemandQty, with a documented priority score.
- **Analytics**: lead time by manufacturer and category, risk distribution, inventory value, shortages, countries.
- **Settings**: data source, signed-in user, theme, heuristic rules.

Every write runs against SQL and the table is re-read afterwards. If SQL cannot be
read, the app shows the error and no substitute data.

## Code

- `rayfin/connectors/components/ComponentsPOC.ts`: entity for `dbo.ComponentsPOC` (check it against `metadata.json`).
- `packages/frontend/src/services/components.service.ts`: list / create / update / delete.
  Create lets SQL assign `ComponentID`; if SQL rejects it, it retries once with `MAX(ComponentID) + 1`.
- `packages/frontend/src/gv/`: pages, panels, charts, business rules (`domain.ts`).
- `sql/01_components.sql`: earlier seed for `dbo.Components` (not used by this app).
