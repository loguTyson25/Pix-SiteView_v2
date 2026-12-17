import { DOCUMENT } from '@angular/common';
import { HttpBackend, HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Inject, Injectable } from '@angular/core';
import { CookieService } from 'ngx-cookie-service';
import { BehaviorSubject, firstValueFrom, timeout } from 'rxjs';
import { environment } from 'src/environments/environment';
import { BRANDING_SETTINGS, BrandingSetting } from '../_models/branding-settings';
import { BrandingConfig, DEFAULT_BRANDING } from '../_models/branding.model';
import { ResponseModel, SuccessStatus } from '../_models/ResponseStatus';

/** Where saved branding lives: on the API for everyone, or (API not reachable) in this browser only. */
export type BrandingStore = 'server' | 'browser';

export interface SocialLink {
  icon: string;
  url: string;
  label: string;
}

const SERVER_CACHE_KEY = 'pixBranding.server';
const BROWSER_KEY = 'pixBranding.browser';
/** Read by index.html's start-up loader before Angular runs. */
const LOADER_KEY = 'pixBranding.loader';
/** Uploaded pictures are saved as this prefix + file name; the API base is added on display. */
const API_ASSET_PREFIX = 'Branding/Asset/';

/**
 * The application's branding (see BrandingConfig): defaults laid under the values admins saved in
 * Settings > Branding. Templates read `config` directly; every change is applied at once, without
 * a reload: colours (CSS variables), the tab title, the favicon and the start-up loader.
 *
 * Saved values come from the API (Branding/Get). Until the updated API is deployed, the page saves
 * them in this browser instead, so the settings can still be tried out.
 */
@Injectable({ providedIn: 'root' })
export class BrandingService {
  /** With {name}-style placeholders filled in: what pages show. */
  config: BrandingConfig = DEFAULT_BRANDING;
  /** Before placeholders are filled in: what admins edit. */
  rawConfig: BrandingConfig = DEFAULT_BRANDING;
  socialLinks: SocialLink[] = [];
  /** Where saves go; 'browser' while the API's branding endpoint cannot be reached. */
  store: BrandingStore = 'server';

  readonly changes$ = new BehaviorSubject<BrandingConfig>(DEFAULT_BRANDING);

  private http: HttpClient;
  private saved: Record<string, string> = {};
  private loaded?: Promise<void>;

  constructor(
    httpBackend: HttpBackend,
    private cookieService: CookieService,
    @Inject(DOCUMENT) private document: Document,
  ) {
    // Skips the app's interceptors: no global spinner, no error toasts, no logout on a 401 here.
    this.http = new HttpClient(httpBackend);
    // Paint the last known branding straight away, so the defaults never flash before it.
    this.saved = readJson(SERVER_CACHE_KEY);
    this.rebuild();
  }

  get app() {
    return this.config.app;
  }

  /**
   * Fetches the saved branding (once; later calls share the result). Never rejects: when the API
   * cannot be reached, the cached copy or this browser's own saves are used.
   */
  load(): Promise<void> {
    this.loaded ??= this.fetch();
    return this.loaded;
  }

  /** Fetches the saved branding again, e.g. when the configuration page opens. */
  reload(): Promise<void> {
    this.loaded = this.fetch();
    return this.loaded;
  }

  /** A setting's value as an admin edits it ({name}-style placeholders kept), as text. */
  rawText(setting: BrandingSetting): string {
    const value = getPath(this.rawConfig, setting.key);
    if (Array.isArray(value)) {
      return value.join('\n');
    }
    if (typeof value === 'boolean' || typeof value === 'number') {
      return String(value);
    }
    return typeof value === 'string' ? value : '';
  }

  /** The default value of a setting, as text. */
  defaultText(setting: BrandingSetting): string {
    const value = getPath(DEFAULT_BRANDING, setting.key);
    return Array.isArray(value) ? value.join('\n') : String(value ?? '');
  }

