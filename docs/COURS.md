# Cours accéléré — Fabric SQL + Rayfin + React (projet « Component Intelligence »)

Ce cours est écrit à partir de **votre projet réel** : chaque notion est reliée à un fichier ou à une commande que vous avez déjà utilisés. Les affirmations sont marquées :

- ✅ **vérifié** : lu dans la documentation Rayfin installée dans `node_modules`, ou constaté pendant ce projet ;
- ⚠️ **à tester** : plausible d'après la doc, mais non essayé ici.

Durée conseillée : 2 semaines à 1 h par jour (plan en fin de document).

---

## 0. La carte en une page

```
Navigateur (React)                 Rayfin (service géré dans Fabric)             Fabric SQL "DB"
┌───────────────────┐   HTTPS     ┌───────────────────────────────┐   T-SQL    ┌────────────────┐
│ App React/Vite    │ ──────────► │ Auth (Entra/SSO)              │ ─────────► │ dbo.Components│
│ services/*.ts     │  GraphQL    │ Connecteur "components"       │            │ dbo.Sites      │
│ (pas de secret)   │ ◄────────── │ entités + @role + policies    │ ◄───────── │ dbo.SiteInv... │
└───────────────────┘             └───────────────────────────────┘            └────────────────┘
        ▲                                         ▲
        │ npx rayfin up                           │ metadata.json (schéma découvert)
        └──── votre PC (CLI Rayfin) ──────────────┘
```

Trois idées à retenir :

1. **La base est la seule source de vérité.** L'app ne stocke rien (pas de `localStorage`, pas de JSON).
2. **Le navigateur n'a aucun identifiant de base.** Il parle à Rayfin ; Rayfin parle à SQL.
3. **`metadata.json` décrit la base ; les entités `.ts` décrivent ce que l'app a le droit d'en voir.**

---

## 1. Microsoft Fabric : le vocabulaire

| Terme | Sens | Chez vous |
|---|---|---|
| **Tenant** | l'organisation Microsoft (Entra ID) | Lyon 3, id `0032af32-…` |
| **Capacité** | la puissance de calcul facturée | une capacité est affectée au workspace |
| **Workspace** | un dossier de travail avec ses droits | `salut` (id `af93c237-…`) |
| **Item** | un objet dans un workspace | la base `DB` (`a1e2a322-…`) et l'app `app` (`7aa4afec-…`) |
| **Fabric SQL database** | une base SQL Server managée | `DB` |

✅ L'item `app` est de type **AppBackend** (un « Rayfin item »). Il héberge l'authentification, le connecteur et le site statique.

**Réflexe n°1 :** quand quelque chose « ne marche pas », demandez-vous *dans quel workspace et quel item* on agit. Notre première simulation de déploiement n'avait **aucune cible** et aurait créé un nouveau workspace. Il a fallu passer `--workspace-id`. ✅

---

## 2. SQL : le minimum qui rapporte le plus

Fabric SQL parle **T-SQL** (comme SQL Server). Voir [sql/01_components.sql](../sql/01_components.sql) et [sql/02_sites.sql](../sql/02_sites.sql).

### 2.1 Tables, clés, contraintes

```sql
CREATE TABLE dbo.Sites (
  SiteID    INT IDENTITY(1,1) PRIMARY KEY,   -- numéro automatique
  SiteCode  NVARCHAR(30) NOT NULL,           -- obligatoire
  Latitude  DECIMAL(9,6) NULL CHECK (Latitude BETWEEN -90 AND 90),
  CONSTRAINT UQ_Sites_SiteCode UNIQUE (SiteCode)   -- pas de doublon
);
```

