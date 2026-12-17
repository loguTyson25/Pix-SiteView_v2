import { Component } from '@angular/core';
import * as moment from 'moment';
import { MessageService } from 'primeng/api';
import { ErrorStatus, FailedStatus } from 'src/app/_models/ResponseStatus';
import { GeneralService } from 'src/app/_services/general.service';

@Component({
  selector: 'app-time-configuration',
  templateUrl: './time-configuration.component.html',
  styleUrls: ['./time-configuration.component.scss'],
})
export class TimeConfigurationComponent {
  // ===== SNAPSHOT & INTERVAL =====
  snapshotInterval: number = 1;
  playbackInterval: number = 1;
  tvAutoRefreshInterval: number = 1;
  selectedRefresh: number | null = null;
  tvRefreshTime: Date | null = null;

  refreshOptions: { label: string; value: number }[] = [];

  // ===== LIVE =====
  liveCount = 1;
  liveRanges: { from: Date | null; to: Date | null }[] = [
    { from: null, to: null },
  ];

  // ===== PLAYBACK =====
  playbackCount = 1;
  playbackRanges: { from: Date | null; to: Date | null }[] = [
    { from: null, to: null },
  ];

  constructor(
    private generalService: GeneralService,
    private messageService: MessageService,
  ) {}
  ngOnInit() {
    this.loadConfigurations();
    this.generateTimeOptions();
  }

  // ===== DYNAMIC BUILDERS =====

  updateLiveRanges() {
    this.liveRanges = Array.from(
      { length: this.liveCount },
      (_, i) => this.liveRanges[i] || { from: null, to: null },
    );
  }

  updatePlaybackRanges() {
    this.playbackRanges = Array.from(
      { length: this.playbackCount },
      (_, i) => this.playbackRanges[i] || { from: null, to: null },
    );
  }
  generateTimeOptions() {
    this.refreshOptions = []; // ✅ clear first

    for (let minute = 0; minute <= 60; minute++) {
      for (let second = 0; second < 60; second++) {
        // Allow 60.00 only
        if (minute === 60 && second > 0) continue;

        const totalSeconds = minute * 60 + second;

        const formatted =
          `${minute.toString().padStart(2, '0')}.` +
          `${second.toString().padStart(2, '0')}`;

        this.refreshOptions.push({
          label: formatted,
          value: totalSeconds,
        });
      }
    }
  }

  onTimeSelect() {
    if (!this.tvRefreshTime) return;

    // Always force hour to 0
    this.tvRefreshTime.setHours(0);
  }

  saveTvRefreshConfig() {
    if (!this.tvRefreshTime) return;
    debugger;

    const minutes = this.tvRefreshTime.getHours();

    const seconds = this.tvRefreshTime.getMinutes();

    const formatted = `${minutes}:${seconds}`;

    this.saveConfig('TV_AUTO_REFRESH_INTERVAL_SECONDS', formatted, null);
  }

  // saveLiveConfig() {
  //   const value = this.liveRanges
  //     .filter(r => r.from && r.to)
  //     .map(r =>
  //       `{{ fromTime: "${this.convertTimeToString(r.from!)}"},{ toTime: "${this.convertTimeToString(r.to!)}" }}`
  //     );

  //   if (!value.length) return;

  //   const timeSlots = `[${value.join(',')}]`;

  //   this.saveConfig('LIVE_TIME_RANGES', null,timeSlots);
  // }

  saveLiveConfig() {
    const timeSlots = this.liveRanges
      .filter((r) => r.from && r.to)
      .map((r) => ({
        fromTime: this.convertTimeToString(r.from!),
        toTime: this.convertTimeToString(r.to!),
      }));

    if (!timeSlots.length) return;

    this.saveConfig('LIVE_TIME_RANGES', null, timeSlots);
  }

  savePlaybackConfig() {
    const timeSlots = this.playbackRanges.map((r) => ({
      fromTime: this.convertTimeToString(r.from!),
      toTime: this.convertTimeToString(r.to!),
    }));
    if (!timeSlots.length) return;

    this.saveConfig('PLAYBACK_TIME_RANGES', null, timeSlots);
  }

  saveConfig(code: string, value: any, timeSlots: any) {
    this.generalService
      .General_Conguration_Save({
        code,
        value: value !== null && value !== undefined ? String(value) : null,
        timeSlots: timeSlots ?? null,
      })
      .subscribe((res) => {
        if (res.status === FailedStatus || res.status === ErrorStatus) {
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: res.message,
          });
        } else {
          this.messageService.add({
            severity: 'success',
            summary: 'Saved',
            detail: res.message,
          });
        }
      });
  }

  convertTimeToString(date: Date): string {
    return moment(date).format('HH:mm:ss');
  }

  loadConfigurations() {
    this.generalService.General_Configuration_Get().subscribe((res) => {
      if (!res || !res.data) return;

      res.data.forEach((cfg: any) => {
        switch (cfg.code) {
          case 'SNAPSHOT_INTERVAL_HOURS':
            this.snapshotInterval = Number(cfg.value);
            break;

          case 'DELETE_DATE_INTERVAL_HOURS':
            this.playbackInterval = Number(cfg.value);
            break;

          case 'LIVE_TIME_RANGES':
            this.patchLiveRanges(cfg.timeSlots);
            break;

          case 'PLAYBACK_TIME_RANGES':
            this.patchPlaybackRanges(cfg.timeSlots);
            break;
          case 'TV_AUTO_REFRESH_INTERVAL_SECONDS':
            this.tvRefreshTime = this.parseTimeToDate(cfg.value);
            break;
        }
      });
    });
  }

  patchLiveRanges(timeSlots: any[]) {
    if (!Array.isArray(timeSlots)) return;

    this.liveCount = timeSlots.length;

    this.liveRanges = timeSlots.map((t) => ({
      from: this.parseTimeToDate(t.fromTime),
      to: this.parseTimeToDate(t.toTime),
    }));
  }
  patchPlaybackRanges(timeSlots: any[]) {
    if (!Array.isArray(timeSlots)) return;

    this.playbackCount = timeSlots.length;

    this.playbackRanges = timeSlots.map((t) => ({
      from: this.parseTimeToDate(t.fromTime),
      to: this.parseTimeToDate(t.toTime),
    }));
  }
  parseTimeToDate(time: string): Date {
    const [h, m, s] = time.split(':').map(Number);
    const date = new Date();
    date.setHours(h, m, s || 0, 0);
    return date;
  }
}
