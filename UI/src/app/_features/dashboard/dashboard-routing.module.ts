import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { DashboardComponent } from './dashboard.component';
import { NgxPermissionsGuard } from 'ngx-permissions';
import { AuthGuard } from 'src/app/_helpers/auth.guard';
import { KeyContactsComponent } from './components/key-contacts/key-contacts.component';
import { QuickLinksComponent } from './components/quick-links/quick-links.component';
import { CameraGridComponent } from './components/camera-grid/camera-grid.component';
import { LiveViewerComponent } from './components/live-viewer/live-viewer.component';
import { CameraGridPageComponent } from './components/camera-grid-page/camera-grid-page.component';
import { SnapshotViewPageComponent } from './components/snapshot-view-page/snapshot-view-page.component';
import { InActiveCameraviewComponent } from './components/in-active-cameraview/in-active-cameraview.component';
import { InactivePlaybackComponent } from './components/inactive-playback/inactive-playback.component';
import { TimeConfigurationComponent } from './components/time-configuration/time-configuration.component';
import { CameraAlertDashboardComponent } from './components/camera-alert-dashboard/camera-alert-dashboard.component';

const routes: Routes = [
  {
    path: '',
    component: DashboardComponent,
  },
  {
    path: 'key-contacts',
    component: KeyContactsComponent,
  },
  {
    path: 'quick-links',
    component: QuickLinksComponent,
  },
  {
    path:'camera-grid',
    component: CameraGridComponent,
  },

  {
  path: 'camera-grid-page',
  component: CameraGridPageComponent
},

  { path: 'live-viewer',
     component:LiveViewerComponent
  },
   { path: 'CamAlert-viewer',
     component:CameraAlertDashboardComponent
  },
    { path: 'snap-shots',
     component:SnapshotViewPageComponent
  },

   { path: 'in-active-camera',
     component:InActiveCameraviewComponent
  },
    { path: 'in-active-camera-popup',
     component:InactivePlaybackComponent
  },
 { path: 'Time-Config',
     component:TimeConfigurationComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class DashboardRoutingModule {}
