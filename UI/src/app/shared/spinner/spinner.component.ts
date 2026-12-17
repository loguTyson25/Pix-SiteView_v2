import { Component, ViewEncapsulation } from '@angular/core';
import { LoaderService } from 'src/app/_helpers/loader';
import { BrandingService } from 'src/app/_services/branding.service';

@Component({
  selector: 'app-spinner',
  templateUrl: './spinner.component.html',
  styleUrls: ['./spinner.component.scss'],
  encapsulation: ViewEncapsulation.ShadowDom,
})
export class SpinnerComponent {
  constructor(public loader: LoaderService, public brand: BrandingService) {}
}
