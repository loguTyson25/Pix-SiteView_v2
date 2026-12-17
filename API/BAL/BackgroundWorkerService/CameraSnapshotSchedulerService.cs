
using BAL.Interface;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Model.ViewModel;
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Globalization;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Model.DomainModel;

namespace BAL.BackgroundWorkerService
{
    // Added by Vijay on 12-06-2026 for retrieving playback and snapshot URLs from the instance.
    public class CameraSnapshotSchedulerService : BackgroundService
    {
        private readonly ILogger<CameraSnapshotSchedulerService> _logger;
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly IConfiguration _configuration;


        private readonly TimeSpan[] _scheduledTimes =
        {
            new TimeSpan(08, 15, 0),
            new TimeSpan(11, 15, 0),
            new TimeSpan(13, 15, 0),
            new TimeSpan(15, 25, 0),
            new TimeSpan(17, 15, 0)
        };

        private DateTime? _lastRunTime;

        public CameraSnapshotSchedulerService(
            ILogger<CameraSnapshotSchedulerService> logger,
            IServiceScopeFactory scopeFactory,
            IConfiguration configuration)
        {
            _logger = logger;
            _scopeFactory = scopeFactory;
            _configuration = configuration;
        }

        public async Task RefreshSnapshotsAsync()
        {
            await RunJobAsync(CancellationToken.None);
        }

        //protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        //{
        //    _logger.LogInformation("CameraSnapshotSchedulerService started.");

        //    while (!stoppingToken.IsCancellationRequested)
        //    {
        //        TimeSpan delay = GetDelayUntilNextRun();
        //        _logger.LogInformation(
        //            "Next snapshot run scheduled in: {Delay}", delay);

        //        await Task.Delay(delay, stoppingToken);

        //        if (!stoppingToken.IsCancellationRequested)
        //            await RunJobAsync(stoppingToken);
        //    }
        //}

        //protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        //{
        //    _logger.LogInformation("CameraSnapshotSchedulerService started.");

        //    while (!stoppingToken.IsCancellationRequested)
        //    {
        //        try
        //        {
        //            DateTime now = DateTime.Now;

        //            foreach (var scheduledTime in _scheduledTimes)
        //            {
        //                DateTime runTime = now.Date.Add(scheduledTime);

        //                if (now >= runTime &&
        //                    now < runTime.AddMinutes(1) &&
        //                    (_lastRunTime == null || _lastRunTime.Value != runTime))
        //                {
        //                    _lastRunTime = runTime;

        //                    _logger.LogInformation(
        //                        "Executing snapshot job at {Time}",
        //                        now);

        //                    await RunJobAsync(stoppingToken);
        //                }
        //            }
        //        }
        //        catch (Exception ex)
        //        {
        //            _logger.LogError(ex, "Scheduler Error");
        //        }

        //        await Task.Delay(TimeSpan.FromSeconds(30), stoppingToken);
        //    }
        //}

        private readonly Dictionary<TimeSpan, DateTime> _lastRunDates = new();

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("CameraSnapshotSchedulerService started.");

            using var timer = new PeriodicTimer(TimeSpan.FromMinutes(1));

            while (!stoppingToken.IsCancellationRequested &&
                   await timer.WaitForNextTickAsync(stoppingToken))
            {
                try
                {
                    DateTime now = DateTime.Now;

                    foreach (var scheduledTime in _scheduledTimes)
                    {
                        bool alreadyRanToday =
                            _lastRunDates.TryGetValue(scheduledTime, out var lastRunDate) &&
                            lastRunDate.Date == now.Date;

                        // Match on Hour+Minute only — tolerant of tick drift
                        bool timeMatches =
                            now.Hour == scheduledTime.Hours &&
                            now.Minute == scheduledTime.Minutes;

                        if (timeMatches && !alreadyRanToday)
                        {
                            _lastRunDates[scheduledTime] = now;

                            _logger.LogInformation("Executing snapshot job at {Time}", now);

                            await RunJobAsync(stoppingToken);
                        }
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Scheduler Error");
                }
            }
        }

        private TimeSpan GetDelayUntilNextRun()
        {
            TimeSpan now = DateTime.Now.TimeOfDay;
            TimeSpan nextTime = _scheduledTimes
                .Where(t => t > now)
                .OrderBy(t => t)
                .FirstOrDefault();

            // All slots passed today → run at first slot tomorrow
            return nextTime == default
                ? (TimeSpan.FromDays(1) - now) + _scheduledTimes[0]
                : nextTime - now;
        }

        private async Task RunJobAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation(
                "Snapshot job started at {Time}", DateTime.Now);

