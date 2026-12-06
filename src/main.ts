import './ui/styles.css';
import { GameApp } from './core/GameApp';

function boot(): void {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  const uiRoot = document.getElementById('ui-root');
  const onoLayer = document.getElementById('onomatopoeia-layer');

  if (!canvas || !uiRoot) {
    throw new Error('Missing #game-canvas or #ui-root mount elements');
  }

  new GameApp(canvas, uiRoot, onoLayer);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
