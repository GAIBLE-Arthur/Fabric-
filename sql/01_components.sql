-- Recrée dbo.Components avec un jeu de données réaliste (40 références).
-- ATTENTION : supprime la table existante et toutes ses lignes.
-- Prix unitaires indicatifs (USD, petite quantité), délais en jours.

DROP TABLE IF EXISTS dbo.Components;

CREATE TABLE dbo.Components (
    ComponentID    INT IDENTITY(1,1) PRIMARY KEY,
    PartNumber     NVARCHAR(50)  NOT NULL,
    ComponentName  NVARCHAR(100) NOT NULL,
    Category       NVARCHAR(50)  NOT NULL,
    Manufacturer   NVARCHAR(100) NOT NULL,
    Supplier       NVARCHAR(100) NOT NULL,
    Country        NVARCHAR(50)  NOT NULL,
    LeadTimeDays   INT           NOT NULL CHECK (LeadTimeDays >= 0),
    PriceUSD       DECIMAL(12,4) NOT NULL CHECK (PriceUSD >= 0),
    StockQty       INT           NOT NULL CHECK (StockQty >= 0),
    ReorderPoint   INT           NOT NULL CHECK (ReorderPoint >= 0),
    RiskLevel      NVARCHAR(20)  NOT NULL CHECK (RiskLevel IN ('Low','Medium','High','Critical')),
    Status         NVARCHAR(30)  NOT NULL CHECK (Status IN ('Available','On Order','Delayed','End of Life'))
);

INSERT INTO dbo.Components
    (PartNumber, ComponentName, Category, Manufacturer, Supplier, Country, LeadTimeDays, PriceUSD, StockQty, ReorderPoint, RiskLevel, Status)
VALUES
-- Microcontrôleurs et mémoire
(N'STM32F407VGT6',      N'MCU ARM Cortex-M4 168 MHz, LQFP-100',      N'Microcontrôleurs', N'STMicroelectronics', N'Mouser',        N'Suisse',      112, 12.4500,   180,   250, N'High',     N'On Order'),
(N'ESP32-WROOM-32E',    N'Module Wi-Fi/Bluetooth 4 Mo',              N'Microcontrôleurs', N'Espressif',          N'Digi-Key',      N'Chine',        28,  3.4500,  1200,   400, N'Medium',   N'Available'),
(N'ATMEGA328P-AU',      N'MCU AVR 8 bits 20 MHz, TQFP-32',           N'Microcontrôleurs', N'Microchip',          N'Farnell',       N'États-Unis',   42,  2.5800,   640,   300, N'Low',      N'Available'),
(N'NRF52840-QIAA-R',    N'SoC Bluetooth 5.3 / Thread, aQFN-73',      N'Microcontrôleurs', N'Nordic Semiconductor',N'Arrow',        N'Norvège',      84,  5.6200,    90,   200, N'High',     N'Delayed'),
(N'RP2040',             N'MCU double cœur Cortex-M0+, QFN-56',       N'Microcontrôleurs', N'Raspberry Pi',       N'RS Components', N'Royaume-Uni',  14,  0.8000,  3000,   800, N'Low',      N'Available'),
(N'W25Q128JVSIQ',       N'Mémoire flash SPI 128 Mbit, SOIC-8',       N'Mémoire',          N'Winbond',            N'Mouser',        N'Taïwan',       35,  1.6200,   950,   400, N'Low',      N'Available'),