- **PRIMARY KEY** : identifie une ligne. **IDENTITY** : SQL la numérote seul (c'est le cas de `ComponentID`, constaté dans `metadata.json` ✅).
- **FOREIGN KEY** : « cette colonne doit exister dans l'autre table ». C'est ce qui relie les tables.
- **CHECK / UNIQUE / NOT NULL** : des règles imposées **par la base**, donc valables pour tous les clients.

### 2.2 Relier : un à plusieurs, plusieurs à plusieurs

- Un site contient plusieurs lignes de stock ⇒ **un-à-plusieurs**.
- Un composant est utilisé sur plusieurs sites **et** un site utilise plusieurs composants ⇒ **plusieurs-à-plusieurs**. On le modélise avec une **table de liaison** : `dbo.SiteInventory (SiteID, ComponentID, StockQty, ReorderPoint)`, clé `(SiteID, ComponentID)`.

### 2.3 Lire : SELECT, JOIN, GROUP BY

```sql
-- Quels composants sont sur plusieurs sites ?
SELECT c.PartNumber, COUNT(i.SiteID) AS Sites, SUM(i.StockQty) AS Stock
FROM dbo.Components c
JOIN dbo.SiteInventory i ON i.ComponentID = c.ComponentID
GROUP BY c.PartNumber
HAVING COUNT(i.SiteID) > 1;
```

- `JOIN` ne garde que les correspondances ; `LEFT JOIN` garde aussi les composants sans site.
- `GROUP BY` regroupe ; `HAVING` filtre les groupes ; `WHERE` filtre les lignes avant.
- Une **vue** (`dbo.vw_ComponentSites`) enregistre une requête sous un nom, comme une table en lecture.

### 2.4 Écrire sans se brûler

- `INSERT`, `UPDATE`, `DELETE` : toujours un `WHERE` sur `UPDATE`/`DELETE`.
- Avant de modifier : lancez le `SELECT` avec le même `WHERE`.
- Un script **idempotent** (`IF OBJECT_ID(...) IS NULL`, `CREATE OR ALTER`) se relance sans risque.
- ⚠️ `sql/01_components.sql` contient `DROP TABLE` : il **supprime** la table. Ne le relancez pas sur des données réelles.

**Exercice 1.** Dans l'éditeur SQL de Fabric : (a) comptez les composants par `RiskLevel` ; (b) listez ceux dont `StockQty < ReorderPoint` ; (c) calculez la valeur du stock (`PriceUSD * StockQty`) par catégorie. Comparez avec l'accueil de l'app.

---

## 3. Rayfin : ce que c'est et comment le projet est rangé

Rayfin est un **backend géré** pour applications Fabric : authentification, connecteurs de données, hébergement statique, fonctions. Le CLI `rayfin` pilote tout. ✅

```
repo/
├─ rayfin/
│  ├─ rayfin.yml                 ← configuration (services, connecteurs)
│  └─ connectors/components/
│     ├─ metadata.json           ← schéma DÉCOUVERT dans la base (généré, ne pas éditer)
│     ├─ Components.ts           ← entité : ce que l'app voit de dbo.Components
│     └─ schema.ts               ← assemble les entités + opérations autorisées
├─ packages/frontend/            ← l'app React
│  └─ src/
│     ├─ services/components.service.ts   ← seul endroit qui parle à la base
│     ├─ gv/useComponents.ts              ← état React + CRUD
│     ├─ gv/domain.ts                     ← règles métier (risque, priorité…)
│     └─ gv/*.tsx, ComponentsApp.tsx      ← interface
└─ sql/                          ← scripts de base (à exécuter dans Fabric)
```

### 3.1 `rayfin.yml`

✅ Les blocs importants chez vous : `services.auth` (SSO Fabric activé, mot de passe désactivé), `services.staticHosting` (le site est servi depuis `packages/frontend/dist`), `connectors` (le branchement sur `DB`, avec `auth.type: application` et les 4 opérations).

### 3.2 Les commandes à connaître

| Commande | Rôle |
|---|---|
| `npx rayfin login` / `login status` | se connecter (page Microsoft) / vérifier |
| `npx rayfin connector search` | chercher des sources Fabric disponibles |
| `npx rayfin connector add --type fabric-sqldatabase …` | brancher une base et **générer `metadata.json`** |
| `npx rayfin connector inspect` | lire les entités en lecture seule |
| `npx rayfin connector list` | lister les connecteurs |
| `npx rayfin up --dry-run …` | **simuler** : montre la cible, ne change rien |
| `npx rayfin up --workspace-id … --item-name app` | déployer |
| `npx rayfin up status` / `up list` | état et historique des déploiements |

**Règle d'or :** toujours `--dry-run` avant `up`, et lire la ligne « Workspace: … ». ✅

---

## 4. Le connecteur et les entités (le cœur technique)

### 4.1 `metadata.json` est la vérité

Après `connector add`, Rayfin interroge la base et écrit `metadata.json` : tables, colonnes, types, clés, clés étrangères. **Les entités doivent s'y conformer**, jamais l'inverse. ✅

C'est exactement ce qui nous a sauvés : l'app était écrite pour `dbo.ComponentsPOC`, mais `metadata.json` montrait que la base contenait `dbo.Components` avec d'autres noms de colonnes. On a donc corrigé l'entité, pas la base.

### 4.2 Anatomie d'une entité

```ts
@role('authenticated', ['read', 'create', 'update', 'delete'])
@entity()
export class Components extends Source({
  schema: 'dbo', table: 'Components', primaryKey: ['componentId'],
}) {
  @int({ column: 'ComponentID' }) componentId!: AutoGenerated<number>;
  @text({ optional: true, column: 'ComponentName' }) description?: string;
  @decimal({ optional: true, column: 'PriceUSD', precision: 12, scale: 4 }) unitPrice?: number;
}
```

- `Source({ schema, table, primaryKey })` : quelle table SQL. Clé composite possible (`['siteId','componentId']`).
- `@int/@text/@decimal({ column: '…' })` : le **nom TypeScript** (à gauche) peut différer du **nom SQL** (`column`). C'est ainsi que l'app garde `description` alors que la colonne s'appelle `ComponentName`.
- `AutoGenerated<number>` : le champ peut être omis à la création (IDENTITY).
- `optional: true` : colonne facultative côté app. Attention : ici la base impose `NOT NULL`, l'app doit donc toujours envoyer une valeur à la création.

### 4.3 Relations

✅ La doc génère `@one(() => Autre, { sourceFields, targetFields })` (côté « plusieurs ») et `@many(...)` (côté « un »), **uniquement à partir des clés étrangères** de `metadata.json`. Pour `SiteInventory`, ce sont ces relations qui permettront de lire « ce site et ses composants » en une requête.

### 4.4 Interroger

```ts
const rows = await client.connectors.components.Components
  .select(['componentId', 'partNumber'])   // OBLIGATOIRE
  .orderBy({ componentId: 'asc' })
  .first(10000)
  .execute();
```

✅ Piège documenté : `.where()`, `.orderBy()`, `.first()` **n'héritent pas** de la sélection. Toujours un `.select([...])`, sinon l'erreur `SELECTION_REQUIRED`.

### 4.5 `schema.ts` et le YAML doivent concorder

Les opérations de `schema.ts` (`read, create, update, delete`) doivent être **identiques** à celles de `rayfin.yml`, et chaque `@role` doit en être un sous-ensemble. Pour restreindre : **réduisez d'abord le YAML**, puis les décorateurs. ✅

**Exercice 2.** Lisez [Components.ts](../rayfin/connectors/components/Components.ts) et `metadata.json` côte à côte. Pour chaque propriété, retrouvez la colonne, le type et le `NOT NULL`.

---

## 5. Le frontend : comment l'app est construite

Stack : **React + TypeScript + Vite + Tailwind CSS v4 + Vitest**.

### 5.1 Trois couches, une règle

1. **Service** ([components.service.ts](../packages/frontend/src/services/components.service.ts)) : seul endroit qui appelle la base. Convertit les lignes brutes (`fromRaw`) et prépare les écritures (`toWrite`).
2. **Hook** (`useComponents`) : état React (chargement, erreur, données) et actions (créer, modifier, supprimer). Pas d'écriture optimiste : on n'affiche un succès que quand SQL a répondu.
3. **Composants** : n'importent jamais le client de base ; ils utilisent le hook.

**Règle du projet :** si SQL échoue, on affiche l'erreur. **Jamais de données de remplacement.**

### 5.2 Les règles métier vivent à part

[domain.ts](../packages/frontend/src/gv/domain.ts) contient le score de priorité, les raisons de risque, les formats. Elles sont testées sans interface ([domain.spec.ts](../packages/frontend/src/gv/domain.spec.ts)). Modifier une règle = modifier un seul fichier.

### 5.3 Style

Les couleurs, rayons et polices sont des **jetons** dans `global.css` (`--color-primary`, …). Changer le thème = changer ces valeurs, pas chaque composant. C'est ce qui a permis de passer du vert au bleu acier en quelques minutes.

### 5.4 Tests

`npm test` (82 tests). Un test qui échoue après un changement d'interface peut venir d'un test trop lié à la structure : on l'adapte (c'est arrivé pour les tuiles), mais on ne l'affaiblit jamais pour le faire passer.

