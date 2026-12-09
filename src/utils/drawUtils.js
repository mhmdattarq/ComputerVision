/**
 * Canvas Visualization & Drawing Utilities
 * Helper functions for drawing bounding boxes, skeleton landmarks, status overlays, and FPS counters.
 */

export class PerformanceMonitor {
  constructor() {
    this.frameCount = 0;
    this.lastTime = performance.now();
    this.fps = 0;
    this.latency = 0;
    this.startTime = performance.now();
  }

  begin() {
    this.startTime = performance.now();
  }

  end() {
    const now = performance.now();
    this.frameCount++;
    this.latency = Math.round(now - this.startTime);

    if (now - this.lastTime >= 1000) {
      this.fps = Math.round((this.frameCount * 1000) / (now - this.lastTime));
      this.frameCount = 0;
      this.lastTime = now;
    }
  }

  getMetrics() {
    return {
      fps: this.fps,
      latency: this.latency
    };
  }
}

/**
 * Draw glowing bounding box with badge text
 */
export function drawBoundingBox(ctx, x, y, width, height, label, score, color = '#00f3ff') {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;

  // Box border with rounded corners
  const radius = 8;
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  ctx.stroke();

  // Corner accents
  const cornerLength = Math.min(16, width / 4, height / 4);
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#ffffff';
  
  // Top-Left corner accent
  ctx.beginPath();
  ctx.moveTo(x, y + cornerLength);
  ctx.lineTo(x, y);
  ctx.lineTo(x + cornerLength, y);
  ctx.stroke();

  // Badge background
  if (label) {
    const text = score !== undefined ? `${label} ${Math.round(score * 100)}%` : label;
    ctx.font = 'bold 13px Inter, sans-serif';
    const textWidth = ctx.measureText(text).width;
    const badgeHeight = 24;
    const badgeWidth = textWidth + 20;

    const badgeY = y > badgeHeight + 8 ? y - badgeHeight - 4 : y + 4;

    ctx.fillStyle = color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.roundRect(x, badgeY, badgeWidth, badgeHeight, 6);
    ctx.fill();

    // Badge text
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#090d16';
    ctx.fillText(text, x + 10, badgeY + 16);
  }

  ctx.restore();
}

/**
 * Draw hand landmarks & connections
 */
export function drawHandLandmarks(ctx, landmarks, width, height) {
  if (!landmarks || landmarks.length === 0) return;

  const HAND_CONNECTIONS = [
    [0, 1], [1, 2], [2, 3], [3, 4],       // Thumb
    [0, 5], [5, 6], [6, 7], [7, 8],       // Index
    [5, 9], [9, 10], [10, 11], [11, 12],   // Middle
    [9, 13], [13, 14], [14, 15], [15, 16], // Ring
    [13, 17], [17, 18], [18, 19], [19, 20], // Pinky
    [0, 17]                               // Palm base
  ];

  ctx.save();

  // Connections
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(0, 243, 255, 0.7)';
  ctx.shadowColor = '#00f3ff';
  ctx.shadowBlur = 8;

  for (const [start, end] of HAND_CONNECTIONS) {
    const p1 = landmarks[start];
    const p2 = landmarks[end];
    if (p1 && p2) {
      ctx.beginPath();
      ctx.moveTo(p1.x * width, p1.y * height);
      ctx.lineTo(p2.x * width, p2.y * height);
      ctx.stroke();
    }
  }

  // Keypoints / Joint Dots
  landmarks.forEach((pt, i) => {
    const px = pt.x * width;
    const py = pt.y * height;

    const isFingertip = [4, 8, 12, 16, 20].includes(i);
    const radius = isFingertip ? 6 : 4;
    const color = isFingertip ? '#ff0077' : '#00ff88';

    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, 2 * Math.PI);
    ctx.fill();
  });

  ctx.restore();
}

/**
 * Draw Face Mesh Points
 */
export function drawFaceMesh(ctx, landmarks, width, height) {
  if (!landmarks || landmarks.length === 0) return;

  ctx.save();
  ctx.fillStyle = 'rgba(0, 255, 204, 0.6)';
  ctx.shadowColor = '#00ffcc';
  ctx.shadowBlur = 4;

  for (let i = 0; i < landmarks.length; i += 2) {
    const pt = landmarks[i];
    const px = pt.x * width;
    const py = pt.y * height;

    ctx.beginPath();
    ctx.arc(px, py, 1.5, 0, 2 * Math.PI);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draw Pose Skeleton Landmarks
 */
export function drawPoseSkeleton(ctx, landmarks, width, height) {
  if (!landmarks || landmarks.length === 0) return;

  const POSE_CONNECTIONS = [
    [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
    [11, 23], [12, 24], [23, 24],
    [23, 25], [25, 27], [24, 26], [26, 28]
  ];

  ctx.save();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#a855f7';
  ctx.shadowColor = '#a855f7';
  ctx.shadowBlur = 10;

  for (const [start, end] of POSE_CONNECTIONS) {
    const p1 = landmarks[start];
    const p2 = landmarks[end];
    if (p1 && p2 && (p1.visibility ?? 1) > 0.5 && (p2.visibility ?? 1) > 0.5) {
      ctx.beginPath();
      ctx.moveTo(p1.x * width, p1.y * height);
      ctx.lineTo(p2.x * width, p2.y * height);
      ctx.stroke();
    }
  }

  landmarks.forEach(pt => {
    if ((pt.visibility ?? 1) > 0.5) {
      const px = pt.x * width;
      const py = pt.y * height;
      ctx.fillStyle = '#38bdf8';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, 2 * Math.PI);
      ctx.fill();
    }
  });

  ctx.restore();
}

/**
 * Draw Sign Language Recognized Digit Overlay Badge
 */
export function drawSignLanguageOverlay(ctx, signResult, width, height) {
  if (!signResult || signResult.digit === null) return;

  ctx.save();
  const digitText = `${signResult.digit}`;
  const labelText = `ISYARAT ANGKA ${signResult.digit}`;

  // Top-Right Glassmorphic Badge Position
  const boxWidth = 240;
  const boxHeight = 90;
  const margin = 20;
  const x = width - boxWidth - margin;
  const y = margin;

  // Badge background card
  ctx.fillStyle = 'rgba(13, 17, 26, 0.85)';
  ctx.strokeStyle = '#00f3ff';
  ctx.lineWidth = 2;
  ctx.shadowColor = '#00f3ff';
  ctx.shadowBlur = 15;

  ctx.beginPath();
  ctx.roundRect(x, y, boxWidth, boxHeight, 14);
  ctx.fill();
  ctx.stroke();

  // Digit Circle Accent
  const circleX = x + 45;
  const circleY = y + 45;
  const radius = 30;

  ctx.fillStyle = 'linear-gradient(135deg, #00f3ff, #ff0077)';
  ctx.shadowColor = '#ff0077';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(circleX, circleY, radius, 0, 2 * Math.PI);
  ctx.fill();

  // Digit Number Text
  ctx.shadowBlur = 0;
  ctx.font = 'bold 36px Outfit, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(digitText, circleX, circleY + 2);

  // Label Header Text
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 16px Outfit, sans-serif';
  ctx.fillStyle = '#00f3ff';
  ctx.fillText(labelText, x + 90, y + 38);

  // Subtitle / Description Text
  ctx.font = '12px Inter, sans-serif';
  ctx.fillStyle = '#94a3b8';
  const shortGesture = signResult.gestureName.length > 20 
    ? signResult.gestureName.substring(0, 18) + '...' 
    : signResult.gestureName;
  ctx.fillText(shortGesture, x + 90, y + 60);

  ctx.restore();
}
