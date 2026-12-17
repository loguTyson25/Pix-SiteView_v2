import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { environment } from 'src/environments/environment';
import { Location } from '@angular/common';
import { SnapshotItem } from 'src/app/_models/dashboard.model';

import { saveAs } from 'file-saver';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-snapshot-view-page',
  templateUrl: './snapshot-view-page.component.html',
  styleUrls: ['./snapshot-view-page.component.scss'],
})
export class SnapshotViewPageComponent implements OnInit {
  cameraId!: string;
  fromDate!: string;
  toDate!: string;
  rowsPerPageOptions: any[] = [];
  // PrimeNG pagination
  first = 0; // index of first record
  rows = 9; // images per page

  allSnapshots: SnapshotItem[] = [];
  snapshots: SnapshotItem[] = [];

  showPreview = false;
  previewImage: SnapshotItem | null = null;

  loading = false;
  error = '';

  // pagination
  page = 1;
  count = 9; // ✅ 6 images per page
  totalSnapshots = 0;
  totalPages = 0;

  API_BASE_URL = environment.API_BASE_URL;

  header = {
    division: '',
    district: '',
    siteLocation: '',
    tender: '',
    status: '',
    contractorCompanyName: '',
  };
  tenderNumber!: string;

  constructor(
    private route: ActivatedRoute,
    private location: Location,
    private router: Router,
    private messageService: MessageService,
  ) {}

  ngOnInit() {
    this.route.queryParams.subscribe((params) => {
      this.cameraId = params['cameraId'];
      this.fromDate = params['fromDate'];
      this.toDate = params['toDate'];
      this.count = Number(params['count'] || 10);
      this.rowsPerPageOptions = [9, 18, 27, 36, 100];
      // ✅ Header info
      this.header.division = params['division'] || '';
      this.header.district = params['district'] || '';
      this.header.siteLocation = params['siteLocation'] || '';
      this.header.tender = params['tender'] || '';
      this.header.status = params['status'] || '';
      this.header.contractorCompanyName = params['contractorCompanyName'] || '';

      this.tenderNumber = params['tender'] || 'Tender';

      if (this.cameraId) {
        this.loadSnapshots();
      }
    });
  }
  loadSnapshots() {
    const payload = {
      cameraId: this.cameraId,
      fromDate: this.fromDate,
      toDate: this.toDate,
      count: this.count.toString(),
    };

    this.loading = true;
    this.error = '';

    fetch(`${this.API_BASE_URL}/api/Settings/GetSnapshots`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
      .then((res) => res.json())
      .then((res) => {
        console.log('Snapshot API:', res);
        this.totalSnapshots = res.totalSnapshots || 0;

        this.allSnapshots = res.images || [];
        // this.totalSnapshots = Number(res.totalSnapshots || 0);
        // this.totalPages = Math.ceil(this.totalSnapshots / this.count);
        const baseOptions = [9, 18, 27, 36];

        if (this.totalSnapshots > 0 && this.totalSnapshots < 100) {
          this.rowsPerPageOptions = [...baseOptions, this.totalSnapshots];
        } else {
          this.rowsPerPageOptions = baseOptions;
        }

        this.totalSnapshots = this.allSnapshots.length;

        this.totalPages = Math.ceil(this.totalSnapshots / 9);

        this.applyPagination();
        this.loading = false;
      })
      .catch((err) => {
        console.error(err);
        // this.error = 'Failed to load snapshots';
        this.loading = false;
      });
  }

  // applyPagination() {
  //   const skip = (this.page - 1) * 6;
  //   const take = 6;

  //   this.snapshots = this.allSnapshots.slice(skip, skip + take);
  // }
  applyPagination() {
    this.snapshots = this.allSnapshots.slice(
      this.first,
      this.first + this.rows,
    );
  }
  onPageChange(event: any) {
    this.first = event.first;
    this.rows = event.rows;
    this.applyPagination();
  }

  nextPage() {
    if (this.page < this.totalPages) {
      this.page++;
      this.applyPagination();
    }
  }

  prevPage() {
    if (this.page > 1) {
      this.page--;
      this.applyPagination();
    }
  }

  getStartIndex(): number {
    return (this.page - 1) * 9 + 1;
  }

  getEndIndex(): number {
    const end = this.page * 9;
    return end > this.allSnapshots.length ? this.allSnapshots.length : end;
  }

  downloadSingle(img: SnapshotItem, index: number) {
    if (!img || !img.imageUrl) return;

    const fileName = `${this.tenderNumber}_${index + 1}.jpg`;

    const url =
      `${this.API_BASE_URL}/api/Settings/DownloadSingleSnapshot` +
      `?imageUrl=${encodeURIComponent(img.imageUrl)}` +
      `&fileName=${encodeURIComponent(fileName)}`;

    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  getFileName(url: string): string {
    return url.split('/').pop() || 'snapshot.jpg';
  }

  downloadSelected() {
    const selected = this.allSnapshots.filter((x) => x.selected);

    if (!selected.length) {
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        life: 8000,
        detail: 'Select at least one image',
      });
      // alert('Select at least one image');
      return;
    }

    const payload = {
      tenderNumber: this.tenderNumber,
      urls: selected.map((x) => x.imageUrl),
    };

    fetch(`${this.API_BASE_URL}/api/Settings/DownloadSnapshotsZip`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
      .then((res) => res.blob())
      .then((blob) => {
        saveAs(blob, `${this.tenderNumber}_snapshots.zip`);
      });
  }

  clearSelection() {
    this.allSnapshots.forEach((img) => (img.selected = false));
  }

  goBack() {
    if (window.history.length > 1) {
      this.location.back();
      // browser history back
    } else {
      this.router.navigate(['/dashboard']); // fallback
    }
  }

  openPreview(img: SnapshotItem) {
    this.previewImage = img;
    this.showPreview = true;
  }

  closePreview() {
    this.showPreview = false;
    this.previewImage = null;
  }

  getPreviewIndex(): number {
    if (!this.previewImage) return 0;
    return this.allSnapshots.findIndex(
      (x) => x.imageUrl === this.previewImage?.imageUrl,
    );
  }
}
