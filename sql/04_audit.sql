-- Traçabilité : journal des modifications + colonnes "qui / quand".
-- Prérequis : 02_sites.sql exécuté.
-- Script idempotent. N'ajoute que des colonnes et une table : aucune donnée n'est modifiée.
-- Les déclencheurs (triggers) qui remplissent AuditLog sont VOLONTAIREMENT dans
-- 04b_audit_triggers.sql, à n'appliquer qu'après avoir testé l'app (voir l'avertissement).

IF OBJECT_ID(N'dbo.AuditLog', N'U') IS NULL
CREATE TABLE dbo.AuditLog (
    AuditID    BIGINT IDENTITY(1,1) PRIMARY KEY,
    ChangedAt  DATETIME2     NOT NULL CONSTRAINT DF_AuditLog_At DEFAULT SYSUTCDATETIME(),
    TableName  NVARCHAR(128) NOT NULL,
    KeyValue   NVARCHAR(100) NOT NULL,
    Action     NVARCHAR(10)  NOT NULL CONSTRAINT CK_AuditLog_Action CHECK (Action IN ('INSERT','UPDATE','DELETE')),
    ChangedBy  NVARCHAR(200) NULL,
    OldValues  NVARCHAR(MAX) NULL,    -- JSON
    NewValues  NVARCHAR(MAX) NULL     -- JSON
);
GO

-- Qui / quand sur les tables multi-sites (rempli par l'app à chaque écriture).
IF COL_LENGTH('dbo.Sites', 'UpdatedBy') IS NULL
    ALTER TABLE dbo.Sites ADD UpdatedBy NVARCHAR(200) NULL,
        UpdatedAt DATETIME2 NOT NULL CONSTRAINT DF_Sites_UpdatedAt DEFAULT SYSUTCDATETIME();
GO
IF COL_LENGTH('dbo.SiteInventory', 'UpdatedBy') IS NULL
    ALTER TABLE dbo.SiteInventory ADD UpdatedBy NVARCHAR(200) NULL,
        UpdatedAt DATETIME2 NOT NULL CONSTRAINT DF_SiteInventory_UpdatedAt DEFAULT SYSUTCDATETIME();
GO

SELECT COUNT(*) AS LignesAudit FROM dbo.AuditLog;   -- attendu : 0 à ce stade
