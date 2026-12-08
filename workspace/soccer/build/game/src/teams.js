// teams.js — team identity, rosters (original names), 7-a-side formations
// SPDX-License-Identifier: MIT
import { PITCH } from './engine.js';

export const TEAMS = [
  {
    id: 'home', name: 'CRIMSON CRANES', short: 'CRA',
    shirt: '#d42a2a', shirt2: '#ffffff', shorts: '#ffffff', gk: '#e8b71a',
    roster: [
      { name: 'MING "IRON PALM"', role: 'GK' },
      { name: 'KAI "STEEL LEG"', role: 'DF' },
      { name: 'BAI "WIND FOOT"', role: 'DF' },
      { name: 'LIN "SILK HAND"', role: 'MF' },
      { name: 'HUA "FALLING LEAF"', role: 'MF' },
      { name: 'REN "FIRE KICK"', role: 'FW' },
      { name: 'JIN "CRANE WING"', role: 'FW' },
    ],
  },
  {
    id: 'away', name: 'AZURE TIGERS', short: 'AZT',
    shirt: '#1d4ed8', shirt2: '#111111', shorts: '#111111', gk: '#20c997',
    roster: [
      { name: 'LEI "STONE WALL"', role: 'GK' },
      { name: 'TAO "IRON SHIRT"', role: 'DF' },
      { name: 'SHAN "TIGER CLAW"', role: 'DF' },
      { name: 'MEI "DRUNK MASTER"', role: 'MF' },
      { name: 'YUN "CLOUD STEP"', role: 'MF' },
      { name: 'BO "THUNDER FIST"', role: 'FW' },
      { name: 'FENG "SHADOW KICK"', role: 'FW' },
    ],
  },
];

// Formation for team i (0 attacks +x / right goal, 1 attacks -x / left goal)
export function formationPositions(i) {
  const fx = (x) => (i === 0 ? x : PITCH.W - x);
  return [
    { role: 'GK', x: fx(30),  y: 340 },
    { role: 'DF', x: fx(225), y: 215 },
    { role: 'DF', x: fx(225), y: 465 },
    { role: 'MF', x: fx(430), y: 150 },
    { role: 'MF', x: fx(430), y: 530 },
    { role: 'FW', x: fx(690), y: 255 },
    { role: 'FW', x: fx(690), y: 425 },
  ];
}
