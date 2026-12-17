/**
 * Every setting on the Branding Configuration page: where it lives in BrandingConfig (`key`,
 * a dotted path that is also the key it is saved under), how it is edited and what it is for.
 * Adding a setting here adds it to the page; BrandingService picks it up when saved.
 */

export type BrandingSectionId = 'titles' | 'theme' | 'assets' | 'footer' | 'social' | 'login' | 'sections';

export type BrandingSettingType =
  | 'text'
  | 'textarea'
  | 'url'
  | 'email'
  | 'color'
  | 'image'
  | 'toggle'
  /** A list of strings, edited one per line. */
  | 'lines';

export interface BrandingSection {
  id: BrandingSectionId;
  title: string;
  /** Shorter label for the jump bar. */
  short: string;
  icon: string;
}

export interface BrandingSetting {
  key: string;
  section: BrandingSectionId;
  label: string;
  hint: string;
  type: BrandingSettingType;
  placeholder?: string;
  /** For images: how the preview box is shaped. */
  shape?: 'square' | 'wide';
  /** For images: show the preview on a dark background (logos made for dark surfaces). */
  darkPreview?: boolean;
}

export const BRANDING_SECTIONS: BrandingSection[] = [
  { id: 'titles', title: 'Application Titles & Branding Text', short: 'Application Titles & Branding Text', icon: 'pi pi-pencil' },
  { id: 'theme', title: 'Theme Colours', short: 'Theme Colours', icon: 'pi pi-palette' },
  { id: 'assets', title: 'Logos, Favicon & Loader Assets', short: 'Logos, Favicon & Loader Assets', icon: 'pi pi-image' },
  { id: 'footer', title: 'Footer & Contact Details', short: 'Footer & Contact Details', icon: 'pi pi-info-circle' },
  { id: 'social', title: 'Social Media Links', short: 'Social Media Links', icon: 'pi pi-share-alt' },
  { id: 'login', title: 'Login Page', short: 'Login Page', icon: 'pi pi-sign-in' },
  { id: 'sections', title: 'Sections', short: 'Sections', icon: 'pi pi-eye' },
];

