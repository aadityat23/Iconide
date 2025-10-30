import React, { useEffect, useRef } from 'react';

const MousePointer: React.FC = () => {
  const pointerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const pointer = pointerRef.current;
    if (!pointer) return;
    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let currentX = mouseX;
    let currentY = mouseY;

    const handleMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };

    const animate = () => {
      currentX += (mouseX - currentX) * 0.18;
      currentY += (mouseY - currentY) * 0.18;
      if (pointer) {
        pointer.style.transform = `translate3d(${currentX - 16}px, ${currentY - 16}px, 0)`;
      }
      requestAnimationFrame(animate);
    };

    window.addEventListener('mousemove', handleMouseMove);
    animate();
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  return (
    <div
      ref={pointerRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: 32,
        height: 32,
        borderRadius: '50%',
        background: 'radial-gradient(circle, #38bdf8 60%, #00e6d0 100%)',
        boxShadow: '0 0 32px 8px #00e6d0, 0 0 0 2px #38bdf8',
        pointerEvents: 'none',
        zIndex: 9999,
        mixBlendMode: 'screen',
        transition: 'background 0.2s',
      }}
    />
  );
};

export default MousePointer; 