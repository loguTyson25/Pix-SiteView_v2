import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InActiveCameraviewComponent } from './in-active-cameraview.component';

describe('InActiveCameraviewComponent', () => {
  let component: InActiveCameraviewComponent;
  let fixture: ComponentFixture<InActiveCameraviewComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [InActiveCameraviewComponent]
    });
    fixture = TestBed.createComponent(InActiveCameraviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
