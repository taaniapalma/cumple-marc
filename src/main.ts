import './style.css';
import { Game } from './Game';

declare global {
  interface Window {
    testFinale?: () => void;
    completeAllMissions?: () => void;
  }
}

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
const uiOverlay = document.getElementById('ui-overlay');
const skinBtn = document.getElementById('btn-skin') as HTMLButtonElement | null;
const muteBtn = document.getElementById('btn-mute') as HTMLButtonElement | null;

if (!canvas || !uiOverlay) {
  throw new Error('Faltan elementos base del DOM para iniciar el juego.');
}

const game = new Game(canvas, uiOverlay, skinBtn, muteBtn);
void game.init();

// Herramientas ocultas de prueba para testear el final al instante
window.testFinale = () => game.debugShowFinale();
window.completeAllMissions = () => game.debugCompleteAllMissions();

window.addEventListener('keydown', (e) => {
  if (e.shiftKey && e.code === 'F9') {
    e.preventDefault();
    game.debugShowFinale();
  }
});
