import { LayoutService } from 'src/app/layout/service/app.layout.service';
import { Component ,Input, Output, EventEmitter } from '@angular/core';
import { CookieService } from 'ngx-cookie-service';
import { MenuItem, SortEvent } from 'primeng/api';
import { Subscription } from 'rxjs';
import { SuccessStatus } from 'src/app/_models/ResponseStatus';
import { DashboardRecordCountCardModel } from 'src/app/_models/dashboard.model';
import { DashboardService } from 'src/app/_services/dashboard.service';
import { MBookService } from 'src/app/_services/mbook.service';
import { TenderService } from 'src/app/_services/tender.service';
import { ProductService } from 'src/app/demo/service/product.service';
import { privileges } from 'src/app/shared/commonFunctions';
import { AppLayoutComponent } from 'src/app/layout/app.layout.component';
import { Templateservice } from 'src/app/_services/templates.service';
import { CameraFilter,CameraFilterStorage } from 'src/app/_models/dashboard.model';
import { FormsModule } from '@angular/forms';
import { ViewChildren, QueryList } from '@angular/core';
import { Dropdown } from 'primeng/dropdown';



@Component({
  selector: 'app-filter-panel',
  templateUrl: './filter-panel.component.html',
  styleUrls: ['./filter-panel.component.scss']
})
export class FilterPanelComponent {
private queryParamApplied = false;

@Input() filters!: CameraFilter;
@Input() showFilter = false;    
@Output() filtersChanged = new EventEmitter<CameraFilter>();
@Output() filterCountChanged = new EventEmitter<number>();
@ViewChildren('divisionMS') divisionMS!: QueryList<any>;
@ViewChildren('districtMS') districtMS!: QueryList<any>;
@ViewChildren('categoryMS') categoryMS!: QueryList<any>;
@ViewChildren('subCategoryMS') subCategoryMS!: QueryList<any>;
@ViewChildren('statusMS') statusMS!: QueryList<any>;
@ViewChildren('tenderMS') tenderMS!: QueryList<any>;
@ViewChildren('statusTypeMS') statusTypeMS!: QueryList<any>;
@ViewChildren('contractorMs') contractorMs!: QueryList<any>;

   constructor(
      public layoutService: LayoutService,
      private cookieService: CookieService,
      private dashboardService: DashboardService,
      private layout: AppLayoutComponent,
       private service: Templateservice,
  
    ) {}

  // filters: CameraFilter = {};
    category = '';
    subcategory = '';
    workStatus = '';
    tenderNumber = '';
    divisionName = '';  
    districtName = '';
    contractorCompanyName = '';
  