  /** True when the setting has a saved value (rather than showing the default). */
  isCustomised(setting: BrandingSetting): boolean {
    return setting.key in this.saved;
  }

  /**
   * Saves settings (a null value goes back to the default) and applies them at once.
   * Resolves with where they were saved; rejects with a message to show.
   */
  async save(values: Record<string, string | null>): Promise<BrandingStore> {
    if (this.store === 'server') {
      try {
        const res = await firstValueFrom(
          this.http.post<ResponseModel>(`${environment.apiUrl}/Branding/Save`, values, {
            headers: this.authHeaders(),
          }),
        );
        if (res?.status !== SuccessStatus) {
          throw new Error(res?.message || 'The settings could not be saved.');
        }
        this.saved = toStringRecord(res.data);
        writeJson(SERVER_CACHE_KEY, this.saved);
        this.rebuild();
        return 'server';
      } catch (err) {
        if (!(err instanceof HttpErrorResponse) || !isUnavailable(err)) {
          throw new Error(errorMessage(err));
        }
        // The API has no branding endpoint yet (or cannot be reached): keep the change here.
        this.store = 'browser';
        this.saved = readJson(BROWSER_KEY);
      }
    }

    const next = { ...this.saved };
    for (const [key, value] of Object.entries(values)) {
      if (value === null) {
        delete next[key];
      } else {
        next[key] = value;
      }
    }
    if (!writeJson(BROWSER_KEY, next)) {
      throw new Error('This browser\'s storage is full. Use smaller pictures, or deploy the updated API.');
    }
    this.saved = next;
    this.rebuild();
    return 'browser';
  }

  /**
   * Uploads a picture and resolves with the value to save for it. Without the API, the picture is
   * kept in the browser as a data URL.
   */
  async uploadAsset(file: File, key: string): Promise<string> {
    if (this.store === 'server') {
      const form = new FormData();
      form.append('file', file, file.name);
      form.append('key', key);
      try {
        const res = await firstValueFrom(
          this.http.post<ResponseModel>(`${environment.apiUrl}/Branding/UploadAsset`, form, {
            headers: this.authHeaders(),
          }),
        );
        if (res?.status !== SuccessStatus || !res.data?.value) {
          throw new Error(res?.message || 'The picture could not be uploaded.');
        }
        return res.data.value as string;
      } catch (err) {
        if (!(err instanceof HttpErrorResponse) || !isUnavailable(err)) {
          throw new Error(errorMessage(err));
        }
        this.store = 'browser';
        this.saved = readJson(BROWSER_KEY);
      }
    }
    return readAsDataUrl(file);
  }

  /** An address an <img> can load: uploaded pictures get the API's base address. */
  url(value: string | null | undefined): string {
    if (!value) {
      return '';
    }
    return value.startsWith(API_ASSET_PREFIX) ? `${environment.apiUrl}/${value}` : value;
  }

  /** The main logo for a light or dark background. */
  logo(dark: boolean): string {
    const { headerLogo, headerLogoDark } = this.config.assets;
    return this.url(dark ? headerLogoDark || headerLogo : headerLogo || headerLogoDark);
  }

