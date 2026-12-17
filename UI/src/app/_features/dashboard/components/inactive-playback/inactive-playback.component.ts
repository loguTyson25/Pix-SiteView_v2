import { Component, AfterViewInit, OnInit } from '@angular/core';
import { Location } from '@angular/common';
import { GeneralService } from 'src/app/_services/general.service';
import { environment } from 'src/environments/environment';
import { MessageService } from 'primeng/api';
import { Router } from '@angular/router';



@Component({
  selector: 'app-inactive-playback',
  templateUrl: './inactive-playback.component.html',
  styleUrls: ['./inactive-playback.component.scss']
})
export class InactivePlaybackComponent implements OnInit {

  // Header
  header = {
    division: '',
    district: '',
    workId: '',
    status: '',
    updated: '',
    contractorCompanyName: '',
  };

  cameras: any[] = [];
  currentIndex = 0;
  isSingleCamera = false;

  currentStream = 'main';
  isPlayback = false;
  currentPlaybackId: string | null = null;

  streamList: string[] = [];
  divList: string[] = [];
  distList: string[] = [];
  workList: string[] = [];
  statList: string[] = [];
  companyname:string[] = [];

  camCount = 0;

  safeBaseUrl = environment.apiUrl.replace(/\/api\/?$/, '').trim();
  API_BASE_URL = environment.API_BASE_URL;

  slidePrev!: HTMLElement | null;
  slideNext!: HTMLElement | null;
  closeBtn!: HTMLElement | null;
  boxes: HTMLElement[] = [];
  resBtns: HTMLElement[] = [];

  constructor(
    private state: GeneralService,
    private location: Location,
    private messageService: MessageService,
      private router: Router
  ) {}


ngOnInit() {


   const fromSnapshot = sessionStorage.getItem('FROM_SNAPSHOT');

  if (fromSnapshot) {
    sessionStorage.removeItem('FROM_SNAPSHOT');

    // 🚀 FAST soft reload
    setTimeout(() => {
      this.softReloadLiveViewer();
    }, 0);

    return;
  }

  // normal first-time load
  this.softReloadLiveViewer();
  // ✅ Restore state from sessionStorage
  const saved = sessionStorage.getItem('liveViewerState');

  if (saved) {
    const parsed = JSON.parse(saved);
console.log('Restored cameras from sessionStorage:', parsed.cameras);
    this.cameras = parsed.cameras || [];
    this.currentIndex = parsed.selectedIndex || 0;

    // restore into service also
    this.state.setState(this.cameras, this.currentIndex);
  } 
  else {
    // fallback to service
    this.cameras = this.state.cameras || [];
    this.currentIndex = this.state.selectedIndex || 0;
  }

  this.isSingleCamera = this.cameras.length === 1;
}


  ngAfterViewInit() {
    const stateData = this.state.getState?.();
    if (!stateData || !Array.isArray(stateData.cameras) || !stateData.cameras.length) {
      console.error('LiveViewer: no camera data in service state');
      return;
    }

    const cams = stateData.cameras;

    this.currentIndex =
      typeof stateData.selectedIndex === 'number'
        ? stateData.selectedIndex
        : cams.findIndex(c => c.rtmpUrl && c.rtmpUrl.trim() !== '');

    if (this.currentIndex === -1) this.currentIndex = 0;

    this.streamList = cams.map((c: any) =>
      c.rtmpUrl && c.rtmpUrl.trim() !== '' ? c.rtmpUrl : c.rtspUrl || ''
    );

//     this.streamList = cams.map((c: any) =>
//   c.rtmpUrl && c.rtmpUrl.trim() !== '' 
//     ? c.rtmpUrl 
//     : (c.rtspUrl || '')
// );


    this.divList = cams.map((c: any) => c.divisionName || '');
    this.distList = cams.map((c: any) => c.districtName || '');
    this.workList = cams.map((c: any) => c.tenderNumber || '');
    this.statList = cams.map((c: any) => c.workStatus || '');
    this.companyname = cams.map((c: any) => c.contractorCompanyName || '');

    this.camCount = this.streamList.length;
    

    this.slidePrev = document.getElementById('slidePrev');
    this.slideNext = document.getElementById('slideNext');
    this.closeBtn = document.querySelector('.close-btn');
    this.boxes = Array.from(document.querySelectorAll('.cam-box')) as HTMLElement[];
    this.resBtns = Array.from(document.querySelectorAll('.res-btn')) as HTMLElement[];

    // Initial load
    this.setSingleLiveStream(this.currentIndex);
    this.bindControls();
    
  }

