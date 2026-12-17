import { Component, OnInit } from '@angular/core';
import { MessageService } from 'primeng/api';
import {
  BRANDING_SECTIONS,
  BRANDING_SETTINGS,
  BrandingSection,
  BrandingSectionId,
  BrandingSetting,
  IMAGE_ACCEPT,
  MAX_IMAGE_BYTES,
  MAX_LOCAL_IMAGE_BYTES,
} from 'src/app/_models/branding-settings';
import { BrandingService, BrandingStore } from 'src/app/_services/branding.service';
import { privileges } from 'src/app/shared/commonFunctions';

const HEX = /^#[0-9a-f]{6}$/i;

/**
 * Settings > Branding: the application's titles, theme colours, logos, footer and login-page
 * text. Saving applies the change to the whole app at once (BrandingService), without a reload.
 */
@Component({
  selector: 'app-branding-configuration',
  templateUrl: './branding-configuration.component.html',
  styleUrls: ['./branding-configuration.component.scss'],
})
export class BrandingConfigurationComponent implements OnInit {
  readonly sections: BrandingSection[] = BRANDING_SECTIONS;
  readonly settingsBySection = Object.fromEntries(
    BRANDING_SECTIONS.map((section) => [section.id, BRANDING_SETTINGS.filter((s) => s.section === section.id)]),
  ) as Record<BrandingSectionId, BrandingSetting[]>;
  readonly canEdit = [privileges.CAMERA_CONFIGURATION];
  readonly accept = IMAGE_ACCEPT;

  /** What each box holds now, by setting key. */
  values: Record<string, string> = {};
  saving = false;
  loading = true;
  uploadingKey: string | null = null;

  /** What was last loaded or saved, to tell which settings have unsaved edits. */
  private savedValues: Record<string, string> = {};

  constructor(public brand: BrandingService, private messageService: MessageService) {}

  ngOnInit(): void {
    this.fill();
    // Show the latest saved values (another admin may have changed them since the app started).
    this.brand.reload().then(() => {
      this.fill();
      this.loading = false;
    });
  }

  get store(): BrandingStore {
    return this.brand.store;
  }

  get busy(): boolean {
    return this.saving || this.uploadingKey !== null;
  }

  isChanged(setting: BrandingSetting): boolean {
    return (this.values[setting.key] ?? '') !== (this.savedValues[setting.key] ?? '');
  }

  get changedCount(): number {
    return BRANDING_SETTINGS.filter((setting) => setting.type !== 'toggle' && this.isChanged(setting)).length;
  }

  isCustomised(setting: BrandingSetting): boolean {
    return this.brand.isCustomised(setting);
  }