  /** True when the loader moves by itself (SVG or GIF); a still picture is given a pulse instead. */
  get loaderAnimates(): boolean {
    const loader = this.config.assets.loader;
    return /\.(svg|gif)([?#&]|$)/i.test(loader) || /^data:image\/(svg|gif)/i.test(loader);
  }

  telHref(phone: string): string {
    return 'tel:' + (phone || '').replace(/[^\d+]/g, '');
  }

  mailHref(email: string): string {
    return 'mailto:' + (email || '').trim();
  }

  private async fetch(): Promise<void> {
    try {
      const res = await firstValueFrom(
        this.http.get<ResponseModel>(`${environment.apiUrl}/Branding/Get`).pipe(timeout(6000)),
      );
      if (res?.status !== SuccessStatus) {
        throw new Error(res?.message);
      }
      this.store = 'server';
      this.saved = toStringRecord(res.data);
      writeJson(SERVER_CACHE_KEY, this.saved);
    } catch (err) {
      if (err instanceof HttpErrorResponse && isUnavailable(err)) {
        // No branding endpoint on this API yet: use what was saved in this browser.
        this.store = 'browser';
        this.saved = readJson(BROWSER_KEY);
      } else {
        // A timeout or server error: keep the cached copy painted at start-up.
        console.warn('Branding settings could not be loaded; using the last known copy.', err);
      }
    }
    this.rebuild();
  }

  private authHeaders(): HttpHeaders {
    const token = this.cookieService.get('token');
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }

  private rebuild() {
    this.rawConfig = applySaved(DEFAULT_BRANDING, this.saved);
    this.config = fillPlaceholders(this.rawConfig);
    this.apply();
    this.changes$.next(this.config);
  }

  private apply() {
    const { app, assets, social } = this.config;

    this.applyTheme();
    this.document.title = app.pageTitle || app.shortName;
    this.document.querySelector('meta[name="description"]')?.setAttribute('content', app.description);

    const favicon = this.url(assets.favicon || assets.appLogo);
    if (favicon) {
      let link = this.document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (!link) {
        link = this.document.createElement('link');
        link.rel = 'icon';
        this.document.head.appendChild(link);
      }
      link.removeAttribute('type'); // the old tag said image/x-icon; uploads may be PNG or SVG
      link.href = favicon;
    }

    try {
      localStorage.setItem(LOADER_KEY, this.url(assets.loader));
    } catch {
      // Storage can be blocked (private mode); index.html then shows the bundled loader.
    }

    const whatsapp = (social.whatsapp || '').replace(/\D/g, '');
    this.socialLinks = [
      { icon: 'pi pi-facebook', url: social.facebook, label: 'Facebook' },
      { icon: 'pi pi-instagram', url: social.instagram, label: 'Instagram' },
      { icon: 'pi pi-youtube', url: social.youtube, label: 'YouTube' },
      { icon: 'pi pi-linkedin', url: social.linkedin, label: 'LinkedIn' },
      { icon: 'pi pi-twitter', url: social.x, label: 'X' },
      { icon: 'pi pi-whatsapp', url: whatsapp ? `https://wa.me/${whatsapp}` : '', label: 'WhatsApp' },
    ].filter((link) => link.url);
  }

  /** Writes the theme colours, and shades made from them, into the CSS variables of brand-theme.scss. */
  private applyTheme() {
    const style = this.document.documentElement.style;
    const set = (name: string, value: string) => style.setProperty(name, value);
    const { primary, dark, accent } = this.config.theme;

    const p = parseHex(primary) ?? parseHex(DEFAULT_BRANDING.theme.primary)!;
    set('--brand-primary', toHex(p));
    set('--brand-primary-rgb', p.join(', '));
    set('--brand-primary-dark', toHex(mix(p, [0, 0, 0], 0.2)));
    set('--brand-primary-light', toHex(mix(p, [255, 255, 255], 0.45)));
    set('--brand-primary-soft', toHex(mix(p, [255, 255, 255], 0.9)));

    const d = parseHex(dark) ?? parseHex(DEFAULT_BRANDING.theme.dark)!;
    set('--brand-navy', toHex(d));
    set('--brand-navy-rgb', d.join(', '));
    set('--brand-navy-light', toHex(mix(d, [255, 255, 255], 0.7)));

    const a = parseHex(accent) ?? parseHex(DEFAULT_BRANDING.theme.accent)!;
    set('--brand-accent', toHex(a));
    set('--brand-accent-rgb', a.join(', '));
    set('--brand-accent-strong', toHex(mix(a, [0, 0, 0], 0.15)));
    set('--brand-accent-light', toHex(mix(a, [255, 255, 255], 0.4)));
  }
}

// ---------------------------------------------------------------- helpers

type Rgb = [number, number, number];

/** "#0e705b" as [14, 112, 91]; null for anything that is not a 6-digit hex colour. */
function parseHex(value: string | undefined): Rgb | null {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec((value ?? '').trim());
  return match ? [parseInt(match[1], 16), parseInt(match[2], 16), parseInt(match[3], 16)] : null;
}

/** `colour` moved `amount` (0 to 1) of the way towards `towards`. */
function mix(colour: Rgb, towards: Rgb, amount: number): Rgb {
  return colour.map((c, i) => Math.round(c + (towards[i] - c) * amount)) as Rgb;
}

function toHex(colour: Rgb): string {
  return '#' + colour.map((c) => c.toString(16).padStart(2, '0')).join('');
}

/** A 404 (endpoint not deployed), 405, 501 or no answer at all (offline, CORS). */
function isUnavailable(err: HttpErrorResponse): boolean {
  return [0, 404, 405, 501].includes(err.status);
}

function errorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 401 || err.status === 403) {
      return 'Your session has expired. Please sign in again to change the branding.';
    }
    if (err.status === 413) {
      return 'The picture is too large.';
    }
    return err.error?.message || `The server answered ${err.status} ${err.statusText}.`;
  }
  return err instanceof Error && err.message ? err.message : 'Something went wrong. Please try again.';
}