  // ================= HEADER =================

  updateHeader() {
   
    const top = document.querySelector('.top-info-bar');
    if (!top) return;

    const spans = top.querySelectorAll('span');
    spans[0].textContent = 'Division: ' + (this.divList[this.currentIndex] || '');
    spans[1].textContent = 'District: ' + (this.distList[this.currentIndex] || '');
    spans[2].textContent = 'Tender Reference No: ' + (this.workList[this.currentIndex] || '');
    spans[3].textContent = 'Contractor Company Name:: ' + (this.companyname[this.currentIndex] || '');
    spans[4].textContent = 'Status: ' + (this.statList[this.currentIndex] || '');
  }

  hideUnusedCameras() {
    this.boxes.forEach((b, i) => {
      b.style.display = i < this.camCount ? 'block' : 'none';
    });
  }

  // ================= STREAM LOGIC =================

  getLiveUrl(i: number, type: string) {
    const base = this.streamList[i] || '';

    if (base.startsWith('rtmp://')) return base;

    if (type === 'sub') return base.replace(/\.264$/, '_third.264');
    if (type === 'third') return base.replace(/\.264$/, '_fourth.264');

    return base;
  }


setSingleLiveStream(index: number) {
  const stream = this.streamList[index] || '';
  const isRTMP = stream.startsWith('rtmp://');

  const img = document.getElementById('cam01') as HTMLImageElement;
  const iframe = document.getElementById('cam01Frame') as HTMLIFrameElement;
  const video = document.getElementById('cam01Video') as HTMLVideoElement;

  if (!img || !iframe || !video) return;

  // Hide all layers
  img.style.display = 'none';
  iframe.style.display = 'none';
  video.style.display = 'none';

  // Disable quality buttons for RTMP
  this.resBtns.forEach(b => {
    b.style.pointerEvents = isRTMP ? 'none' : 'auto';
    b.style.opacity = isRTMP ? '0.5' : '1';
  });

  // ================= RTMP → iframe =================
  // if (isRTMP) {
  //   debugger;
  //   const safeLiveUrl: any = this.cameras[index]?.latestVideoRecord;
  //   const liveUrl =
  //     typeof safeLiveUrl === 'string'
  //       ? safeLiveUrl
  //       : safeLiveUrl?.changingThisBreaksApplicationSecurity || '';

  //   if (!liveUrl) {
  //     console.error('RTMP camera has no liveUrl');
  //     return;
  //   }

  //   video.src = liveUrl;
  //   video.style.display = 'block';
  //   this.updateHeader();
  //   return;
  // }

if (isRTMP) {

  const liveUrl = this.cameras[index]?.latestVideoRecord;
  if (liveUrl) {
    video.src = liveUrl;
    video.style.display = 'block';
    this.setStatus('Playback');
    this.updateHeader();
    return;
  }

  const snapshot = this.cameras[index]?.latestSnapshot?.snapshotUrl;
  if (snapshot) {
    img.src = snapshot;
    img.style.display = 'block';
    this.setStatus('Completed');
    this.updateHeader();
    return;
  }

  this.setStatus('No Data');
  this.updateHeader();
  return;
}

  // const rtsp = this.getLiveUrl(index, this.currentStream);
  // img.src = `${this.safeBaseUrl}/api/settings/live?rtspUrl=${encodeURIComponent(rtsp)}`;
  // img.style.display = 'block';

  this.updateHeader();
}


  getActiveChannel() {
    return this.currentIndex + 1;
  }

  private isSingle(): boolean {
  return this.camCount <= 1;
}


