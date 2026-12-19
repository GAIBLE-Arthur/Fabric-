-- Multi-site : sites + stock par site, dans la MEME base "DB" que dbo.Components.
-- Script idempotent : il ne supprime rien, on peut le relancer sans risque.
-- dbo.Components n'est pas modifiée (StockQty / ReorderPoint y restent, l'app déployée
-- continue donc de fonctionner). Le stock par site vit dans dbo.SiteInventory.

------------------------------------------------------------------------
-- 1. Sites (usines, entrepôts, postes…)
------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.Sites', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Sites (
        SiteID     INT IDENTITY(1,1) PRIMARY KEY,
        SiteCode   NVARCHAR(30)  NOT NULL,
        Name       NVARCHAR(100) NOT NULL,
        SiteType   NVARCHAR(30)  NOT NULL
                   CONSTRAINT CK_Sites_SiteType CHECK (SiteType IN ('Factory','Warehouse','Substation','Office','Other')),
        Country    NVARCHAR(50)  NOT NULL,
        City       NVARCHAR(100) NULL,
        -- Coordonnées pour la carte. NULL tant qu'elles ne sont pas saisies :
        -- un site sans coordonnées n'apparaît simplement pas sur la carte.
        Latitude   DECIMAL(9,6)  NULL CONSTRAINT CK_Sites_Lat CHECK (Latitude  BETWEEN -90  AND 90),
        Longitude  DECIMAL(9,6)  NULL CONSTRAINT CK_Sites_Lon CHECK (Longitude BETWEEN -180 AND 180),
        IsActive   BIT           NOT NULL CONSTRAINT DF_Sites_IsActive DEFAULT 1,
        CONSTRAINT UQ_Sites_SiteCode UNIQUE (SiteCode)
    );
END;
GO

------------------------------------------------------------------------
-- 2. Stock par site : relie un composant à chaque site où il est utilisé
------------------------------------------------------------------------
IF OBJECT_ID(N'dbo.SiteInventory', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.SiteInventory (
        SiteID        INT NOT NULL,
        ComponentID   INT NOT NULL,
        StockQty      INT NOT NULL CONSTRAINT DF_SiteInv_Stock   DEFAULT 0 CHECK (StockQty    >= 0),
        ReorderPoint  INT NOT NULL CONSTRAINT DF_SiteInv_Reorder DEFAULT 0 CHECK (ReorderPoint >= 0),
        CONSTRAINT PK_SiteInventory PRIMARY KEY (SiteID, ComponentID),
        CONSTRAINT FK_SiteInventory_Sites      FOREIGN KEY (SiteID)      REFERENCES dbo.Sites (SiteID),
        CONSTRAINT FK_SiteInventory_Components FOREIGN KEY (ComponentID) REFERENCES dbo.Components (ComponentID)
    );
END;
GO

------------------------------------------------------------------------
-- 3. Un premier site pour ne rien perdre : le stock actuel y est reporté.
--    Les coordonnées restent NULL : renseignez-les, ou renommez ce site.
------------------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM dbo.Sites WHERE SiteCode = N'MAIN')
    INSERT INTO dbo.Sites (SiteCode, Name, SiteType, Country)
    VALUES (N'MAIN', N'Site principal', N'Other', N'À renseigner');
GO

INSERT INTO dbo.SiteInventory (SiteID, ComponentID, StockQty, ReorderPoint)
SELECT s.SiteID, c.ComponentID, c.StockQty, c.ReorderPoint
FROM dbo.Components AS c
CROSS JOIN (SELECT SiteID FROM dbo.Sites WHERE SiteCode = N'MAIN') AS s
WHERE NOT EXISTS (
    SELECT 1 FROM dbo.SiteInventory AS i
    WHERE i.SiteID = s.SiteID AND i.ComponentID = c.ComponentID
);
GO

------------------------------------------------------------------------
-- 4. Vue : où chaque composant est-il utilisé ? (composants partagés entre sites)
------------------------------------------------------------------------
CREATE OR ALTER VIEW dbo.vw_ComponentSites AS
SELECT
    c.ComponentID,
    c.PartNumber,
    c.RiskLevel,
    COUNT(i.SiteID)                          AS SiteCount,
    SUM(i.StockQty)                          AS TotalStock,
    SUM(i.ReorderPoint)                      AS TotalReorderPoint,
    SUM(CASE WHEN i.StockQty < i.ReorderPoint THEN 1 ELSE 0 END) AS SitesBelowReorder
FROM dbo.Components AS c
LEFT JOIN dbo.SiteInventory AS i ON i.ComponentID = c.ComponentID
GROUP BY c.ComponentID, c.PartNumber, c.RiskLevel;
GO

------------------------------------------------------------------------
-- Vérifications (lecture seule)
------------------------------------------------------------------------
SELECT COUNT(*) AS Sites           FROM dbo.Sites;
SELECT COUNT(*) AS LignesInventaire FROM dbo.SiteInventory;   -- attendu : 40 après la migration
SELECT TOP (10) * FROM dbo.vw_ComponentSites ORDER BY SiteCount DESC, PartNumber;
