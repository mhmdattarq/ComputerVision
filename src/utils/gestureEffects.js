/**
 * Two-Hand Gesture Recognizer & Camera Effects Engine
 * Detects two-hand gestures:
 *  - LOVE (Heart shape with both hands) -> Floating hearts + warm pink glow
 *  - DISCO (Sign of the Horns / Rock on both hands) -> Disco ball, colorful light beams, sparkles
 *  - RAIN (Thumbs down on both hands) -> Dark clouds, rain drops, lightning bolts & flash
 */

export class TwoHandGestureRecognizer {
  constructor() {
    this.historyBuffer = [];
    this.bufferSize = 6;
    this.lastStableEffect = null;
    this.noHandFrames = 0;
  }

  /**
   * Analyze multiHandLandmarks (array of 0..2 hands, each 21 points)
   * @param {Array} multiHandLandmarks
   * @returns {{ effect: string|null, label: string, description: string, handsCount: number }}
   */
  recognize(multiHandLandmarks) {
    const handsCount = multiHandLandmarks ? multiHandLandmarks.length : 0;

    if (handsCount < 2) {
      this.noHandFrames++;
      // Reset quickly if hands leave the frame for > 8 frames
      if (this.noHandFrames > 8) {
        this.historyBuffer = [];
        this.lastStableEffect = null;
      }
      return {
        effect: this.lastStableEffect,
        label: this.lastStableEffect ? this.getEffectLabel(this.lastStableEffect) : 'Menunggu 2 Tangan...',
        description: handsCount === 1
          ? '1 tangan terdeteksi — tunjukkan kedua tangan'
          : 'Tunjukkan kedua tangan ke kamera',
        handsCount
      };
    }

    this.noHandFrames = 0;
    const handA = multiHandLandmarks[0];
    const handB = multiHandLandmarks[1];

    const rawEffect = this.classifyTwoHands(handA, handB);

    this.historyBuffer.push(rawEffect);
    if (this.historyBuffer.length > this.bufferSize) {
      this.historyBuffer.shift();
    }

    const stableEffect = this.getStabilizedEffect();
    return {
      effect: stableEffect,
      label: stableEffect ? this.getEffectLabel(stableEffect) : 'Mengamati Gestur 2 Tangan...',
      description: stableEffect
        ? this.getEffectDescription(stableEffect)
        : 'Bentuk Love, Rock (Horns), atau Jempol ke Bawah',
      handsCount
    };
  }

  getEffectLabel(effect) {
    switch (effect) {
      case 'love': return '💖 LOVE EFFECT';
      case 'disco': return '🪩 DISKO EFFECT';
      case 'rain': return '⛈️ HUJAN & PETIR';
      default: return 'Menunggu Gestur...';
    }
  }

  getEffectDescription(effect) {
    switch (effect) {
      case 'love': return 'Kedua tangan membentuk Love -> Hujan Hati';
      case 'disco': return 'Sign of the Horns -> Lampu Disko';
      case 'rain': return 'Kedua jempol ke bawah -> Awan, Hujan & Petir';
      default: return 'Bentuk Love, Rock (Horns), atau Jempol ke Bawah';
    }
  }

  dist3D(p1, p2) {
    return Math.hypot(p1.x - p2.x, p1.y - p2.y, (p1.z || 0) - (p2.z || 0));
  }

  dist2D(p1, p2) {
    return Math.hypot(p1.x - p2.x, p1.y - p2.y);
  }

  getFingerStates(landmarks) {
    const wrist = landmarks[0];
    const indexRatio = this.dist3D(landmarks[8], wrist) / (this.dist3D(landmarks[5], wrist) || 1);
    const middleRatio = this.dist3D(landmarks[12], wrist) / (this.dist3D(landmarks[9], wrist) || 1);
    const ringRatio = this.dist3D(landmarks[16], wrist) / (this.dist3D(landmarks[13], wrist) || 1);
    const pinkyRatio = this.dist3D(landmarks[20], wrist) / (this.dist3D(landmarks[17], wrist) || 1);

    const indexExtended = indexRatio > 1.28;
    const middleExtended = middleRatio > 1.28;
    const ringExtended = ringRatio > 1.28;
    const pinkyExtended = pinkyRatio > 1.28;

    const thumbPinkyDistTip = this.dist3D(landmarks[4], landmarks[17]);
    const thumbPinkyDistIP = this.dist3D(landmarks[3], landmarks[17]);
    const thumbExtended = thumbPinkyDistTip > thumbPinkyDistIP * 1.12;

    return {
      thumbExtended,
      indexExtended,
      middleExtended,
      ringExtended,
      pinkyExtended
    };
  }

