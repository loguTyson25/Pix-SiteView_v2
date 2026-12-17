using Dapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Model.Constants;
using Model.ViewModel;
using System.Data;
using System.Security.Claims;
using System.Text.RegularExpressions;
using Utils.Interface;

namespace TIMEAPI.Controllers
{
    /// <summary>
    /// Branding Configuration (Settings > Branding in the UI): the application name, logos, theme
    /// colours, contact details and login-page text.
    ///
    /// Stored in the application database (connection "Default"):
    ///   Branding_Setting - one row per setting an admin changed (the UI holds the defaults)
    ///   Branding_Asset   - the uploaded logos, favicon and loader pictures
    /// Both tables are created on first use; Database/Branding.sql creates them by hand when the
    /// database user may not run CREATE TABLE.
    ///
    /// Get and Asset are anonymous because the login page shows the branding before anyone signs in.
    /// </summary>
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class BrandingController : ControllerBase
    {
        private static readonly SemaphoreSlim SchemaLock = new(1, 1);
        private static volatile bool _schemaReady;

        // Setting keys are the UI's dotted config paths, e.g. "app.shortName" or "assets.headerLogo".
        private static readonly Regex KeyPattern = new(@"^[A-Za-z][A-Za-z0-9_.]{0,63}$");

        // Names the API itself gives uploaded files: "<slug>-<32 hex>.<ext>". Nothing else is served.
        private static readonly Regex AssetNamePattern = new(@"^[a-z0-9-]{1,100}\.(png|jpg|jpeg|gif|webp|svg|ico)$");

        private static readonly Regex SlugPattern = new(@"[^a-z0-9]+");

        private const int MaxValueLength = 20000;
        private const int MaxSettings = 300;
        // Kept under MySQL's smallest default max_allowed_packet (4 MB), so an upload never fails there.
        private const long MaxAssetBytes = 3 * 1024 * 1024;

        // Settings values that point at an uploaded picture start with this (the UI adds the API base).
        private const string AssetPathPrefix = "Branding/Asset/";

        private static readonly Dictionary<string, string> AssetContentTypes = new(StringComparer.OrdinalIgnoreCase)
        {
            [".png"] = "image/png",
            [".jpg"] = "image/jpeg",
            [".jpeg"] = "image/jpeg",
            [".gif"] = "image/gif",
            [".webp"] = "image/webp",
            [".svg"] = "image/svg+xml",
            [".ico"] = "image/x-icon",
        };

        private const string CreateTablesSql = @"
CREATE TABLE IF NOT EXISTS Branding_Setting (
    SettingKey   VARCHAR(64)  NOT NULL,
    SettingValue MEDIUMTEXT   NOT NULL,
    ModifiedBy   VARCHAR(150) NULL,
    ModifiedDate DATETIME     NOT NULL,
    PRIMARY KEY (SettingKey)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS Branding_Asset (
    FileName     VARCHAR(120) NOT NULL,
    ContentType  VARCHAR(60)  NOT NULL,
    Content      LONGBLOB     NOT NULL,
    SizeBytes    INT          NOT NULL,
    CreatedBy    VARCHAR(150) NULL,
    CreatedDate  DATETIME     NOT NULL,
    PRIMARY KEY (FileName)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;";

        private readonly IMySqlDapperHelper _db;
        private readonly ILogger<BrandingController> _logger;

        public BrandingController(IMySqlDapperHelper db, ILogger<BrandingController> logger)
        {
            _db = db;
            _logger = logger;
        }

        /// <summary>The saved settings (only the ones an admin changed; the UI has the defaults).</summary>
        [HttpGet("[action]")]
        [AllowAnonymous]
        public async Task<ResponseViewModel> Get()
        {
            try
            {
                using IDbConnection connection = _db.GetConnection();
                await EnsureSchema(connection);
                Response.Headers["Cache-Control"] = "no-store";
                return new ResponseViewModel { Status = ResponseConstants.Success, Data = await ReadSettings(connection) };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Branding settings could not be read from the database");
                return new ResponseViewModel { Status = ResponseConstants.Error, Message = "The branding settings could not be read." };
            }
        }

        /// <summary>
        /// Saves the given settings. A null value removes the setting, so the UI's default applies
        /// again; an empty string is kept (e.g. "no right-hand logo"). Returns all saved settings.
        /// </summary>
        [HttpPost("[action]")]
        public async Task<ResponseViewModel> Save([FromBody] Dictionary<string, string?> settings)
        {
            if (settings == null || settings.Count == 0)
            {
                return Failed("No settings were sent.");
            }
            if (settings.Count > MaxSettings)
            {
                return Failed($"Too many settings in one save (at most {MaxSettings}).");
            }

            string? badKey = settings.Keys.FirstOrDefault(key => !KeyPattern.IsMatch(key));
            if (badKey != null)
            {
                return Failed($"'{badKey}' is not a branding setting.");
            }

            string? tooLong = settings.FirstOrDefault(x => (x.Value?.Length ?? 0) > MaxValueLength).Key;
            if (tooLong != null)
            {
                return Failed($"The value for '{tooLong}' is longer than {MaxValueLength} characters.");
            }

            try
            {
                using IDbConnection connection = _db.GetConnection();
                await EnsureSchema(connection);
                connection.Open();
                using (IDbTransaction transaction = connection.BeginTransaction())
                {
                    DateTime now = DateTime.Now;
                    string user = CurrentUser();
                    foreach (KeyValuePair<string, string?> item in settings)
                    {
                        if (item.Value == null)
                        {
                            await connection.ExecuteAsync(
                                "DELETE FROM Branding_Setting WHERE SettingKey = @Key;",
                                new { Key = item.Key }, transaction);
                        }
                        else
                        {
                            await connection.ExecuteAsync(@"
INSERT INTO Branding_Setting (SettingKey, SettingValue, ModifiedBy, ModifiedDate)
VALUES (@Key, @Value, @User, @Now)
ON DUPLICATE KEY UPDATE SettingValue = VALUES(SettingValue), ModifiedBy = VALUES(ModifiedBy), ModifiedDate = VALUES(ModifiedDate);",
                                new { Key = item.Key, Value = item.Value.Trim(), User = user, Now = now }, transaction);
                        }
                    }
                    transaction.Commit();
                }

                Dictionary<string, string> stored = await ReadSettings(connection);
                await RemoveUnusedAssets(connection, stored);

                return new ResponseViewModel
                {
                    Status = ResponseConstants.Success,
                    Data = stored,
                    Message = settings.Count == 1 ? "The setting was saved." : $"{settings.Count} settings were saved."
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Branding settings could not be saved to the database");
                return new ResponseViewModel { Status = ResponseConstants.Error, Message = "The branding settings could not be saved." };
            }
        }

        /// <summary>
        /// Stores an uploaded logo, favicon or loader picture and returns the value to save for it
        /// ("Branding/Asset/&lt;file&gt;"). Saving the setting is a separate call.
        /// </summary>
        [HttpPost("[action]")]
        [RequestSizeLimit(MaxAssetBytes + 1024 * 1024)]
        public async Task<ResponseViewModel> UploadAsset(IFormFile file, [FromForm] string? key)
        {
            if (file == null || file.Length == 0)
            {
                return Failed("No file was sent.");
            }
            if (file.Length > MaxAssetBytes)
            {
                return Failed($"The picture is larger than {MaxAssetBytes / 1024 / 1024} MB.");
            }

            string extension = Path.GetExtension(file.FileName ?? string.Empty).ToLowerInvariant();
            if (!AssetContentTypes.TryGetValue(extension, out string? contentType))
            {
                return Failed("Please choose a PNG, JPG, GIF, WebP, SVG or ICO picture.");
            }

            string slug = SlugPattern.Replace((key ?? "asset").ToLowerInvariant(), "-").Trim('-');
            if (slug.Length == 0)
            {
                slug = "asset";
            }
            if (slug.Length > 60)
            {
                slug = slug[..60].Trim('-');
            }
            string fileName = $"{slug}-{Guid.NewGuid():N}{extension}";

            try
            {
                byte[] content;
                using (MemoryStream buffer = new())
                {
                    await file.CopyToAsync(buffer);
                    content = buffer.ToArray();
                }

                using IDbConnection connection = _db.GetConnection();
                await EnsureSchema(connection);
                await connection.ExecuteAsync(@"
INSERT INTO Branding_Asset (FileName, ContentType, Content, SizeBytes, CreatedBy, CreatedDate)
VALUES (@FileName, @ContentType, @Content, @SizeBytes, @User, @Now);",
                    new { FileName = fileName, ContentType = contentType, Content = content, SizeBytes = content.Length, User = CurrentUser(), Now = DateTime.Now });

                return new ResponseViewModel
                {
                    Status = ResponseConstants.Success,
                    Data = new { value = AssetPathPrefix + fileName, fileName },
                    Message = "The picture was uploaded."
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Branding picture {FileName} could not be stored in the database", fileName);
                return new ResponseViewModel { Status = ResponseConstants.Error, Message = "The picture could not be stored." };
            }
        }

        /// <summary>Serves an uploaded picture. File names are unique, so they can be cached for good.</summary>
        [HttpGet("Asset/{fileName}")]
        [AllowAnonymous]
        public async Task<IActionResult> Asset(string fileName)
        {
            if (string.IsNullOrEmpty(fileName) || !AssetNamePattern.IsMatch(fileName))
            {
                return NotFound();
            }

            try
            {
                using IDbConnection connection = _db.GetConnection();
                await EnsureSchema(connection);
                AssetRow? asset = await connection.QueryFirstOrDefaultAsync<AssetRow>(
                    "SELECT ContentType, Content FROM Branding_Asset WHERE FileName = @FileName;",
                    new { FileName = fileName });
                if (asset?.Content == null)
                {
                    return NotFound();
                }

                Response.Headers["Cache-Control"] = "public, max-age=31536000, immutable";
                Response.Headers["X-Content-Type-Options"] = "nosniff";
                // An uploaded SVG opened directly must not run scripts on the API's origin.
                Response.Headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'; img-src data:";
                return File(asset.Content, asset.ContentType);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Branding picture {FileName} could not be read from the database", fileName);
                return StatusCode(500);
            }
        }

        private sealed class AssetRow
        {
            public string ContentType { get; set; } = "application/octet-stream";
            public byte[]? Content { get; set; }
        }

        private sealed class SettingRow
        {
            public string SettingKey { get; set; } = string.Empty;
            public string SettingValue { get; set; } = string.Empty;
        }

        /// <summary>Creates the two tables once per run of the API (CREATE TABLE IF NOT EXISTS).</summary>
        private static async Task EnsureSchema(IDbConnection connection)
        {
            if (_schemaReady)
            {
                return;
            }
            await SchemaLock.WaitAsync();
            try
            {
                if (!_schemaReady)
                {
                    await connection.ExecuteAsync(CreateTablesSql);
                    _schemaReady = true;
                }
            }
            finally
            {
                SchemaLock.Release();
            }
        }

        private static async Task<Dictionary<string, string>> ReadSettings(IDbConnection connection)
        {
            IEnumerable<SettingRow> rows = await connection.QueryAsync<SettingRow>(
                "SELECT SettingKey, SettingValue FROM Branding_Setting;");
            return rows.ToDictionary(x => x.SettingKey, x => x.SettingValue);
        }

        // Deletes uploaded pictures no setting uses any more. Only ones older than a day, so a
        // picture that was just uploaded and is about to be saved is never removed.
        private async Task RemoveUnusedAssets(IDbConnection connection, Dictionary<string, string> settings)
        {
            try
            {
                IEnumerable<string> names = await connection.QueryAsync<string>(
                    "SELECT FileName FROM Branding_Asset WHERE CreatedDate < @Cutoff;",
                    new { Cutoff = DateTime.Now.AddDays(-1) });
                string allValues = string.Join("\n", settings.Values);
                string[] unused = names.Where(name => !allValues.Contains(name, StringComparison.Ordinal)).ToArray();
                if (unused.Length > 0)
                {
                    await connection.ExecuteAsync("DELETE FROM Branding_Asset WHERE FileName IN @Names;", new { Names = unused });
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Unused branding pictures could not be cleaned up");
            }
        }

        private string CurrentUser() =>
            User.FindFirst(ClaimTypes.Email)?.Value ?? User.Identity?.Name ?? string.Empty;

        private static ResponseViewModel Failed(string message) =>
            new() { Status = ResponseConstants.Failed, Message = message };
    }
}
