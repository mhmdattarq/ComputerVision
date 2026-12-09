/**
 * ComputerVision - Main Application Controller
 * Connects CameraManager and MediaPipe Hands for real-time 2-hand camera effects
 * on both desktop/laptop and mobile browsers.
 */

import { CameraManager } from './src/utils/cameraUtils.js';
import { PerformanceMonitor } from './src/utils/drawUtils.js';
import { MediaPipeStudio } from './src/mediapipeStudio.js';

class App {
  constructor() {
    // DOM Elements
    this.videoEl = document.getElementById('webcam-video');
    this.canvasEl = document.getElementById('output-canvas');
    this.ctx = this.canvasEl.getContext('2d');

    this.statusText = document.getElementById('status-text');
    this.statusDot = document.getElementById('status-dot');

    this.metricFps = document.getElementById('metric-fps');
    this.metricLatency = document.getElementById('metric-latency');
    this.metricDetections = document.getElementById('metric-detections');

    this.btnToggleCam = document.getElementById('btn-toggle-cam');
    this.btnToggleMirror = document.getElementById('btn-toggle-mirror');
    this.inputFile = document.getElementById('input-file');

    // Engines & State
    this.camera = new CameraManager(this.videoEl);
    this.perfMonitor = new PerformanceMonitor();
    this.mediaPipeStudio = new MediaPipeStudio();

    this.isMirrored = localStorage.getItem('cv_camera_mirror') !== 'false';
    this.isLoopRunning = false;

    this.init();
  }

  async init() {
    this.updateMirrorButton();
    this.setupEventListeners();
    this.checkLibraryStatus();
    await this.startDefaultWebcam();
  }

  updateMirrorButton() {
    if (!this.btnToggleMirror) return;
    this.btnToggleMirror.setAttribute('aria-pressed', String(this.isMirrored));
    this.btnToggleMirror.innerHTML = this.isMirrored
      ? ' Mirror: ON'
      : ' Mirror: OFF';
    this.btnToggleMirror.style.borderColor = this.isMirrored ? 'var(--accent-cyan)' : 'var(--border-color)';
    this.btnToggleMirror.style.color = this.isMirrored ? 'var(--accent-cyan)' : 'var(--text-primary)';
  }

  checkLibraryStatus() {
    let checkCount = 0;
    const interval = setInterval(() => {
      checkCount++;
      const mpLoaded = typeof window.Hands !== 'undefined';

      if (mpLoaded) {
        if (this.statusText) this.statusText.textContent = 'Engine Vision SIAP';
        if (this.statusDot) {
          this.statusDot.classList.remove('loading');
          this.statusDot.style.backgroundColor = '#10b981';
          this.statusDot.style.boxShadow = '0 0 8px rgba(16, 185, 129, 0.5)';
        }
        clearInterval(interval);
      } else if (checkCount > 20) {
        if (this.statusText) this.statusText.textContent = 'Gagal Memuat Engine (Cek Internet)';
        if (this.statusDot) this.statusDot.classList.remove('loading');
        clearInterval(interval);
      }
    }, 300);
  }

  async startDefaultWebcam() {
    const res = await this.camera.startWebcam();
    if (res.success) {
      this.btnToggleCam.innerHTML = 'Stop Webcam';
      this.startRenderLoop();
    } else {
      console.warn('Akses Webcam:', res.error);
    }
  }

  setupEventListeners() {
    // Toggle Webcam Button
    this.btnToggleCam.addEventListener('click', async () => {
      if (this.camera.isStreaming) {
        this.camera.stopCurrentStream();
        this.btnToggleCam.innerHTML = 'Start Webcam';
      } else {
        const res = await this.camera.startWebcam();
        if (res.success) {
          this.btnToggleCam.innerHTML = 'Stop Webcam';
          this.startRenderLoop();
        }
      }
    });

    // Toggle Mirror Button
    if (this.btnToggleMirror) {
      this.btnToggleMirror.addEventListener('click', () => {
        this.isMirrored = !this.isMirrored;
        localStorage.setItem('cv_camera_mirror', String(this.isMirrored));
        this.updateMirrorButton();
        if (!this.camera.isStreaming && this.camera.isReady()) {
          this.triggerSingleFrameProcess();
        }
      });
    }

    // Image Upload
    this.inputFile.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (file) {
        const res = await this.camera.loadUploadedImage(file);
        if (res.success) {
          this.btnToggleCam.innerHTML = 'Start Webcam';
          this.triggerSingleFrameProcess();
        }
      }
    });
  }

  startRenderLoop() {
    if (this.isLoopRunning) return;
    this.isLoopRunning = true;

    const render = async () => {
      if (!this.camera.isReady()) {
        if (this.camera.isStreaming) {
          requestAnimationFrame(render);
        } else {
          this.isLoopRunning = false;
        }
        return;
      }

      this.perfMonitor.begin();

      const inputSource = this.camera.getInputSource();
      const dims = this.camera.getDimensions();

      if (this.canvasEl.width !== dims.width || this.canvasEl.height !== dims.height) {
        this.canvasEl.width = dims.width;
        this.canvasEl.height = dims.height;
      }

      this.drawInputFrame(inputSource, dims.width, dims.height);
      await this.mediaPipeStudio.processFrame(inputSource, this.canvasEl, this.isMirrored);
      this.updateMediaPipeLogs();

      this.perfMonitor.end();
      this.updateMetrics();

      if (this.camera.isStreaming) {
        requestAnimationFrame(render);
      } else {
        this.isLoopRunning = false;
      }
    };

    requestAnimationFrame(render);
  }

  async triggerSingleFrameProcess() {
    if (!this.camera.isReady()) return;

    this.perfMonitor.begin();
    const inputSource = this.camera.getInputSource();
    const dims = this.camera.getDimensions();

    this.canvasEl.width = dims.width;
    this.canvasEl.height = dims.height;
    this.drawInputFrame(inputSource, dims.width, dims.height);
    await this.mediaPipeStudio.processFrame(inputSource, this.canvasEl, this.isMirrored);
    this.updateMediaPipeLogs();

    this.perfMonitor.end();
    this.updateMetrics();
  }

  drawInputFrame(inputSource, width, height) {
    this.ctx.clearRect(0, 0, width, height);
    this.ctx.save();
    if (this.isMirrored) {
      this.ctx.translate(width, 0);
      this.ctx.scale(-1, 1);
    }
    this.ctx.drawImage(inputSource, 0, 0, width, height);
    this.ctx.restore();
  }

  updateMetrics() {
    const { fps, latency } = this.perfMonitor.getMetrics();
    this.metricFps.textContent = fps;
    this.metricLatency.textContent = `${latency}ms`;
  }

  updateMediaPipeLogs() {
    const res = this.mediaPipeStudio.latestGestureResult;
    const count = res ? res.handsCount : 0;
    this.metricDetections.textContent = count;
  }
}

// Instantiate App when DOM is loaded
window.addEventListener('DOMContentLoaded', () => {
  new App();
});