  /** Scrolls to a section (the router owns the URL's # part, so plain anchors would not work). */
  jumpTo(id: BrandingSectionId) {
    document.getElementById('bc-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  save(setting: BrandingSetting) {
    this.saveValues({ [setting.key]: this.values[setting.key] ?? '' });
  }

  saveAll() {
    const changed = BRANDING_SETTINGS.filter((setting) => this.isChanged(setting));
    this.saveValues(Object.fromEntries(changed.map((setting) => [setting.key, this.values[setting.key] ?? ''])));
  }

  /** Goes back to the built-in value (Pix-SiteView defaults). */
  reset(setting: BrandingSetting) {
    this.saveValues({ [setting.key]: null }, undefined, `${setting.label} is back to the default.`);
  }

  /** On/off settings save as soon as they are switched, and switch back if the save fails. */
  toggle(setting: BrandingSetting, on: boolean) {
    const before = this.values[setting.key];
    this.values[setting.key] = String(on);
    this.saveValues({ [setting.key]: String(on) }, () => (this.values[setting.key] = before));
  }

  isOn(setting: BrandingSetting): boolean {
    return this.values[setting.key] !== 'false';
  }

  /** The colour picker needs a valid #rrggbb value even while the text box holds something else. */
  pickerColour(value: string): string {
    return HEX.test((value ?? '').trim()) ? value.trim() : '#000000';
  }

  /** A colour for the live preview: the box's value when valid, otherwise the current theme's. */
  previewColour(key: string): string {
    const value = (this.values[key] ?? '').trim();
    if (HEX.test(value)) {
      return value;
    }
    const theme = this.brand.config.theme as unknown as Record<string, string>;
    return theme[key.split('.')[1]];
  }

  get previewGradient(): string {
    return `linear-gradient(120deg, ${this.previewColour('theme.dark')} 0%, ${this.previewColour('theme.primary')} 62%, ${this.previewColour('theme.accent')} 100%)`;
  }

  async onFileChosen(setting: BrandingSetting, event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // so choosing the same file again still triggers a change
    if (!file) {
      return;
    }

    const extension = '.' + (file.name.split('.').pop() ?? '').toLowerCase();
    if (!IMAGE_ACCEPT.split(',').includes(extension)) {
      this.showError('Please choose a PNG, JPG, GIF, WebP, SVG or ICO picture.');
      return;
    }
    const limit = this.store === 'browser' ? MAX_LOCAL_IMAGE_BYTES : MAX_IMAGE_BYTES;
    if (file.size > limit) {
      this.showError(
        this.store === 'browser'
          ? `Without the updated API, pictures are kept in this browser and must be under ${limit / 1024 / 1024} MB.`
          : `The picture is larger than ${limit / 1024 / 1024} MB.`,
      );
      return;
    }

    this.uploadingKey = setting.key;
    try {
      const value = await this.brand.uploadAsset(file, setting.key);
      this.values[setting.key] = value;
      this.saveValues({ [setting.key]: value });
    } catch (err) {
      this.showError(err instanceof Error ? err.message : 'The picture could not be uploaded.');
    } finally {
      this.uploadingKey = null;
    }
  }

  removeImage(setting: BrandingSetting) {
    this.values[setting.key] = '';
    this.saveValues({ [setting.key]: '' });
  }

  private fill() {
    for (const setting of BRANDING_SETTINGS) {
      const text = this.brand.rawText(setting);
      this.values[setting.key] = text;
      this.savedValues[setting.key] = text;
    }
  }

  private async saveValues(values: Record<string, string | null>, onFail?: () => void, successDetail?: string) {
    const keys = Object.keys(values);
    if (keys.length === 0) {
      this.messageService.add({ severity: 'info', summary: 'Nothing to save', life: 2500, detail: 'No settings were changed.' });
      return;
    }

    const cleaned = Object.fromEntries(
      keys.map((key) => [key, values[key] === null ? null : this.normalise(key, values[key] as string)]),
    );
    const problem = this.validate(cleaned);
    if (problem) {
      this.showError(problem);
      onFail?.();
      return;
    }

    this.saving = true;
    try {
      const where = await this.brand.save(cleaned);
      // Saved (or reset) values as the service now has them, so the boxes show exactly that.
      for (const key of keys) {
        const setting = BRANDING_SETTINGS.find((s) => s.key === key);
        if (setting) {
          const text = this.brand.rawText(setting);
          this.values[key] = text;
          this.savedValues[key] = text;
        }
      }
      this.messageService.add({
        severity: 'success',
        summary: where === 'server' ? 'Saved' : 'Saved in this browser',
        life: where === 'server' ? 2500 : 6000,
        detail:
          (successDetail ?? (keys.length === 1 ? 'The setting was saved.' : `${keys.length} settings were saved.`)) +
          (where === 'browser' ? ' Deploy the updated API to share branding with every user.' : ''),
      });
    } catch (err) {
      this.showError(err instanceof Error ? err.message : 'The settings could not be saved.');
      onFail?.();
    } finally {
      this.saving = false;
    }
  }

  /** Trims text; one highlight per line without blank lines; colours in lower case. */
  private normalise(key: string, value: string): string {
    const setting = BRANDING_SETTINGS.find((s) => s.key === key);
    let text = (value ?? '').trim();
    if (setting?.type === 'lines') {
      text = text.split('\n').map((line) => line.trim()).filter(Boolean).join('\n');
    }
    if (setting?.type === 'color') {
      text = text.toLowerCase();
    }
    return text;
  }

  /** The first problem with the values, or null when they can all be saved. */
  private validate(values: Record<string, string | null>): string | null {
    for (const [key, value] of Object.entries(values)) {
      const setting = BRANDING_SETTINGS.find((s) => s.key === key);
      if (!setting || !value) {
        if (setting && !value && (setting.key === 'app.shortName' || setting.type === 'color') && value !== null) {
          return `${setting.label} cannot be empty.`;
        }
        continue;
      }
      if (setting.type === 'url' && !/^https?:\/\/\S+$/i.test(value)) {
        return `${setting.label} must start with http:// or https://.`;
      }
      if (setting.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        return `${setting.label} is not a valid email address.`;
      }
      if (setting.type === 'color' && !HEX.test(value)) {
        return `${setting.label} must be a colour code such as #0e705b.`;
      }
      if (value.length > 20000) {
        return `${setting.label} is too long.`;
      }
    }
    return null;
  }

  private showError(detail: string) {
    this.messageService.add({ severity: 'error', summary: 'Not saved', life: 5000, detail });
  }
}
