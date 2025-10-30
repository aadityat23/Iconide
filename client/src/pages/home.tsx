import React, { useEffect, useRef } from 'react';
import Lottie from 'lottie-react';
import landingAnimation from '../landing.json';

const navLinks = [
  { name: 'Home', href: '/' },
  { name: 'About Us', href: '#' },
  { name: 'Services', href: '#' },
  { name: 'Login', href: '/signin' },
];

export default function Home() {
  const trailRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = trailRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let mouse = { x: width / 2, y: height / 2 };
    let trail: { x: number; y: number; alpha: number; color: string }[] = [];
    let animationFrame: number;

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      if (canvas) {
        canvas.width = width;
        canvas.height = height;
      }
    }
    window.addEventListener('resize', resize);
    resize();

    function onMouseMove(e: MouseEvent) {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      // Interpolate between last and current mouse position for smoothness
      const last = trail.length > 0 ? trail[trail.length - 1] : mouse;
      const steps = 16; // ultra-smooth
      for (let i = 1; i <= steps; i++) {
        const ix = last.x + (mouse.x - last.x) * (i / steps);
        const iy = last.y + (mouse.y - last.y) * (i / steps);
        const color = 'rgba(0,230,255,0.18)'; // single light blue
        trail.push({ x: ix, y: iy, alpha: 1, color });
        if (trail.length > 120) trail.shift();
      }
    }
    window.addEventListener('mousemove', onMouseMove);

    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < trail.length; i++) {
        const t = trail[i];
        ctx.beginPath();
        ctx.arc(t.x, t.y, 6, 0, 2 * Math.PI); // even more micro size
        ctx.fillStyle = t.color.replace(/0\.18\)/, `${t.alpha})`);
        ctx.shadowColor = t.color.replace(/0\.18\)/, '1)');
        ctx.shadowBlur = 8; // smaller blur
        ctx.fill();
        ctx.shadowBlur = 0;
        t.alpha *= 0.985; // even slower fade for ultra-smooth trail
      }
      animationFrame = requestAnimationFrame(draw);
    }
    draw();
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrame);
    };
  }, []);

  const handleStartBuilding = () => {
    window.location.href = '/signin'; // now navigates to the new login page
  };
  return (
    <div style={{
      minHeight: '100vh',
      width: '100vw',
      background: 'linear-gradient(120deg, #232b3b 0%, #232b3b 60%, #232b3b 100%)',
      fontFamily: 'Inter, sans-serif',
      position: 'relative',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
    }}>
      {/* Mouse Trail Canvas */}
      <canvas
        ref={trailRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />
      {/* Gradient glows */}
      <div style={{
        position: 'absolute',
        top: 0, left: 0,
        width: 420, height: 420,
        background: 'radial-gradient(circle at 0% 0%, #00e6d0 0%, transparent 80%)',
        opacity: 0.25,
        zIndex: 0,
        pointerEvents: 'none',
        filter: 'blur(24px)'
      }} />
      <div style={{
        position: 'absolute',
        bottom: 0, right: 0,
        width: 520, height: 520,
        background: 'radial-gradient(circle at 100% 100%, #2563eb 0%, transparent 80%)',
        opacity: 0.22,
        zIndex: 0,
        pointerEvents: 'none',
        filter: 'blur(32px)'
      }} />
      {/* Navigation Bar */}
      <nav style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '32px 48px 0 48px',
        zIndex: 2,
        position: 'relative',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 32, height: 32,
            background: 'linear-gradient(135deg, #00e6d0 0%, #22d3ee 100%)',
            borderRadius: 8,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 900, fontSize: 18, color: '#fff',
            boxShadow: '0 2px 12px 0 rgba(0,230,208,0.12)'
          }}>⚡</div>
          <span style={{ fontWeight: 700, fontSize: 20, color: '#fff', letterSpacing: 0.5 }}>
            <span style={{ color: '#00e6d0' }}>ICON</span> IDE
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
          {navLinks.map(link => (
            <a
              key={link.name}
              href={link.href}
              style={{
                color: link.name === 'Home' ? '#00e6d0' : '#b0b8c1',
                fontWeight: link.name === 'Home' ? 700 : 500,
                fontSize: 15,
                textDecoration: link.name === 'Home' ? 'underline' : 'none',
                textUnderlineOffset: link.name === 'Home' ? 6 : undefined,
                boxShadow: link.name === 'Home' ? '0 0 8px #00e6d0' : undefined,
                borderRadius: 6,
                padding: link.name === 'Home' ? '2px 10px' : undefined,
                background: link.name === 'Home' ? 'rgba(0,230,208,0.08)' : undefined,
                transition: 'color 0.2s, box-shadow 0.2s, background 0.2s',
              }}
            >
              {link.name}
            </a>
          ))}
          <button
            onClick={() => window.location.href = '/signup'}
            style={{
              background: 'linear-gradient(90deg, #1de9b6 0%, #00e676 100%)',
              color: '#181a1b',
              border: 'none',
              borderRadius: 8,
              padding: '8px 22px',
              fontWeight: 700,
              fontSize: 15,
              marginLeft: 12,
              boxShadow: '0 2px 12px 0 rgba(0,230,208,0.12)',
              cursor: 'pointer',
              transition: 'background 0.2s',
            }}
          >
            Sign Up
          </button>
        </div>
      </nav>
      {/* Main Content - Fullscreen, no box */}
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 8vw',
        position: 'relative',
        width: '100%',
        zIndex: 1,
      }}>
        {/* Left: Headline and CTA */}
        <div style={{ maxWidth: 520, zIndex: 2 }}>
          <div style={{ color: '#b0b8c1', fontWeight: 500, fontSize: 16, marginBottom: 16 }}>
            AI-powered web development platform
          </div>
          <div style={{ fontWeight: 800, fontSize: 48, color: '#fff', lineHeight: 1.18, marginBottom: 18 }}>
            Build, launch, and share <span style={{ color: '#00e6d0' }}>web projects</span> with <span style={{ color: '#00e6d0' }}>ICON IDE.</span>
          </div>
          <div style={{ color: '#b0b8c1', fontWeight: 400, fontSize: 20, marginBottom: 32 }}>
            The next-gen IDE for code, design, and instant deployment.<br />
            Experience AI code completion, live preview, and project scaffolding.
          </div>
          <div style={{ display: 'flex', gap: 18 }}>
            <button
              style={{
                background: 'linear-gradient(90deg, #1de9b6 0%, #00e676 100%)',
                color: '#181a1b', // black text
                border: 'none',
                borderRadius: 8,
                padding: '14px 38px',
                fontWeight: 700,
                fontSize: 20,
                boxShadow: '0 0 24px 4px #1de9b6, 0 2px 12px 0 rgba(0,230,208,0.12)', // green glow
                cursor: 'pointer',
                transition: 'background 0.2s, box-shadow 0.2s',
              }}
              onClick={handleStartBuilding}
            >
              Start Building
            </button>
          </div>
        </div>
        {/* Right: Large Animated landing.json Lottie, aligned right */}
        <div style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          minWidth: 0,
          zIndex: 1,
        }}>
          <Lottie animationData={landingAnimation} loop={true} style={{ width: 'min(60vw, 600px)', height: 'min(60vw, 600px)', maxWidth: 600, maxHeight: 600 }} />
        </div>
      </div>
    </div>
  );
}
