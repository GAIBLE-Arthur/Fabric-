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
('STM32F407VGT6',      'MCU ARM Cortex-M4 168 MHz, LQFP-100',      'Microcontrôleurs', 'STMicroelectronics', 'Mouser',        'Suisse',      112, 12.4500,   180,   250, 'High',     'On Order'),
('ESP32-WROOM-32E',    'Module Wi-Fi/Bluetooth 4 Mo',              'Microcontrôleurs', 'Espressif',          'Digi-Key',      'Chine',        28,  3.4500,  1200,   400, 'Medium',   'Available'),
('ATMEGA328P-AU',      'MCU AVR 8 bits 20 MHz, TQFP-32',           'Microcontrôleurs', 'Microchip',          'Farnell',       'États-Unis',   42,  2.5800,   640,   300, 'Low',      'Available'),
('NRF52840-QIAA-R',    'SoC Bluetooth 5.3 / Thread, aQFN-73',      'Microcontrôleurs', 'Nordic Semiconductor','Arrow',        'Norvège',      84,  5.6200,    90,   200, 'High',     'Delayed'),
('RP2040',             'MCU double cœur Cortex-M0+, QFN-56',       'Microcontrôleurs', 'Raspberry Pi',       'RS Components', 'Royaume-Uni',  14,  0.8000,  3000,   800, 'Low',      'Available'),
('W25Q128JVSIQ',       'Mémoire flash SPI 128 Mbit, SOIC-8',       'Mémoire',          'Winbond',            'Mouser',        'Taïwan',       35,  1.6200,   950,   400, 'Low',      'Available'),

-- Puissance
('TPS54331DR',         'Convertisseur buck 3 A 28 V, SOIC-8',      'Puissance',        'Texas Instruments',  'Digi-Key',      'États-Unis',   56,  1.6400,   420,   300, 'Medium',   'Available'),
('LM2596S-5.0/NOPB',   'Régulateur à découpage 5 V 3 A, TO-263',   'Puissance',        'Texas Instruments',  'Farnell',       'États-Unis',   70,  3.2100,   110,   150, 'Medium',   'On Order'),
('IPP65R065C7',        'MOSFET CoolMOS 650 V 33 A, TO-220',        'Puissance',        'Infineon',           'Arrow',         'Allemagne',   126,  6.8500,    60,   120, 'High',     'Delayed'),
('C3M0065090D',        'MOSFET SiC 900 V 36 A, TO-247',            'Puissance',        'Wolfspeed',          'Mouser',        'États-Unis',  182, 11.5000,    24,   100, 'Critical', 'Delayed'),
('BSS138',             'MOSFET canal N 50 V 0,22 A, SOT-23',       'Puissance',        'onsemi',             'RS Components', 'États-Unis',   21,  0.1200,  8000,  2000, 'Low',      'Available'),
('LTC3780EG#PBF',      'Contrôleur buck-boost 4 interrupteurs',    'Puissance',        'Analog Devices',     'Digi-Key',      'États-Unis',  140,  9.8000,    35,    60, 'Critical', 'On Order'),
('LRS-150-24',         'Alimentation à découpage 24 V 6,5 A',      'Alimentations',    'Mean Well',          'RS Components', 'Taïwan',       21, 21.0000,    75,    40, 'Low',      'Available'),
('HDR-30-24',          'Alimentation rail DIN 24 V 1,5 A',         'Alimentations',    'Mean Well',          'Farnell',       'Taïwan',       28, 14.2000,    48,    30, 'Low',      'Available'),

-- Passifs
('GRM188R71H104KA93D', 'Condensateur MLCC 100 nF 50 V X7R, 0603',  'Passifs',          'Murata',             'Mouser',        'Japon',        35,  0.0120, 45000, 15000, 'Low',      'Available'),
('CL21A106KAYNNNE',    'Condensateur MLCC 10 µF 25 V X5R, 0805',   'Passifs',          'Samsung Electro-Mechanics', 'Digi-Key', 'Corée du Sud', 49,  0.0400, 12000, 10000, 'Medium',   'Available'),
('RC0603FR-0710KL',    'Résistance 10 kΩ 1 % 0,1 W, 0603',         'Passifs',          'Yageo',              'Mouser',        'Taïwan',       21,  0.0050, 60000, 20000, 'Low',      'Available'),
('ERJ-3EKF1001V',      'Résistance 1 kΩ 1 % 0,1 W, 0603',          'Passifs',          'Panasonic',          'Farnell',       'Japon',        28,  0.0090, 18000, 20000, 'Low',      'On Order'),
('EEU-FR1V102',        'Condensateur électrolytique 1000 µF 35 V', 'Passifs',          'Panasonic',          'Arrow',         'Japon',        98,  0.8500,   300,   500, 'High',     'Delayed'),
('UVZ1H471MHD',        'Condensateur électrolytique 470 µF 50 V',  'Passifs',          'Nichicon',           'RS Components', 'Japon',        63,  0.3500,   900,   400, 'Medium',   'Available'),
('T491A106K016AT',     'Condensateur tantale 10 µF 16 V, 1206',    'Passifs',          'KEMET',              'Mouser',        'États-Unis',  119,  0.4500,   250,   600, 'Critical', 'On Order'),
('744771110',          'Inductance de puissance 10 µH 4,2 A',      'Passifs',          'Würth Elektronik',   'Farnell',       'Allemagne',    14,  1.9000,   520,   200, 'Low',      'Available'),
('SRR1260-100M',       'Inductance blindée 10 µH 7,2 A',           'Passifs',          'Bourns',             'Digi-Key',      'États-Unis',   42,  1.2000,   340,   200, 'Low',      'Available'),

