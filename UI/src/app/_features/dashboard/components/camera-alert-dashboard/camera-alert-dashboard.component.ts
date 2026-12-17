import {
  Component,
  OnInit,
  ViewChild,
  ElementRef,
  AfterViewInit,
  Input,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CameraFilter } from 'src/app/_models/dashboard.model';
import { CameraService } from 'src/app/_services/camera.service';
import { DashboardService } from 'src/app/_services/dashboard.service';
import { AppLayoutComponent } from 'src/app/layout/app.layout.component';
import { getBtnSeverity } from 'src/app/shared/commonFunctions';
import * as FileSaver from 'file-saver';

interface AlertCamera {
  tenderNumber: string;
  siteLocation: string;
  districtName: string;
  divisionName: string;
  snapshotTime: string;
  snapshotUrl: string;
  workStatus: string;
  mainCategory: string;
  subcategory: string;
  contractorName: string;
  workCommencementDate: string;
  workCompletionDate: string;
  snapshotAgeDays: number;
  // severity: 'online' | 'warning' | 'critical';
  severity: 'online' | 'warning' | 'moderate' | 'critical';
  progressPct: number;
}

@Component({
  selector: 'app-camera-alert-dashboard',
  templateUrl: './camera-alert-dashboard.component.html',
  styleUrls: ['./camera-alert-dashboard.component.scss'],
})
export class CameraAlertDashboardComponent implements OnInit, AfterViewInit {
  @ViewChild('donutCanvas') donutCanvasRef!: ElementRef<HTMLCanvasElement>;
  // @Input() filters!: CameraFilter;
  filters: CameraFilter = {};
  // ── Counts (from getDashboardCameraStatusCount) ──
  totalCameras = 0;
  onlineActive = 0;
  offlineOld = 0; // >2 days  (Critical)
  offlineNew = 0; // 0–2 days (Warning)
  onlinePct = 0;
  offlineModerate = 0;
  // ── List ──
  allCameras: AlertCamera[] = [];
  filteredCameras: AlertCamera[] = [];
  activeFilter: 'all' | 'critical' | 'warning' | 'moderate' | 'online' =
    'online';
  selectedStatuses: string = '';

  filterCount = 0;

  pageSize = 9;
  currentPage = 1;
  pagedCameras: AlertCamera[] = [];

  // ── Loading ──
  loading = true;

  defaultSortField = 'divisionName';
  defaultSortOrder = 1; // 1 = ASC, -1 = DESC
  expandedIndex: number | null = null;
  searchText: string = '';
  expandAll = false;

  sorting = {
    fieldName: this.defaultSortField,
    sort: this.defaultSortOrder === 1 ? 'ASC' : 'DESC',
  };

  constructor(
    private cameraService: CameraService,
    private dashboardService: DashboardService,
    private route: ActivatedRoute,
    private layout: AppLayoutComponent,
  ) {}

  ngOnInit(): void {
    this.loadAll();
  }

  ngAfterViewInit(): void {
    // canvas drawn after data arrives
  }

