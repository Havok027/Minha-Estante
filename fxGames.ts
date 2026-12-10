/** Efeitos de fundo da v0.17.16: crawl galáctico, créditos ao fundo e temas com clima de jogos (faroeste, neon tropical, costa oeste, noir, tático, sombrio e glitch). Visuais originais, sempre sob um véu escuro para o texto ficar legível. */

const rnd = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

function veil(ctx: CanvasRenderingContext2D, w: number, h: number, a: number): void {
  ctx.fillStyle = `rgba(0,0,0,${a})`;
  ctx.fillRect(0, 0, w, h);
}

function vgrad(ctx: CanvasRenderingContext2D, w: number, h: number, stops: [number, string][]): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  for (const [p, c] of stops) g.addColorStop(p, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function stars(ctx: CanvasRenderingContext2D, w: number, t: number, n: number, maxY: number): void {
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = 0.2 + 0.5 * Math.max(0, Math.sin(t * (0.8 + rnd(i + 3) * 2) + i));
    ctx.fillStyle = "#fff";
    const r = 0.8 + rnd(i + 7) * 1.4;
    ctx.fillRect(rnd(i + 50) * w, rnd(i + 1) * maxY, r, r);
  }
  ctx.globalAlpha = 1;
}

function scanlines(ctx: CanvasRenderingContext2D, w: number, h: number, a: number): void {
  ctx.fillStyle = `rgba(0,0,0,${a})`;
  for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 2);
}

function palm(ctx: CanvasRenderingContext2D, x: number, base: number, hgt: number, lean: number, sway: number): void {
  ctx.lineCap = "round";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.quadraticCurveTo(x + lean * 0.4, base - hgt * 0.5, x + lean, base - hgt);
  ctx.stroke();
  const tx = x + lean;
  const ty = base - hgt;
  ctx.lineWidth = 6;
  for (let k = 0; k < 7; k++) {
    const a = -Math.PI / 2 + (k - 3) * 0.55 + sway;
    const len = 70 + (k % 2) * 25;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx + Math.cos(a) * len * 0.6, ty + Math.sin(a) * len * 0.6 - 18, tx + Math.cos(a) * len, ty + Math.sin(a) * len + 26);
    ctx.stroke();
  }
}

const ROLES = ["DIREÇÃO", "ROTEIRO", "ARTE", "TRILHA SONORA", "PROGRAMAÇÃO", "ANIMAÇÃO", "TESTES", "ÁUDIO", "CENÁRIOS", "PRODUÇÃO", "AGRADECIMENTOS", "CONTROLE NA MÃO", "MUITO CAFÉ", "PERSISTÊNCIA", "HORAS DE SONO"];

