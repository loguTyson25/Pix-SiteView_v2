-- Branding Configuration (Settings > Branding): Pix-SiteView name, logos, colours, footer, login page.
-- BrandingController creates these tables itself on first use (CREATE TABLE IF NOT EXISTS).
-- Run this script by hand only if the API's database user is not allowed to create tables.

CREATE TABLE IF NOT EXISTS Branding_Setting (
    SettingKey   VARCHAR(64)  NOT NULL,   -- e.g. app.shortName, theme.primary, assets.headerLogo
    SettingValue MEDIUMTEXT   NOT NULL,
    ModifiedBy   VARCHAR(150) NULL,       -- e-mail of the admin who saved it
    ModifiedDate DATETIME     NOT NULL,
    PRIMARY KEY (SettingKey)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS Branding_Asset (
    FileName     VARCHAR(120) NOT NULL,   -- <setting>-<guid>.<ext>, served at api/Branding/Asset/<FileName>
    ContentType  VARCHAR(60)  NOT NULL,
    Content      LONGBLOB     NOT NULL,   -- up to 3 MB
    SizeBytes    INT          NOT NULL,
    CreatedBy    VARCHAR(150) NULL,
    CreatedDate  DATETIME     NOT NULL,
    PRIMARY KEY (FileName)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Back to the built-in Pix-SiteView branding (keeps the tables):
--   DELETE FROM Branding_Setting;
