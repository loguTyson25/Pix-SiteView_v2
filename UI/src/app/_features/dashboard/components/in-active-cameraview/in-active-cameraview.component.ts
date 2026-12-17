import {
  Component,
  OnInit,
  AfterViewInit,
  QueryList,
  ViewChildren,
  ElementRef,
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
  DashboardCameraModel,
} from 'src/app/_models/dashboard.model';
import { GeneralService } from 'src/app/_services/general.service';
import { Actions, Column } from 'src/app/_models/datatableModel';
import { TableFilterModel } from 'src/app/_models/filterRequest';
import { InputSwitchModule } from 'primeng/inputswitch';
import { AppLayoutComponent } from 'src/app/layout/app.layout.component';

declare var WebRtcStreamer: any;

type DisplayCamera = {
  divisionName: string;
  districtName: string;
  workStatus: string;
  tenderNumber: string;

  liveUrl: SafeResourceUrl | null;
  rtspUrl: string;
  rtmpUrl?: string;

  latestVideoRecord?: SafeResourceUrl | null;
  latestSnapshot?: {
    snapshotUrl: string;
    snapshotTime: string;
  };
  _videoLoaded?: boolean;     
  error: string;
  lastUpdated: string;
  contractorCompanyName: string;
};


@Component({
  selector: 'app-in-active-cameraview',
  templateUrl: './in-active-cameraview.component.html',
  styleUrls: ['./in-active-cameraview.component.scss'],
})
export class InActiveCameraviewComponent implements OnInit, OnChanges {
  @Input() filters!: CameraFilter;
    filterCount = 0;

  searchableColumns!: string[];

  cameras: DisplayCamera[] = [];
  visibleCameras: DisplayCamera[] = [];
  headerTitle: string = '';
  pageSize = 9;
  currentIndex = 0;
  domReset = false;

  chartType: boolean = true;

  isActiveFilter: boolean = true;

  // false = Report, true = Camera

  Loadcamera: boolean = true;

  cols: Column[] = [];
  configurationList: CameraData[] = [];
  actions: Actions[] = [];
  title: string = 'M-Book';
  first: number = 0;
  rows: number = 25;
  total: number = 0;
  defaultSortField: string = 'tenderNumber';
  defaultSortOrder: number = 1;
  filtermodel!: DashboardCameraModel;
  tableFilterModel!: TableFilterModel;
  showToggle: boolean = true;

  constructor(
    private cameraService: CameraService,
    private sanitizer: DomSanitizer,
    private router: Router,
    private route: ActivatedRoute,
    private state: GeneralService,
    public layout: AppLayoutComponent
  ) {}

  workStatus: any;
  selectedStatuses: string = '';
  alertCameras: DisplayCamera[] = [];
  selectedAlerts: string = '';

