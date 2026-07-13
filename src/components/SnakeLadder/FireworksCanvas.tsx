import React, { useEffect, useRef } from 'react';
import { useAudio } from '../../audio/useAudio';

export const FireworksCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { play } = useAudio();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    // Particle class for the spark trails
    class Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      color: string;
      alpha: number;
      decay: number;
      gravity: number;

      constructor(x: number, y: number, color: string) {
        this.x = x;
        this.y = y;
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 5.5 + 1.5;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.color = color;
        this.alpha = 1.0;
        this.decay = Math.random() * 0.016 + 0.014;
        this.gravity = 0.11;
      }

      update() {
        this.vx *= 0.98;
        this.vy *= 0.98;
        this.vy += this.gravity;
        this.x += this.vx;
        this.y += this.vy;
        this.alpha -= this.decay;
      }

      draw(c: CanvasRenderingContext2D) {
        c.save();
        c.globalAlpha = this.alpha;
        c.beginPath();
        c.arc(this.x, this.y, Math.random() * 2.2 + 1.2, 0, Math.PI * 2);
        c.fillStyle = this.color;
        c.shadowBlur = 6;
        c.shadowColor = this.color;
        c.fill();
        c.restore();
      }
    }

    // Firework shell class
    class Firework {
      x: number;
      y: number;
      targetY: number;
      color: string;
      exploded: boolean;
      vy: number;
      particles: Particle[];

      constructor() {
        this.x = Math.random() * width;
        this.y = height + 10;
        this.targetY = Math.random() * (height * 0.45) + height * 0.15;
        const hues = [0, 45, 120, 195, 270, 325];
        const hue = hues[Math.floor(Math.random() * hues.length)];
        this.color = `hsl(${hue}, 100%, 65%)`;
        this.exploded = false;
        this.vy = -Math.random() * 5 - 7.5;
        this.particles = [];
      }

      update() {
        if (!this.exploded) {
          this.y += this.vy;
          this.vy += 0.14; // Rising resistance
          if (this.vy >= 0 || this.y <= this.targetY) {
            this.explode();
          }
        } else {
          this.particles.forEach((p) => p.update());
          this.particles = this.particles.filter((p) => p.alpha > 0);
        }
      }

      explode() {
        this.exploded = true;
        // Trigger cracker sound pop
        play('slFirework', { volume: 0.35 });
        const count = Math.floor(Math.random() * 25) + 35;
        for (let i = 0; i < count; i++) {
          this.particles.push(new Particle(this.x, this.y, this.color));
        }
      }

      draw(c: CanvasRenderingContext2D) {
        if (!this.exploded) {
          c.save();
          c.beginPath();
          c.arc(this.x, this.y, 2.8, 0, Math.PI * 2);
          c.fillStyle = '#ffffff';
          c.shadowBlur = 8;
          c.shadowColor = this.color;
          c.fill();
          c.restore();
        } else {
          this.particles.forEach((p) => p.draw(c));
        }
      }
    }

    let fireworks: Firework[] = [];
    let spawnTimer = 0;

    const loop = () => {
      // Create trails effect
      ctx.fillStyle = 'rgba(8, 8, 20, 0.2)';
      ctx.fillRect(0, 0, width, height);

      spawnTimer++;
      if (spawnTimer >= 32) {
        fireworks.push(new Firework());
        spawnTimer = 0;
      }

      fireworks.forEach((fw) => {
        fw.update();
        fw.draw(ctx);
      });

      fireworks = fireworks.filter((fw) => !fw.exploded || fw.particles.length > 0);

      animationFrameId = requestAnimationFrame(loop);
    };

    // Launch initial firework shell
    fireworks.push(new Firework());
    setTimeout(() => fireworks.push(new Firework()), 350);

    loop();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, [play]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 190, // Behind winning modal overlay dialog, in front of the board
      }}
    />
  );
};