  loadAll(): void {
    this.loading = true;

    // ① Get total counts
    this.dashboardService
      .getDashboardCameraStatusCount({
        notStarted: '',
        startedButStilled: '',
        inProgress: '',
        slowProgress: '',
        completed: '',
        total: '',
      })
      .subscribe((res) => {
        const d = res?.data?.[0];
        if (d) {
          this.totalCameras = parseInt(d.total) || 0;
        }
      });
    // ② Get camera list (Alert type, all records)
    this.cameraService
      .getAllCameras({
        // divisionIds: null,
        divisionIds: this.filters?.divisionId
          ? this.filters.divisionId.split(',').filter((x) => x)
          : null,

        // districtIds: null,
        districtIds: this.filters?.districtId
          ? this.filters.districtId.split(',').filter((x) => x)
          : null,
        // tenderId: '',
        tenderId: this.filters?.tenderNumber || '',
        divisionName: '',
        districtName: '',
        // mainCategory: '',
        // subcategory: '',
        mainCategory: this.filters?.mainCategory || '',
        subcategory: this.filters?.subCategory || '',
        // workStatus: '',
        // tenderNumber: '',
        // contractorCompanyName: '',
        workStatus: this.selectedStatuses || this.filters?.workStatus || '',
        tenderNumber: this.filters?.tenderNumber || '',
        contractorCompanyName: this.filters?.contractorCompanyName || '',
        channel: '',
        rtspUrl: '',
        liveUrl: '',
        isActive: true,
        statusTypes: [],
        type: 'Alert',
        skip: 0,
        take: 1000, // get all
        // SearchString: '',
        SearchString: this.searchText?.trim() || '',
        // sorting: { fieldName: 'divisionName', sort: 'ASC' },
        sorting: {
          fieldName: this.sorting.fieldName,
          sort: this.sorting.sort,
        },
      })
      .subscribe((res) => {
        const data = res?.data || [];
        this.buildCameraList(data);
        this.loading = false;
        setTimeout(() => this.drawDonut(), 80);
      });
  }

  // ── Core classification logic ──
  getSnapshotAgeDays(snapshotTime: string): number {
    if (!snapshotTime) return 9999;
    // Format: "12-06-2026 10:05:01"  →  DD-MM-YYYY HH:mm:ss
    const parts = snapshotTime.split(' ');
    if (parts.length < 2) return 9999;
    const [dd, mm, yyyy] = parts[0].split('-');
    const time = parts[1];
    const d = new Date(`${yyyy}-${mm}-${dd}T${time}`);
    if (isNaN(d.getTime())) return 9999;
    return Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
  }

  // buildCameraList(data: any[]): void {
  //   const MAX_DAYS = 500;

  //   this.allCameras = data.map((cam) => {
  //     const age = this.getSnapshotAgeDays(cam.snapshotTime);

  //     let severity: AlertCamera['severity'];
  //     if (age === 0) {
  //       severity = 'online';
  //     } else if (age <= 2) {
  //       severity = 'warning';
  //     } else {
  //       severity = 'critical';
  //     }

  //     return {
  //       tenderNumber: cam.tenderNumber || '',
  //       siteLocation: cam.siteLocation || '',
  //       districtName: cam.districtName || '',
  //       divisionName: cam.divisionName || '',
  //       snapshotTime: cam.snapshotTime || '',
  //       snapshotUrl: cam.snapshotUrl || '',
  //       workStatus: cam.workStatus || '',
  //       snapshotAgeDays: age,
  //       severity,
  //       progressPct: Math.min(100, Math.round((age / MAX_DAYS) * 100)),
  //     };
  //   });

  //   // ── Derive counts from actual data ──
  //   this.onlineActive = this.allCameras.filter((c) => c.severity === 'online').length;
  //   this.offlineOld   = this.allCameras.filter((c) => c.severity === 'critical').length;
  //   this.offlineNew   = this.allCameras.filter((c) => c.severity === 'warning').length;

  //   // If backend total is 0, fallback to data length
  //   if (!this.totalCameras) this.totalCameras = this.allCameras.length;

  //   this.onlinePct = this.totalCameras > 0
  //     ? Math.round((this.onlineActive / this.totalCameras) * 100)
  //     : 0;

  //   // ── Default: show critical + warning (offline cameras) ──
  //   this.applyFilter('all');
  // }

