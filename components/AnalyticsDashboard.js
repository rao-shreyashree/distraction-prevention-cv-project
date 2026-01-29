// src/components/AnalyticsDashboard.js
import React, { useState, useEffect } from 'react';

export default function AnalyticsDashboard({ detection }) {
  const [stats, setStats] = useState({
    totalDistractions: 0,
    phoneDistractions: 0,
    eyeDistractions: 0,
    noiseDistractions: 0,
    focusTime: 0,
    sessionStart: Date.now()
  });

  // Update focus time every second
  useEffect(() => {
    const interval = setInterval(() => {
      setStats(prev => ({
        ...prev,
        focusTime: Math.floor((Date.now() - prev.sessionStart) / 1000)
      }));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Format seconds to MM:SS
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Function to increment distraction count (can be called from parent)
  const incrementDistraction = (type) => {
    setStats(prev => ({
      ...prev,
      totalDistractions: prev.totalDistractions + 1,
      [`${type}Distractions`]: prev[`${type}Distractions`] + 1
    }));
  };

  return (
    <div style={{ 
      marginTop: '20px', 
      padding: '20px', 
      background: 'linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%)', 
      borderRadius: '12px',
      boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
    }}>
      <h3 style={{ marginTop: 0, color: '#2e7d32' }}>📊 Analytics Dashboard</h3>
      
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', 
        gap: '15px',
        marginTop: '15px'
      }}>
        <div style={statCardStyle}>
          <div style={statLabelStyle}>Session Time</div>
          <div style={statValueStyle}>{formatTime(stats.focusTime)}</div>
        </div>

        <div style={statCardStyle}>
          <div style={statLabelStyle}>Total Distractions</div>
          <div style={statValueStyle}>{stats.totalDistractions}</div>
        </div>

        <div style={statCardStyle}>
          <div style={statLabelStyle}>📱 Phone</div>
          <div style={statValueStyle}>{stats.phoneDistractions}</div>
        </div>

        <div style={statCardStyle}>
          <div style={statLabelStyle}>👀 Eyes</div>
          <div style={statValueStyle}>{stats.eyeDistractions}</div>
        </div>

        <div style={statCardStyle}>
          <div style={statLabelStyle}>🔊 Noise</div>
          <div style={statValueStyle}>{stats.noiseDistractions}</div>
        </div>
      </div>

      {detection && (
        <div style={{ marginTop: '15px', fontSize: '14px', color: '#555' }}>
          <strong>Live Status:</strong>
          <div style={{ marginTop: '8px' }}>
            📱 Phone: {detection.phoneDetected ? '❌ Detected' : '✅ Clear'} | 
            👀 Eye Movement: {detection.eyeMovementLevel || 0} | 
            🔊 Noise: {detection.noiseLevel || 0}
          </div>
        </div>
      )}
    </div>
  );
}

// Inline styles for stat cards
const statCardStyle = {
  background: 'white',
  padding: '15px',
  borderRadius: '8px',
  textAlign: 'center',
  boxShadow: '0 2px 6px rgba(0,0,0,0.08)'
};

const statLabelStyle = {
  fontSize: '12px',
  color: '#666',
  marginBottom: '5px',
  fontWeight: '600'
};

const statValueStyle = {
  fontSize: '24px',
  fontWeight: 'bold',
  color: '#2e7d32'
};