export const BRANDING_SETTINGS: BrandingSetting[] = [
  // ---------- Titles ----------
  {
    key: 'app.shortName',
    section: 'titles',
    label: 'Application Title 1 (Primary)',
    hint: 'Short name, e.g. in the top bar and on the login page ({shortName}).',
    type: 'text',
  },
  {
    key: 'app.name',
    section: 'titles',
    label: 'Application Title 2 (Subtitle)',
    hint: 'Official name: footer, copyright line and report headers ({name}).',
    type: 'text',
  },
  {
    key: 'app.pageTitle',
    section: 'titles',
    label: 'Application Title 3 (Page/Tab Title)',
    hint: 'Browser tab title. Can use {name}, {shortName} and {portalName}.',
    type: 'text',
  },
  {
    key: 'app.portalName',
    section: 'titles',
    label: 'Portal Name',
    hint: 'Shown under the name in the top bar and on the login page ({portalName}).',
    type: 'text',
  },
  {
    key: 'app.websiteUrl',
    section: 'titles',
    label: 'Website URL',
    hint: 'Where the logos link to. Must start with http:// or https://.',
    type: 'url',
    placeholder: 'https://',
  },
  {
    key: 'app.description',
    section: 'titles',
    label: 'Site Description',
    hint: 'Search-engine description of the portal. Can use {shortName} and {portalName}.',
    type: 'text',
  },

  // ---------- Theme ----------
  {
    key: 'theme.primary',
    section: 'theme',
    label: 'Primary Colour',
    hint: 'Buttons, links and highlights on every page. Logo teal: #0e705b.',
    type: 'color',
  },
  {
    key: 'theme.dark',
    section: 'theme',
    label: 'Dark Colour',
    hint: 'Headings, the top bar text and dark panels. Logo navy: #0a3553.',
    type: 'color',
  },
  {
    key: 'theme.accent',
    section: 'theme',
    label: 'Accent Colour',
    hint: 'Gradients and highlighted text. Logo green: #529040.',
    type: 'color',
  },

  // ---------- Assets ----------
  {
    key: 'assets.appLogo',
    section: 'assets',
    label: 'Application Logo',
    hint: 'Square icon: compact top bar and default avatars.',
    type: 'image',
    shape: 'square',
  },
  {
    key: 'assets.headerLogo',
    section: 'assets',
    label: 'Header Left Logo',
    hint: 'Main logo: top bar (light mode), login page and reports.',
    type: 'image',
    shape: 'wide',
  },
  {
    key: 'assets.headerLogoDark',
    section: 'assets',
    label: 'Logo on Dark Backgrounds',
    hint: 'Light-coloured version: top bar in dark mode and the login brand panel.',
    type: 'image',
    shape: 'wide',
    darkPreview: true,
  },
  {
    key: 'assets.headerRightLogo',
    section: 'assets',
    label: 'Header Right Logo',
    hint: 'Optional partner logo on the right of the top bar. Remove it to hide.',
    type: 'image',
    shape: 'wide',
  },
  {
    key: 'assets.footerLogo',
    section: 'assets',
    label: 'Footer Logo',
    hint: 'Logo in the footer of the login page.',
    type: 'image',
    shape: 'wide',
  },
  {
    key: 'assets.favicon',
    section: 'assets',
    label: 'Favicon (.ico, .png)',
    hint: 'Browser tab icon.',
    type: 'image',
    shape: 'square',
  },
  {
    key: 'assets.loader',
    section: 'assets',
    label: 'Application Loader Logo',
    hint: 'Shown while pages load. An SVG or GIF animates itself; a still image gently pulses. Remove it for the standard spinner.',
    type: 'image',
    shape: 'square',
  },

  // ---------- Footer ----------
  {
    key: 'footer.copyright',
    section: 'footer',
    label: 'Footer Content / Copyright Information (HTML Supported)',
    hint: 'Copyright line in the footers. Simple HTML such as <br> and <b> works; can use {name} and {year}.',
    type: 'textarea',
  },
  {
    key: 'footer.tagline',
    section: 'footer',
    label: 'Footer Tagline',
    hint: 'Short line under the footer logo on the login page. Empty hides it.',
    type: 'text',
  },
  {
    key: 'footer.email',
    section: 'footer',
    label: 'Footer Email',
    hint: 'Login page footer.',
    type: 'email',
  },
  {
    key: 'footer.phone',
    section: 'footer',
    label: 'Footer Phone',
    hint: 'Office phone in the login page footer.',
    type: 'text',
  },
  {
    key: 'footer.helpline',
    section: 'footer',
    label: 'Helpline Number',
    hint: 'Number in the "Need help?" line under the sign-in form. Empty hides it.',
    type: 'text',
  },
  {
    key: 'footer.address',
    section: 'footer',
    label: 'Address',
    hint: 'Office address in the login page footer. Empty hides it.',
    type: 'text',
  },
  {
    key: 'footer.developedBy',
    section: 'footer',
    label: 'Developed By',
    hint: 'Company named in the "Developed by" credit.',
    type: 'text',
  },
  {
    key: 'footer.developedByUrl',
    section: 'footer',
    label: 'Developed By URL',
    hint: 'Where the "Developed by" credit links to.',
    type: 'url',
    placeholder: 'https://',
  },

  // ---------- Social ----------
  { key: 'social.facebook', section: 'social', label: 'Facebook', hint: 'Full page URL. Empty hides the icon.', type: 'url', placeholder: 'https://facebook.com/...' },
  { key: 'social.instagram', section: 'social', label: 'Instagram', hint: 'Full profile URL. Empty hides the icon.', type: 'url', placeholder: 'https://instagram.com/...' },
  { key: 'social.youtube', section: 'social', label: 'YouTube', hint: 'Channel URL. Empty hides the icon.', type: 'url', placeholder: 'https://youtube.com/...' },
  { key: 'social.linkedin', section: 'social', label: 'LinkedIn', hint: 'Company page URL. Empty hides the icon.', type: 'url', placeholder: 'https://linkedin.com/company/...' },
  { key: 'social.x', section: 'social', label: 'X (Twitter)', hint: 'Profile URL. Empty hides the icon.', type: 'url', placeholder: 'https://x.com/...' },
  { key: 'social.whatsapp', section: 'social', label: 'WhatsApp Number', hint: 'Number with country code, e.g. +91 70940 47000. Empty hides the icon.', type: 'text' },

  // ---------- Login page ----------
  {
    key: 'login.welcomeTitle',
    section: 'login',
    label: 'Welcome Title',
    hint: 'Heading above the sign-in form.',
    type: 'text',
  },
  {
    key: 'login.welcomeSubtitle',
    section: 'login',
    label: 'Welcome Subtitle',
    hint: 'Line under the heading. Can use {shortName} and {portalName}.',
    type: 'text',
  },
  {
    key: 'login.panelHeadline',
    section: 'login',
    label: 'Brand Panel Headline',
    hint: 'Large text on the coloured panel beside the form.',
    type: 'text',
  },
  {
    key: 'login.panelText',
    section: 'login',
    label: 'Brand Panel Text',
    hint: 'Short paragraph under the headline. Empty hides it.',
    type: 'textarea',
  },
  {
    key: 'login.highlights',
    section: 'login',
    label: 'Highlights (one per line)',
    hint: 'Checklist on the brand panel.',
    type: 'lines',
  },
  {
    key: 'login.background',
    section: 'login',
    label: 'Brand Panel Picture',
    hint: 'Optional photo behind the brand panel (tinted with the theme colours). Remove it to use the gradient.',
    type: 'image',
    shape: 'wide',
  },

  // ---------- Sections ----------
  { key: 'sections.showPortalName', section: 'sections', label: 'Portal Name in Top Bar', hint: 'The line under the logo in the top bar.', type: 'toggle' },
  { key: 'sections.showFooter', section: 'sections', label: 'Page Footer', hint: 'The copyright footer under every page.', type: 'toggle' },
  { key: 'sections.showSocialLinks', section: 'sections', label: 'Social Media Icons', hint: 'The icons in the login page footer.', type: 'toggle' },
  { key: 'sections.showDevelopedBy', section: 'sections', label: '"Developed by" Credit', hint: 'The credit in the footers.', type: 'toggle' },
  { key: 'sections.showLoginHighlights', section: 'sections', label: 'Login Highlights', hint: 'The checklist on the login brand panel.', type: 'toggle' },
];

export const IMAGE_ACCEPT = '.png,.jpg,.jpeg,.gif,.webp,.svg,.ico';
/** BrandingController.MaxAssetBytes: pictures are stored in the database. */
export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
/** Pictures kept in the browser (when the API is not reachable) must stay small: storage is ~5 MB in all. */
export const MAX_LOCAL_IMAGE_BYTES = 1024 * 1024;