  buildCameraList(data: any[]): void {
    const MAX_DAYS = 500;

    this.totalCameras = data.length; // Update totalCameras based on received data
    this.allCameras = data.map((cam) => {
      const age = this.getSnapshotAgeDays(cam.snapshotTime);

      // ✅ 4-bucket classification by days
      let severity: AlertCamera['severity'];
      if (age === 0) {
        severity = 'online';
      } else if (age <= 2) {
        severity = 'warning'; // Offline <48h
      } else if (age <= 10) {
        severity = 'moderate'; // Offline 3–10 days  ← replaces maintenance
      } else {
        severity = 'critical'; // Offline >10 days
      }

      return {
        tenderNumber: cam.tenderNumber || '',
        siteLocation: cam.siteLocation || '',
        districtName: cam.districtName || '',
        divisionName: cam.divisionName || '',
        snapshotTime: cam.snapshotTime || '',
        snapshotUrl: cam.snapshotUrl || '',
        workStatus: cam.workStatus || '',
        // Missing fields
        mainCategory: cam.mainCategory || '',
        subcategory: cam.subcategory || '',
        contractorName: cam.contractorName || '',
        workCommencementDate: cam.workCommencementDate || '',
        workCompletionDate: cam.workCompletionDate || '',

        snapshotAgeDays: age,
        severity,
        progressPct: Math.min(100, Math.round((age / MAX_DAYS) * 100)),
      };
    });

    // ✅ Counts — 4 buckets, no maintenance
    this.onlineActive = this.allCameras.filter(
      (c) => c.severity === 'online',
    ).length;
    this.offlineNew = this.allCameras.filter(
      (c) => c.severity === 'warning',
    ).length;
    this.offlineOld = this.allCameras.filter(
      (c) => c.severity === 'critical',
    ).length;
    this.offlineModerate = this.allCameras.filter(
      (c) => c.severity === 'moderate',
    ).length;

    if (!this.totalCameras) this.totalCameras = this.allCameras.length;

    this.onlinePct =
      this.totalCameras > 0
        ? Math.round((this.onlineActive / this.totalCameras) * 100)
        : 0;

    this.applyFilter('online'); // default: show critical list
    this.updatePage();
  }

  applyFilter(
    filter: 'all' | 'critical' | 'warning' | 'moderate' | 'online',
  ): void {
    this.activeFilter = filter;
    this.currentPage = 1;
    this.expandAll = false;
    this.expandedIndex = null;

    if (filter === 'all') {
      this.filteredCameras = [...this.allCameras]
        // .filter((c) => c.severity !== 'online')
        .sort((a, b) => b.snapshotAgeDays - a.snapshotAgeDays);
    } else if (filter === 'online') {
      this.filteredCameras = this.allCameras.filter(
        (c) => c.severity === 'online',
      );
    } else {
      this.filteredCameras = this.allCameras
        .filter((c) => c.severity === filter)
        .sort((a, b) => b.snapshotAgeDays - a.snapshotAgeDays);
    }

    this.updatePage();
  }

  // applyFilter(filter: 'all' | 'critical' | 'warning' | 'online'): void {
  //   this.activeFilter = filter;

  //   if (filter === 'all') {
  //     // Show only offline (critical + warning) by default — online are healthy
  //     this.filteredCameras = [...this.allCameras]
  //       .filter((c) => c.severity !== 'online')
  //       .sort((a, b) => b.snapshotAgeDays - a.snapshotAgeDays);
  //   } else if (filter === 'online') {
  //     this.filteredCameras = this.allCameras.filter((c) => c.severity === 'online');
  //   } else {
  //     this.filteredCameras = this.allCameras
  //       .filter((c) => c.severity === filter)
  //       .sort((a, b) => b.snapshotAgeDays - a.snapshotAgeDays);
  //   }
  // }

  // ── Donut canvas ──
  drawDonut(): void {
    const canvas = this.donutCanvasRef?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pct = this.onlinePct;
    const cx = 55,
      cy = 55,
      r = 42,
      lw = 10;
    const start = -Math.PI / 2;
    const end = start + (pct / 100) * 2 * Math.PI;

    ctx.clearRect(0, 0, 110, 110);

    // Track
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 2 * Math.PI);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = lw;
    ctx.stroke();

    // Fill
    if (pct > 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, start, end);
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  // ── Stat card click → filter list ──
  // onStatClick(type: 'online' | 'critical' | 'warning'): void {
  //   this.applyFilter(type);
  // }