Vérifications avant tout déploiement : `npm run typecheck`, `npm run build`, `npm run lint`, `npm test`.

**Exercice 3.** Ajoutez une colonne affichée « Valeur du stock » dans le tableau des composants : où modifiez-vous le calcul (domain), où l'affichage (ComponentsPage), quel test ajoutez-vous ?

---

## 6. Authentification et multi-utilisateur

### 6.1 Qui est connecté ?

✅ Connexion **SSO Fabric** : l'utilisateur s'authentifie avec son compte Microsoft (Entra). L'app reçoit une session, avec l'e-mail.

### 6.2 Deux identités pour parler à SQL

✅ Dans `rayfin.yml`, `connectors[].auth.type` :

- **`application`** (par défaut pour `fabric-sqldatabase`) : les appels à SQL partent avec l'identité du **propriétaire de l'app**. SQL ne voit pas l'utilisateur final.
- **`delegated`** : les appels partent avec l'identité de **l'utilisateur connecté**. Les droits se gèrent alors aussi dans Fabric/SQL.

### 6.3 Les droits dans l'app : `@role` et les policies

✅ **Correction d'une affirmation précédente :** la doc du connecteur décrit bien des **policies par ligne** pour les entités de connecteur :

```ts
@role('authenticated', ['read', 'update'], {
  policy: (claims, item) => claims.sub.eq(item.owner_id),
})
```

