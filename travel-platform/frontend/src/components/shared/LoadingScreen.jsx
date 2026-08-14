import React from 'react';
import { Plane } from 'lucide-react';

export default function LoadingScreen() {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      minHeight: '100vh', gap: '1rem',
      background: 'var(--bg-base)'
    }}>
      <div style={{
        width: 52, height: 52,
        background: 'var(--accent)',
        borderRadius: 14,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: '0 4px 24px var(--accent-glow)',
        animation: 'pulse 1.5s ease infinite'
      }}>
        <Plane size={24} color="#fff" />
      </div>
      <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Loading TravelIQ...</div>
    </div>
  );
}
