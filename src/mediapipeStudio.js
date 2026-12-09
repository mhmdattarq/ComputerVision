/**
 * ComputerVision - MediaPipe Hands Module
 * Implements real-time Two-Hand Gesture Camera Effects, Face Mesh, and Pose estimation.
 */

import { drawHandLandmarks, drawFaceMesh, drawPoseSkeleton } from './utils/drawUtils.js';
import { TwoHandGestureRecognizer, CameraEffectsRenderer } from './utils/gestureEffects.js';

export class MediaPipeStudio {
  constructor() {
    this.mode = 'gestureEffects'; // 'gestureEffects' | 'hands' | 'face' | 'pose'
    this.handsDetector = null;
    this.faceMeshDetector = null;
    this.poseDetector = null;

    this.handResults = null;
    this.faceResults = null;
    this.poseResults = null;

    this.gestureRecognizer = new TwoHandGestureRecognizer();
    this.effectsRenderer = new CameraEffectsRenderer();
    this.latestGestureResult = null;

    this.isInitializing = false;
  }

  async initDetectors() {
    if (this.isInitializing) return;
    this.isInitializing = true;

    try {
      // Initialize Hands Detector for up to 2 hands
      if (typeof window.Hands !== 'undefined' && !this.handsDetector) {
        this.handsDetector = new window.Hands({
          locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
        });
        const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
        this.handsDetector.setOptions({
          maxNumHands: 2,
          modelComplexity: isMobile ? 0 : 1,
          minDetectionConfidence: 0.65,
          minTrackingConfidence: 0.65
        });
        this.handsDetector.onResults((results) => {
          this.handResults = results;
        });
      }

      // Initialize FaceMesh Detector if library is loaded
      if (typeof window.FaceMesh !== 'undefined' && !this.faceMeshDetector) {
        this.faceMeshDetector = new window.FaceMesh({
          locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`
        });
        this.faceMeshDetector.setOptions({
          maxNumFaces: 1,
          refineLandmarks: true,
          minDetectionConfidence: 0.6,
          minTrackingConfidence: 0.6
        });
        this.faceMeshDetector.onResults((results) => {
          this.faceResults = results;
        });
      }

      // Initialize Pose Detector if library is loaded
      if (typeof window.Pose !== 'undefined' && !this.poseDetector) {
        this.poseDetector = new window.Pose({
          locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
        });
        this.poseDetector.setOptions({
          modelComplexity: 1,
          smoothLandmarks: true,
          minDetectionConfidence: 0.6,
          minTrackingConfidence: 0.6
        });
        this.poseDetector.onResults((results) => {
          this.poseResults = results;
        });
      }
    } catch (err) {
      console.warn('Error initializing MediaPipe detectors:', err);
    } finally {
      this.isInitializing = false;
    }
  }

  setMode(mode) {
    this.mode = mode;
  }

  async processFrame(inputSource, canvas, isMirrored = false) {
    await this.initDetectors();

    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    try {
      if ((this.mode === 'gestureEffects' || this.mode === 'hands') && this.handsDetector) {
        await this.handsDetector.send({ image: inputSource });
        const multiLandmarks = this.handResults?.multiHandLandmarks || [];

        // Recognize two-hand gesture and render active (or fading-out) camera effect
        const gestureResult = this.gestureRecognizer.recognize(multiLandmarks);
        this.latestGestureResult = gestureResult;

        this.effectsRenderer.render(ctx, gestureResult.effect, width, height);

        // Draw landmarks for both hands (mirrored to match video if enabled)
        ctx.save();
        if (isMirrored) {
          ctx.translate(width, 0);
          ctx.scale(-1, 1);
        }
        for (const landmarks of multiLandmarks) {
          drawHandLandmarks(ctx, landmarks, width, height);
        }
        ctx.restore();
      } else if (this.mode === 'face' && this.faceMeshDetector) {
        await this.faceMeshDetector.send({ image: inputSource });
        if (this.faceResults && this.faceResults.multiFaceLandmarks) {
          for (const landmarks of this.faceResults.multiFaceLandmarks) {
            drawFaceMesh(ctx, landmarks, width, height);
          }
        }
      } else if (this.mode === 'pose' && this.poseDetector) {
        await this.poseDetector.send({ image: inputSource });
        if (this.poseResults && this.poseResults.poseLandmarks) {
          drawPoseSkeleton(ctx, this.poseResults.poseLandmarks, width, height);
        }
      }
    } catch (e) {
      console.warn('MediaPipe send frame warning:', e);
    }
  }
}