  isHornsSign(landmarks) {
    const f = this.getFingerStates(landmarks);
    return f.indexExtended && f.pinkyExtended && !f.middleExtended && !f.ringExtended;
  }

  isThumbsDown(landmarks) {
    const f = this.getFingerStates(landmarks);
    // Only thumb extended, other 4 fingers folded
    const onlyThumb = f.thumbExtended && !f.indexExtended && !f.middleExtended && !f.ringExtended && !f.pinkyExtended;
    if (!onlyThumb) return false;

    // In MediaPipe normalized coords, Y increases downward.
    // Thumb tip (4) must be below thumb MCP (2) and wrist (0)
    const thumbTip = landmarks[4];
    const thumbIP = landmarks[3];
    const thumbMCP = landmarks[2];
    const wrist = landmarks[0];

    return thumbTip.y > thumbIP.y && thumbTip.y > thumbMCP.y + 0.03 && thumbTip.y > wrist.y;
  }

  isLoveHeart(handA, handB) {
    // Heart formed by two hands:
    // Index tips (8) close together at top, Thumb tips (4) close together at bottom
    const indexTipDist = this.dist2D(handA[8], handB[8]);
    const thumbTipDist = this.dist2D(handA[4], handB[4]);

    // Scale relative to average hand size (wrist 0 to middle MCP 9)
    const sizeA = this.dist2D(handA[0], handA[9]) || 0.15;
    const sizeB = this.dist2D(handB[0], handB[9]) || 0.15;
    const avgHandSize = (sizeA + sizeB) / 2;

    const indexTouch = indexTipDist < avgHandSize * 0.9;
    const thumbTouch = thumbTipDist < avgHandSize * 0.9;

    // Index tips should be higher (smaller Y) than thumb tips
    const avgIndexY = (handA[8].y + handB[8].y) / 2;
    const avgThumbY = (handA[4].y + handB[4].y) / 2;
    const properOrientation = avgIndexY < avgThumbY;

    return indexTouch && thumbTouch && properOrientation;
  }

  classifyTwoHands(handA, handB) {
    if (this.isLoveHeart(handA, handB)) {
      return 'love';
    }
    if (this.isHornsSign(handA) && this.isHornsSign(handB)) {
      return 'disco';
    }
    if (this.isThumbsDown(handA) && this.isThumbsDown(handB)) {
      return 'rain';
    }
    return null;
  }

  getStabilizedEffect() {
    const counts = { love: 0, disco: 0, rain: 0, none: 0 };
    for (const item of this.historyBuffer) {
      if (item) counts[item]++;
      else counts.none++;
    }

    let best = null;
    let maxCount = 0;
    for (const key of ['love', 'disco', 'rain']) {
      if (counts[key] > maxCount) {
        maxCount = counts[key];
        best = key;
      }
    }

    if (best && maxCount >= 2) {
      this.lastStableEffect = best;
      return best;
    }

    if (counts.none >= 4) {
      this.lastStableEffect = null;
      return null;
    }

    return this.lastStableEffect;
  }
}

/**
 * Renders animated camera effects (Love, Disco, Rain+Clouds+Lightning) onto a 2D Canvas
 */
export class CameraEffectsRenderer {
  constructor() {
    this.hearts = [];
    this.loveOrbs = [];
    this.raindrops = [];
    this.splashes = [];
    this.sparkles = [];
    this.confetti = [];
    this.lightningTimer = 0;
    this.lightningFlash = 0;
    this.lightningBranches = [];
    this.shakeIntensity = 0;
    this.currentEffect = null;
    this.opacity = 0;
    this.lastTime = performance.now();
  }

