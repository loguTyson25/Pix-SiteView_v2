import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CookieService } from 'ngx-cookie-service';
import { MenuItem, SortEvent } from 'primeng/api';
import { Subscription } from 'rxjs';
import { SuccessStatus } from 'src/app/_models/ResponseStatus';
import { DashboardRecordCountCardModel } from 'src/app/_models/dashboard.model';
import {
  ColumnSearchModel,
  MBookFilterModel,
  TableFilterModel,
  TenderFilterModel,
} from 'src/app/_models/filterRequest';
import { DashboardService } from 'src/app/_services/dashboard.service';
import { MBookService } from 'src/app/_services/mbook.service';
import { TenderService } from 'src/app/_services/tender.service';
import { ProductService } from 'src/app/demo/service/product.service';
import { LayoutService } from 'src/app/layout/service/app.layout.service';
import { privileges } from 'src/app/shared/commonFunctions';
import { AppLayoutComponent } from 'src/app/layout/app.layout.component';
import { Templateservice } from 'src/app/_services/templates.service';
import { CameraFilter } from 'src/app/_models/dashboard.model';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
})
export class DashboardComponent {
  filters: CameraFilter = {};
  filterCount = 0;
  @Input() showFilter = false;
  // @Output() closeFilterEvent = new EventEmitter<void>();

  butnOptions: any[] = [
    { name: 'Current yr', value: 'CURRENT' },
    { name: 'Past yr', value: 'PAST_YR' },
    { name: 'Past 5 yrs', value: 'PAST_5_YR' },
  ];
  selectedOptions: any[] = ['PAST_5_YR'];
  // yearList: string[] = [new Date().getFullYear().toString()];

 yearList = Array.from({ length: 5 }, (_, i) =>
    (new Date().getFullYear() - 4 + i).toString(),
  );
 
  userPermissions!: string[];


  privleges = privileges;
  recordCount!: DashboardRecordCountCardModel;
  constructor(
    public layoutService: LayoutService,
    private cookieService: CookieService,
    private dashboardService: DashboardService,
    private layout: AppLayoutComponent,
    private service: Templateservice
  ) {}

  changeyear() {
    localStorage.setItem(
      'selectedYearOptions',
      JSON.stringify(this.selectedOptions)
    );

    this.yearList = [];

    if (this.selectedOptions.includes('PAST_5_YR')) {
      var startyear = new Date().getFullYear() - 5;
      var currentyear = new Date().getFullYear();
      for (var i = startyear + 1; i <= currentyear; i++) {
        this.yearList = [...this.yearList, i.toString()];
      }
    } else if (this.selectedOptions.includes('PAST_YR')) {
      this.yearList = [
        ...this.yearList,
        (new Date().getFullYear() - 1).toString(),
      ];
    }
    if (this.selectedOptions.includes('CURRENT')) {
      this.yearList = [...this.yearList, new Date().getFullYear().toString()];
    }
    if (this.selectedOptions && this.selectedOptions.length == 0) {
      this.yearList = [new Date().getFullYear().toString()];
    }
    this.yearList = this.yearList.filter(
      (item, i, arr) => arr.findIndex((t) => t === item) === i
    );
    this.getcountdata();
  }
  ngOnInit() {
    this.layout.filterState$.subscribe((value) => {
      this.showFilter = value;
    });

    this.getcountdata();
    const privillage: any = this.cookieService.get('privillage');

    if (privillage) {
      this.userPermissions = privillage.split(',');
    }
    const storedOptions = localStorage.getItem('selectedYearOptions');
    if (storedOptions) {
      try {
        console.log('storedOptions:', storedOptions);
        this.selectedOptions = JSON.parse(storedOptions);
      } catch {
        this.selectedOptions = ['CURRENT'];
      }
    }
    this.changeyear();
  }
  getcountdata() {
    this.dashboardService
      .getDashboardRecordCount({
        departmentIds: null,
        divisionIds: null,
        year: this.yearList,
        costOrCount: 'COUNT',
        selectionType: null,
      })
      .subscribe(
        (x) => {
          this.recordCount = x.data;
        },
        (error) => {}
      );
  }
  getPerm(privleges: string | string[]) {
    if (typeof privleges == 'string') {
      return this.userPermissions.includes(privleges);
    } else if (typeof privleges == 'object') {
      return this.userPermissions.find((x) => privleges.includes(x));
    } else {
      return true;
    }
  }

  closeFilter() {
    this.layout.closeFilterPanel();
  }

  updateFilters(filters: CameraFilter) {
    console.log(' Dashboard received:', filters);

    // clone object to trigger change detection
    this.filters = { ...filters };
  }

    updateFilterCount(count: number) {
  this.filterCount = count;
   this.layout.updateFilterCount(count);
  console.log('🎯 Active filter count:', count);
}
}
