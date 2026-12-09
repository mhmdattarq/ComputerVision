/**
 * Camera and Input Source Utilities
 * Handles Webcam initialization, device enumeration, image uploads, and frame control.
 */

export class CameraManager {
  constructor(videoElement) {
    this.video = videoElement;
    this.stream = null;
    this.devices = [];
    this.currentDeviceId = null;
    this.activeSource = 'webcam'; // 'webcam' | 'image'
    this.uploadedImage = null;
    this.onFrameCallbacks = [];
    this.isStreaming = false;
    this.animationFrameId = null;
  }

  /**
   * Initialize webcam stream
   */
  async startWebcam(deviceId = null) {
    try {
      this.stopCurrentStream();

      const constraints = {
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: deviceId ? undefined : 'user',
          deviceId: deviceId ? { exact: deviceId } : undefined
        },
        audio: false
      };

      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.video.srcObject = this.stream;

      await new Promise((resolve) => {
        const onReady = async () => {
          try {
            await this.video.play();
          } catch (e) {
            console.warn('Video play warning:', e);
          }
          this.isStreaming = true;
          this.activeSource = 'webcam';
          resolve();
        };

        if (this.video.readyState >= 1) {
          onReady();
        } else {
          this.video.onloadedmetadata = onReady;
        }
      });

      await this.getDevices();
      return { success: true };
    } catch (err) {
      console.error('Error accessing webcam:', err);
      return { success: false, error: err.message || 'Webcam access denied' };
    }
  }

  /**
   * Enumerate video devices
   */
  async getDevices() {
    try {
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      this.devices = allDevices.filter(d => d.kind === 'videoinput');
      return this.devices;
    } catch (e) {
      console.warn('Unable to enumerate devices:', e);
      return [];
    }
  }

  /**
   * Stop current camera stream
   */
  stopCurrentStream() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this.isStreaming = false;
  }

  /**
   * Handle image file upload
   */
  async loadUploadedImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          this.stopCurrentStream();
          this.uploadedImage = img;
          this.activeSource = 'image';
          this.isStreaming = false;
          resolve({ success: true, image: img });
        };
        img.onerror = () => reject({ success: false, error: 'Failed to load image' });
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /**
   * Get active input element (Video or Image)
   */
  getInputSource() {
    if (this.activeSource === 'image' && this.uploadedImage) {
      return this.uploadedImage;
    }
    return this.video;
  }

  /**
   * Check if active source is ready
   */
  isReady() {
    if (this.activeSource === 'image') {
      return !!this.uploadedImage;
    }
    return this.isStreaming && this.video.readyState >= 2;
  }

  /**
   * Get video dimensions
   */
  getDimensions() {
    if (this.activeSource === 'image' && this.uploadedImage) {
      return {
        width: this.uploadedImage.naturalWidth || 640,
        height: this.uploadedImage.naturalHeight || 480
      };
    }
    return {
      width: this.video.videoWidth || 640,
      height: this.video.videoHeight || 480
    };
  }
}