function getPath(node: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>((current, key) => (isObject(current) ? current[key] : undefined), node);
}

/** The defaults with each saved value (text) turned into the setting's type and put in place. */
function applySaved(defaults: BrandingConfig, saved: Record<string, string>): BrandingConfig {
  const result = structuredClone(defaults) as unknown as Record<string, unknown>;
  for (const setting of BRANDING_SETTINGS) {
    if (!(setting.key in saved)) {
      continue;
    }
    const raw = saved[setting.key] ?? '';
    let value: unknown = raw;
    if (setting.type === 'lines') {
      value = raw.split('\n').map((line) => line.trim()).filter(Boolean);
    } else if (setting.type === 'toggle') {
      value = raw !== 'false';
    } else if (setting.type === 'color' && !parseHex(raw)) {
      continue; // unreadable colour: keep the default
    }
    const keys = setting.key.split('.');
    let node = result;
    for (const key of keys.slice(0, -1)) {
      node = node[key] as Record<string, unknown>;
    }
    node[keys[keys.length - 1]] = value;
  }
  return result as unknown as BrandingConfig;
}

/** Fills {name}, {shortName}, {portalName} and {year} in every text outside `app.shortName`/`app.name`/`app.portalName`. */
function fillPlaceholders(config: BrandingConfig): BrandingConfig {
  const values: Record<string, string> = {
    name: config.app.name,
    shortName: config.app.shortName,
    portalName: config.app.portalName,
    year: String(new Date().getFullYear()),
  };
  const fill = (node: unknown): unknown => {
    if (typeof node === 'string') {
      return node.replace(/\{(name|shortName|portalName|year)\}/g, (_, key: string) => values[key]);
    }
    if (Array.isArray(node)) {
      return node.map(fill);
    }
    if (isObject(node)) {
      return Object.fromEntries(Object.entries(node).map(([key, value]) => [key, fill(value)]));
    }
    return node;
  };
  const filled = fill(config) as BrandingConfig;
  // The names themselves are shown as typed, so a name can never refer to itself.
  filled.app.name = config.app.name;
  filled.app.shortName = config.app.shortName;
  filled.app.portalName = config.app.portalName;
  return filled;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toStringRecord(data: unknown): Record<string, string> {
  if (!isObject(data)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(data)
      .filter(([, value]) => value !== null && value !== undefined)
      .map(([key, value]) => [key, String(value)]),
  );
}

function readJson(key: string): Record<string, string> {
  try {
    return toStringRecord(JSON.parse(localStorage.getItem(key) || '{}'));
  } catch {
    return {};
  }
}

function writeJson(key: string, value: Record<string, string>): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('The picture could not be read.'));
    reader.readAsDataURL(file);
  });
}
