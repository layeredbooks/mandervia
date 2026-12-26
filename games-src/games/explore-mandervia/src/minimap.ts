import {
  BARTHER_BODDEN_HOLE,
  BESTER_BODDEN_HOLE,
  LEIDEN_ISLAND_POLY,
  MAINLAND_POLY,
  MANDER_CITY_BOUNDS,
  WORLD_BOUNDS,
  type Point2D,
} from './world/geography.ts';

export interface Minimap {
  draw(playerX: number, playerZ: number, headingRad: number): void;
}

export function createMinimap(canvas: HTMLCanvasElement): Minimap {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  const spanX = WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX;
  const spanZ = WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ;
  const pad = 8;

  const toCanvas = (x: number, z: number): [number, number] => [
    pad + ((x - WORLD_BOUNDS.minX) / spanX) * (w - pad * 2),
    pad + ((z - WORLD_BOUNDS.minZ) / spanZ) * (h - pad * 2),
  ];

  const drawPoly = (poly: readonly Point2D[], fill: string, stroke?: string) => {
    ctx.beginPath();
    poly.forEach(([x, z], i) => {
      const [cx, cy] = toCanvas(x, z);
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  };

  return {
    draw(playerX, playerZ, headingRad) {
      // Water background
      ctx.fillStyle = '#245d7a';
      ctx.fillRect(0, 0, w, h);

      // Land & lagoons
      drawPoly(MAINLAND_POLY, '#6ea954', '#a7cc8d');
      drawPoly(BESTER_BODDEN_HOLE, '#245d7a');
      drawPoly(BARTHER_BODDEN_HOLE, '#245d7a');
      drawPoly(LEIDEN_ISLAND_POLY, '#6ea954', '#a7cc8d');

      // Highlight Mander City zone
      const [mcx, mcy] = toCanvas(MANDER_CITY_BOUNDS.centerX, MANDER_CITY_BOUNDS.centerZ);
      ctx.beginPath();
      ctx.arc(mcx, mcy, 15, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(242, 183, 5, 0.28)';
      ctx.fill();
      ctx.strokeStyle = '#f2b705';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Mander City', mcx, mcy - 18);

      // Barth marker
      const [bx, by] = toCanvas(-34, 4);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '8px system-ui, sans-serif';
      ctx.fillText('Barth', bx, by + 10);

      // Player heading arrow
      const [px, py] = toCanvas(playerX, playerZ);
      ctx.save();
      ctx.translate(px, py);
      // heading 0 faces -Z (canvas up = -Y); positive heading turns CCW
      ctx.rotate(-headingRad);
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(4.5, 5);
      ctx.lineTo(0, 2.5);
      ctx.lineTo(-4.5, 5);
      ctx.closePath();
      ctx.fillStyle = '#ffdf4d';
      ctx.fill();
      ctx.strokeStyle = '#1b222c';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    },
  };
}