-- Protection
('0451002.MRL',        'Fusible CMS 2 A rapide, 1808',             'Protection',       'Littelfuse',         'Mouser',        'États-Unis',   35,  1.4000,   700,   300, 'Low',      'Available'),
('SMBJ24A',            'Diode TVS 24 V 600 W, SMB',                'Protection',       'Littelfuse',         'RS Components', 'États-Unis',   28,  0.3000,  2200,   800, 'Low',      'Available'),
('MF-MSMF050-2',       'Fusible réarmable PTC 0,5 A, 1812',        'Protection',       'Bourns',             'Arrow',         'États-Unis',   49,  0.2500,   180,   500, 'Medium',   'On Order'),

-- Connectique
('1757242',            'Bornier enfichable 2 pôles 5,08 mm',       'Connectique',      'Phoenix Contact',    'RS Components', 'Allemagne',    21,  2.1000,   850,   300, 'Low',      'Available'),
('09330162601',        'Insert Han 16E mâle, connecteur industriel','Connectique',     'HARTING',            'Farnell',       'Allemagne',    77, 14.5000,    40,    50, 'Medium',   'On Order'),
('43045-0612',         'Embase Micro-Fit 3.0 6 contacts',          'Connectique',      'Molex',              'Mouser',        'États-Unis',   35,  0.9000,  1300,   500, 'Low',      'Available'),
('USB4105-GF-A',       'Connecteur USB-C 16 broches, CMS',         'Connectique',      'GCT',                'Digi-Key',      'Royaume-Uni',  56,  0.7500,   150,   400, 'High',     'Delayed'),
('RJHSE-5380',         'Embase RJ45 blindée',                      'Connectique',      'Amphenol',           'Arrow',         'États-Unis',   42,  3.1000,   260,   150, 'Low',      'Available'),

-- Électromécanique
('G5LE-1 DC12',        'Relais de puissance 12 V 10 A',            'Électromécanique', 'Omron',              'RS Components', 'Japon',        35,  1.3000,   400,   200, 'Low',      'Available'),
('G3MB-202P DC12',     'Relais statique 2 A 240 VAC',              'Électromécanique', 'Omron',              'Farnell',       'Japon',        56,  4.5000,    90,    80, 'Medium',   'Available'),
('LC1D09BD',           'Contacteur TeSys D 9 A, bobine 24 VDC',    'Électromécanique', 'Schneider Electric', 'RS Components', 'France',      105, 48.0000,    12,    30, 'Critical', 'Delayed'),

-- Capteurs
('BME280',             'Capteur pression / humidité / température','Capteurs',         'Bosch Sensortec',    'Mouser',        'Allemagne',    63,  6.5000,   210,   150, 'Medium',   'Available'),
('TMP117AIDRVR',       'Capteur de température ±0,1 °C, I2C',      'Capteurs',         'Texas Instruments',  'Digi-Key',      'États-Unis',   49,  2.6000,   330,   200, 'Low',      'Available'),
('SHT40-AD1B-R2',      'Capteur humidité / température, I2C',      'Capteurs',         'Sensirion',          'Farnell',       'Suisse',       42,  2.2000,   500,   250, 'Low',      'Available'),
('ADXL345BCCZ',        'Accéléromètre 3 axes ±16 g',               'Capteurs',         'Analog Devices',     'Arrow',         'États-Unis',   91,  4.9000,    70,   120, 'High',     'On Order'),

-- Interfaces
('TJA1050T/CM,118',    'Transceiver CAN haute vitesse, SOIC-8',    'Interfaces',       'NXP',                'Mouser',        'Pays-Bas',      0,  1.0500,   140,     0, 'High',     'End of Life'),
('ISO7741DWR',         'Isolateur numérique 4 voies, SOIC-16',     'Interfaces',       'Texas Instruments',  'Digi-Key',      'États-Unis',   84,  4.2000,    95,   100, 'High',     'On Order');
GO

SELECT Category, COUNT(*) AS NbReferences, SUM(StockQty * PriceUSD) AS ValeurStockUSD
FROM dbo.Components
GROUP BY Category
ORDER BY ValeurStockUSD DESC;