  // ── Label helpers ──
  // getSeverityLabel(cam: AlertCamera): string {
  //   if (cam.severity === 'online') return 'Back online';
  //   if (cam.severity === 'warning') return 'Warning';
  //   return 'Critical';
  // }

  getSeverityLabel(cam: AlertCamera): string {
    if (cam.severity === 'online') return 'Online';
    if (cam.severity === 'warning') return 'Warning';
    if (cam.severity === 'moderate') return 'Moderate';
    return 'Critical';
  }

  getAgeLabel(cam: AlertCamera): string {
    if (cam.severity === 'online') return '';
    return `${cam.snapshotAgeDays} days`;
  }

  getBarLabel(cam: AlertCamera): string {
    return cam.severity === 'online' ? 'Status' : 'Offline duration';
  }

  get totalPages(): number {
    return Math.ceil(this.filteredCameras.length / this.pageSize);
  }

  get pageNumbers(): number[] {
    const total = this.totalPages;
    const cur = this.currentPage;
    const pages: number[] = [];

    // Show max 5 page buttons around current
    let start = Math.max(1, cur - 2);
    let end = Math.min(total, start + 4);
    if (end - start < 4) start = Math.max(1, end - 4);

    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  }

  get showingFrom(): number {
    return this.filteredCameras.length === 0
      ? 0
      : (this.currentPage - 1) * this.pageSize + 1;
  }

  get showingTo(): number {
    return Math.min(
      this.currentPage * this.pageSize,
      this.filteredCameras.length,
    );
  }

  // ── New property for moderate count ──

  updatePage(): void {
    const start = (this.currentPage - 1) * this.pageSize;
    this.pagedCameras = this.filteredCameras.slice(
      start,
      start + this.pageSize,
    );
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    this.updatePage();
  }

  onStatClick(type: 'online' | 'critical' | 'warning' | 'moderate'): void {
    this.applyFilter(type);
  }

  updateFilters(filters: CameraFilter) {
    console.log(' Dashboard received:', filters);

    // clone object to trigger change detection
    this.filters = { ...filters };
    this.loadAll();
  }

  updateFilterCount(count: number) {
    this.filterCount = count;
    this.layout.updateFilterCount(count);
    console.log('🎯 Active filter count:', count);
  }

  onSort(field: string) {
    this.expandAll = false;
    this.expandedIndex = null;

    if (this.sorting.fieldName === field) {
      this.sorting.sort = this.sorting.sort === 'ASC' ? 'DESC' : 'ASC';
    } else {
      this.sorting.fieldName = field;
      this.sorting.sort = 'ASC';
    }

    this.loadAll();
  }
  // toggleCard(index: number) {
  //   this.expandedIndex = this.expandedIndex === index ? null : index;
  // }
  toggleCard(index: number) {
    if (this.expandAll) {
      return;
    }

    this.expandedIndex = this.expandedIndex === index ? null : index;
  }

  toggleExpandAll() {
    this.expandAll = !this.expandAll;

    if (this.expandAll) {
      this.expandedIndex = null;
    }
  }

  getBtnSeverity(statusName: string) {
    return getBtnSeverity(statusName);
  }

  get exportFileName(): string {
    return 'Installed_Cameras';
  }

  private buildExportRows(): any[] {
    return this.filteredCameras.map((cam, index) => ({
      'S.No': index + 1,
      'Tender Number': cam.tenderNumber,
      'Site Location': cam.siteLocation,
      Division: cam.divisionName,
      District: cam.districtName,
      'Work Status': cam.workStatus,
      'Work Type': cam.mainCategory,
      'Sub Work Type': cam.subcategory,
      'Contractor Name': cam.contractorName,
      'Commencement Date': this.formatExportDate(cam.workCommencementDate),
      'Completion Date': this.formatExportDate(cam.workCompletionDate),
      'Last Snapshot Time': cam.snapshotTime,
      'Offline Duration':
        cam.severity === 'online' ? 'Online' : `${cam.snapshotAgeDays} days`,
      'Alert Severity': this.getSeverityLabel(cam),
    }));
  }

