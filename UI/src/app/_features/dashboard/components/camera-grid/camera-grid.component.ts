import {
  Component,
  OnInit,
  AfterViewInit,
  QueryList,
  ViewChildren,
  ElementRef,
  OnDestroy,
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';

import { CameraService } from 'src/app/_services/camera.service';
import { environment } from 'src/environments/environment';
import { Router } from '@angular/router';
import { Input, OnChanges, SimpleChanges } from '@angular/core';
import {
  CameraData,
  CameraFilter,
  DashboardCameraCountModel,
  DashboardCameraModel,
  DashboardRecordCountCardModel,
} from 'src/app/_models/dashboard.model';
import { GeneralService } from 'src/app/_services/general.service';
import { Actions, Column } from 'src/app/_models/datatableModel';
import { TableFilterModel } from 'src/app/_models/filterRequest';
import { InputSwitchModule } from 'primeng/inputswitch';
import { take } from 'rxjs';
import { DashboardService } from 'src/app/_services/dashboard.service';
import { privileges } from 'src/app/shared/commonFunctions';
import { MessageService } from 'primeng/api';

declare var WebRtcStreamer: any;

type DisplayCamera = {
  divisionName: string;
  districtName: string;
  workStatus: string;
  liveUrl: SafeResourceUrl | null;
  rtspUrl: string;
  siteLocation: string;
  rtmpUrl?: string;
  latestVideoRecord?: SafeResourceUrl | null;
  tenderNumber: string;
  error: string;
  lastUpdated: string;
  isRtspValid: boolean;
  isActive: boolean;
  contractorCompanyName: string;
  snapshotUrl?: string;           
  // _playMode?: 'live' | 'playback';
  _videoLoaded?: boolean;     
};

@Component({
  selector: 'app-camera-grid',
  templateUrl: './camera-grid.component.html',
  styleUrls: ['./camera-grid.component.scss'],
})
export class CameraGridComponent implements OnInit, OnChanges, OnDestroy {
  @Input() filters!: CameraFilter;

  searchableColumns!: string[];
  privleges = privileges;
  cameras: DisplayCamera[] = [];
  visibleCameras: DisplayCamera[] = [];
  headerTitle: string = '';
  pageSize = 6;
  currentIndex = 0;
  domReset = false;

  chartType: boolean = true;
  hasCameraPermission = false;

  isActiveFilter: boolean = true;

  // false = Report, true = Camera

  Loadcamera: boolean = true;

  cols: Column[] = [];
  configurationList: CameraData[] = [];
  actions: Actions[] = [];
  title: string = 'M-Book';
  first: number = 0;
  rows: number = 6;
  total: number = 0;
  defaultSortField: string = 'divisionName';
  defaultSortOrder: number = 1;
  filtermodel!: DashboardCameraModel;
  tableFilterModel!: TableFilterModel;
  showToggle: boolean = true;  
  recordCount!: DashboardRecordCountCardModel;

  instanceStatus: 'active' | 'inactive' | 'loading' = 'loading';

  rowsPerPageOptions: any[] = [];
  globalPlayMode: 'live' | 'playback' = 'playback';
  private autoStopTimer: any = null;
  autoStopTimerPopup : boolean = false; 

instanceChecked = false;
  constructor(
    private cameraService: CameraService,
    private sanitizer: DomSanitizer,
    private router: Router,
    private route: ActivatedRoute,
    private state: GeneralService,
    private dashboardService : DashboardService,
     private messageService: MessageService
  ) {}

  workStatus: any;
  selectedStatuses: string = '';
  alertCameras: DisplayCamera[] = [];
  selectedAlerts: string = '';
  selectedactive: boolean | undefined = true;
  AlertGet: string = '';

  ngOnInit() {
   
     const pendingTarget = sessionStorage.getItem('cameraAutoStopTarget');
  if (pendingTarget) {
    const remaining = parseInt(pendingTarget, 10) - Date.now();
    if (remaining > 0) {
      console.log('[Instance] Resuming auto-stop, remaining ms:', remaining);
      this.autoStopTimer = setTimeout(() => {
        this.executeAutoStop();
      }, remaining);
    } else {
      sessionStorage.removeItem('cameraAutoStopTarget');
      this.executeAutoStop();
    }
  }
   
    const savedFilters = this.loadFiltersFromLocalStorage();

    // Updated by Sivasankar K on 27/01/2026 last update column for last recorded date

    const alertColumn: Column = {
      field: 'snapshotTime',
      header: 'Last Recorded Date',
      // sortablefield: 'snapshotTime',
      isSortable: true,
      isSearchable: false,
    };

    //  updated by Sivasankar K on 27/01/2026 for  paginator update

    this.first = 0;
    this.rows = 6;
    this.rowsPerPageOptions = [6];
    if (savedFilters) {
      console.log('CameraGrid loaded saved filters:', savedFilters);

      this.filters = savedFilters;
    }

   const savedChartType = localStorage.getItem('cameraChartType');

if (savedChartType !== null) {
  this.chartType = JSON.parse(savedChartType);
} else {
  this.chartType = false; // default
}

    this.route.queryParams.subscribe((params: any) => {
      this.selectedStatuses = params['Status'] || '';

      this.selectedactive =
        this.selectedStatuses?.toLowerCase() === 'completed' ? undefined : true;

      this.selectedAlerts = params['Alerts'] || '';

      if (this.selectedAlerts === 'Alert') {
        this.headerTitle = 'Alerts';
        this.showToggle = false;
      }
      this.AlertGet = params['statusTypes'] || '';

      // this.chartType = params['chartType'] === 'true';


      if (params['chartType'] !== undefined) {
  this.chartType = params['chartType'] === 'true';

  localStorage.setItem(
    'cameraChartType',
    JSON.stringify(this.chartType)
  );
}

      //  Build header text
      if (this.selectedAlerts.toLowerCase() === 'alerts') {
        this.cols = this.cols.some((c) => c.field === alertColumn.field)
          ? this.cols
          : [...this.cols, alertColumn];


        this.headerTitle = 'Alerts';
        this.showToggle = true;
      } else if (this.selectedStatuses) {
        this.showToggle = false;
        this.headerTitle = this.selectedStatuses + ' Works';
      }
      this.loadData();
    });

    this.tableFilterModel = {
      skip: 0,
      take: this.rows,

      sorting: {
        fieldName: this.defaultSortField,
        sort: this.defaultSortOrder === 1 ? 'ASC' : 'DESC',
      },

      searchString: null,
      columnSearch: null,
    };

    // ✅ Build searchable columns list
    this.searchableColumns = this.cols
      .filter((x) => x.isSearchable === true)
      .flatMap((x) => x.field);

    this.cols = [
      // {
      //   field: 'rtspUrl',
      //   header: 'Live View',
      //   isIconButton: true,
      //   buttonIcon: 'pi pi-eye',
      //   actionType: 'VIEW_CAMERA',
      // },
      //       {
      //   field: 'rtspUrl',
      //   header: 'Cam View',
      //   isIconButton: true,
      //   actionType: 'VIEW_CAMERA',

      //   // ✅ NEW (dynamic)
      //   getIcon: (row: any) =>
      //     row.isActive === false ? 'pi pi-video' : 'pi pi-eye',
      //     // row.isRtspValid === false :

      //   getTooltip: (row: any) =>
      //     row.isActive === false ? 'PlayBack Camera' : 'Live Camera'
      // },
      {
        field: 'rtspUrl',
        header: 'Cam View',
        isIconButton: true,
        actionType: 'VIEW_CAMERA',

        getIcon: (row: any) => {
          if (row.isRtspValid === false && row.isActive === true) {
            return 'bi bi-eye-slash-fill';
          }

          if (row.isActive === false) {
            return 'pi pi-video';
          }

          return 'pi pi-eye';
        },

        getTooltip: (row: any) => {
          if (row.isRtspValid === false) {
            return 'Alert';
          }

          if (row.isActive === false) {
            return 'Playback';
          }

          return 'Cam View';
        },
      },

      {
        field: 'divisionName',
        header: 'Division',
        sortablefield: 'divisionName',
        isSearchable: true,
        isAnchortagforFilter: true,
      },
      {
        field: 'districtName',
        header: 'District',
        sortablefield: 'districtName',
        isSortable: true,
        isSearchable: true,
        isAnchortagforFilter: true,
      },
      {
        field: 'mainCategory',
        header: 'Work Type',
        sortablefield: 'mainCategory',
        isSearchable: true,
        isAnchortagforFilter: true,
      },
      {
        field: 'subcategory',
        header: 'Sub Work Type',
        sortablefield: 'subcategory',
        isSearchable: true,
        isAnchortagforFilter: true,
      },
      {
        field: 'tenderNumber',
        header: 'Tender Reference Number',
        sortablefield: 'tenderNumber',
        isSearchable: true,
        isPopup: true,
        popupType: 'WORK',
      },
      {
        field: 'contractorCompanyName',
        header: 'Contractor Company Name',
        sortablefield: 'contractorCompanyName',
        isSearchable: true,
        isAnchortagforFilter: true,
      },
      {
        field: 'siteLocation',
        header: 'Site Location',
        sortablefield: 'siteLocation',
        isSearchable: true,
        isAnchortagforFilter: true,
      },
      {
        field: 'awardedDate',
        header: 'Awarded Date',
        sortablefield: 'awardedDate',
        isSortable: true,
        isSearchable: true,
      },
      {
        field: 'workCommencementDate',
        header: 'Commencement Date',
        sortablefield: 'workCommencementDate',
        isSortable: true,
        isSearchable: true,
      },
      {
        field: 'workCompletionDate',
        header: 'Planned Completion Date',
        sortablefield: 'workCompletionDate',
        isSortable: true,
        isSearchable: true,
      },
      {
        field: 'schemeName',
        header: 'Scheme Name',
        sortablefield: 'schemeName',
        isSearchable: true,

        //isAnchortagforFilter: true,
      },
      {
        field: 'go_Package_No',
        header: 'Package Number',
        sortablefield: 'go_Package_No',
        isSearchable: true,
      },
      {
        field: 'workStatus',
        header: 'Status',
        sortablefield: 'workStatus',
        isSortable: true,
        isSearchable: true,
        isBadge: true,
      },
      {
        field: 'dateDifference',
        header: 'Difference in Days',
        sortablefield: 'dateDifference',
        isSortable: true,
        isSearchable: true,
      },
      {
        field: 'milestoneName',
        header: 'MilestoneName',
        sortablefield: 'milestoneName',
        isSortable: true,
        isSearchable: true,
      },
      {
        field: 'startDate',
        header: 'Milestone Start Date',
        sortablefield: 'startDate',
        isSortable: true,
        isSearchable: true,
      },
      {
        field: 'endDate',
        header: 'Milestone End Date',
        sortablefield: 'endDate',
        isSortable: true,
        isSearchable: true,
      },
      // {
      //   field: 'completedDate',
      //   header: 'Actual Completion Date',
      //   sortablefield: 'completedDate',
      //   isSortable: true,
      //   isSearchable: true,
      // },
    ];
    if (this.selectedAlerts.toLowerCase() == 'alert') {
      this.cols = [...this.cols, alertColumn];
    }

    // this.checkInstanceStatus();
  }

async checkInstanceStatus() {
  try {
    const res: any = await fetch(`${environment.apiUrl}/Settings/MediaMtxStatus`)
      .then(r => r.json());

    console.log('[Instance]', res);

    const isActive = res?.data?.status === 'active';
    this.instanceStatus = isActive ? 'active' : 'inactive'; // ← button enable/disable ku mattum

    // ← globalPlayMode ah inga touch pannadha
    // ← localStorage la store panna saved mode mattum check pannunga

    const savedMode = localStorage.getItem('globalPlayMode');

    if (isActive && savedMode === 'live') {
      // user munnaadi live click pannirundha + instance ippavum active na mattum resume
      this.globalPlayMode = 'live';
      this.scheduleAutoStop();
    } else {
      this.globalPlayMode = 'playback';
      localStorage.setItem('globalPlayMode', 'playback');
    }

  } catch (err) {
    console.error('[Instance] checkInstanceStatus failed:', err);
    this.instanceStatus = 'inactive';
    this.globalPlayMode  = 'playback';
    localStorage.setItem('globalPlayMode', 'playback');
  } finally {
    this.instanceChecked = true;
    this.alertCameras.forEach(cam => (cam as any)._videoLoaded = false);
  }
}



private scheduleAutoStop() {
  if (this.autoStopTimer) {
    clearTimeout(this.autoStopTimer);
    this.autoStopTimer = null;
  }

  const durationMs = 10 * 60 * 1000; // 10 minutes
  const targetTime = Date.now() + durationMs;
  sessionStorage.setItem('cameraAutoStopTarget', targetTime.toString());

  console.log('[Instance] Auto-stop scheduled in 10 minutes');

  this.autoStopTimer = setTimeout(() => {
    this.executeAutoStop();
  }, durationMs);
}

// ── ADD: extracted so timer-fire AND resume-on-init both can call it ──

private async executeAutoStop() {
  console.log('[Instance] Auto-stop triggered after 10 mins');

  sessionStorage.removeItem('cameraAutoStopTarget');
  this.autoStopTimer = null;

  try {
    await fetch(`${environment.apiUrl}/Settings/MediaMtxAction?action=stop`)
      .then(r => r.json());
  } catch (err) {
    console.error('[Instance] Auto-stop call failed:', err);
  }

  this.globalPlayMode = 'playback';
  localStorage.setItem('globalPlayMode', 'playback'); // ← ADD: sync localStorage
  this.instanceStatus = 'inactive';
  this.alertCameras.forEach(cam => (cam as any)._videoLoaded = false);

  this.messageService.add({
    severity: 'warn',
    summary: 'Live Stream Stopped',
    detail: 'Live has been switched to Playback. Click the Live button to watch live again.',
    life: 8000
  });
}

  private extractDateTimeFromVideoUrl(url: string | null): string {
    if (!url) return ' ';

    const fileName = url.split('/').pop();
    if (!fileName) return ' ';

    const base = fileName.replace('.mp4', '');
    const [datePart, timePart] = base.split('_');
    if (!datePart || !timePart) return ' ';

    const [yyyy, mm, dd] = datePart.split('-');
    const time = timePart.replace(/-/g, ':');

    return `${dd}-${mm}-${yyyy} ${time}`;
  }

 

  ngOnChanges() {
    if (this.Loadcamera) {
      this.Loadcamera = false;
      return;
    }

    if (!this.filters) return;

    this.first = 0;

    if (this.isReportMode) {
      this.tableFilterModel = {
        ...this.tableFilterModel,
        skip: 0,
        take: this.rows,
      };
    } else {
      this.currentIndex = 0;
      this.pageSize = this.rows;
    }

    this.loadData();
  }
  ngOnDestroy(): void {
    const saved = localStorage.getItem('cameraFilters');

    if (saved) {
      const parsed = JSON.parse(saved);

      // 🔥 remove ONLY work status (query-driven)
      delete parsed.workStatus;
      delete parsed.workStatuses;

      localStorage.setItem('cameraFilters', JSON.stringify(parsed));
    }

    // 🔹 Clear in-memory values
    this.selectedStatuses = '';
    this.selectedactive = true;

     if (this.autoStopTimer) {
    clearTimeout(this.autoStopTimer);
    this.autoStopTimer = null;
  }

    console.log('🧹 CameraGrid destroyed → workStatus cleared safely');
  }

  //  updated by Sivasankar K on 27/01/2026 for  paginator update

  onPageChange(event: any) {
    this.first = event.first;
    this.rows = event.rows;

    if (this.isReportMode) {
      this.tableFilterModel = {
        ...this.tableFilterModel,
        skip: event.first,
        take: event.rows,
      };
    } else {
      this.currentIndex = event.first;
      this.pageSize = event.rows;
    }

    this.loadData();
  }

  loadData() {
    const tf = this.tableFilterModel;
    //  alert(JSON.stringify(this.filters.statusTypes));
    const statusTypes = this.filters?.statusTypes ?? [];

    const hasLive = statusTypes.includes('LIVE');
    const hasCompleted = statusTypes.includes('COMPLETED');
    const hasAlert = statusTypes.includes('ALERT');

    let isActive: boolean | undefined;

    if (hasLive && hasCompleted) {
      isActive = undefined;
    } else if (hasAlert && hasCompleted) {
      isActive = undefined;
    } else if (hasLive && hasCompleted && hasAlert) {
      isActive = undefined;
    } else if (hasLive) {
      isActive = true;
    } else if (hasCompleted) {
      isActive = false;
    }
    this.cameraService
      .getAllCameras({
        divisionIds: this.filters?.divisionId
          ? this.filters.divisionId.split(',').filter((x) => x)
          : null,

        districtIds: this.filters?.districtId
          ? this.filters.districtId.split(',').filter((x) => x)
          : null,

        tenderId: this.filters?.tenderNumber || '',

        divisionName: '',
        districtName: '',

        mainCategory: this.filters?.mainCategory || '',
        subcategory: this.filters?.subCategory || '',

        workStatus: this.selectedStatuses || this.filters?.workStatus || '',
        tenderNumber: this.filters?.tenderNumber || '',
        contractorCompanyName: this.filters?.contractorCompanyName || '',

        channel: '',
        rtspUrl: '',
        liveUrl: '',
        // isActive: true,

        // isActive: isActive,
        isActive: this.selectedactive === undefined ? undefined : isActive,

        statusTypes: statusTypes,

        // View mode only
        //  type: this.chartType ? 'Camera' : 'Report',
        type: this.selectedAlerts
          ? 'Alert'
          : this.chartType
            ? 'Report'
            : 'Report',

        // skip: this.currentIndex,
        // take: this.pageSize,
        skip: this.isReportMode
          ? this.tableFilterModel.skip
          : this.currentIndex,

        take: this.isReportMode ? this.tableFilterModel.take : this.pageSize,

        SearchString: tf?.searchString || this.filters?.globalFilter || '',

        sorting: {
          fieldName: tf?.sorting?.fieldName || this.defaultSortField,
          sort:
            tf?.sorting?.sort || (this.defaultSortOrder === 1 ? 'ASC' : 'DESC'),
        },
      })
      .subscribe((res) => {
        this.total = res?.totalRecordCount || 0;

        console.log('Cameras loaded:', this.total);

        const data: CameraData[] = res?.data || [];

        const baseOptions = [6];

        if (this.total > 0 && this.total < 100) {
          this.rowsPerPageOptions = [...baseOptions];
        } else {
          this.rowsPerPageOptions = baseOptions;
        }

        // this.configurationList = data;
        this.configurationList = data.map((item: any) => ({
          ...item,

          latestVideoRecord: this.extractDateTimeFromVideoUrl(
            item.latestVideoRecord,
          ),
        }));

        const mapped = data.map((x: any) => {
          const url =
            x.liveUrl && x.liveUrl.endsWith('/') ? x.liveUrl : x.liveUrl + '/';

          return {
            ...x,

            isActive: x.isActive,
            isRtspValid: x.isRtspValid,
            liveUrl: url
              ? this.sanitizer.bypassSecurityTrustResourceUrl(url)
              : null,
            // latestVideoRecord:
            //   x.isActive === false && x.latestVideoRecord
            //     ? this.sanitizer.bypassSecurityTrustResourceUrl(
            //         x.latestVideoRecord,
            //       )
            //     : null,
            latestVideoRecord: x.latestVideoRecord
              ? this.sanitizer.bypassSecurityTrustResourceUrl(x.latestVideoRecord)
              : null,
            snapshotUrl: x.snapshotUrl || null,  
            _videoLoaded: false,                 
            rtspUrl: x.rtspUrl,
            rtmpUrl: x.rtmpUrl,
            error: x.isRtspValid
              ? ''
              : 'Camera is offline or stream unreachable',
            lastUpdated: new Date().toLocaleString(),
          };
        });

        this.alertCameras = mapped.filter((cam) => cam.tenderNumber);


        console.log('Camera Alerts:', this.alertCameras);
        this.cameras = mapped.filter((cam) => cam.isRtspLive);
        
              if (!this.instanceChecked) {
        this.checkInstanceStatus();
      }
       
      });

  }

  getStatusClass(status: string): string {
    if (!status) return '';

    switch (status.toLowerCase()) {
      case 'in-progress':
      case 'inprogress':
      case 'started':
        return 'status-inprogress';

      case 'not-started':
      case 'not started':
        return 'status-notstarted';

      case 'completed':
        return 'status-completed';

      case 'slow-progress':
      case 'slow progress':
        return 'status-slow';

      default:
        return 'status-default';
    }
  }

  moveCameraToAlerts(cam: DisplayCamera, errorMsg: string) {
    const msg = errorMsg.toLowerCase();

    if (
      msg.includes('timed out') ||
      msg.includes('unreachable') ||
      msg.includes('source of path') ||
      msg.includes('failed')
    ) {
      console.warn('Camera moved to Alerts:', cam.tenderNumber);

      if (!this.alertCameras.some((c) => c.tenderNumber === cam.tenderNumber)) {
        this.alertCameras.push(cam);
      }

      this.cameras = this.cameras.filter(
        (x) => x.tenderNumber !== cam.tenderNumber,
      );

      //    this.setVisibleCameras();
    }
  }

  changetype() {
      localStorage.setItem('cameraChartType', String(this.chartType));

    this.loadData();

  }

async toggleGlobalPlayMode() {
  const newMode = this.globalPlayMode === 'live' ? 'playback' : 'live';
  const action  = newMode === 'live' ? 'start' : 'stop';

  try {
    await fetch(`${environment.apiUrl}/Settings/MediaMtxAction?action=${action}`)
      .then(r => r.json());
  } catch (err) {
    console.error(`[Instance] MediaMtxAction failed:`, err);
  }

  this.globalPlayMode = newMode;
  localStorage.setItem('globalPlayMode', newMode); // ← ADD: store panrom

  this.alertCameras.forEach(cam => (cam as any)._videoLoaded = false);

  if (newMode === 'live') {
    this.messageService.add({
      severity: 'info',
      summary: 'Message',
      detail: 'Live has been Started. Please Wait For Few Seconds.',
      life: 8000
    });
    this.scheduleAutoStop();
  } else {
    if (this.autoStopTimer) {
      clearTimeout(this.autoStopTimer);
      this.autoStopTimer = null;
    }
    sessionStorage.removeItem('cameraAutoStopTarget');
    console.log('[Instance] Auto-stop cancelled — manually set to playback');
  }
}

openLiveStream(index?: number, camera?: any) {
    if (index !== undefined) {
      const payload = {
        cameras: this.cameras,
        selectedIndex: index,
         playMode: this.globalPlayMode, 
      };
      sessionStorage.setItem('liveViewerState', JSON.stringify(payload));

      this.state.setState(this.cameras, index);
      this.router.navigate(['/live-viewer']);
      return;
    }

    if (camera) {
      //  FIND the camera from this.cameras (camera-view model)
      const camFromCameraList = this.cameras.find(
        (c) => c.tenderNumber === camera.tenderNumber,
      );

      if (!camFromCameraList) {
        console.warn('Camera not found in cameras list:', camera.tenderNumber);
        return;
      }

      const payload = {
        cameras: [camFromCameraList], // ✅ SAME STRUCTURE
        selectedIndex: 0,
      };

      sessionStorage.setItem('liveViewerState', JSON.stringify(payload));
      this.state.setState(payload.cameras, 0);
      this.router.navigate(['/live-viewer']);
      return;
    }

    console.warn('openLiveStream called without index or camera data');
  }

  get totalCameras(): number {
    return this.total; 
  }

  get startRecord(): number {
    return this.totalCameras === 0 ? 0 : this.currentIndex + 1;
  }

  get endRecord(): number {
    return Math.min(this.currentIndex + this.pageSize, this.total);
  }

  nextPage() {
    if (this.currentIndex + this.pageSize < this.totalCameras) {
      this.currentIndex += this.pageSize;
      // this.setVisibleCameras();
      this.loadData();
    }
  }

  prevPage() {
    if (this.currentIndex - this.pageSize >= 0) {
      this.currentIndex -= this.pageSize;
      // this.setVisibleCameras();
      this.loadData();
    }
  }

  currentPage = 1;

  get totalPages(): number {
    return Math.ceil(this.totalCameras / this.pageSize);
  }

  goToFirst() {
    this.currentPage = 1;
    // this.setVisibleCameras();
  }

  goToPrev() {
    if (this.currentPage > 1) {
      this.currentPage--;
      // this.setVisibleCameras();
    }
  }

  goToNext() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      // this.setVisibleCameras();
    }
  }

  goToLast() {
    this.currentPage = this.totalPages;
    // this.setVisibleCameras();
  }

  onPageSizeChange() {
    this.currentPage = 1;
    //  this.setVisibleCameras();
  }

  changefilter(val: TableFilterModel) {
    this.tableFilterModel = {
      ...this.tableFilterModel,
      ...val,
    };

    //  Reset camera paging only for report
    if (this.isReportMode) {
      this.currentIndex = this.tableFilterModel.skip ?? 0;
    }

    this.loadData();
  }

  handleIconAction(event: any) {
    if (event.type === 'VIEW_CAMERA') {
      const camera = event.record;
      this.openLiveStream(undefined, camera);
    }
  }

  loadFiltersFromLocalStorage(): CameraFilter | null {
    const saved = localStorage.getItem('cameraFilters');
    return saved ? JSON.parse(saved) : null;
  }

  get isReportMode(): boolean {
    return !this.chartType;
  }

  openFullscreen(event: MouseEvent): void {
  event.stopPropagation();
  const btn     = event.currentTarget as HTMLElement;
  const wrapper = btn.closest('.video-wrapper') as HTMLElement;
  if (!wrapper) return;

  if (!document.fullscreenElement) {
    wrapper.requestFullscreen().catch(err =>
      console.warn('Fullscreen error:', err)
    );
  } else {
    document.exitFullscreen();
  }
}

}
