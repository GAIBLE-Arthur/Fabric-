-- Déclencheurs d'audit sur dbo.Sites et dbo.SiteInventory. OPTIONNEL.
--
-- !! AVERTISSEMENT !!  Non testé sur Fabric SQL database. En SQL Server, une table qui a un
-- trigger ne peut pas être la cible d'un "OUTPUT" sans "INTO". Si le connecteur Rayfin
-- renvoie la ligne créée/modifiée avec OUTPUT, créer ou modifier un site depuis l'app peut
-- échouer après l'ajout du trigger. Procédure :
--   1. appliquez ce script ;
--   2. dans l'app, créez, modifiez puis supprimez un site de test ;
--   3. si une de ces actions échoue, exécutez la section ANNULATION en bas : tout redevient comme avant.
--
-- dbo.Components n'a volontairement PAS de trigger : la table est utilisée par l'app en production.
-- Prérequis : 04_audit.sql exécuté.

CREATE OR ALTER TRIGGER dbo.trg_Sites_Audit ON dbo.Sites
AFTER INSERT, UPDATE, DELETE AS
BEGIN
    SET NOCOUNT ON;
    INSERT dbo.AuditLog (TableName, KeyValue, Action, ChangedBy, OldValues, NewValues)
    SELECT N'Sites',
           CAST(COALESCE(i.SiteID, d.SiteID) AS NVARCHAR(100)),
           CASE WHEN d.SiteID IS NULL THEN 'INSERT' WHEN i.SiteID IS NULL THEN 'DELETE' ELSE 'UPDATE' END,
           COALESCE(i.UpdatedBy, SUSER_SNAME()),
           (SELECT d.* FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
           (SELECT i.* FOR JSON PATH, WITHOUT_ARRAY_WRAPPER)
    FROM inserted AS i
    FULL OUTER JOIN deleted AS d ON d.SiteID = i.SiteID;
END;
GO

CREATE OR ALTER TRIGGER dbo.trg_SiteInventory_Audit ON dbo.SiteInventory
AFTER INSERT, UPDATE, DELETE AS
BEGIN
    SET NOCOUNT ON;
    INSERT dbo.AuditLog (TableName, KeyValue, Action, ChangedBy, OldValues, NewValues)
    SELECT N'SiteInventory',
           CAST(COALESCE(i.SiteID, d.SiteID) AS NVARCHAR(50)) + N'-' + CAST(COALESCE(i.ComponentID, d.ComponentID) AS NVARCHAR(50)),
           CASE WHEN d.SiteID IS NULL THEN 'INSERT' WHEN i.SiteID IS NULL THEN 'DELETE' ELSE 'UPDATE' END,
           COALESCE(i.UpdatedBy, SUSER_SNAME()),
           (SELECT d.* FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
           (SELECT i.* FOR JSON PATH, WITHOUT_ARRAY_WRAPPER)
    FROM inserted AS i
    FULL OUTER JOIN deleted AS d ON d.SiteID = i.SiteID AND d.ComponentID = i.ComponentID;
END;
GO

-- Test rapide (lecture) :
-- UPDATE dbo.Sites SET Name = Name WHERE SiteCode = N'MAIN';
-- SELECT TOP (5) * FROM dbo.AuditLog ORDER BY AuditID DESC;

-- ANNULATION (si l'app échoue après l'ajout des triggers) :
-- DROP TRIGGER IF EXISTS dbo.trg_Sites_Audit;
-- DROP TRIGGER IF EXISTS dbo.trg_SiteInventory_Audit;
