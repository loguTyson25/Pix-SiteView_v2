import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InactivePlaybackComponent } from './inactive-playback.component';

describe('InactivePlaybackComponent', () => {
  let component: InactivePlaybackComponent;
  let fixture: ComponentFixture<InactivePlaybackComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [InactivePlaybackComponent]
    });
    fixture = TestBed.createComponent(InactivePlaybackComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