  // ================= CONTROLS =================

  bindControls() {

if (this.slideNext) {
  this.slideNext.onclick = () => {

    // 🔥 stop any playback before sliding
    if (this.isPlayback) {
      this.stopPlaybackVideo();
    }

    this.currentIndex = (this.currentIndex + 1) % this.camCount;
    this.setSingleLiveStream(this.currentIndex);
  };
}

if (this.slidePrev) {
  this.slidePrev.onclick = () => {

    // 🔥 stop any playback before sliding
    if (this.isPlayback) {
      this.stopPlaybackVideo();
    }

    this.currentIndex = (this.currentIndex - 1 + this.camCount) % this.camCount;
    this.setSingleLiveStream(this.currentIndex);
  };
}

this.resBtns.forEach(btn => {
  btn.onclick = () => {

    if (this.isPlayback) {
      this.stopPlaybackVideo();   // 🔥 stop playback first
    }

    const base = this.streamList[this.currentIndex] || '';
    if (base.startsWith('rtmp://')) return;

    this.resBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    this.currentStream = btn.dataset['stream'] || 'main';
    this.setSingleLiveStream(this.currentIndex);
  };



});


    const pbBtn = document.getElementById('pbBtn');
    if (pbBtn) pbBtn.onclick = () => this.initPlaybackDefaults();

    const pbCancel = document.getElementById('pbCancel');
    if (pbCancel) pbCancel.onclick = () => this.closePlayback();

    const pbOk = document.getElementById('pbOk');
    if (pbOk) pbOk.onclick = () => this.handlePlaybackSubmit();


      const snapBtn = document.getElementById('snapBtn');
if (snapBtn) snapBtn.onclick = () => this.openSnapshotPopup();

const snapCancel = document.getElementById('snapCancel');
if (snapCancel) snapCancel.onclick = () => this.closeSnapshotPopup();

const snapOk = document.getElementById('snapOk');
if (snapOk) snapOk.onclick = () => this.submitSnapshots();
  }

private parseSnapshotTime(snapshotTime: string): Date | null {

  if (!snapshotTime) return null;

  const [datePart, timePart] = snapshotTime.split(' ');
  if (!datePart || !timePart) return null;

  const [y, m, d] = datePart.split('-').map(Number);
  const [hh, mm, ss] = timePart.split(':').map(Number);

  return new Date(y, m - 1, d, hh, mm, ss);
}


openSnapshotPopup() {
  const popup = document.getElementById('snapshotPopup');
  popup?.classList.remove('hide');

  const fromInput = document.getElementById('snapFromDateTime') as HTMLInputElement;
  const toInput   = document.getElementById('snapToDateTime') as HTMLInputElement;



    if (!fromInput || !toInput) return;

    const cam = this.cameras[this.currentIndex];
    const snap = cam?.latestSnapshot;

    if (!snap?.snapshotTime) {
      console.warn('No snapshotTime found');
      return;
    }

   
    const toDate = this.parseSnapshotTime(snap.snapshotTime);
    if (!toDate) return;

 
    const fromDate = new Date(toDate);
    fromDate.setDate(fromDate.getDate() - 1);

    fromInput.value = this.toDateTimeLocal(fromDate);
    toInput.value   = this.toDateTimeLocal(toDate);

    console.log('Snapshot defaults:', {
      from: fromInput.value,
      to: toInput.value
    });
}

closeSnapshotPopup() {
  document.getElementById('snapshotPopup')?.classList.add('hide');
}


submitSnapshots() {

  const fromDT = (document.getElementById('snapFromDateTime') as HTMLInputElement).value;
  const toDT   = (document.getElementById('snapToDateTime') as HTMLInputElement).value;
  const count  = (document.getElementById('snapCount') as HTMLInputElement).value;

  if (!fromDT || !toDT) {
    alert('Select date and time range');
    return;
  }

  if (!count || +count <= 0) {
    alert('Enter a valid count');
    return;
  }

  sessionStorage.setItem('liveViewerState', JSON.stringify({
    cameras: this.cameras,
    selectedIndex: this.currentIndex
  }));

  
  const liveUrl: any = this.cameras[this.currentIndex]?.liveUrl;

  const url =
    typeof liveUrl === 'string'
      ? liveUrl
      : liveUrl?.changingThisBreaksApplicationSecurity || '';

  // const cameraId = url.split('/').pop();
  const cameraId = url.split('/').filter((x: string) => x).pop();

  
  // const cameraId = this.streamList[this.currentIndex].split('/').pop();
  const division = this.divList[this.currentIndex];
  const district = this.distList[this.currentIndex];
  const contractorCompanyName = this.companyname[this.currentIndex];
  const tender   = this.workList[this.currentIndex];
  const status   = this.statList[this.currentIndex];

  this.closeSnapshotPopup();


   sessionStorage.setItem('FROM_SNAPSHOT', 'true');

  this.router.navigate(['/snap-shots'], {
    queryParams: {
      cameraId,
      fromDate: fromDT + ':00',
      toDate: toDT + ':00',
      count,
      division,
      district,
      contractorCompanyName,
      tender,
      status
    }
  });
}

private toDateTimeLocal(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0');

  return (
    date.getFullYear() + '-' +
    pad(date.getMonth() + 1) + '-' +
    pad(date.getDate()) + 'T' +
    pad(date.getHours()) + ':' +
    pad(date.getMinutes())
  );
}


private extractDateFromRecording(url: any): Date | null {
  if (!url) return null;


  const realUrl: string =
    typeof url === 'string'
      ? url
      : url.changingThisBreaksApplicationSecurity;

  if (!realUrl) return null;


  const file = realUrl.split('/').pop();
  if (!file) return null;

  const clean = file.replace('.mp4', '');
  const [datePart, timePart] = clean.split('_');
  if (!datePart || !timePart) return null;

  const [y, m, d] = datePart.split('-').map(Number);
  const [hh, mm, ss] = timePart.split('-').map(Number);

  return new Date(y, m - 1, d, hh, mm, ss);
}



initPlaybackDefaults() {
  const modal = document.getElementById('playbackPopup');
  modal?.classList.remove('hide');


  setTimeout(() => {
    const fromInput = document.getElementById('pbFromDateTime') as HTMLInputElement;
    const toInput   = document.getElementById('pbToDateTime') as HTMLInputElement;

    if (!fromInput || !toInput) return;

    const cam = this.cameras[this.currentIndex];
  
    if (!cam || !cam.latestVideoRecord) return;

    const fromDate = this.extractDateFromRecording(cam.latestVideoRecord);
    if (!fromDate) return;

    const toDate = new Date(fromDate.getTime() + 5 * 60 * 1000);

    fromInput.value = this.toDateTimeLocal(fromDate);
    toInput.value   = this.toDateTimeLocal(toDate);
 

  }, 0); 
}