  private formatExportDate(dateStr: string): string {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const yyyy = d.getFullYear();
      return `${dd}/${mm}/${yyyy}`;
    } catch {
      return dateStr;
    }
  }

  // ── Matches DatatablePaginationComponent.saveAsExcelFile() exactly ──
  private saveAsExcelFile(buffer: any, fileName: string): void {
    const EXCEL_TYPE =
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8';
    const EXCEL_EXTENSION = '.xlsx';
    const data: Blob = new Blob([buffer], { type: EXCEL_TYPE });
    FileSaver.saveAs(data, fileName + EXCEL_EXTENSION);
  }

  // ── Matches DatatablePaginationComponent.exportExcel() pattern exactly ──
  exportExcel(): void {
    import('xlsx').then((xlsx) => {
      const rows = this.buildExportRows();
      const worksheet = xlsx.utils.json_to_sheet(rows);

      // Column widths
      worksheet['!cols'] = [
        { wch: 6 }, // S.No
        { wch: 45 }, // Tender Number
        { wch: 22 }, // Site Location
        { wch: 18 }, // Division
        { wch: 18 }, // District
        { wch: 22 }, // Work Status
        { wch: 18 }, // Work Type
        { wch: 28 }, // Sub Work Type
        { wch: 28 }, // Contractor Name
        { wch: 18 }, // Commencement Date
        { wch: 18 }, // Completion Date
        { wch: 22 }, // Last Snapshot Time
        { wch: 16 }, // Offline Duration
        { wch: 14 }, // Alert Severity
      ];

      const workbook = {
        Sheets: { data: worksheet },
        SheetNames: ['data'],
      };

      const excelBuffer: any = xlsx.write(workbook, {
        bookType: 'xlsx',
        type: 'array',
      });

      this.saveAsExcelFile(
        excelBuffer,
        this.exportFileName + '_Report_' + new Date().getTime(),
      );
    });
  }

  // ── Matches DatatablePaginationComponent.exportPdf() pattern exactly ──
  exportPdf(): void {
    const totalPagesExp = '{total_pages_count_string}';
    const fileName = this.exportFileName;
    const rows = this.buildExportRows();
    const exportColumns = Object.keys(rows[0] || {}).map((key) => ({
      title: key,
      dataKey: key,
    }));

    import('jspdf').then((jsPDF) => {
      import('jspdf-autotable').then(() => {
        const doc = new jsPDF.default('l', 'px', 'a3');

        // First autoTable — data table (matches shared component pattern)
        (doc as any).autoTable(exportColumns, rows);

        // Second autoTable — header/footer (matches shared component pattern exactly)
        (doc as any).autoTable({
          willDrawPage: function (data: any) {
            doc.setFontSize(20);
            doc.setTextColor(40);
            doc.text(fileName + ' Report', data.settings.margin.left, 20);
          },
          didDrawPage: function (data: any) {
            var str = 'Page ' + (doc as any).internal.getNumberOfPages();
            if (typeof doc.putTotalPages === 'function') {
              str = str + ' of ' + totalPagesExp;
            }
            doc.setFontSize(10);
            var pageSize = doc.internal.pageSize;
            var pageHeight = pageSize.height
              ? pageSize.height
              : pageSize.getHeight();
            doc.text(str, data.settings.margin.left, pageHeight - 10);
          },
          theme: 'striped',
        });

        if (typeof doc.putTotalPages === 'function') {
          doc.putTotalPages(totalPagesExp);
        }

        doc.setProperties({
          title: fileName + '_Report',
        });

        doc.save(fileName + '_Report_' + new Date().getTime() + '.pdf');
      });
    });
  }

  onPaginatorChange(event: any): void {
    this.expandAll = false;
    this.expandedIndex = null;
    this.pageSize = event.rows;
    this.currentPage = Math.floor(event.first / event.rows) + 1;
    this.updatePage();
  }
}
