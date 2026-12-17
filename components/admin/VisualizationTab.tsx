'use client';

import React from 'react';
import { VisualizationSettings } from '@/types/project';
import { cmsStyles } from './AdminStyles';
import InfoHint from './InfoHint';

interface Props {
  viz: VisualizationSettings;
  onChange: (next: VisualizationSettings) => void;
  onSave: () => void;
  onReset: () => void;
}

export default function VisualizationTab({ viz, onChange, onSave, onReset }: Props) {
  const update = <K extends keyof VisualizationSettings>(key: K, val: VisualizationSettings[K]) => {
    onChange({ ...viz, [key]: val });
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
      {/* 3D Map & Terrain */}
      <div style={cmsStyles.card}>
        <h3 style={cmsStyles.sectionTitle}>
          3D Map &amp; Terrain
          <InfoHint
            title="Homepage 3D Topographic Map"
            summary="Controls how the interactive 3D Himalayan map looks, how steep mountains appear, and the default camera angle."
            howToUse="Adjust sliders or map style, then click 'SAVE VISUALIZATION' to update the homepage immediately."
          />
        </h3>
        <p style={cmsStyles.sectionSub}>Configure MapLibre terrain, contour lines, and camera behavior.</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={cmsStyles.label}>MAP BASE STYLE</label>
            <select
              value={viz.mapStyle}
              onChange={(e) => update('mapStyle', e.target.value as VisualizationSettings['mapStyle'])}
              style={cmsStyles.input}
            >
              <option value="contour-light">Contour Light (Editorial Paper)</option>
              <option value="contour-dark">Contour Dark (Obsidian)</option>
              <option value="satellite">Satellite Hybrid</option>
              <option value="minimal-mono">Minimal Monochrome</option>
            </select>
          </div>

          <div>
            <label style={cmsStyles.label}>TERRAIN EXAGGERATION ({viz.terrainExaggeration.toFixed(2)}x)</label>
            <input
              type="range"
              min="0.5"
              max="2.5"
              step="0.05"
              value={viz.terrainExaggeration}
              onChange={(e) => update('terrainExaggeration', parseFloat(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={cmsStyles.label}>DEFAULT PITCH ({viz.defaultPitch}°)</label>
              <input
                type="number"
                min={0}
                max={75}
                value={viz.defaultPitch}
                onChange={(e) => update('defaultPitch', Number(e.target.value))}
                style={cmsStyles.input}
              />
            </div>
            <div>
              <label style={cmsStyles.label}>DEFAULT BEARING ({viz.defaultBearing}°)</label>
              <input
                type="number"
                min={-180}
                max={180}
                value={viz.defaultBearing}
                onChange={(e) => update('defaultBearing', Number(e.target.value))}
                style={cmsStyles.input}
              />
            </div>
          </div>

          <div>
            <label style={cmsStyles.label}>CONTOUR DENSITY</label>
            <select
              value={viz.contourDensity}
              onChange={(e) => update('contourDensity', Number(e.target.value) as 1 | 2 | 3)}
              style={cmsStyles.input}
            >
              <option value={1}>1 — Sparse (Overview)</option>
              <option value={2}>2 — Balanced (Default)</option>
              <option value={3}>3 — High Detail (Topographic)</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '6px' }}>
            <label style={{ ...cmsStyles.label, marginBottom: 0 }}>TURNTABLE ORBIT ON ARRIVAL</label>
            <input
              type="checkbox"
              checked={viz.turntableEnabled}
              onChange={(e) => update('turntableEnabled', e.target.checked)}
            />
          </div>

          {viz.turntableEnabled && (
            <div>
              <label style={cmsStyles.label}>ORBIT SPEED ({viz.turntableSpeed}° / sec)</label>
              <input
                type="range"
                min="2"
                max="15"
                step="0.4"
                value={viz.turntableSpeed}
                onChange={(e) => update('turntableSpeed', parseFloat(e.target.value))}
                style={{ width: '100%' }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Typography, Motion & Theme */}
      <div style={cmsStyles.card}>
        <h3 style={cmsStyles.sectionTitle}>
          Typography, Motion &amp; Theme
          <InfoHint
            title="Global Website Colors, Fonts & Speed"
            summary="Sets your studio's display typography, background paper tone, accent color, and animation pacing."
            howToUse="Pick presets or colors below and click 'SAVE VISUALIZATION'. Use 'RESET DEFAULTS' to restore original styling."
            align="right"
          />
        </h3>
        <p style={cmsStyles.sectionSub}>Global visual tokens and page transition presets.</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={cmsStyles.label}>ANIMATION & TRANSITION PRESET</label>
            <select
              value={viz.animationSpeed}
              onChange={(e) => update('animationSpeed', e.target.value as VisualizationSettings['animationSpeed'])}
              style={cmsStyles.input}
            >
              <option value="none">None (Instant / Reduced Motion)</option>
              <option value="subtle">Subtle (Crisp Editorial)</option>
              <option value="cinematic">Cinematic (2.2s Drone Flight)</option>
            </select>
          </div>

          <div>
            <label style={cmsStyles.label}>DISPLAY TYPOGRAPHY</label>
            <select
              value={viz.fontDisplay}
              onChange={(e) => update('fontDisplay', e.target.value as VisualizationSettings['fontDisplay'])}
              style={cmsStyles.input}
            >
              <option value="serif">Editorial Serif (Default)</option>
              <option value="sans">Architectural Sans</option>
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={cmsStyles.label}>PRIMARY ACCENT</label>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input
                  type="color"
                  value={viz.accentColor}
                  onChange={(e) => update('accentColor', e.target.value)}
                  style={{ width: '40px', height: '34px', border: '1px solid var(--line)', padding: 0, cursor: 'pointer' }}
                />
                <input
                  type="text"
                  value={viz.accentColor}
                  onChange={(e) => update('accentColor', e.target.value)}
                  style={cmsStyles.input}
                />
              </div>
            </div>
            <div>
              <label style={cmsStyles.label}>CANVAS BACKGROUND</label>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input
                  type="color"
                  value={viz.bgColor}
                  onChange={(e) => update('bgColor', e.target.value)}
                  style={{ width: '40px', height: '34px', border: '1px solid var(--line)', padding: 0, cursor: 'pointer' }}
                />
                <input
                  type="text"
                  value={viz.bgColor}
                  onChange={(e) => update('bgColor', e.target.value)}
                  style={cmsStyles.input}
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '12px', paddingTop: '16px', borderTop: '1px solid var(--line)' }}>
            <button type="button" onClick={onSave} style={cmsStyles.btnPrimary}>
              SAVE VISUALIZATION
            </button>
            <button type="button" onClick={onReset} style={cmsStyles.btnSecondary}>
              RESET DEFAULTS
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