export function drawGameFx(ctx: CanvasRenderingContext2D, theme: string, t: number, W: number, H: number): boolean {
  if (theme === "galaxia") {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    stars(ctx, W, t, 180, H);
    // brilho distante no ponto de fuga
    const g = ctx.createRadialGradient(W / 2, H * 0.08, 0, W / 2, H * 0.08, 260);
    g.addColorStop(0, "rgba(255,216,74,.12)");
    g.addColorStop(1, "rgba(255,216,74,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H * 0.5);
    return true;
  }
  if (theme === "fundo") {
    vgrad(ctx, W, H, [[0, "#06070c"], [1, "#0e1220"]]);
    ctx.save();
    ctx.textBaseline = "middle";
    ctx.font = "600 17px sans-serif";
    for (let col = 0; col < 2; col++) {
      const x = col === 0 ? 30 : W - 30;
      ctx.textAlign = col === 0 ? "left" : "right";
      const sp = 70 + col * 18;
      for (let i = 0; i < 40; i++) {
        const y = H + 40 - ((i * 64 + t * sp + col * 31) % (40 * 64));
        if (y < -30 || y > H + 30) continue;
        const k = i + col * 7;
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = "#e8c46a";
        ctx.fillText(ROLES[k % ROLES.length], x, y);
        ctx.globalAlpha = 0.11;
        ctx.fillStyle = "#fff";
        ctx.fillText("· · · · · ·", x, y + 22);
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    // faixa central mais escura: o texto principal fica limpo
    const g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.3, "rgba(0,0,0,.55)");
    g.addColorStop(0.7, "rgba(0,0,0,.55)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    return true;
  }
  if (theme === "faroeste") {
    vgrad(ctx, W, H, [[0, "#2a0d08"], [0.45, "#8a3214"], [0.62, "#d9782e"], [0.7, "#3a1608"], [1, "#140603"]]);
    const hz = H * 0.66;
    ctx.fillStyle = "rgba(255,196,110,.55)";
    ctx.beginPath();
    ctx.arc(W / 2, hz, 120 + 4 * Math.sin(t * 0.8), Math.PI, 0);
    ctx.fill();
    // morros e mesas em silhueta
    ctx.fillStyle = "#1c0904";
    ctx.beginPath();
    ctx.moveTo(0, hz);
    const ridge = [0, 0.1, 0.12, 0.22, 0.3, 0.32, 0.55, 0.58, 0.7, 0.8, 0.82, 1];
    const hs = [40, 40, 150, 150, 70, 30, 30, 120, 120, 60, 20, 50];
    ridge.forEach((f, i) => ctx.lineTo(f * W, hz - hs[i]));
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.fill();
    // poeira soprando
    for (let i = 0; i < 70; i++) {
      const x = ((rnd(i + 1) * (W + 200) + t * (30 + rnd(i + 2) * 60)) % (W + 200)) - 100;
      const y = hz - 60 + rnd(i + 3) * (H - hz + 40) + Math.sin(t + i) * 6;
      ctx.globalAlpha = 0.12 + 0.18 * rnd(i + 4);
      ctx.fillStyle = "#ffd6a0";
      ctx.fillRect(x, y, 2 + rnd(i + 5) * 3, 1.5);
    }
    ctx.globalAlpha = 1;
    // riscos de filme antigo
    for (let k = 0; k < 3; k++) {
      if (rnd(Math.floor(t * 6) + k * 17) > 0.55) continue;
      ctx.fillStyle = "rgba(255,230,190,.12)";
      ctx.fillRect(rnd(Math.floor(t * 6) * 3 + k) * W, 0, 1.5, H);
    }
    veil(ctx, W, H, 0.3);
    return true;
  }
  if (theme === "tropneon") {
    vgrad(ctx, W, H, [[0, "#1a0638"], [0.35, "#5a127a"], [0.52, "#ff5fa2"], [0.6, "#ff9a5a"], [0.6, "#2a0a3a"], [1, "#07020f"]]);
    const hz = H * 0.6;
    // sol listrado
    ctx.save();
    ctx.beginPath();
    ctx.arc(W / 2, hz - 10, 150, Math.PI, 0);
    ctx.clip();
    const sg = ctx.createLinearGradient(0, hz - 160, 0, hz);
    sg.addColorStop(0, "#ffe27a");
    sg.addColorStop(1, "#ff4f9e");
    ctx.fillStyle = sg;
    ctx.fillRect(W / 2 - 150, hz - 160, 300, 160);
    ctx.fillStyle = "#3a0d4a";
    for (let k = 0; k < 6; k++) ctx.fillRect(W / 2 - 150, hz - 60 + k * 10 - ((t * 8) % 10), 300, 3 + k);
    ctx.restore();
    // mar com reflexos
    for (let i = 0; i < 14; i++) {
      const y = hz + 6 + i * 22;
      const wdt = 220 - i * 8 + Math.sin(t * 2 + i) * 20;
      ctx.fillStyle = `rgba(255,110,199,${0.28 - i * 0.015})`;
      ctx.fillRect(W / 2 - wdt / 2 + Math.sin(t + i) * 10, y, wdt, 3);
    }
    ctx.strokeStyle = "#0a0212";
    palm(ctx, 70, hz + 40, 420, 60, Math.sin(t * 0.9) * 0.06);
    palm(ctx, W - 60, hz + 60, 360, -50, Math.sin(t * 0.8 + 1) * 0.06);
    scanlines(ctx, W, H, 0.12);
    veil(ctx, W, H, 0.28);
    return true;
  }
  if (theme === "costa") {
    vgrad(ctx, W, H, [[0, "#2b1a0a"], [0.5, "#a8642a"], [0.66, "#e9a04f"], [0.66, "#120b06"], [1, "#050302"]]);
    const hz = H * 0.66;
    // prédios em silhueta com janelas acesas
    for (let i = 0; i < 16; i++) {
      const bw = 34 + rnd(i + 1) * 40;
      const x = i * (W / 15) - 10;
      const bh = 80 + rnd(i + 2) * 240;
      ctx.fillStyle = "#1a1008";
      ctx.fillRect(x, hz - bh, bw, bh);
      for (let k = 0; k < 10; k++) {
        if (rnd(i * 13 + k + Math.floor(t / 2)) > 0.35) continue;
        ctx.fillStyle = "rgba(255,210,120,.5)";
        ctx.fillRect(x + 6 + (k % 3) * 9, hz - bh + 10 + Math.floor(k / 3) * 18, 4, 6);
      }
    }
    ctx.strokeStyle = "#0b0703";
    palm(ctx, 110, hz + 120, 380, 30, Math.sin(t * 0.7) * 0.05);
    palm(ctx, W - 120, hz + 140, 330, -40, Math.sin(t * 0.7 + 2) * 0.05);
    // névoa quente
    const g = ctx.createLinearGradient(0, hz - 200, 0, hz + 40);
    g.addColorStop(0, "rgba(255,180,90,0)");
    g.addColorStop(1, "rgba(255,180,90,.18)");
    ctx.fillStyle = g;
    ctx.fillRect(0, hz - 200, W, 240);
    // fita VHS: faixa de ruído que desce
    const band = ((t * 90) % (H + 120)) - 60;
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.04 + 0.06 * rnd(i + Math.floor(t * 20))})`;
      ctx.fillRect(rnd(i * 3 + Math.floor(t * 20)) * W, band + rnd(i + 9) * 30, 30 + rnd(i + 4) * 80, 2);
    }
    scanlines(ctx, W, H, 0.1);
    veil(ctx, W, H, 0.3);
    return true;
  }
  if (theme === "noir") {
    vgrad(ctx, W, H, [[0, "#0b0b0b"], [1, "#1d1d1d"]]);
    // sombra de persiana passando
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-0.35);
    for (let k = -14; k < 14; k++) {
      ctx.fillStyle = "rgba(255,255,255,.06)";
      ctx.fillRect(-W, k * 70 + ((t * 12) % 70), W * 2, 28);
    }
    ctx.restore();
    // chuva fina
    ctx.strokeStyle = "rgba(220,220,220,.22)";
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 110; i++) {
      const y = ((rnd(i + 1) * (H + 80) + t * (520 + rnd(i + 2) * 260)) % (H + 80)) - 40;
      const x = rnd(i + 70) * (W + 80) - 40 - y * 0.08;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 3, y - 26);
      ctx.stroke();
    }
    // vinheta
    const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.75);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,0,.7)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
    veil(ctx, W, H, 0.15);
    return true;
  }
  if (theme === "tatico") {
    ctx.fillStyle = "#040a06";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(125,255,154,.08)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    // radar
    const cx = W / 2;
    const cy = H * 0.5;
    ctx.strokeStyle = "rgba(125,255,154,.18)";
    for (const r of [120, 220, 320]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    const a = t * 1.2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    const sw = ctx.createLinearGradient(0, 0, 320, 0);
    sw.addColorStop(0, "rgba(125,255,154,.25)");
    sw.addColorStop(1, "rgba(125,255,154,0)");
    ctx.fillStyle = sw;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 320, -0.35, 0);
    ctx.fill();
    ctx.restore();
    for (let i = 0; i < 6; i++) {
      const ang = rnd(i + 1) * Math.PI * 2;
      const r = 80 + rnd(i + 2) * 230;
      const since = (((a - ang) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      ctx.fillStyle = `rgba(255,184,77,${Math.max(0, 0.8 - since * 0.4)})`;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // cantos de mira
    ctx.strokeStyle = "rgba(255,184,77,.35)";
    ctx.lineWidth = 3;
    for (const [x, y, dx, dy] of [[24, 90, 1, 1], [W - 24, 90, -1, 1], [24, H - 90, 1, -1], [W - 24, H - 90, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(x, y + dy * 50);
      ctx.lineTo(x, y);
      ctx.lineTo(x + dx * 50, y);
      ctx.stroke();
    }
    veil(ctx, W, H, 0.3);
    return true;
  }
  if (theme === "sombrio") {
    vgrad(ctx, W, H, [[0, "#07060a"], [0.6, "#16110a"], [1, "#2a1d0c"]]);
    // arcos góticos ao longe
    ctx.strokeStyle = "rgba(230,195,106,.08)";
    ctx.lineWidth = 6;
    for (let k = 0; k < 4; k++) {
      const x = W * (0.12 + k * 0.25);
      ctx.beginPath();
      ctx.moveTo(x - 50, H);
      ctx.lineTo(x - 50, H * 0.45);
      ctx.quadraticCurveTo(x, H * 0.3, x + 50, H * 0.45);
      ctx.lineTo(x + 50, H);
      ctx.stroke();
    }
    // círculo de runas girando
    ctx.save();
    ctx.translate(W / 2, H * 0.42);
    ctx.rotate(t * 0.15);
    ctx.strokeStyle = "rgba(230,195,106,.16)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 230, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 200, 0, Math.PI * 2);
    ctx.stroke();
    for (let k = 0; k < 24; k++) {
      ctx.rotate((Math.PI * 2) / 24);
      ctx.fillStyle = "rgba(230,195,106,.2)";
      ctx.fillRect(-2, -224, 4, 16 - (k % 3) * 4);
    }
    ctx.restore();
    // brasa dourada subindo e névoa
    for (let i = 0; i < 70; i++) {
      const y = H + 20 - ((rnd(i + 1) * (H + 40) + t * (16 + rnd(i + 5) * 30)) % (H + 40));
      const x = rnd(i + 70) * W + Math.sin(t * 0.7 + i) * 18;
      ctx.globalAlpha = 0.15 + 0.35 * Math.max(0, Math.sin(t * 2 + i));
      ctx.fillStyle = "#f2c86a";
      ctx.beginPath();
      ctx.arc(x, y, 1 + rnd(i + 8) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (let b = 0; b < 3; b++) {
      const y = H * (0.6 + b * 0.12);
      const g = ctx.createLinearGradient(0, y - 60, 0, y + 60);
      g.addColorStop(0, "rgba(200,190,170,0)");
      g.addColorStop(0.5, "rgba(200,190,170,.06)");
      g.addColorStop(1, "rgba(200,190,170,0)");
      ctx.fillStyle = g;
      ctx.fillRect(-40 + Math.sin(t * 0.3 + b) * 40, y - 60, W + 80, 120);
    }
    veil(ctx, W, H, 0.25);
    return true;
  }
  if (theme === "glitch") {
    ctx.fillStyle = "#05060c";
    ctx.fillRect(0, 0, W, H);
    const step = Math.floor(t * 8);
    for (let i = 0; i < 18; i++) {
      const y = rnd(step * 19 + i) * H;
      const hgt = 4 + rnd(step * 7 + i) * 40;
      const off = (rnd(step * 3 + i) - 0.5) * 60;
      ctx.fillStyle = i % 3 === 0 ? "rgba(255,59,107,.16)" : i % 3 === 1 ? "rgba(80,220,255,.14)" : "rgba(255,255,255,.07)";
      ctx.fillRect(off, y, W, hgt);
    }
    // blocos que piscam
    for (let i = 0; i < 26; i++) {
      if (rnd(step * 5 + i) > 0.4) continue;
      ctx.fillStyle = rnd(i + step) > 0.5 ? "rgba(255,59,107,.25)" : "rgba(80,220,255,.25)";
      ctx.fillRect(Math.floor(rnd(i * 11 + step) * 24) * 30, Math.floor(rnd(i * 17 + step) * 42) * 30, 30, 8);
    }
    scanlines(ctx, W, H, 0.15);
    veil(ctx, W, H, 0.25);
    return true;
  }
  return false;
}