-- Puissance
(N'TPS54331DR',         N'Convertisseur buck 3 A 28 V, SOIC-8',      N'Puissance',        N'Texas Instruments',  N'Digi-Key',      N'États-Unis',   56,  1.6400,   420,   300, N'Medium',   N'Available'),
(N'LM2596S-5.0/NOPB',   N'Régulateur à découpage 5 V 3 A, TO-263',   N'Puissance',        N'Texas Instruments',  N'Farnell',       N'États-Unis',   70,  3.2100,   110,   150, N'Medium',   N'On Order'),
(N'IPP65R065C7',        N'MOSFET CoolMOS 650 V 33 A, TO-220',        N'Puissance',        N'Infineon',           N'Arrow',         N'Allemagne',   126,  6.8500,    60,   120, N'High',     N'Delayed'),
(N'C3M0065090D',        N'MOSFET SiC 900 V 36 A, TO-247',            N'Puissance',        N'Wolfspeed',          N'Mouser',        N'États-Unis',  182, 11.5000,    24,   100, N'Critical', N'Delayed'),
(N'BSS138',             N'MOSFET canal N 50 V 0,22 A, SOT-23',       N'Puissance',        N'onsemi',             N'RS Components', N'États-Unis',   21,  0.1200,  8000,  2000, N'Low',      N'Available'),
(N'LTC3780EG#PBF',      N'Contrôleur buck-boost 4 interrupteurs',    N'Puissance',        N'Analog Devices',     N'Digi-Key',      N'États-Unis',  140,  9.8000,    35,    60, N'Critical', N'On Order'),
(N'LRS-150-24',         N'Alimentation à découpage 24 V 6,5 A',      N'Alimentations',    N'Mean Well',          N'RS Components', N'Taïwan',       21, 21.0000,    75,    40, N'Low',      N'Available'),
(N'HDR-30-24',          N'Alimentation rail DIN 24 V 1,5 A',         N'Alimentations',    N'Mean Well',          N'Farnell',       N'Taïwan',       28, 14.2000,    48,    30, N'Low',      N'Available'),

-- Passifs
(N'GRM188R71H104KA93D', N'Condensateur MLCC 100 nF 50 V X7R, 0603',  N'Passifs',          N'Murata',             N'Mouser',        N'Japon',        35,  0.0120, 45000, 15000, N'Low',      N'Available'),
(N'CL21A106KAYNNNE',    N'Condensateur MLCC 10 µF 25 V X5R, 0805',   N'Passifs',          N'Samsung Electro-Mechanics', N'Digi-Key', N'Corée du Sud', 49,  0.0400, 12000, 10000, N'Medium',   N'Available'),
(N'RC0603FR-0710KL',    N'Résistance 10 kΩ 1 % 0,1 W, 0603',         N'Passifs',          N'Yageo',              N'Mouser',        N'Taïwan',       21,  0.0050, 60000, 20000, N'Low',      N'Available'),
(N'ERJ-3EKF1001V',      N'Résistance 1 kΩ 1 % 0,1 W, 0603',          N'Passifs',          N'Panasonic',          N'Farnell',       N'Japon',        28,  0.0090, 18000, 20000, N'Low',      N'On Order'),
(N'EEU-FR1V102',        N'Condensateur électrolytique 1000 µF 35 V', N'Passifs',          N'Panasonic',          N'Arrow',         N'Japon',        98,  0.8500,   300,   500, N'High',     N'Delayed'),
(N'UVZ1H471MHD',        N'Condensateur électrolytique 470 µF 50 V',  N'Passifs',          N'Nichicon',           N'RS Components', N'Japon',        63,  0.3500,   900,   400, N'Medium',   N'Available'),
(N'T491A106K016AT',     N'Condensateur tantale 10 µF 16 V, 1206',    N'Passifs',          N'KEMET',              N'Mouser',        N'États-Unis',  119,  0.4500,   250,   600, N'Critical', N'On Order'),
(N'744771110',          N'Inductance de puissance 10 µH 4,2 A',      N'Passifs',          N'Würth Elektronik',   N'Farnell',       N'Allemagne',    14,  1.9000,   520,   200, N'Low',      N'Available'),
(N'SRR1260-100M',       N'Inductance blindée 10 µH 7,2 A',           N'Passifs',          N'Bourns',             N'Digi-Key',      N'États-Unis',   42,  1.2000,   340,   200, N'Low',      N'Available'),