- `claims.sub | email | role` : l'utilisateur connecté.
- `item.<colonne>` : la ligne concernée.
- `.eq() .and() .or()` : un petit langage typé (jamais de SQL brut).
- Vous pouvez empiler plusieurs `@role(...)` pour donner des actions différentes à des rôles différents.

⚠️ À tester chez vous : quels rôles existent au-delà de `authenticated`, et comment un utilisateur reçoit un rôle. La doc propose les **claims dynamiques** (`udf.authClaims`) pour ajouter au jeton des attributs lus dans une table (ex. `Memberships`), mais cela demande d'activer les fonctions utilisateur.

### 6.4 Modèle recommandé pour « chacun ses sites »

```sql
CREATE TABLE dbo.AppUsers (
  Email   NVARCHAR(200) PRIMARY KEY,
  Role    NVARCHAR(20) NOT NULL CHECK (Role IN ('Reader','Editor','Admin'))
);
CREATE TABLE dbo.UserSites (
  Email   NVARCHAR(200) NOT NULL REFERENCES dbo.AppUsers(Email),
  SiteID  INT NOT NULL REFERENCES dbo.Sites(SiteID),
  PRIMARY KEY (Email, SiteID)
);
```

Trois niveaux de protection, du plus simple au plus fort :

1. **UI seulement** : cacher les boutons selon le rôle. Pratique, mais **contournable** : ce n'est pas de la sécurité.
2. **`@role` + policy sur les entités** : la règle est appliquée côté service Rayfin.
3. **Accès `delegated` + sécurité SQL** : la base elle-même refuse.

### 6.5 Écritures simultanées

Sans précaution, **la dernière écriture écrase l'autre**. Ajoutez `UpdatedAt`, `UpdatedBy` et une version (`ROWVERSION`) ; refusez l'enregistrement si la ligne a changé depuis la lecture. Ajoutez un **journal d'audit** (qui a fait quoi, quand).

---

## 7. Passer en multi-sites avec cartes

1. **Données** : exécuter [sql/02_sites.sql](../sql/02_sites.sql) (`Sites`, `SiteInventory`, `vw_ComponentSites`). Latitude et longitude sont facultatives.
2. **Schéma** : relancer la découverte pour mettre à jour `metadata.json` (la commande exacte est à confirmer : le CLI propose `connector add/inspect/remove`).
3. **Entités** : `Sites.ts`, `SiteInventory.ts` (clé composite, relations `@one`/`@many`).
4. **Service + hook** : sur le modèle de `components.service.ts`.
5. **Carte** : MapLibre ou Leaflet ; un marqueur par site ayant des coordonnées ; couleur = pire risque des composants du site ; clic → panneau du site.
6. **Fond de carte** : ⚠️ des tuiles externes (OpenStreetMap) peuvent être bloquées par la politique de sécurité de l'hébergement. Sinon : carte SVG embarquée.
7. **Changer les chiffres** : stock et seuil passent de `Components` à `SiteInventory` (somme sur les sites).