  ngOnInit() {
    const savedFilters = this.loadFiltersFromLocalStorage();

    if (savedFilters) {
      console.log('CameraGrid loaded saved filters:', savedFilters);

      this.filters = savedFilters;
    }

    setInterval(
      () => {
        window.location.reload();
      },
      20 * 60 * 1000,
    );
    this.chartType = false;

    this.route.queryParams.subscribe((params: any) => {
      // this.selectedStatuses = params['Status'] || '';
      this.selectedAlerts = params['Alerts'] || '';
         if (this.selectedAlerts === 'InActive') {
  this.headerTitle = 'Completed Cameras';
}


         if (params['isActive'] !== undefined) {
    this.isActiveFilter = params['isActive'] === 'false' ? false : true;
  }

      this.chartType = params['chartType'] === 'true';


      //  Build header text
      // if (this.selectedAlerts.toLowerCase() === 'alerts') {
      //   this.headerTitle = 'Disconnected Camera';
      //   this.showToggle = false;
      // } else if (this.selectedStatuses) {
      //   this.showToggle = false;
      //   this.headerTitle = this.selectedStatuses + ' Works';
      // }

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
      {
        field: 'rtspUrl',
        header: 'Came View',
        isIconButton: true,
        actionType: 'VIEW_CAMERA',

        getIcon: (row: any) => {
        
          if (row.isActive === false) {
           
          }

  return 'pi pi-video';
        },

        getTooltip: (row: any) => {
    

          if (row.isActive === false) {
           
          }

          return 'Playback';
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
        field: 'contractorCompanyName',
        header: 'Contactor Company Name',
        sortablefield: 'contractorCompanyName',
        isSearchable: true,
        isAnchortagforFilter: true,
      },
      {
        field: 'workCommencementDate',
        header: 'Commentcement Date',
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
         {
        field: 'completedDate',
        header: 'Actual Completion Date',
        sortablefield: 'completedDate',
        isSortable: true,
        isSearchable: true,
      },
    ];
  }

  // ngOnChanges() {
  //   if (this.Loadcamera) {
  //     this.Loadcamera = false;
  //     return;
  //   }
  //   if (!this.filters) return;

  //   this.tableFilterModel = {
  //     ...this.tableFilterModel,
  //     skip: 0,
  //     take: this.rows,
  //   };

  //   this.currentIndex = 0; // reset camera paging

  //   this.loadData();
  // }

  ngOnChanges() {
  if (!this.filters) return;

  this.currentIndex = 0;
  this.loadData();
}

loadData() {
  const tf = this.tableFilterModel;
  // const statusTypes = this.filters?.statusTypes ?? [];
  this.cameraService.getAllCameras({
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
    workStatus: this.filters?.workStatus || this.selectedStatuses || '',
    tenderNumber: this.filters?.tenderNumber || '',
    contractorCompanyName:this.filters?.contractorCompanyName|| '',
    channel: '',
    rtspUrl: '',
    liveUrl: '',
    isActive: this.isActiveFilter,
    statusTypes: [],

    // 🔑 IMPORTANT: backend expects this
    type: this.selectedAlerts ? 'Report' : 'Report',

    skip: this.currentIndex,
    take: this.pageSize,

    SearchString: tf?.searchString || this.filters?.globalFilter || '',

    sorting: {
      fieldName: tf?.sorting?.fieldName || this.defaultSortField,
      sort: tf?.sorting?.sort || (this.defaultSortOrder === 1 ? 'ASC' : 'DESC'),
    },
  })
  .subscribe(res => {
    const data = res?.data ?? [];
    this.total = res?.totalRecordCount ?? 0;

    /* ---------------- REPORT TABLE ---------------- */
    this.configurationList = data;

    /* ---------------- CAMERA GRID ---------------- */
    const mapped: DisplayCamera[] = data.map((x: any) => ({
      divisionName: x.divisionName,
      districtName: x.districtName,
      workStatus: x.workStatus,
      tenderNumber: x.tenderNumber,

      rtspUrl: x.rtspUrl,
      rtmpUrl: x.rtmpUrl,

      liveUrl: x.liveUrl
        ? this.sanitizer.bypassSecurityTrustResourceUrl(
            x.liveUrl.endsWith('/') ? x.liveUrl : `${x.liveUrl}/`
          )
        : null,

      latestVideoRecord: x.latestVideoRecord
        ? this.sanitizer.bypassSecurityTrustResourceUrl(x.latestVideoRecord)
        : null,

      latestSnapshot: x.latestSnapshot ?? null,
      _videoLoaded: false,  
      error: x.isRtspValid
        ? ''
        : 'Camera is offline or stream unreachable',

      lastUpdated: new Date().toLocaleString(),
    }));

    // /* ---------------- FILTER LOGIC ---------------- */
    this.alertCameras = mapped.filter(c => c.error);
    this.cameras = mapped.filter(c => !c.error || c.error);

    this.visibleCameras =
      this.selectedAlerts?.toLowerCase() === 'alerts'
        ? this.alertCameras
        : this.cameras;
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
    this.loadData();

    if (this.chartType) {
      setTimeout(() => {}, 300);
    }
  }

  

  openLiveStream(index?: number, camera?: any) {
    if (index !== undefined) {
      const payload = {
        cameras: this.cameras,
        selectedIndex: index,
      };

      sessionStorage.setItem('liveViewerState', JSON.stringify(payload));

      this.state.setState(this.cameras, index);
      this.router.navigate(['in-active-camera-popup']);
      return;
    }

    if (camera) {
      const singleCam = [camera];

      const payload = {
        cameras: singleCam,
        selectedIndex: 0,
      };

      sessionStorage.setItem('liveViewerState', JSON.stringify(payload));
      // alert(JSON.stringify(payload));
      this.state.setState(singleCam, 0);
      this.router.navigate(['/in-active-camera-popup']);
      return;
    }

    console.warn('openLiveStream called without index or camera data');
  }

  get totalCameras(): number {
    return this.total; // ✅ backend total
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

updateFilters(filters: CameraFilter) {
  this.filters = { ...filters };

  // 🔴 Force inactive cameras
  this.isActiveFilter = false;

  this.currentIndex = 0;
  this.loadData();
}

  updateFilterCount(count: number) {
  this.filterCount = count;
   this.layout.updateFilterCount(count);
  console.log('🎯 Active filter count:', count);
}
onVideoLoaded(item: DisplayCamera) {
  // Metadata loaded, keep snapshot visible
}

onVideoPlaying(item: DisplayCamera) {
  // Hide snapshot only after the first frame starts playing
  item._videoLoaded = true;
}

onVideoError(item: DisplayCamera) {
  // Keep snapshot visible if video fails
  item._videoLoaded = false;
}
}
