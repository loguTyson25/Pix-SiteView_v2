import { Component } from '@angular/core';
import { BrandingService } from '../../_services/branding.service';

/** Branded status page (styles: .status-page in src/brand-theme.scss). */
@Component({
    selector: 'app-access',
    templateUrl: './access.component.html',
})
export class AccessComponent {
    constructor(public brand: BrandingService) {}
}
