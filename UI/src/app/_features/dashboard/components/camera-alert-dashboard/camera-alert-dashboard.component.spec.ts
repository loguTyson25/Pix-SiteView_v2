import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CameraAlertDashboardComponent } from './camera-alert-dashboard.component';

describe('CameraAlertDashboardComponent', () => {
  let component: CameraAlertDashboardComponent;
  let fixture: ComponentFixture<CameraAlertDashboardComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [CameraAlertDashboardComponent]
    });
    fixture = TestBed.createComponent(CameraAlertDashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