**Exercice 4.** Après exécution du script : ajoutez 2 sites avec coordonnées, rattachez-y 5 composants, puis écrivez la requête « composants présents sur les 2 sites » avec un `JOIN` et un `HAVING COUNT(*) = 2`.

---

## 8. Déployer proprement

Ordre à suivre :

1. `npm run typecheck && npm run build && npm run lint && npm test`
2. `npx rayfin up --dry-run --workspace-id <id> --item-name app` → lire « Workspace: "salut" ».
3. `npx rayfin up --workspace-id <id> --item-name app`
4. `npx rayfin up status` puis ouvrir l'URL, se connecter, **tester pour de vrai** (créer / modifier / supprimer une ligne, puis `SELECT` dans Fabric).

✅ `up` est **repeatable** : relancé avec le même item, il met à jour le même `app` (id inchangé constaté).

Ne dites jamais « ça marche » sans avoir regardé la base.

---

## 9. Pièges rencontrés sur ce projet (à relire avant chaque nouveau projet)

| Symptôme | Cause | Remède |
|---|---|---|
| L'app attend `ComponentsPOC` | table réelle = `dbo.Components`, autres colonnes | lire `metadata.json` d'abord, adapter l'entité |
| `up --dry-run` annonce « create a new workspace » | aucune cible enregistrée | `--workspace-id …` |
| `Failed to load native binding` (swc) | binaire `@swc/core` 1.16.31 refusé par Windows | installer `@swc/core@1.15.8` sans l'enregistrer ; supprimer le dossier `@swc` imbriqué de `plugin-react-swc` |
| `Filename too long` au `git clone` | chemins Windows > 260 caractères | `git config core.longpaths true` |
| `Unexpected character '@'` au `up`, ou `Expression expected` sur `@entity()` | les classes d'entités à décorateurs arrivent dans le bundle du navigateur et `@vitejs/plugin-react-swc` ne les compile pas | activer le support des décorateurs SWC dans `vite.config.ts` (doc du connecteur, section « Let the bundler compile entity decorators »). ✅ Déjà en place dans ce projet : c'est pour cela que le build passe. |
| `SELECTION_REQUIRED` | requête sans `.select([...])` | toujours sélectionner |
| Test cassé après refonte visuelle | test lié à l'ordre du DOM | tester le contenu de la tuile entière |

---

## 10. Plan d'apprentissage (2 semaines)

**Semaine 1 — comprendre**
- J1 : §1 et §2 + exercice 1 (SQL dans Fabric).
- J2 : §2.2–2.3, `JOIN`/`GROUP BY` sur vos données.
- J3 : §3, lire `rayfin.yml`, `connector list`, `connector inspect`.
- J4 : §4, entité vs `metadata.json` + exercice 2.
- J5 : §5, suivre une création de composant de l'écran jusqu'à SQL (composant → hook → service → entité).

**Semaine 2 — construire**
- J6 : exécuter `02_sites.sql`, exercice 4.
- J7 : entités `Sites` et `SiteInventory`.
- J8 : service + hook, tests.
- J9 : la page Carte.
- J10 : §6, `AppUsers`, un `@role` avec policy, test avec deux comptes.

**Pour aller plus loin (dans le projet)** : la documentation locale est dans `node_modules/@microsoft/rayfin-guide/assets/docs/` (auth, connecteurs, déploiement) et `node_modules/@microsoft/rayfin-connector-fabric-graphql/assets/docs/` (entités, requêtes, dépannage).

---

## Glossaire express

- **Entra ID** : l'annuaire Microsoft qui authentifie les utilisateurs.
- **Claim** : une information contenue dans le jeton de connexion (e-mail, rôle…).
- **Connecteur** : la liaison Rayfin ↔ une source de données.
- **Entité** : la description TypeScript d'une table exposée à l'app.
- **IDENTITY** : numérotation automatique SQL.
- **Idempotent** : relançable sans effet supplémentaire.
- **Dry-run** : simulation qui ne change rien.
- **RLS (row-level security)** : chaque utilisateur ne voit que certaines lignes.
- **Vue SQL** : une requête enregistrée sous un nom.
