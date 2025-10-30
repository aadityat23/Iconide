import React, { useEffect, useRef, useState } from 'react';
import Lottie from 'lottie-react';
import signAnimation from '../sign.json';
import { ArrowLeft } from 'lucide-react';

export default function SignUp() {
  const trailRef = useRef<HTMLCanvasElement>(null);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !email.trim() || !password.trim()) {
      setError('Please fill in all fields');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // Important for session cookies
        body: JSON.stringify({ username, email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        // Store user info in localStorage
        localStorage.setItem('userName', data.user.username);
        localStorage.setItem('userId', data.user.id.toString());
        
        // Redirect to dashboard
        window.location.href = '/dashboard';
      } else {
        setError(data.error || 'Sign up failed');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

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
      const last = trail.length > 0 ? trail[trail.length - 1] : mouse;
      const steps = 16;
      for (let i = 1; i <= steps; i++) {
        const ix = last.x + (mouse.x - last.x) * (i / steps);
        const iy = last.y + (mouse.y - last.y) * (i / steps);
        const color = 'rgba(0,230,255,0.18)';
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
        ctx.arc(t.x, t.y, 6, 0, 2 * Math.PI);
        ctx.fillStyle = t.color.replace(/0\.18\)/, `${t.alpha})`);
        ctx.shadowColor = t.color.replace(/0\.18\)/, '1)');
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.shadowBlur = 0;
        t.alpha *= 0.985;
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

  return (
    <div style={{
      minHeight: '100vh',
      width: '100vw',
      background: 'linear-gradient(120deg, #232b3b 0%, #232b3b 60%, #232b3b 100%)',
      fontFamily: 'Inter, sans-serif',
      position: 'relative',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '0 4vw',
      boxSizing: 'border-box',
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
      {/* Back Button */}
      <button
        onClick={() => window.location.href = '/'}
        style={{
          position: 'absolute',
          top: 32,
          left: 32,
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          background: 'rgba(0,230,208,0.10)',
          color: '#00e6d0',
          border: 'none',
          borderRadius: 8,
          padding: '10px 22px',
          fontWeight: 600,
          fontSize: 18,
          cursor: 'pointer',
          boxShadow: '0 2px 12px 0 rgba(0,230,208,0.08)',
          transition: 'background 0.2s, color 0.2s',
        }}
      >
        <ArrowLeft style={{ width: 22, height: 22 }} />
        Back
      </button>
      {/* Main Content: Animation and Sign Up Box */}
      <div style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        maxWidth: 1800,
        gap: 64,
        zIndex: 2,
      }}>
        {/* Left: Animated sign.json Lottie */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flex: '0 0 68%',
          minWidth: 0,
          height: '80vh',
        }}>
          <Lottie animationData={signAnimation} loop={true} style={{ width: 'min(80vw, 1100px)', height: 'min(80vw, 900px)', maxWidth: 1100, maxHeight: 900 }} />
        </div>
        {/* Right: Glassy Sign Up Box */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flex: '0 0 32%',
          minWidth: 0,
          height: '80vh',
        }}>
          <div style={{
            width: 420,
            background: 'rgba(40, 48, 60, 0.55)',
            backdropFilter: 'blur(16px)',
            borderRadius: 18,
            boxShadow: '0 8px 32px 0 rgba(0,0,0,0.18)',
            padding: '56px 44px',
            color: '#fff',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}>
            <h2 style={{ fontWeight: 800, fontSize: 32, marginBottom: 22, color: '#00e6d0' }}>Sign Up</h2>
            {error && (
              <div style={{
                width: '100%',
                padding: '12px 18px',
                marginBottom: 16,
                borderRadius: 8,
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#ef4444',
                fontSize: 14,
                textAlign: 'center'
              }}>
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} style={{ width: '100%' }}>
              <input
                type="text"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={isLoading}
                style={{
                  width: '100%',
                  padding: '14px 18px',
                  marginBottom: 22,
                  borderRadius: 8,
                  border: '1.5px solid #00e6d0',
                  background: 'rgba(30,40,50,0.18)',
                  color: '#fff',
                  fontSize: 18,
                  outline: 'none',
                  marginTop: 8,
                  opacity: isLoading ? 0.7 : 1
                }}
              />
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                style={{
                  width: '100%',
                  padding: '14px 18px',
                  marginBottom: 22,
                  borderRadius: 8,
                  border: '1.5px solid #00e6d0',
                  background: 'rgba(30,40,50,0.18)',
                  color: '#fff',
                  fontSize: 18,
                  outline: 'none',
                  opacity: isLoading ? 0.7 : 1
                }}
              />
              <input
                type="password"
                placeholder="Password (min 6 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                style={{
                  width: '100%',
                  padding: '14px 18px',
                  marginBottom: 28,
                  borderRadius: 8,
                  border: '1.5px solid #00e6d0',
                  background: 'rgba(30,40,50,0.18)',
                  color: '#fff',
                  fontSize: 18,
                  outline: 'none',
                  opacity: isLoading ? 0.7 : 1
                }}
              />
              <button
                type="submit"
                disabled={isLoading}
                style={{
                  width: '100%',
                  background: isLoading ? 'rgba(29, 233, 182, 0.5)' : 'linear-gradient(90deg, #1de9b6 0%, #00e676 100%)',
                  color: '#181a1b',
                  border: 'none',
                  borderRadius: 8,
                  padding: '16px 0',
                  fontWeight: 700,
                  fontSize: 20,
                  boxShadow: isLoading ? 'none' : '0 0 24px 4px #1de9b6, 0 2px 12px 0 rgba(0,230,208,0.12)',
                  cursor: isLoading ? 'not-allowed' : 'pointer',
                  transition: 'background 0.2s, box-shadow 0.2s',
                  marginBottom: 14,
                  opacity: isLoading ? 0.7 : 1
                }}
              >
                {isLoading ? 'Creating Account...' : 'Sign Up'}
              </button>
            </form>
            <button
              type="button"
              onClick={() => window.location.href = '/dashboard'}
              style={{
                marginTop: 8,
                marginBottom: 8,
                background: 'rgba(0,230,208,0.10)',
                color: '#00e6d0',
                border: 'none',
                borderRadius: 6,
                padding: '6px 18px',
                fontWeight: 500,
                fontSize: 15,
                cursor: 'pointer',
                boxShadow: '0 2px 8px 0 rgba(0,230,208,0.08)',
                transition: 'background 0.2s, color 0.2s',
              }}
            >
              Bypass (Demo)
            </button>
            <div style={{ color: '#b0b8c1', fontSize: 16, marginTop: 16 }}>
              Already have an account? <a href="/signin" style={{ color: '#00e6d0', textDecoration: 'underline' }}>Log In</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 