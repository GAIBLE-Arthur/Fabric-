-- Événements de l'application : connexions, erreurs, exports, accès refusés.
-- Alimenté par l'app (une ligne par événement). Ne jamais y mettre de mot de passe,
-- de jeton ou de donnée personnelle inutile.
-- Script idempotent.

IF OBJECT_ID(N'dbo.AppEventLog', N'U') IS NULL
CREATE TABLE dbo.AppEventLog (
    EventID    BIGINT IDENTITY(1,1) PRIMARY KEY,
    EventAt    DATETIME2      NOT NULL CONSTRAINT DF_AppEventLog_At DEFAULT SYSUTCDATETIME(),
    Email      NVARCHAR(200)  NULL,
    EventType  NVARCHAR(30)   NOT NULL
               CONSTRAINT CK_AppEventLog_Type CHECK (EventType IN ('Login','Error','Export','Denied')),
    Detail     NVARCHAR(1000) NULL
);
GO

SELECT COUNT(*) AS Evenements FROM dbo.AppEventLog;   -- attendu : 0 à ce stade
