import {
  Component,
  ElementRef,
  OnInit,
  ViewChild,
  EventEmitter,
  Output,
  Input,
  HostListener,
} from '@angular/core';
import { MenuItem, MessageService } from 'primeng/api';
import { LayoutService } from './service/app.layout.service';
import { UserModel } from '../_models/user';
import { getUserDetails } from '../state/actions/auth.actions';
import { AccountService } from '../_services/account.service';
import { ActivatedRoute, Router, RouterStateSnapshot } from '@angular/router';
import { ThemeService } from 'src/app/_services/theme.service';
import { DashboardRecordCountCardModel } from '../_models/dashboard.model';
import { CameraService } from 'src/app/_services/camera.service';
import {
  dateconvertion,
  dateconvertionwithOnlyDate,
  privileges,
} from 'src/app/shared/commonFunctions';
import { GeneralService } from '../_services/general.service';
import { BrandingService } from '../_services/branding.service';

@Component({
  selector: 'app-topbar',
  templateUrl: './app.topbar.component.html',
  styleUrls: ['./app.topbar.component.scss'],
})
export class AppTopBarComponent implements OnInit {
  items!: MenuItem[];
  user!: UserModel;
  showSettings: boolean = false;
  settingsItems: MenuItem[] = [];

  alertCount: number = 0;
  inactiveCount: number = 0;
  privleges = privileges;

  @ViewChild('settingsWrapper') settingsWrapper!: ElementRef;

  @ViewChild('menubutton') menuButton!: ElementRef;

  @ViewChild('topbarmenubutton') topbarMenuButton!: ElementRef;

  @ViewChild('topbarmenu') menu!: ElementRef;

  @Output() filterClick = new EventEmitter<void>();

  @Input() recordCount!: DashboardRecordCountCardModel;
  @Input() filterCount: number = 0;
  privlegess = privileges;

  constructor(
    public layoutService: LayoutService,
    private accountService: AccountService,
    private messageService: MessageService,
    private router: Router,
    private route: ActivatedRoute,
    private themeService: ThemeService,
    private cameraService: CameraService,
    public brand: BrandingService,
  ) {}
  ngOnInit(): void {
    this.user = this.accountService.userValue;
    this.items = [
      {
        label: 'Profile',
        icon: 'pi pi-fw pi-user-edit',
        routerLink: ['/configuration'],
      },
      {
        label: 'Logout',
        icon: 'pi pi-fw pi-sign-out',
        command: (e) => this.log(e),
      },
    ];
    // this.loadAlertCount();
    this.loadInactivedataCount();
  }
  log(e: any) {
    this.cameraService.stopLiveStreamOnLogout();
 
    this.accountService.logout();

    const returnUrl = this.router.url;
    this.router.navigate(['/auth/login'], {
      //queryParams: { returnUrl: returnUrl },
    });
  }

  goToDashboard() {
    this.router.navigate(['/']);
  }

  openFilter() {
    this.filterClick.emit();
  }
  openSettings() {}

  isActive(url: string): boolean {
    return this.router.url.startsWith(url);
  }

  // toggleSettingsDropdown() {
  //   event.stopPropagation();
  //   this.showSettings = !this.showSettings;
  // }

  toggleSettingsDropdown(event: MouseEvent) {
    event.stopPropagation();
    this.showSettings = !this.showSettings;
  }

  navigateToUserCreate() {
    this.router.navigate(['/user']);
    this.showSettings = false;
  }

  toggleTheme() {
    this.themeService.toggle();
  }

  isDark() {
    return this.themeService.isDark();
  }

  TimeConfig() {
    this.router.navigate(['/Time-Config']);
    this.showSettings = false;
  }

  openBranding() {
    this.router.navigate(['/configuration/branding']);
    this.showSettings = false;
  }

  /** "Super Admin" -> "SA", for the avatar circle. */
  get initials(): string {
    const first = (this.user?.firstName || '').trim();
    const last = (this.user?.lastName || '').trim();
    const letters = (first[0] || '') + (last[0] || first[1] || '');
    return letters.toUpperCase() || '?';
  }

  Alert() {
    this.loadAlertCount();
    this.router.navigate(['/CamAlert-viewer'], {
      queryParams: {
        Alerts: 'Alert',
        //  statusTypes: 'ALERT',
        // chartType: true,
      },
    });
  }
  isDashboardActive(): boolean {
    return this.router.url === '/';
  }
  loadAlertCount() {
    this.cameraService
      .getAllCameras({
        divisionIds: null,
        districtIds: null,
        tenderId: '',
        divisionName: '',
        districtName: '',
        mainCategory: '',
        subcategory: '',
        workStatus: '',
        tenderNumber: '',
        channel: '',
        rtspUrl: '',
        liveUrl: '',
        isActive: true,
        type: '',
        statusTypes: [],
        skip: 0,
        take: 10000,
        SearchString: '',
        sorting: {
          fieldName: 'divisionName',
          sort: 'DESC',
        },
      })
      .subscribe({
        next: (res) => {
          this.alertCount = res?.totalRecordCount || 0;
          console.log('🔔 Alert count:', this.alertCount);
        },
        error: (err) => {
          console.error('Failed to load alert count', err);
          this.alertCount = 0;
        },
      });
  }

  inactivedata() {
    this.router.navigate(['/in-active-camera'], {
      queryParams: {
        Alerts: 'InActive',
        isActive: 'false',
        // chartType: true,
      },
    });
  }

  loadInactivedataCount() {
    this.cameraService
      .getAllCameras({
        divisionIds: null,
        districtIds: null,
        tenderId: '',
        divisionName: '',
        districtName: '',
        mainCategory: '',
        subcategory: '',
        workStatus: '',
        tenderNumber: '',
        channel: '',
        rtspUrl: '',
        liveUrl: '',
        isActive: false,
        type: 'Report',
        statusTypes: [],
        skip: 0,
        take: 10000,
        SearchString: '',
        sorting: {
          fieldName: 'tenderNumber',
          sort: 'DESC',
        },
      })
      .subscribe({
        next: (res) => {
          this.inactiveCount = res?.totalRecordCount || 0;
          console.log('🔔 Alert count:', this.inactiveCount);
        },
        error: (err) => {
          console.error('Failed to load alert count', err);
          this.inactiveCount = 0;
        },
      });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (
      this.showSettings &&
      this.settingsWrapper &&
      !this.settingsWrapper.nativeElement.contains(event.target)
    ) {
      this.showSettings = false;
    }
  }

setPrivileges() {
  // alert(JSON.stringify(this.privleges));
  this.router.navigateByUrl('configuration/role/privileges');
   this.showSettings = false;
}
}
