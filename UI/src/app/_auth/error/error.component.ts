import { Component } from '@angular/core';
import { BrandingService } from '../../_services/branding.service';

/** Branded status page (styles: .status-page in src/brand-theme.scss). */
@Component({
    selector: 'app-error',
    templateUrl: './error.component.html',
})
export class ErrorComponent {
    constructor(public brand: BrandingService) {}
}