-- Protection
(N'0451002.MRL',        N'Fusible CMS 2 A rapide, 1808',             N'Protection',       N'Littelfuse',         N'Mouser',        N'États-Unis',   35,  1.4000,   700,   300, N'Low',      N'Available'),
(N'SMBJ24A',            N'Diode TVS 24 V 600 W, SMB',                N'Protection',       N'Littelfuse',         N'RS Components', N'États-Unis',   28,  0.3000,  2200,   800, N'Low',      N'Available'),
(N'MF-MSMF050-2',       N'Fusible réarmable PTC 0,5 A, 1812',        N'Protection',       N'Bourns',             N'Arrow',         N'États-Unis',   49,  0.2500,   180,   500, N'Medium',   N'On Order'),

-- Connectique
(N'1757242',            N'Bornier enfichable 2 pôles 5,08 mm',       N'Connectique',      N'Phoenix Contact',    N'RS Components', N'Allemagne',    21,  2.1000,   850,   300, N'Low',      N'Available'),
(N'09330162601',        N'Insert Han 16E mâle, connecteur industriel',N'Connectique',     N'HARTING',            N'Farnell',       N'Allemagne',    77, 14.5000,    40,    50, N'Medium',   N'On Order'),
(N'43045-0612',         N'Embase Micro-Fit 3.0 6 contacts',          N'Connectique',      N'Molex',              N'Mouser',        N'États-Unis',   35,  0.9000,  1300,   500, N'Low',      N'Available'),
(N'USB4105-GF-A',       N'Connecteur USB-C 16 broches, CMS',         N'Connectique',      N'GCT',                N'Digi-Key',      N'Royaume-Uni',  56,  0.7500,   150,   400, N'High',     N'Delayed'),
(N'RJHSE-5380',         N'Embase RJ45 blindée',                      N'Connectique',      N'Amphenol',           N'Arrow',         N'États-Unis',   42,  3.1000,   260,   150, N'Low',      N'Available'),

-- Électromécanique
(N'G5LE-1 DC12',        N'Relais de puissance 12 V 10 A',            N'Électromécanique', N'Omron',              N'RS Components', N'Japon',        35,  1.3000,   400,   200, N'Low',      N'Available'),
(N'G3MB-202P DC12',     N'Relais statique 2 A 240 VAC',              N'Électromécanique', N'Omron',              N'Farnell',       N'Japon',        56,  4.5000,    90,    80, N'Medium',   N'Available'),
(N'LC1D09BD',           N'Contacteur TeSys D 9 A, bobine 24 VDC',    N'Électromécanique', N'Schneider Electric', N'RS Components', N'France',      105, 48.0000,    12,    30, N'Critical', N'Delayed'),

-- Capteurs
(N'BME280',             N'Capteur pression / humidité / température',N'Capteurs',         N'Bosch Sensortec',    N'Mouser',        N'Allemagne',    63,  6.5000,   210,   150, N'Medium',   N'Available'),
(N'TMP117AIDRVR',       N'Capteur de température ±0,1 °C, I2C',      N'Capteurs',         N'Texas Instruments',  N'Digi-Key',      N'États-Unis',   49,  2.6000,   330,   200, N'Low',      N'Available'),
(N'SHT40-AD1B-R2',      N'Capteur humidité / température, I2C',      N'Capteurs',         N'Sensirion',          N'Farnell',       N'Suisse',       42,  2.2000,   500,   250, N'Low',      N'Available'),
(N'ADXL345BCCZ',        N'Accéléromètre 3 axes ±16 g',               N'Capteurs',         N'Analog Devices',     N'Arrow',         N'États-Unis',   91,  4.9000,    70,   120, N'High',     N'On Order'),

-- Interfaces
(N'TJA1050T/CM,118',    N'Transceiver CAN haute vitesse, SOIC-8',    N'Interfaces',       N'NXP',                N'Mouser',        N'Pays-Bas',      0,  1.0500,   140,     0, N'High',     N'End of Life'),
(N'ISO7741DWR',         N'Isolateur numérique 4 voies, SOIC-16',     N'Interfaces',       N'Texas Instruments',  N'Digi-Key',      N'États-Unis',   84,  4.2000,    95,   100, N'High',     N'On Order');

SELECT Category, COUNT(*) AS NbReferences, SUM(StockQty * PriceUSD) AS ValeurStockUSD
FROM dbo.Components
GROUP BY Category
ORDER BY ValeurStockUSD DESC;