  clearParticles() {
    this.hearts = [];
    this.loveOrbs = [];
    this.raindrops = [];
    this.splashes = [];
    this.sparkles = [];
    this.confetti = [];
    this.lightningBranches = [];
    this.lightningFlash = 0;
    this.shakeIntensity = 0;
  }

  render(ctx, effect, width, height) {
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;

    if (effect) {
      if (this.currentEffect !== effect) {
        if (this.currentEffect !== null) {
          this.clearParticles();
        }
        this.currentEffect = effect;
      }
      // Smooth fade-in
      this.opacity = Math.min(1, this.opacity + dt * 4.5);
    } else if (this.currentEffect) {
      // Smooth fade-out when gesture ends
      this.opacity = Math.max(0, this.opacity - dt * 1.5);
      if (this.opacity <= 0) {
        this.currentEffect = null;
        this.clearParticles();
        return;
      }
    } else {
      return;
    }

    ctx.save();
    ctx.globalAlpha = this.opacity;

    if (this.currentEffect === 'love') {
      this.renderLoveEffect(ctx, width, height, dt, now);
    } else if (this.currentEffect === 'disco') {
      this.renderDiscoEffect(ctx, width, height, dt, now);
    } else if (this.currentEffect === 'rain') {
      this.renderRainEffect(ctx, width, height, dt, now);
    }

    ctx.restore();
  }