  closePlayback() {
    const pbModal = document.getElementById('playbackPopup');
    pbModal?.classList.add('hide');
  }


  handlePlaybackSubmit() {

  const fromDT = (document.getElementById('pbFromDateTime') as HTMLInputElement).value;
  const toDT   = (document.getElementById('pbToDateTime') as HTMLInputElement).value;

  if (!fromDT || !toDT) {
    alert('Select From and To Date & Time');
    return;
  }

  const fromDate = new Date(fromDT);
  const toDate   = new Date(toDT);

  if (toDate <= fromDate) {
    alert('To Date & Time must be after From Date & Time');
    return;
  }

  // const dtFmt = fromDT.substring(0,10).replace(/-/g, '');
  // const from  = fromDT.substring(11,16).replace(/:/g, '') + '00';
  // const to    = toDT.substring(11,16).replace(/:/g, '') + '00';


    const fromDateFmt = fromDT.substring(0,10).replace(/-/g, '');
const toDateFmt   = toDT.substring(0,10).replace(/-/g, '');

const fromTime = fromDT.substring(11,16).replace(/:/g, '') + '00';
const toTime   = toDT.substring(11,16).replace(/:/g, '') + '00';

  // this.setPlaybackForChannel(this.getActiveChannel(), dtFmt, from, to);
 this.setPlaybackForChannel(this.getActiveChannel(), fromDateFmt, toDateFmt, fromTime,toTime);


  this.isPlayback = true;
  this.resBtns.forEach(b => b.style.pointerEvents = 'none');

  document.getElementById('playbackPopup')?.classList.add('hide');
  this.setStatus('Playback');
}

setPlaybackForChannel(ch: number, fromDate: string,
  toDate: string,
  fromTime: string,
  toTime: string) {

  const baseStream = this.streamList[ch - 1] || '';

  const img = document.getElementById('cam01') as HTMLImageElement;
  const video = document.getElementById('cam01Video') as HTMLVideoElement;
  const iframe = document.getElementById('cam01Frame') as HTMLIFrameElement;

  if (!img || !video) {
    console.error('Playback elements not found');
    return;
  }

 
  img.style.display = 'none';
  if (iframe) iframe.style.display = 'none';


  if (baseStream.startsWith('rtmp://')) {

    const camName = baseStream.split('/').pop();

    // const startTime =
    //   dtFmt.substring(0, 4) + '-' +
    //   dtFmt.substring(4, 6) + '-' +
    //   dtFmt.substring(6, 8) + 'T' +
    //   from.substring(0, 2) + ':' +
    //   from.substring(2, 4) + ':00';

    // const endTime =
    //   dtFmt.substring(0, 4) + '-' +
    //   dtFmt.substring(4, 6) + '-' +
    //   dtFmt.substring(6, 8) + 'T' +
    //   to.substring(0, 2) + ':' +
    //   to.substring(2, 4) + ':00';

        const startTime =
  fromDate.substring(0, 4) + '-' +
  fromDate.substring(4, 6) + '-' +
  fromDate.substring(6, 8) + 'T' +
  fromTime.substring(0, 2) + ':' +
  fromTime.substring(2, 4) + ':00';

const endTime =
  toDate.substring(0, 4) + '-' +
  toDate.substring(4, 6) + '-' +
  toDate.substring(6, 8) + 'T' +
  toTime.substring(0, 2) + ':' +
  toTime.substring(2, 4) + ':00';

    fetch(`${this.API_BASE_URL}/api/Settings/playback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cameraId: camName,
        startTime: startTime,
        endTime: endTime
      })
    })
    .then(r => {
      if (!r.ok) throw new Error('Playback not found');
      return r.json();
    })
    .then(res => {
      this.currentPlaybackId = res.data.playbackId;

      video.src = res.data.videoUrl;
      video.load();
      video.muted = true;
      video.style.display = 'block';
      video.play();

      setTimeout(() => {
        this.enableDragAndResize();
      }, 500);
    })
    .catch(err => {
      console.error('Playback error', err);
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        life: 8000,
        detail: 'No recording found for selected time',
      });
      this.restoreToLive();
    });

    return;
  }



  video.pause();
  video.src = '';
  video.style.display = 'none';

  img.style.display = 'block';

  // const pbURL =
  //   'rtsp://admin:Admin%401234@43.252.94.42:8554/recording' +
  //   '?ch=' + ch +
  //   '&stream=1&start=' + dtFmt + from +
  //   '&stop=' + dtFmt + to;

  const pbURL =
  'rtsp://admin:Admin%401234@43.252.94.42:8554/recording' +
  '?ch=' + ch +
  '&stream=1' +
  '&start=' + fromDate + fromTime +
  '&stop='  + toDate + toTime;


  img.src = `${this.safeBaseUrl}/api/settings/live?rtspUrl=${encodeURIComponent(pbURL)}`;
}

restoreToLive() {
  this.isPlayback = false;

  const img = document.getElementById('cam01') as HTMLImageElement;
  const video = document.getElementById('cam01Video') as HTMLVideoElement;
  const iframe = document.getElementById('cam01Frame') as HTMLIFrameElement;

  if (video) {
    video.pause();
    video.src = '';
    video.style.display = 'none';
  }

  if (iframe) iframe.style.display = 'none';

  if (img) img.style.display = 'block';

  this.currentStream = 'main';
  this.setSingleLiveStream(this.currentIndex);

  this.resBtns.forEach(b => b.style.pointerEvents = 'auto');
  this.setStatus('Live');
}


setStatus(text: string) {
  const dot = document.querySelector('.live-dot');
  if (!dot) return;

  const next = dot.nextSibling as Text;
  if (next) {
    next.textContent = ' ' + text;
  }
}


stopPlaybackVideo() {
  const videos = document.querySelectorAll('video');

  videos.forEach((v: any) => {
    v.pause();
    v.currentTime = 0;
    v.src = '';
    v.load();
    v.style.display = 'none';
  });

  const imgs = document.querySelectorAll('.cam-box img');
  imgs.forEach((img: any) => img.style.display = 'block');

  this.isPlayback = false;
  this.currentPlaybackId = null;

 
  this.resBtns.forEach(b => b.style.pointerEvents = 'auto');
  this.setStatus('Live');
}



enableDragAndResize() {
  const wrapper = document.getElementById('videoWrapper') as HTMLElement;
  const handle = wrapper.querySelector('.resize-handle') as HTMLElement;

  let isDragging = false;
  let isResizing = false;
  let offsetX = 0;
  let offsetY = 0;


  wrapper.addEventListener('mousedown', (e) => {
    if ((e.target as HTMLElement).classList.contains('resize-handle')) return;
    isDragging = true;
    offsetX = e.clientX - wrapper.offsetLeft;
    offsetY = e.clientY - wrapper.offsetTop;
    wrapper.classList.add('video-floating');
  });

  document.addEventListener('mousemove', (e) => {
    if (isDragging) {
      wrapper.style.left = e.clientX - offsetX + 'px';
      wrapper.style.top = e.clientY - offsetY + 'px';
    }

    if (isResizing) {
      wrapper.style.width = e.clientX - wrapper.offsetLeft + 'px';
      wrapper.style.height = e.clientY - wrapper.offsetTop + 'px';
    }
  });

  document.addEventListener('mouseup', () => {
    isDragging = false;
    isResizing = false;
  });

  // Resize
  handle.addEventListener('mousedown', (e) => {
    e.stopPropagation();
    isResizing = true;
  });
}
  goBack() {
    if (this.isPlayback) { 
      this.restoreToLive();
   if (this.currentPlaybackId) {
    fetch(`${this.API_BASE_URL}/api/settings/playback/${this.currentPlaybackId}`, {
      method: 'DELETE'
    })
    .then(() => console.log('Playback deleted:', this.currentPlaybackId))
    .catch(err => console.warn('Delete playback failed', err));
  }
      return;
    }

   sessionStorage.removeItem('liveViewerReloaded');
   this.location.back();
  }

    private softReloadLiveViewer() {

  if (!this.cameras || !this.cameras.length) {
    const saved = sessionStorage.getItem('liveViewerState');
    if (saved) {
      const parsed = JSON.parse(saved);
      this.cameras = parsed.cameras || [];
      this.currentIndex = parsed.selectedIndex || 0;
      this.state.setState(this.cameras, this.currentIndex);
    }
  }

  if (!this.cameras.length) return;

  // rebuild lists
  this.streamList = this.cameras.map(c =>
    c.rtmpUrl?.trim() ? c.rtmpUrl : c.rtspUrl || ''
  );

  this.divList  = this.cameras.map(c => c.divisionName || '');
  this.distList = this.cameras.map(c => c.districtName || '');
  this.companyname = this.cameras.map(c => c.contractorCompanyName || '');
  this.workList = this.cameras.map(c => c.tenderNumber || '');
  this.statList = this.cameras.map(c => c.workStatus || '');

  this.camCount = this.streamList.length;

 
  this.resBtns = Array.from(document.querySelectorAll('.res-btn')) as HTMLElement[];

 
  this.setSingleLiveStream(this.currentIndex);
  this.bindControls();
}

}
