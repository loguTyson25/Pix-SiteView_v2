/**
 * The application's branding: name, logos, theme colours, contact details and login-page text.
 *
 * DEFAULT_BRANDING below is what a fresh install shows (Pix-SiteView with the Pixous logo).
 * Admins change any of it in Settings > Branding; BrandingService lays the saved values over
 * these defaults and applies them to every page.
 *
 * Text may contain {name}, {shortName}, {portalName} and {year}; they are filled in on display.
 */
export interface BrandingConfig {
  app: {
    /** Short product name: top bar, login page, browser tab ({shortName}). */
    shortName: string;
    /** Official / full name: footer, copyright, report headers ({name}). */
    name: string;
    /** Browser tab title. */
    pageTitle: string;
    /** What the portal is for, shown under the name ({portalName}). */
    portalName: string;
    /** Where the logos link to. */
    websiteUrl: string;
    /** Search-engine description (meta description). */
    description: string;
  };
  theme: {
    /** Buttons, links, highlights. */
    primary: string;
    /** Headings, top bar text, dark panels. */
    dark: string;
    /** Gradients and secondary highlights. */
    accent: string;
  };
  assets: {
    /** Square icon: collapsed top bar, avatars, small places. */
    appLogo: string;
    /** Main logo: top bar (light mode), login page, reports. */
    headerLogo: string;
    /** The main logo for dark backgrounds: top bar in dark mode, the login page's brand panel. */
    headerLogoDark: string;
    /** Optional partner logo on the right of the top bar; empty hides it. */
    headerRightLogo: string;
    /** Logo in the footers. */
    footerLogo: string;
    favicon: string;
    /** Shown while pages load. SVG/GIF animate themselves; still images pulse. */
    loader: string;
  };
  footer: {
    /** HTML allowed (simple tags such as <b> and <br>). */
    copyright: string;
    tagline: string;
    email: string;
    phone: string;
    helpline: string;
    address: string;
    developedBy: string;
    developedByUrl: string;
  };
  social: {
    facebook: string;
    instagram: string;
    youtube: string;
    linkedin: string;
    x: string;
    /** A phone number; becomes a wa.me link. */
    whatsapp: string;
  };
  login: {
    welcomeTitle: string;
    welcomeSubtitle: string;
    panelHeadline: string;
    panelText: string;
    /** One highlight per line, shown as a checklist on the brand panel. */
    highlights: string[];
    /** Optional picture behind the brand panel; empty uses the brand gradient. */
    background: string;
  };
  sections: {
    showPortalName: boolean;
    showFooter: boolean;
    showSocialLinks: boolean;
    showDevelopedBy: boolean;
    showLoginHighlights: boolean;
  };
}

/** Logo colours (Pixous): navy wordmark, teal and green dots. */
export const LOGO_COLOURS = {
  navy: '#0a3553',
  teal: '#0e705b',
  green: '#529040',
  leaf: '#86c043',
  lime: '#bbd755',
  grey: '#6d6e71',
};

export const DEFAULT_BRANDING: BrandingConfig = {
  app: {
    shortName: 'Pix-SiteView',
    name: 'Pix-SiteView',
    pageTitle: '{shortName} | {portalName}',
    portalName: 'Construction Site Monitoring Portal',
    websiteUrl: 'https://pixoustech.com/',
    description:
      '{shortName}: live camera monitoring, progress tracking and health status for every construction site, in one place.',
  },
  theme: {
    primary: LOGO_COLOURS.teal,
    dark: LOGO_COLOURS.navy,
    accent: LOGO_COLOURS.green,
  },
  assets: {
    appLogo: 'assets/branding/pixous-mark.png',
    headerLogo: 'assets/branding/pixous-logo.png',
    headerLogoDark: 'assets/branding/pixous-logo-light.png',
    headerRightLogo: '',
    footerLogo: 'assets/branding/pixous-logo.png',
    favicon: 'assets/branding/favicon.png',
    loader: 'assets/branding/pixous-loader.svg',
  },
  footer: {
    copyright: '© {year} {name}. All Rights Reserved.',
    tagline: 'Every site, every camera, one live view.',
    email: 'info@pixoustech.com',
    phone: '+91 70940 47000',
    helpline: '+91 70940 47000',
    address: '382, Lakshmanan Nagar, Gandhipuram, Coimbatore – 641 012',
    developedBy: 'Pixous Technologies',
    developedByUrl: 'https://pixoustech.com/',
  },
  social: {
    facebook: '',
    instagram: '',
    youtube: '',
    linkedin: '',
    x: '',
    whatsapp: '',
  },
  login: {
    welcomeTitle: 'Welcome back',
    welcomeSubtitle: 'Sign in to {shortName} to watch your sites live.',
    panelHeadline: 'Every site. Every camera. One live view.',
    panelText: '{portalName}: live streams, playback and camera health for all your works.',
    highlights: [
      'Live and recorded views from every site camera',
      'Camera health alerts the moment a feed drops',
      'Progress by division, district and work status',
    ],
    background: '',
  },
  sections: {
    showPortalName: true,
    showFooter: true,
    showSocialLinks: true,
    showDevelopedBy: true,
    showLoginHighlights: true,
  },
};
