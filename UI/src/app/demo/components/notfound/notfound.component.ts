import { Component } from '@angular/core';
import { BrandingService } from '../../../_services/branding.service';

/** Branded status page (styles: .status-page in src/brand-theme.scss). */
@Component({
    selector: 'app-notfound',
    templateUrl: './notfound.component.html',
})
export class NotfoundComponent {
    constructor(public brand: BrandingService) {}
}
