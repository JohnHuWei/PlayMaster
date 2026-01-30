
import React, { useEffect, useRef } from 'react';
import { CardData } from '../types';

interface CardProps {
  data: CardData;
  isOwner: boolean;
  onSelect?: (id: string) => void;
  highlight?: boolean;
}

const Card: React.FC<CardProps> = ({ data, isOwner, onSelect, highlight }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 140;
    const height = 200;
    canvas.width = width * 2; // High DPI
    canvas.height = height * 2;
    ctx.scale(2, 2);

    // Background
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    if (data.state === 'Hidden' && !isOwner) {
      gradient.addColorStop(0, '#1e293b');
      gradient.addColorStop(1, '#0f172a');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.strokeRect(5, 5, width - 10, height - 10);
      
      // Card Back Logo
      ctx.fillStyle = '#475569';
      ctx.font = 'bold 20px serif';
      ctx.textAlign = 'center';
      ctx.fillText('?', width / 2, height / 2);
    } else {
      gradient.addColorStop(0, '#334155');
      gradient.addColorStop(1, '#1e293b');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
      
      ctx.strokeStyle = highlight ? '#fbbf24' : '#64748b';
      ctx.lineWidth = highlight ? 4 : 2;
      ctx.strokeRect(4, 4, width - 8, height - 8);

      // Title
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 16px Inter';
      ctx.textAlign = 'center';
      ctx.fillText(data.title, width / 2, 40);

      // Description
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px Inter';
      const words = data.description.split(' ');
      let line = '';
      let y = 70;
      for (let n = 0; n < words.length; n++) {
        let testLine = line + words[n] + ' ';
        let metrics = ctx.measureText(testLine);
        if (metrics.width > width - 30 && n > 0) {
          ctx.fillText(line, width / 2, y);
          line = words[n] + ' ';
          y += 14;
        } else {
          line = testLine;
        }
      }
      ctx.fillText(line, width / 2, y);
    }

    if (data.state === 'Discarded') {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 24px Inter';
      ctx.rotate(-Math.PI / 4);
      ctx.fillText('DISCARDED', -40, 100);
    }
  }, [data, isOwner, highlight]);

  return (
    <div 
      className={`relative cursor-pointer transition-transform hover:scale-105 active:scale-95 ${highlight ? 'ring-4 ring-yellow-400 rounded-lg shadow-lg shadow-yellow-400/50' : ''}`}
      onClick={() => onSelect?.(data.id)}
    >
      <canvas 
        ref={canvasRef} 
        style={{ width: '140px', height: '200px' }}
        className="rounded-lg shadow-xl"
      />
      {highlight && (
        <div className="absolute inset-0 bg-yellow-400/10 animate-pulse rounded-lg pointer-events-none" />
      )}
    </div>
  );
};

export default Card;
