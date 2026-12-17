# Composants — POC Fabric App

Application de gestion de composants hébergée dans Microsoft Fabric (Fabric Apps),
branchée sur la SQL database « DB » du workspace « salut ».

Deux vues : **Accueil** (rappels, points de commande, stock par distributeur,
graphiques) et **Articles** (liste éditable). Chaque action est écrite directement
dans la table `dbo.Components` :

- Commander : passe le statut à « Commandé » ;
- Réceptionner : ajoute la quantité proposée au stock et repasse « Disponible » ;
- boutons − / + : met à jour le stock ;
- pastille de statut : met à jour le statut ;
- Nouvelle référence / Supprimer : insère ou supprime une ligne.

## Mise en place

1. Lancer `sql/01_components.sql` dans la SQL database (crée la table et 40 références).
2. Dans un Codespace sur ce repo :

```sh
npx npm@11 install
npx rayfin connector add --type fabric-sqldatabase --workspace-id <ID_WORKSPACE> --item-id <ID_DB> --name components --operations read,create,update,delete
git checkout -- packages/frontend/src/lib/connectors.ts rayfin/connectors/components/schema.ts rayfin/connectors/components/Components.ts
npx rayfin up
```

Les deux ID se lisent dans l'URL de la base dans Fabric :
`.../groups/<ID_WORKSPACE>/sqldatabases/<ID_DB>`.

## Structure

- `rayfin/connectors/components/` : description de la table pour le connecteur.
- `packages/frontend/src/services/components.service.ts` : lecture et écriture en base.
- `packages/frontend/src/ComponentsApp.tsx` et `src/erp/` : l'interface.
