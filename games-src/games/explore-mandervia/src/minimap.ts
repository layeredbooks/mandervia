import {
  BARTHER_BODDEN_HOLE,
  BESTER_BODDEN_HOLE,
  LEIDEN_ISLAND_POLY,
  MAINLAND_POLY,
  MANDER_CITY_BOUNDS,
  WORLD_BOUNDS,
  WORLD_SCALE,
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
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  };

  return {
    draw(playerX, playerZ, headingRad) {
      // Cartographic misty Baltic sea matching Mandervia.jpg
      ctx.fillStyle = '#92b4be';
      ctx.fillRect(0, 0, w, h);

      // Warm parchment landmass & lagoons
      drawPoly(MAINLAND_POLY, '#e6d6b5', '#5d4e3d');
      drawPoly(BESTER_BODDEN_HOLE, '#92b4be', '#6c7c7a');
      drawPoly(BARTHER_BODDEN_HOLE, '#92b4be', '#6c7c7a');
      drawPoly(LEIDEN_ISLAND_POLY, '#e6d6b5', '#5d4e3d');

      // Highlight Mander City zone
      const [mcx, mcy] = toCanvas(MANDER_CITY_BOUNDS.centerX, MANDER_CITY_BOUNDS.centerZ);
      ctx.beginPath();
      ctx.arc(mcx, mcy, 15, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(168, 85, 62, 0.26)';
      ctx.fill();
      ctx.strokeStyle = '#a8553e';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#2b2117';
      ctx.font = 'bold 9px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Mander City', mcx, mcy - 18);

      // Barth & Stralsund markers
      const [bx, by] = toCanvas(-36 * WORLD_SCALE, 4 * WORLD_SCALE);
      ctx.fillStyle = '#3f3329';
      ctx.font = '8px Georgia, serif';
      ctx.fillText('Barth', bx, by + 10);

      const [sx, sy] = toCanvas(118 * WORLD_SCALE, 42 * WORLD_SCALE);
      ctx.fillText('Stralsund', sx, sy + 12);

      // Player heading arrow
      const [px, py] = toCanvas(playerX, playerZ);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-headingRad);
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(4.5, 5);
      ctx.lineTo(0, 2.5);
      ctx.lineTo(-4.5, 5);
      ctx.closePath();
      ctx.fillStyle = '#d93b33';
      ctx.fill();
      ctx.strokeStyle = '#fff8e6';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();
    },
  };
}