  // ==================== LOVE EFFECT ====================
  renderLoveEffect(ctx, width, height, dt, now) {
    ctx.save();

    // Pulsing romantic pink/magenta vignette
    const pulse = 0.16 + 0.08 * Math.sin(now * 0.006);
    const vig = ctx.createRadialGradient(
      width / 2, height / 2, Math.min(width, height) * 0.2,
      width / 2, height / 2, Math.max(width, height) * 0.75
    );
    vig.addColorStop(0, `rgba(255, 105, 180, ${pulse * 0.45})`);
    vig.addColorStop(1, `rgba(255, 0, 102, ${pulse * 1.4})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    // Subtle pulsing giant center heart aura
    const centerScale = 1 + 0.12 * Math.sin(now * 0.008);
    this.drawHeartShape(
      ctx,
      width / 2,
      height * 0.48,
      Math.min(width, height) * 0.28 * centerScale,
      '#ff2e7e',
      0.14 + 0.06 * Math.sin(now * 0.008),
      0
    );

    // Floating bokeh orbs
    if (this.loveOrbs.length < 28 && Math.random() < 0.4) {
      this.loveOrbs.push({
        x: Math.random() * width,
        y: height + 20,
        r: 6 + Math.random() * 18,
        speedY: 40 + Math.random() * 80,
        alpha: 0.25 + Math.random() * 0.35,
        color: Math.random() > 0.3 ? '#ffb6c1' : '#fde047'
      });
    }
    for (let i = this.loveOrbs.length - 1; i >= 0; i--) {
      const o = this.loveOrbs[i];
      o.y -= o.speedY * dt;
      if (o.y < -30) {
        this.loveOrbs.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha *= o.alpha;
      ctx.fillStyle = o.color;
      ctx.shadowColor = o.color;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Spawn hearts from bottom & center burst
    if (this.hearts.length < 75 && Math.random() < 0.85) {
      const colors = ['#ff2e7e', '#ff69b4', '#ff1493', '#ff7eb3', '#ff0055', '#fb7185'];
      const isBurst = Math.random() < 0.35;
      this.hearts.push({
        x: isBurst ? width / 2 + (Math.random() - 0.5) * 90 : Math.random() * width,
        y: isBurst ? height * 0.55 + (Math.random() - 0.5) * 60 : height + 30,
        vx: isBurst ? (Math.random() - 0.5) * 240 : (Math.random() - 0.5) * 30,
        size: 16 + Math.random() * 38,
        speedY: isBurst ? 110 + Math.random() * 170 : 90 + Math.random() * 160,
        swayAmp: 14 + Math.random() * 28,
        swayFreq: 1.5 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
        rot: (Math.random() - 0.5) * 0.5,
        rotSpeed: (Math.random() - 0.5) * 1.4,
        alpha: 0.75 + Math.random() * 0.25,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }

    // Update & draw hearts
    for (let i = this.hearts.length - 1; i >= 0; i--) {
      const h = this.hearts[i];
      h.y -= h.speedY * dt;
      h.x += h.vx * dt;
      h.rot += h.rotSpeed * dt;
      const drawX = h.x + Math.sin(now * 0.001 * h.swayFreq + h.phase) * h.swayAmp;

      if (h.y < -60) {
        this.hearts.splice(i, 1);
        continue;
      }

      this.drawHeartShape(ctx, drawX, h.y, h.size, h.color, h.alpha, h.rot);
    }

    ctx.restore();
  }

  drawHeartShape(ctx, x, y, size, color, alpha, rotation = 0) {
    ctx.save();
    ctx.translate(x, y);
    if (rotation) ctx.rotate(rotation);
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;

    const s = size / 2;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(-s * 0.1, -s * 0.35, -s, -s * 0.35, -s, s * 0.2);
    ctx.bezierCurveTo(-s, s * 0.75, 0, s * 1.15, 0, s * 1.35);
    ctx.bezierCurveTo(0, s * 1.15, s, s * 0.75, s, s * 0.2);
    ctx.bezierCurveTo(s, -s * 0.35, s * 0.1, -s * 0.35, 0, s * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ==================== DISCO EFFECT ====================
  renderDiscoEffect(ctx, width, height, dt, now) {
    ctx.save();

    // Beat-like pulsing party color tint
    const hue = (now * 0.12) % 360;
    const beat = 0.5 + 0.5 * Math.sin(now * 0.012);
    ctx.fillStyle = `hsla(${hue}, 85%, 18%, ${0.22 + beat * 0.12})`;
    ctx.fillRect(0, 0, width, height);

    const ballX = width / 2;
    const ballY = 54;
    const ballRadius = Math.min(width, height) * 0.085;

    // Neon border glow pulse
    ctx.strokeStyle = `hsla(${(hue + 180) % 360}, 100%, 60%, ${0.35 + beat * 0.45})`;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, width - 8, height - 8);

    // Sweeping disco light beams (dual layers)
    const beamColors = [
      'rgba(255, 0, 128, 0.34)',
      'rgba(0, 243, 255, 0.34)',
      'rgba(255, 230, 0, 0.32)',
      'rgba(0, 255, 136, 0.32)',
      'rgba(168, 85, 247, 0.34)',
      'rgba(255, 80, 0, 0.30)'
    ];

    ctx.globalCompositeOperation = 'screen';
    const numBeams = 9;
    for (let i = 0; i < numBeams; i++) {
      const baseAngle = (Math.PI * 0.08) + (i / (numBeams - 1)) * (Math.PI * 0.84);
      const dir = i % 2 === 0 ? 1 : -1;
      const sweep = Math.sin(now * 0.004 * dir + i * 1.1) * 0.28;
      const angle = baseAngle + sweep;
      const spread = 0.11 + beat * 0.04;
      const length = Math.max(width, height) * 1.4;

      ctx.fillStyle = beamColors[i % beamColors.length];
      ctx.beginPath();
      ctx.moveTo(ballX, ballY);
      ctx.lineTo(ballX + Math.cos(angle - spread) * length, ballY + Math.sin(angle - spread) * length);
      ctx.lineTo(ballX + Math.cos(angle + spread) * length, ballY + Math.sin(angle + spread) * length);
      ctx.closePath();
      ctx.fill();
    }

    ctx.globalCompositeOperation = 'source-over';

    // Hanging string
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(ballX, 0);
    ctx.lineTo(ballX, ballY - ballRadius);
    ctx.stroke();

    // Disco ball halo
    const halo = ctx.createRadialGradient(ballX, ballY, ballRadius * 0.5, ballX, ballY, ballRadius * 2.2);
    halo.addColorStop(0, `hsla(${hue}, 100%, 75%, 0.45)`);
    halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(ballX, ballY, ballRadius * 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Disco ball body
    const grad = ctx.createRadialGradient(
      ballX - ballRadius * 0.3,
      ballY - ballRadius * 0.3,
      ballRadius * 0.1,
      ballX,
      ballY,
      ballRadius
    );
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.5, '#cbd5e1');
    grad.addColorStop(1, '#334155');

    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 22;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(ballX, ballY, ballRadius, 0, Math.PI * 2);
    ctx.fill();

    // Animated shimmering disco facets
    ctx.save();
    ctx.beginPath();
    ctx.arc(ballX, ballY, ballRadius, 0, Math.PI * 2);
    ctx.clip();
    const step = ballRadius * 0.32;
    const offset = (now * 0.05) % step;
    for (let x = ballX - ballRadius - step; x <= ballX + ballRadius + step; x += step) {
      for (let y = ballY - ballRadius; y <= ballY + ballRadius; y += step) {
        const glint = Math.sin(now * 0.01 + x * 0.2 + y * 0.3);
        if (glint > 0.45) {
          ctx.fillStyle = `hsla(${(hue + x + y) % 360}, 100%, 80%, 0.75)`;
          ctx.fillRect(x + offset, y, step * 0.85, step * 0.85);
        }
      }
    }
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.4)';
    ctx.lineWidth = 1;
    for (let x = ballX - ballRadius - step; x <= ballX + ballRadius + step; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + offset, ballY - ballRadius);
      ctx.lineTo(x + offset, ballY + ballRadius);
      ctx.stroke();
    }
    for (let y = ballY - ballRadius; y <= ballY + ballRadius; y += step) {
      ctx.beginPath();
      ctx.moveTo(ballX - ballRadius, y);
      ctx.lineTo(ballX + ballRadius, y);
      ctx.stroke();
    }
    ctx.restore();

    // Party confetti
    if (this.confetti.length < 55 && Math.random() < 0.75) {
      const cColors = ['#ff0077', '#00f3ff', '#fde047', '#00ff88', '#c084fc'];
      this.confetti.push({
        x: Math.random() * width,
        y: -15,
        w: 6 + Math.random() * 6,
        h: 10 + Math.random() * 8,
        vy: 130 + Math.random() * 180,
        vx: (Math.random() - 0.5) * 80,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 8,
        color: cColors[Math.floor(Math.random() * cColors.length)]
      });
    }

    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.y += c.vy * dt;
      c.x += c.vx * dt;
      c.rot += c.rotSpeed * dt;
      if (c.y > height + 20) {
        this.confetti.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }

    // Star-like sparkles
    if (this.sparkles.length < 45 && Math.random() < 0.7) {
      this.sparkles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: 4 + Math.random() * 7,
        life: 0.35 + Math.random() * 0.55,
        maxLife: 0.9
      });
    }

    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const sp = this.sparkles[i];
      sp.life -= dt;
      if (sp.life <= 0) {
        this.sparkles.splice(i, 1);
        continue;
      }
      const alpha = Math.min(1, sp.life * 1.6);
      const r = sp.size * (sp.life / sp.maxLife);
      ctx.save();
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.shadowColor = '#00f3ff';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  // ==================== RAIN + CLOUDS + LIGHTNING EFFECT ====================
  renderRainEffect(ctx, width, height, dt, now) {
    ctx.save();

    // Lightning timer & thunder shake
    this.lightningTimer -= dt;
    if (this.lightningTimer <= 0) {
      this.lightningTimer = 1.0 + Math.random() * 1.8;
      this.lightningFlash = 1.0;
      this.shakeIntensity = 10;
      this.lightningBranches = this.generateLightningBranches(width, height);
    }

    if (this.shakeIntensity > 0.2) {
      const sx = (Math.random() - 0.5) * this.shakeIntensity;
      const sy = (Math.random() - 0.5) * this.shakeIntensity;
      ctx.translate(sx, sy);
      this.shakeIntensity *= Math.pow(0.05, dt);
    } else {
      this.shakeIntensity = 0;
    }

    // Moody dark storm tint
    ctx.fillStyle = 'rgba(10, 18, 34, 0.42)';
    ctx.fillRect(0, 0, width, height);

    // Screen flash & multi-branch lightning
    if (this.lightningFlash > 0) {
      ctx.fillStyle = `rgba(224, 242, 254, ${this.lightningFlash * 0.52})`;
      ctx.fillRect(0, 0, width, height);

      if (this.lightningBranches.length > 0 && this.lightningFlash > 0.2) {
        ctx.save();
        for (const branch of this.lightningBranches) {
          ctx.strokeStyle = `rgba(255, 255, 255, ${this.lightningFlash})`;
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = branch.isMain ? 28 : 14;
          ctx.lineWidth = branch.isMain ? 4.5 : 2;
          ctx.beginPath();
          branch.points.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.stroke();
        }
        ctx.restore();
      }
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.0);
    }

    // Heavy multi-layer raindrops
    while (this.raindrops.length < 220) {
      const isForeground = Math.random() < 0.35;
      this.raindrops.push({
        x: Math.random() * (width + 80),
        y: Math.random() * height,
        len: isForeground ? 24 + Math.random() * 26 : 12 + Math.random() * 14,
        speed: isForeground ? 820 + Math.random() * 350 : 520 + Math.random() * 220,
        width: isForeground ? 2.6 : 1.3,
        alpha: isForeground ? 0.65 + Math.random() * 0.3 : 0.35 + Math.random() * 0.3
      });
    }

    ctx.lineCap = 'round';
    for (let i = 0; i < this.raindrops.length; i++) {
      const r = this.raindrops[i];
      r.y += r.speed * dt;
      r.x -= 85 * dt; // Wind slant
      if (r.y > height - 10) {
        if (Math.random() < 0.18 && this.splashes.length < 40) {
          this.splashes.push({
            x: r.x,
            y: height - 6 - Math.random() * 12,
            r: 2,
            maxR: 10 + Math.random() * 8,
            alpha: 0.7
          });
        }
        r.y = -25;
        r.x = Math.random() * (width + 100);
      }
      ctx.strokeStyle = `rgba(186, 230, 253, ${r.alpha})`;
      ctx.lineWidth = r.width;
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - 6, r.y + r.len);
      ctx.stroke();
    }

    // Rain splash ripples at bottom
    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const sp = this.splashes[i];
      sp.r += 45 * dt;
      sp.alpha -= 1.8 * dt;
      if (sp.alpha <= 0 || sp.r >= sp.maxR) {
        this.splashes.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = `rgba(186, 230, 253, ${sp.alpha})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, sp.r, sp.r * 0.35, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Thick layered storm clouds with internal lightning glow
    this.drawStormClouds(ctx, width, now, this.lightningFlash);

    ctx.restore();
  }

  drawStormClouds(ctx, width, now, flash) {
    ctx.save();
    const drift = Math.sin(now * 0.0009) * 18;
    const cloudCount = Math.ceil(width / 95) + 3;

    // Back dark cloud layer
    for (let i = -1; i < cloudCount; i++) {
      const cx = i * 95 + drift;
      const cy = 26 + (i % 2) * 14;
      const r = 64 + (i % 3) * 14;

      const grad = ctx.createRadialGradient(cx, cy - 10, r * 0.15, cx, cy, r);
      const glowBoost = Math.round(flash * 90);
      grad.addColorStop(0, `rgba(${75 + glowBoost}, ${90 + glowBoost}, ${115 + glowBoost}, 0.96)`);
      grad.addColorStop(1, 'rgba(15, 23, 42, 0.92)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  generateLightningBranches(width, height) {
    const startX = width * (0.18 + Math.random() * 0.64);
    const mainPoints = [{ x: startX, y: 28 }];
    const branches = [{ isMain: true, points: mainPoints }];

    let curX = startX;
    let curY = 28;
    const targetY = height * (0.65 + Math.random() * 0.28);

    while (curY < targetY) {
      curY += 24 + Math.random() * 34;
      curX += (Math.random() - 0.5) * 75;
      mainPoints.push({ x: curX, y: curY });

      // Spawn secondary fork branch
      if (Math.random() < 0.42 && branches.length < 5) {
        const subPoints = [{ x: curX, y: curY }];
        let bx = curX;
        let by = curY;
        const steps = 3 + Math.floor(Math.random() * 4);
        const dir = Math.random() < 0.5 ? -1 : 1;
        for (let s = 0; s < steps; s++) {
          by += 20 + Math.random() * 25;
          bx += dir * (15 + Math.random() * 30);
          subPoints.push({ x: bx, y: by });
        }
        branches.push({ isMain: false, points: subPoints });
      }
    }
    return branches;
  }
}