    userPermissions!: string[];
    divisionList: any[] = [];
    divisionid: string | null = null;
    districtList: any[] = [];
    districtid: string | null = null;
    WorkCategoryList: any[] = [];
    subCategoryList: any[] = [];
    workStatusList: any[] = [];
    TenderNumberList: any[] = [];
    contractorCompanyNameList:any[]=[];
    globalSearch_string: string | null = null;
  
divisionIds: string[] = [];
districtIds: string[] = [];
categories: string[] = [];
subcategories: string[] = [];
workStatuses: string[] = [];
tenderNumbers: string[] = [];
contractorCompanyNames: string[] = [];

// UI multiselect
statusTypes: ('LIVE' | 'COMPLETED' | 'ALERT')[] = [];


statusTypeOptions = [
  { label: 'Live', value: 'LIVE' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Alert', value: 'ALERT' }
];

 ngOnInit() {

const saved = this.loadFiltersFromLocalStorage();

if (saved) {

  // API model
  this.divisionid   = saved.divisionId ?? null;
  this.districtid   = saved.districtId ?? null;
  this.category     = saved.mainCategory ?? '';
  this.subcategory  = saved.subCategory ?? '';
  this.workStatus   = saved.workStatus ?? '';
  this.tenderNumber = saved.tenderNumber ?? '';
  this.contractorCompanyName = saved.contractorCompanyName ?? '';

  this.statusTypes = saved.statusTypes ?? [];
  this.onStatusTypeChange(); 

  // UI model
  this.divisionIds   = saved.divisionIds || [];
  this.districtIds   = saved.districtIds || [];
  this.categories    = saved.categories || [];
  this.subcategories = saved.subcategories || [];
  this.workStatuses  = saved.workStatuses || [];
  this.tenderNumbers = saved.tenderNumbers || [];
  this.contractorCompanyNames = saved.contractorCompanyNames || [];


  // reload chains
  this.loadDistrict(this.divisionid);
  this.loadWorkCategory(this.divisionid, this.districtid);
  this.loadSubWorkType(this.divisionid, this.districtid, this.category);
  this.loadWorkStatus(this.divisionid, this.districtid, this.category, this.subcategory);
  this.loadTenderNumber(this.divisionid, this.districtid, this.category, this.subcategory, this.workStatus);
  this.loadCompanyName(this.divisionid, this.districtid, this.category, this.subcategory, this.workStatus,this.tenderNumber);

  setTimeout(() => {
    this.updateCameraFilters();
  }, 300);
}

    this.loadDivision();
     this.initializeTableFilters();


      // ✅ THIS FIXES YOUR POPUP
  this.layout.filterState$.subscribe(value => {
    this.showFilter = value;
  });

  }

//   ngOnChanges() {
//   if (!this.filters) return;

//   // ✅ push incoming values into form controls
//   this.divisionid   = this.filters.divisionId || null;
//   this.districtid   = this.filters.districtId || null;
//   this.category     = this.filters.mainCategory || '';
//   this.subcategory  = this.filters.subCategory || '';
//   this.workStatus   = this.filters.workStatus || '';
//   this.tenderNumber = this.filters.tenderNumber || '';
//   this.contractorCompanyName = this.filters.contractorCompanyName || '';
//   this.statusTypes = this.filters.statusTypes || [];


//   console.log('✅ Filter panel pre-filled from status card:', this.filters);
//   alert(JSON.stringify(this.filters));
// }

// ngOnChanges() {
//   if (!this.filters) return;

//   // ✅ Sync incoming filters to UI
//   this.divisionid   = this.filters.divisionId || null;
//   this.districtid   = this.filters.districtId || null;
//   this.category     = this.filters.mainCategory || '';
//   this.subcategory  = this.filters.subCategory || '';
//   this.workStatus   = this.filters.workStatus || '';
//   this.tenderNumber = this.filters.tenderNumber || '';
//   this.contractorCompanyName = this.filters.contractorCompanyName || '';
//   this.statusTypes  = this.filters.statusTypes || [];

//   // 🔥 THIS IS THE FIX
//   // Save ONLY when workStatus comes from query params
//   if (this.workStatus && !this.queryParamApplied) {
//     this.queryParamApplied = true;

//     const payload: CameraFilter = {
//       ...this.filters
//     };

//     this.saveFiltersToLocalStorage(payload);

//     console.log('✅ Query param workStatus saved to localStorage:', payload);
//   }
// }



ngOnChanges() {
  if (!this.filters) return;

  // ✅ Sync incoming filters to UI
  this.divisionid   = this.filters.divisionId || null;
  this.districtid   = this.filters.districtId || null;
  this.category     = this.filters.mainCategory || '';
  this.subcategory  = this.filters.subCategory || '';
  this.workStatus   = this.filters.workStatus || '';
  this.tenderNumber = this.filters.tenderNumber || '';
  this.contractorCompanyName = this.filters.contractorCompanyName || '';
  this.statusTypes  = this.filters.statusTypes || [];

  // ✅ ONLY update workStatus from query params
  if (this.workStatus && !this.queryParamApplied) {
    this.queryParamApplied = true;
    this.mergeWorkStatusIntoLocalStorage(this.workStatus);
  }
}
private mergeWorkStatusIntoLocalStorage(workStatus: string) {
  const saved = localStorage.getItem('cameraFilters');

  if (!saved) {
    // If nothing exists, create minimal storage
    localStorage.setItem(
      'cameraFilters',
      JSON.stringify({ workStatus })
    );
    return;
  }

  const parsed = JSON.parse(saved);

  // 🔥 ONLY update workStatus
  parsed.workStatus = workStatus;

  localStorage.setItem('cameraFilters', JSON.stringify(parsed));

  console.log('✅ workStatus merged into localStorage:', workStatus);
}

loadDivision() {
  this.service.GetAllDivision().subscribe({
    next: (res) => {
      if (res?.status === 'SUCCESS') {
        this.divisionList = res.data || [];
      } else {
        this.divisionList = [];
      }
    },
    error: (err) => console.error('Error loading division list', err),
  });
}


  loadDistrict(divisionId: string | null | undefined): Promise<void> {
    return new Promise((resolve, reject) => {
      this.service.GetAllDistrict(divisionId || '').subscribe({
        next: (res) => {
          this.districtList = res?.status === 'SUCCESS' ? res.data || [] : [];
          resolve();
        },
        error: (err) => {
          console.error('Error loading district list', err);
          reject(err);
        },
      });
    });
  }



  loadWorkCategory(
    divisionId: string | null | undefined,
    districtId: string | null | undefined
  ) {
    this.service.GetAllWorkType(divisionId || '', districtId || '').subscribe({
    next: (res) => {
      if (res?.status === 'SUCCESS') {
        this.WorkCategoryList = res.data || [];
      } else {
        this.WorkCategoryList = [];
      }
    },
    error: (err) => console.error('Error loading division list', err),
  });
}




loadSubWorkType(
    divisionId: string | null | undefined,
    districtId: string | null | undefined,
    mainCategory: string | null | undefined
  ) {
  this.service.GetAllSubWorkType(divisionId || '', districtId || '', mainCategory || '').subscribe({
    next: (res) => {
      if (res?.status === 'SUCCESS') {
        this.subCategoryList = res.data || [];
      } else {
        this.subCategoryList = [];
      }
    },
    error: (err) => console.error('Error loading division list', err),
  });
}


// loadWorkStatus(  divisionId: string | null | undefined,
//     districtId: string | null | undefined,
//     mainCategory: string | null | undefined,
//     subCategory: string | null | undefined) {
//   this.service.GetAllWorkStatus( divisionId || '',
//         districtId || '',
//         mainCategory || '',
//         subCategory || '').subscribe({
//     next: (res) => {
//       if (res?.status === 'SUCCESS') {
//         this.workStatusList= res.data || [];
//       } else {
//         this.workStatusList = [];
//       }
//     },
//     error: (err) => console.error('Error loading division list', err),
//   });
// }


loadWorkStatus(
  divisionId: string | null | undefined,
  districtId: string | null | undefined,
  mainCategory: string | null | undefined,
  subCategory: string | null | undefined
) {
  this.service.GetAllWorkStatus(
    divisionId || '',
    districtId || '',
    mainCategory || '',
    subCategory || ''
  ).subscribe({
    next: (res) => {
      if (res?.status === 'SUCCESS') {
        this.workStatusList = res.data || [];

        // ✅ THIS FIXES UI SELECTION
        this.syncWorkStatusFromFilters();
      } else {
        this.workStatusList = [];
      }
    },
    error: (err) => console.error('Error loading work status', err),
  });
}


private syncWorkStatusFromFilters() {
  if (!this.workStatus || !this.workStatusList?.length) return;

  const selected = this.workStatus
    .split(',')
    .map(s => s.trim().toLowerCase());

  this.workStatuses = this.workStatusList
    .map(x => x.workStatus)
    .filter(ws => selected.includes(ws.toLowerCase()));

  console.log('✅ UI synced workStatuses:', this.workStatuses);
}

  
loadTenderNumber(  divisionId: string | null | undefined,
    districtId: string | null | undefined,
    mainCategory: string | null | undefined,
    subCategory: string | null | undefined,
    workStatus: string | null | undefined) {
  this.service.GetAllTenderNumber( divisionId || '',
        districtId || '',
        mainCategory || '',
        subCategory || '',
        workStatus || '').subscribe({
    next: (res) => {
      if (res?.status === 'SUCCESS') {
        this.TenderNumberList= res.data || [];
      } else {
        this.TenderNumberList = [];
      }
    },
    error: (err) => console.error('Error loading division list', err),
  });
}
loadCompanyName(  divisionId: string | null | undefined,
    districtId: string | null | undefined,
    mainCategory: string | null | undefined,
    subCategory: string | null | undefined,
    workStatus: string | null | undefined,
    tenderNumber: string | null | undefined
  ) {
  this.service.GetContractorCompanyName( divisionId || '',
        districtId || '',
        mainCategory || '',
        subCategory || '',
        workStatus || '',
        tenderNumber || ''
      ).subscribe({
    next: (res) => {
      if (res?.status === 'SUCCESS') {
        this.contractorCompanyNameList= res.data || [];
      } else {
        this.contractorCompanyNameList = [];
      }
    },
    error: (err) => console.error('Error loading division list', err),
  });
}

  initializeTableFilters() {
  

    this.loadDistrict('');
    this.loadWorkCategory('', '');
    this.loadSubWorkType('', '', '');
    this.loadWorkStatus('', '', '', '');
    this.loadTenderNumber('', '', '', '', '');
    this.loadCompanyName('', '', '', '', '', '');
  }
updateCameraFilters() {
  const filters: CameraFilter = {
    divisionId: this.divisionid || '',
    districtId: this.districtid || '',
    mainCategory: this.category || '',
    subCategory: this.subcategory || '',
    workStatus: this.workStatus || '',
    tenderNumber: this.tenderNumber || '',
    contractorCompanyName:this.contractorCompanyName|| '',
    statusTypes: this.statusTypes,
    globalFilter: this.globalSearch_string || null

  };
 
  this.filtersChanged.emit(filters);

  const count = this.calculateFilterCount(filters);
  this.filterCountChanged.emit(count);

    this.saveFiltersToLocalStorage(filters);
}

UpdateGlobalSearch() {
    const filters: CameraFilter = {

    globalFilter: this.globalSearch_string || null

  };
 
  this.filtersChanged.emit(filters);

}

onSearchEnter() {

    this.UpdateGlobalSearch();

}

 closeFilter() {
  this.layout.closeFilterPanel();   
}

onPanelClick(event: MouseEvent) {
  const target = event.target as HTMLElement;

  // ❌ If click is inside PrimeNG multiselect dropdown panel → do nothing
  if (target.closest('.p-multiselect-panel')) {
    return;
  }

  // ✅ Close all open MultiSelect dropdowns
  this.allMultiSelects.forEach((ms: any) => {
    ms.hide();
  });

  // ✅ Prevent overlay click (filter panel stays open)
  event.stopPropagation();
}




saveFiltersToLocalStorage(filters: CameraFilter) {
  const payload = {
    ...filters,
    divisionIds: this.divisionIds,
    districtIds: this.districtIds,
    categories: this.categories,
    subcategories: this.subcategories,
    workStatuses: this.workStatuses,
    tenderNumbers: this.tenderNumbers,
   statusTypes: this.statusTypes,
   contractorCompanyNames: this.contractorCompanyNames

  };

  localStorage.setItem("cameraFilters", JSON.stringify(payload));
}



loadFiltersFromLocalStorage(): CameraFilterStorage | null {
  const saved = localStorage.getItem('cameraFilters');
  return saved ? JSON.parse(saved) : null;
}




clearAllFilters() {

  // 🔹 Clear single value models
  this.divisionid = null;
  this.districtid = null;
  this.category = '';
  this.subcategory = '';
  this.workStatus = '';
  this.tenderNumber = '';
  this.contractorCompanyName = '';

  // 🔹 Clear multi-select arrays (THIS FIXES UI)
  this.divisionIds = [];
  this.districtIds = [];
  this.categories = [];
  this.subcategories = [];
  this.workStatuses = [];
  this.tenderNumbers = [];
  this.contractorCompanyNames= [];

  // 🔹 Clear option lists
  this.districtList = [];
  this.WorkCategoryList = [];
  this.subCategoryList = [];
  this.workStatusList = [];
  this.TenderNumberList = [];
  this.contractorCompanyNameList= [];
  this.globalSearch_string = null;

    // ✅ CLEAR STATUS
    this.statusTypes = [];

  // 🔹 Reload base dropdowns
  this.loadDivision();
  this.initializeTableFilters();

  // 🔹 Emit empty filters to parent
  const emptyFilters: CameraFilter = {
    divisionId: '',
    districtId: '',
    mainCategory: '',
    subCategory: '',
    workStatus: '',
    tenderNumber: '',
    contractorCompanyName: '',
    
  };

  this.filtersChanged.emit(emptyFilters);
  this.filterCountChanged.emit(0);

  // 🔹 Clear local storage
  localStorage.removeItem("cameraFilters");

  console.log(" All filters cleared");
}



private calculateFilterCount(filters: CameraFilter): number {
  let count = 0;

  if (filters.divisionId) count++;
  if (filters.districtId) count++;
  if (filters.mainCategory) count++;
  if (filters.subCategory) count++;
  if (filters.workStatus) count++;
  if (filters.tenderNumber) count++;
  if(filters.contractorCompanyName)count++;
  // if (filters.statusTypes) count++;
  if (filters.statusTypes && filters.statusTypes.length > 0) count++;
  return count;
}



onDivisionChangeMulti() {
  this.divisionid = this.divisionIds.join(',');   
  this.updateCameraFilters();
 
      this.loadDistrict(this.divisionid);
        this.loadWorkCategory(this.divisionid, this.districtid);
       this.loadSubWorkType(this.divisionid, this.districtid, this.category);
       this.loadWorkStatus(
      this.divisionid,
      this.districtid,
      this.category,
      this.subcategory
    );
    this.loadTenderNumber(
      this.divisionid,
      this.districtid,
      this.category,
      this.subcategory,
      this.workStatus
    );
    this.loadCompanyName(this.divisionid, this.districtid, this.category, this.subcategory, this.workStatus,this.tenderNumber);
}

onDistrictChangeMulti() {
  this.districtid = this.districtIds.join(',');
  this.updateCameraFilters();
        this.loadWorkCategory(this.divisionid, this.districtid);
       this.loadSubWorkType(this.divisionid, this.districtid, this.category);
       this.loadWorkStatus(
      this.divisionid,
      this.districtid,
      this.category,
      this.subcategory
    );
    this.loadTenderNumber(
      this.divisionid,
      this.districtid,
      this.category,
      this.subcategory,
      this.workStatus
    );
    this.loadCompanyName(this.divisionid, this.districtid, this.category, this.subcategory, this.workStatus,this.tenderNumber);
}

onWorkCategoryMulti() {
  this.category = this.categories.join(',');
  this.updateCameraFilters();
  // this.loadSubWorkType(this.divisionid, this.districtid,this.category);
         this.loadSubWorkType(this.divisionid, this.districtid, this.category);
       this.loadWorkStatus(
      this.divisionid,
      this.districtid,
      this.category,
      this.subcategory
    );
    this.loadTenderNumber(
      this.divisionid,
      this.districtid,
      this.category,
      this.subcategory,
      this.workStatus
    );
    this.loadCompanyName(this.divisionid, this.districtid, this.category, this.subcategory, this.workStatus,this.tenderNumber);
}

onSubCategoryMulti() {
  this.subcategory = this.subcategories.join(',');
  this.updateCameraFilters();
  // this.loadWorkStatus(this.divisionid, this.districtid,this.category,this.subcategory);
       this.loadWorkStatus(
      this.divisionid,
      this.districtid,
      this.category,
      this.subcategory
    );
    this.loadTenderNumber(
      this.divisionid,
      this.districtid,
      this.category,
      this.subcategory,
      this.workStatus
    );
    this.loadCompanyName(this.divisionid, this.districtid, this.category, this.subcategory, this.workStatus,this.tenderNumber);
}


onWorkStatusMulti(){
  this.workStatus = this.workStatuses.join(',');
  this.updateCameraFilters();
  this.loadTenderNumber(
      this.divisionid,
      this.districtid,
      this.category,
      this.subcategory,
      this.workStatus
    );
    this.loadCompanyName(this.divisionid, this.districtid, this.category, this.subcategory, this.workStatus,this.tenderNumber);

}

ontenderNumberChangeMulti(){
  this.tenderNumber = this.tenderNumbers.join(',');
  this.updateCameraFilters();
  this.loadCompanyName(this.divisionid, this.districtid, this.category, this.subcategory, this.workStatus,this.tenderNumber);
}


onloadCompanyNameChangeMulti(){
  this.contractorCompanyName = this.contractorCompanyNames.join(',');
  this.updateCameraFilters();
  this.loadCompanyName(
      this.divisionid,
      this.districtid,
      this.category,
      this.subcategory,
      this.workStatus,
      this.tenderNumber
    );
   
}


get allMultiSelects() {
  return [
    ...this.divisionMS.toArray(),
    ...this.districtMS.toArray(),
    ...this.categoryMS.toArray(),
    ...this.subCategoryMS.toArray(),
    ...this.statusMS.toArray(),
    ...this.tenderMS.toArray(),
    ...this.statusTypeMS.toArray(),
    ...this.contractorMs.toArray()
  ];
}




closeOtherMultiSelects(active: any) {
  this.allMultiSelects.forEach(ms => {
    if (ms !== active) {
      ms.hide();
    }
  });
}

onOverlayClick(event: MouseEvent) {
  // Only close if click is on background, not on dropdown overlay
  const target = event.target as HTMLElement;

  if (target.closest('.p-multiselect-panel')) return;

  this.closeFilter();

  
}

onStatusTypeChange() {
  console.log('Selected camera statuses:', this.statusTypes);
  this.updateCameraFilters();
}




onDivisionClear() {
  this.divisionIds = [];
  this.divisionid = '';
  this.updateCameraFilters();
  this.initializeTableFilters();
}

onDistrictClear() {
  this.districtIds = [];
  this.districtid = '';
  this.updateCameraFilters();
  this.initializeTableFilters();
}

onCategoryClear() {
  this.categories = [];
  this.category = '';
  this.updateCameraFilters();
  this.initializeTableFilters();
}

onSubCategoryClear() {
  this.subcategories = [];
  this.subcategory = '';
  this.updateCameraFilters();
  this.initializeTableFilters();
}

onWorkStatusClear() {
  this.workStatuses = [];
  this.workStatus = '';
  this.updateCameraFilters();
  this.initializeTableFilters();
}

onTenderClear() {
  this.tenderNumbers = [];
  this.tenderNumber = '';
  this.updateCameraFilters();
}
onCamerastatusClear() {
  this.statusTypes = [];
  this.updateCameraFilters();
}
onContractorNameClear() {
  this.contractorCompanyNames = [];
  // 🔴 Clear API filter value (THIS WAS MISSING)
  this.contractorCompanyName = '';
  this.updateCameraFilters();
}

}