            try
            {
                using var scope = _scopeFactory.CreateScope();
                var settingBAL = scope.ServiceProvider
                                       .GetRequiredService<ISettingBAL>();

                string oldUrl = _configuration["CameraSettings:OldURL"] ?? "";
                string newUrl = _configuration["CameraSettings:NewURL"] ?? "";

                List<RtmpGetLListModel> rtmpList =
                    settingBAL.Rtmp_TenderNumber_GetList();


                //            List<RtmpGetLListModel> rtmpList = settingBAL
                //.Rtmp_TenderNumber_GetList()
                //.Where(x => x.TenderNumber == "TAHDCO/126/VIL/KAL/05/2025/50H/0231")
                //.ToList();

                if (rtmpList == null || !rtmpList.Any())
                {
                    _logger.LogWarning("No active RTMP records found.");
                    return;
                }

                _logger.LogInformation(
                    "Processing {Count} cameras.", rtmpList.Count);


                foreach (var item in rtmpList)
                {
                    if (stoppingToken.IsCancellationRequested) break;

                    try
                    {

                        string cameraId = GetCameraIdFromRtmp(item.RtmpUrl);

                        if (string.IsNullOrWhiteSpace(cameraId))
                        {
                            _logger.LogWarning(
                                "Could not extract CameraId from URL: {Url}",
                                item.RtmpUrl);
                            continue;
                        }

                        Task<SnapshotModel?> snapshotTask =
                            GetLatestSnapshotAsync(oldUrl, newUrl, cameraId);
                        Task<string?> videoTask =
                            GetLatestVideoUrlAsync(oldUrl, newUrl, cameraId);

                        await Task.WhenAll(snapshotTask, videoTask);

                        SnapshotModel? snapshot = snapshotTask.Result;
                        string? videoUrl = videoTask.Result;

                        var saveModel = new CameraSnapshotSaveModel
                        {
                            Id = item.Id,
                            TenderNumber = item.TenderNumber,
                            RtmpUrl = item.RtmpUrl,
                            CameraId = cameraId,
                            SnapshotUrl = snapshot?.SnapshotUrl ?? string.Empty,
                            SnapshotTime = snapshot?.SnapshotTime ?? string.Empty,
                            VideoUrl = videoUrl ?? string.Empty,
                            VideoTime = string.Empty,
                            ModifiedDate = DateTime.Now
                        };

                        settingBAL.latest_SnapShot_VideoUrls_SaveUpdate(saveModel);

                        _logger.LogInformation(
                            "Saved — TenderNumber: {TN} | CameraId: {Cam} " +
                            "| Snapshot: {Snap} | Video: {Vid}",
                            item.TenderNumber, cameraId,
                            saveModel.SnapshotUrl, saveModel.VideoUrl);
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex,
                            "Error processing camera. RtmpUrl: {Url}",
                            item.RtmpUrl);
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Snapshot job encountered a fatal error.");
            }

            _logger.LogInformation(
                "Snapshot job completed at {Time}", DateTime.Now);
        }

        private string GetCameraIdFromRtmp(string rtmpUrl)
        {
            if (string.IsNullOrWhiteSpace(rtmpUrl)) return "";
            try
            {
                var uri = new Uri(rtmpUrl);
                return uri.AbsolutePath.Trim('/'); // e.g. "cam2"
            }
            catch { return ""; }
        }

        private async Task<SnapshotModel?> GetLatestSnapshotAsync(
            string oldUrl, string newUrl, string cameraId)
        {

            var snapshot = await TryGetSnapshotAsync(oldUrl, cameraId);
            if (snapshot == null)
                snapshot = await TryGetSnapshotAsync(newUrl, cameraId);
            return snapshot;
        }

        private async Task<SnapshotModel?> TryGetSnapshotAsync(
            string baseUrl, string cameraId)
        {
            try
            {
                using var client = new HttpClient();
                string url = $"{baseUrl}snapshots/{cameraId}/";
                string html = await client.GetStringAsync(url);

                var matches = Regex.Matches(
                    html,
                    @"\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.(jpg|jpeg|png)");

                if (matches.Count == 0) return null;

                var latest = matches
                    .Select(m => new
                    {
                        File = m.Value,
                        Time = DateTime.ParseExact(
                            Path.GetFileNameWithoutExtension(m.Value),
                            "yyyy-MM-dd_HH-mm-ss",
                            CultureInfo.InvariantCulture)
                    })
                    .OrderByDescending(x => x.Time)
                    .First();

                return new SnapshotModel
                {
                    SnapshotUrl = url + latest.File,
                    SnapshotTime = latest.Time.ToString("dd-MM-yyyy HH:mm:ss")
                };
            }
            catch { return null; }
        }


        private async Task<string?> GetLatestVideoUrlAsync(
            string oldUrl, string newUrl, string cameraId)
        {
            var video = await TryGetVideoUrlAsync(oldUrl, cameraId);
            if (string.IsNullOrWhiteSpace(video))
                video = await TryGetVideoUrlAsync(newUrl, cameraId);
            return video;
        }

        private async Task<string?> TryGetVideoUrlAsync(
            string baseUrl, string cameraId)
        {
            try
            {
                using var client = new HttpClient();
                string url = $"{baseUrl}recordings/{cameraId}/";
                string html = await client.GetStringAsync(url); 

                var matches = Regex.Matches(
                    html,
                    @"\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.mp4");

                if (matches.Count == 0) return null;

                var latest = matches
                    .Select(m => new
                    {
                        File = m.Value,
                        Time = DateTime.ParseExact(
                            Path.GetFileNameWithoutExtension(m.Value),
                            "yyyy-MM-dd_HH-mm-ss",
                            CultureInfo.InvariantCulture)
                    })
                    .OrderByDescending(x => x.Time)
                    .First();

                return url + latest.File;
            }
            catch { return null; }
        }
    }
}