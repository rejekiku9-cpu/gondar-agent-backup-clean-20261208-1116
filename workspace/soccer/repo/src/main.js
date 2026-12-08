// main.js — bootstrap: canvas, input, sound, ui, match, renderer, loop
// SPDX-License-Identifier: MIT
import { Loop } from './engine.js';
import { Match } from './match.js';
import { Renderer } from './render.js';
import { UI } from './ui.js';
import { Input } from './input.js';
import { Sound } from './sound.js';

export function startGame(canvasId = 'game') {
  const canvas = document.getElementById(canvasId);
  if (!canvas) throw new Error('missing #game canvas');
  const sound = new Sound();
  const input = new Input(window);
  const ui = new UI();
  const match = new Match({ sound, input, ui });
  const renderer = new Renderer(canvas, match);
  // resume audio on first interaction
  window.addEventListener('pointerdown', () => sound.resume());
  window.addEventListener('keydown', () => sound.resume());
  const loop = new Loop((dt) => match.update(dt), () => renderer.frame());
  loop.start();
  document.title = 'SHAOLIN DERBY — BOOT OK';
  return { match, renderer, sound, input, ui, loop };
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const boot = () => { if (document.getElementById('game')) startGame('game'); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
}
