import { Component } from '@angular/core';
import { LayoutService } from "./service/app.layout.service";
import { BrandingService } from '../_services/branding.service';

/** Copyright line and "Developed by" credit under every page (Settings > Branding > Footer). */
@Component({
    selector: 'app-footer',
    templateUrl: './app.footer.component.html',
    styles: [`
      .layout-footer {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 6px 16px;
        margin-top: 1.5rem;
        padding: 12px 4px 4px;
        border-top: 1px solid var(--brand-line);
        font-size: 12px;
        color: var(--text-color-secondary);
      }
      .footer-brand {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      .footer-brand img {
        width: 18px;
        height: 18px;
        object-fit: contain;
      }
      .footer-credit a {
        color: var(--brand-link);
        font-weight: 600;
      }
    `]
})
export class AppFooterComponent {
    constructor(public layoutService: LayoutService, public brand: BrandingService) { }
}
