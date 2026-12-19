-- Utilisateurs et droits de l'application (même base "DB").
-- Prérequis : 02_sites.sql exécuté (dbo.Sites doit exister).
-- Script idempotent : il ne supprime rien, on peut le relancer.

IF OBJECT_ID(N'dbo.AppUsers', N'U') IS NULL
CREATE TABLE dbo.AppUsers (
    Email        NVARCHAR(200) NOT NULL PRIMARY KEY,      -- e-mail Entra, TOUJOURS en minuscules
    DisplayName  NVARCHAR(100) NULL,
    Role         NVARCHAR(20)  NOT NULL
                 CONSTRAINT CK_AppUsers_Role CHECK (Role IN ('Reader','Editor','Admin')),
    IsActive     BIT           NOT NULL CONSTRAINT DF_AppUsers_Active  DEFAULT 1,
    CreatedAt    DATETIME2     NOT NULL CONSTRAINT DF_AppUsers_Created DEFAULT SYSUTCDATETIME(),
    -- comparaison binaire : sinon une base insensible à la casse accepterait les majuscules
    CONSTRAINT CK_AppUsers_EmailLower CHECK (Email COLLATE Latin1_General_BIN2 = LOWER(Email))
);
GO

-- Quels sites un Editor / Reader peut voir ou modifier (un Admin voit tout).
IF OBJECT_ID(N'dbo.UserSites', N'U') IS NULL
CREATE TABLE dbo.UserSites (
    Email   NVARCHAR(200) NOT NULL,
    SiteID  INT           NOT NULL,
    CONSTRAINT PK_UserSites PRIMARY KEY (Email, SiteID),
    CONSTRAINT FK_UserSites_Users FOREIGN KEY (Email)  REFERENCES dbo.AppUsers (Email),
    CONSTRAINT FK_UserSites_Sites FOREIGN KEY (SiteID) REFERENCES dbo.Sites (SiteID)
);
GO

-- Premier administrateur.
IF NOT EXISTS (SELECT 1 FROM dbo.AppUsers WHERE Email = N'arthur.gaible@univ-lyon3.fr')
    INSERT INTO dbo.AppUsers (Email, DisplayName, Role)
    VALUES (N'arthur.gaible@univ-lyon3.fr', N'Arthur Gaible', N'Admin');
GO

-- Exemples (à décommenter et adapter) :
-- INSERT INTO dbo.AppUsers (Email, DisplayName, Role) VALUES (N'collegue@univ-lyon3.fr', N'Collègue', N'Editor');
-- INSERT INTO dbo.UserSites (Email, SiteID) SELECT N'collegue@univ-lyon3.fr', SiteID FROM dbo.Sites WHERE SiteCode = N'MAIN';

-- Vérification (lecture seule)
SELECT Email, Role, IsActive FROM dbo.AppUsers;
