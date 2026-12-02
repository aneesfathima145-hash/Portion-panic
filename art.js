(function (global) {
  'use strict';

  const INGREDIENTS = [
    { id: 0, name: 'Moonberry', short: 'Moon', color: '#3aa0ff', glow: '#9be7ff', dark: '#144fa8' },
    { id: 1, name: 'Ember Root', short: 'Ember', color: '#ff6b35', glow: '#ffe066', dark: '#a61c22' },
    { id: 2, name: 'Star Dew', short: 'Star', color: '#ffd43b', glow: '#fff9db', dark: '#d98200' },
    { id: 3, name: 'Nightshade', short: 'Shade', color: '#b14aed', glow: '#f3d9fa', dark: '#541388' },
    { id: 4, name: 'Fairy Moss', short: 'Moss', color: '#38d977', glow: '#d3f9d8', dark: '#0c7c59' }
  ];

  const CHARACTER_TYPES = ['witch', 'knight', 'sprite', 'owl', 'cat', 'golem'];

  function roundedRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const n = parseInt(clean, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function blendColors(hexList) {
    if (!hexList.length) return '#5c3c92';
    let r = 0, g = 0, b = 0;
    for (const hex of hexList) {
      const [cr, cg, cb] = hexToRgb(hex);
      r += cr;
      g += cg;
      b += cb;
    }
    const len = hexList.length;
    return `rgb(${Math.round(r / len)}, ${Math.round(g / len)}, ${Math.round(b / len)})`;
  }

  function drawIngredientIcon(ctx, id, x, y, radius) {
    const ing = INGREDIENTS[id] || INGREDIENTS[0];
    ctx.save();
    ctx.translate(x, y);

    // Subtle soft glow
    ctx.fillStyle = ing.glow;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.lineWidth = Math.max(1.2, radius * 0.13);
    ctx.strokeStyle = '#ffffff';

    if (id === 0) {
      // Crescent Moonberry
      ctx.fillStyle = ing.color;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.85, 0.45, Math.PI * 2 - 0.45, false);
      ctx.arc(radius * 0.38, 0, radius * 0.68, -Math.PI * 0.65, Math.PI * 0.65, true);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = ing.glow;
      ctx.beginPath();
      ctx.arc(-radius * 0.34, -radius * 0.26, radius * 0.16, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 1) {
      // Ember Root flame
      ctx.fillStyle = ing.color;
      ctx.beginPath();
      ctx.moveTo(0, -radius * 0.95);
      ctx.bezierCurveTo(radius * 0.78, -radius * 0.25, radius * 0.82, radius * 0.85, 0, radius * 0.92);
      ctx.bezierCurveTo(-radius * 0.82, radius * 0.85, -radius * 0.78, -radius * 0.25, 0, -radius * 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = ing.glow;
      ctx.beginPath();
      ctx.arc(0, radius * 0.28, radius * 0.32, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 2) {
      // Star Dew 4-point star
      ctx.fillStyle = ing.color;
      ctx.beginPath();
      const spikes = 4;
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? radius * 0.96 : radius * 0.36;
        const a = (i * Math.PI) / spikes - Math.PI / 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (id === 3) {
      // Nightshade Leaf
      ctx.fillStyle = ing.color;
      ctx.beginPath();
      ctx.moveTo(radius * 0.78, -radius * 0.75);
      ctx.quadraticCurveTo(-radius * 0.8, -radius * 0.7, -radius * 0.76, radius * 0.78);
      ctx.quadraticCurveTo(radius * 0.75, radius * 0.72, radius * 0.78, -radius * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = ing.glow;
      ctx.beginPath();
      ctx.moveTo(-radius * 0.5, radius * 0.52);
      ctx.lineTo(radius * 0.42, -radius * 0.4);
      ctx.stroke();
    } else {
      // Fairy Moss 3-lobe clover
      ctx.fillStyle = ing.color;
      const lobes = [
        [0, -radius * 0.38],
        [-radius * 0.4, radius * 0.24],
        [radius * 0.4, radius * 0.24]
      ];
      for (const [lx, ly] of lobes) {
        ctx.beginPath();
        ctx.arc(lx, ly, radius * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function drawPotionBottle(ctx, x, y, size, color, glowColor) {
    ctx.save();
    ctx.translate(x, y);

    // Aura
    ctx.fillStyle = glowColor || color;
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.arc(0, size * 0.14, size * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Cork
    ctx.fillStyle = '#c88d55';
    ctx.fillRect(-size * 0.16, -size * 0.68, size * 0.32, size * 0.22);

    // Bottle neck
    ctx.fillStyle = 'rgba(225, 242, 255, 0.26)';
    ctx.strokeStyle = '#e7f5ff';
    ctx.lineWidth = Math.max(1.2, size * 0.08);
    roundedRectPath(ctx, -size * 0.2, -size * 0.5, size * 0.4, size * 0.28, size * 0.08);
    ctx.fill();
    ctx.stroke();

    // Bottle belly
    ctx.beginPath();
    ctx.arc(0, size * 0.16, size * 0.46, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(220, 240, 255, 0.2)';
    ctx.fill();
    ctx.stroke();

    // Potion liquid
    ctx.beginPath();
    ctx.arc(0, size * 0.18, size * 0.38, -0.15, Math.PI + 0.15);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();

    // Specular shine
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.ellipse(-size * 0.17, size * 0.05, size * 0.07, size * 0.15, -0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawBackground(ctx, w, h, time) {
    // Wall gradient
    const wallGrad = ctx.createLinearGradient(0, 0, 0, h);
    wallGrad.addColorStop(0, '#160d2d');
    wallGrad.addColorStop(0.62, '#241645');
    wallGrad.addColorStop(1, '#1a1030');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle vertical timber beams
    ctx.fillStyle = 'rgba(10, 5, 22, 0.35)';
    const beamSpacing = Math.max(95, w / 5);
    for (let bx = 0; bx < w; bx += beamSpacing) {
      ctx.fillRect(bx, 0, 10, h * 0.7);
    }

    // Arched Night Window (centered)
    const winW = Math.min(130, w * 0.28);
    const winH = Math.min(135, h * 0.26);
    const winX = w * 0.5 - winW / 2;
    const winY = Math.max(12, h * 0.04);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(winX, winY + winH);
    ctx.lineTo(winX, winY + winW * 0.5);
    ctx.arc(w * 0.5, winY + winW * 0.5, winW * 0.5, Math.PI, 0);
    ctx.lineTo(winX + winW, winY + winH);
    ctx.closePath();

    const skyGrad = ctx.createLinearGradient(0, winY, 0, winY + winH);
    skyGrad.addColorStop(0, '#0a102e');
    skyGrad.addColorStop(1, '#26235c');
    ctx.fillStyle = skyGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#5a3d7a';
    ctx.stroke();

    ctx.clip();
    // Crescent moon in window
    const moonX = w * 0.5 + winW * 0.16;
    const moonY = winY + winH * 0.34;
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(moonX, moonY, winW * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#141744';
    ctx.beginPath();
    ctx.arc(moonX + winW * 0.06, moonY - winW * 0.03, winW * 0.11, 0, Math.PI * 2);
    ctx.fill();

    // Twinkling stars
    const stars = [
      [0.25, 0.25], [0.42, 0.18], [0.3, 0.52], [0.72, 0.58], [0.55, 0.42]
    ];
    stars.forEach(([sx, sy], idx) => {
      const alpha = 0.4 + 0.55 * Math.sin(time * 2.2 + idx * 1.7);
      ctx.fillStyle = `rgba(255, 248, 200, ${Math.max(0.15, alpha)})`;
      ctx.beginPath();
      ctx.arc(winX + winW * sx, winY + winH * sy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // Side wooden shelves with glowing decorative potion bottles
    const shelfY1 = h * 0.16;
    const shelfW = Math.min(115, w * 0.22);
    const drawShelf = (sx, sy, colors) => {
      ctx.fillStyle = '#3f274d';
      roundedRectPath(ctx, sx, sy, shelfW, 8, 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(sx + 6, sy + 8, shelfW - 12, 4);

      colors.forEach((col, i) => {
        const bx = sx + shelfW * (0.2 + i * 0.3);
        const by = sy - 11;
        drawPotionBottle(ctx, bx, by, 14, col, col);
      });
    };

    if (w > 340) {
      drawShelf(14, shelfY1, ['#3aa0ff', '#ff6b35', '#38d977']);
      drawShelf(w - shelfW - 14, shelfY1, ['#b14aed', '#ffd43b', '#ff5c77']);
    }

    // Swinging hanging lanterns
    const lanternPositions = w > 520 ? [w * 0.18, w * 0.82] : [w * 0.14];
    lanternPositions.forEach((lx, idx) => {
      const sway = Math.sin(time * 1.5 + idx * 2) * 0.08;
      ctx.save();
      ctx.translate(lx, 0);
      ctx.rotate(sway);
      ctx.strokeStyle = '#8d6e63';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 30);
      ctx.stroke();

      // Glow
      const g = ctx.createRadialGradient(0, 42, 2, 0, 42, 34);
      g.addColorStop(0, 'rgba(255, 210, 102, 0.42)');
      g.addColorStop(1, 'rgba(255, 180, 70, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 42, 34, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffd166';
      roundedRectPath(ctx, -7, 30, 14, 18, 4);
      ctx.fill();
      ctx.strokeStyle = '#d49a35';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    });

    // Oak Apothecary Counter
    const counterY = h * 0.62;
    const counterTopGrad = ctx.createLinearGradient(0, counterY, 0, counterY + 26);
    counterTopGrad.addColorStop(0, '#6d4433');
    counterTopGrad.addColorStop(1, '#4d2e22');
    ctx.fillStyle = counterTopGrad;
    ctx.fillRect(0, counterY, w, 26);

    // Gold trim edge on counter
    ctx.fillStyle = 'rgba(246, 201, 102, 0.38)';
    ctx.fillRect(0, counterY, w, 3);

    // Counter front panel
    const frontGrad = ctx.createLinearGradient(0, counterY + 26, 0, h);
    frontGrad.addColorStop(0, '#361f1a');
    frontGrad.addColorStop(1, '#1d1012');
    ctx.fillStyle = frontGrad;
    ctx.fillRect(0, counterY + 26, w, h - (counterY + 26));
  }

  function drawCharacterBody(ctx, type, scale, mood, time, seed) {
    ctx.save();
    ctx.scale(scale, scale);
    const blink = Math.sin(time * 2.1 + seed * 4.3) > 0.96;

    // Soft shadow behind character
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 34, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    if (type === 'witch') {
      // Cloak
      ctx.fillStyle = '#5c2d91';
      ctx.beginPath();
      ctx.moveTo(-24, 34);
      ctx.quadraticCurveTo(0, -10, 24, 34);
      ctx.closePath();
      ctx.fill();

      // Head
      ctx.fillStyle = '#ffd6ba';
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();

      // Witch Hat
      ctx.fillStyle = '#33185c';
      ctx.beginPath();
      ctx.ellipse(0, -13, 25, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-15, -13);
      ctx.lineTo(3, -40);
      ctx.lineTo(15, -13);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f6c966';
      ctx.fillRect(-13, -17, 26, 4);
    } else if (type === 'knight') {
      // Armor shoulders
      ctx.fillStyle = '#6c7a89';
      roundedRectPath(ctx, -23, 12, 46, 22, 10);
      ctx.fill();

      // Helmet
      ctx.fillStyle = '#a5b4c4';
      ctx.beginPath();
      ctx.arc(0, -2, 18, 0, Math.PI * 2);
      ctx.fill();

      // Plume
      ctx.fillStyle = '#e63946';
      ctx.beginPath();
      ctx.ellipse(0, -24, 9, 6, -0.2, 0, Math.PI * 2);
      ctx.fill();

      // Visor slit
      ctx.fillStyle = '#222831';
      roundedRectPath(ctx, -12, -5, 24, 8, 4);
      ctx.fill();
    } else if (type === 'sprite') {
      // Translucent wings
      ctx.fillStyle = 'rgba(130, 247, 221, 0.55)';
      const wingFlap = Math.sin(time * 9 + seed) * 0.15;
      ctx.save();
      ctx.rotate(-0.2 + wingFlap);
      ctx.beginPath();
      ctx.ellipse(-19, -2, 12, 7, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.rotate(0.2 - wingFlap);
      ctx.beginPath();
      ctx.ellipse(19, -2, 12, 7, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Leaf tunic
      ctx.fillStyle = '#2fb344';
      ctx.beginPath();
      ctx.moveTo(-18, 34);
      ctx.quadraticCurveTo(0, 2, 18, 34);
      ctx.closePath();
      ctx.fill();

      // Head
      ctx.fillStyle = '#d3f9d8';
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();

      // Hair sprout
      ctx.strokeStyle = '#51cf66';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.quadraticCurveTo(6, -26, 12, -23);
      ctx.stroke();
    } else if (type === 'owl') {
      // Feathered body
      ctx.fillStyle = '#8c5e3c';
      ctx.beginPath();
      ctx.ellipse(0, 12, 22, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      // Belly patch
      ctx.fillStyle = '#e6ccb2';
      ctx.beginPath();
      ctx.ellipse(0, 18, 13, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ear tufts
      ctx.fillStyle = '#6f4528';
      ctx.beginPath();
      ctx.moveTo(-16, -6);
      ctx.lineTo(-22, -22);
      ctx.lineTo(-6, -12);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(16, -6);
      ctx.lineTo(22, -22);
      ctx.lineTo(6, -12);
      ctx.fill();

      // Beak
      ctx.fillStyle = '#ffb703';
      ctx.beginPath();
      ctx.moveTo(-4, 2);
      ctx.lineTo(4, 2);
      ctx.lineTo(0, 9);
      ctx.closePath();
      ctx.fill();
    } else if (type === 'cat') {
      // Cloak
      ctx.fillStyle = '#2b2d42';
      ctx.beginPath();
      ctx.moveTo(-21, 34);
      ctx.quadraticCurveTo(0, 4, 21, 34);
      ctx.closePath();
      ctx.fill();

      // Cat ears
      ctx.fillStyle = '#f4a261';
      ctx.beginPath();
      ctx.moveTo(-14, -8);
      ctx.lineTo(-18, -26);
      ctx.lineTo(-3, -15);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(14, -8);
      ctx.lineTo(18, -26);
      ctx.lineTo(3, -15);
      ctx.fill();

      // Head
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();

      // Muzzle
      ctx.fillStyle = '#ffe8d6';
      ctx.beginPath();
      ctx.ellipse(0, 5, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Crystal Golem
      ctx.fillStyle = '#4ea8de';
      roundedRectPath(ctx, -22, 8, 44, 26, 8);
      ctx.fill();

      ctx.fillStyle = '#72efdd';
      ctx.beginPath();
      ctx.moveTo(-15, -10);
      ctx.lineTo(-5, -24);
      ctx.lineTo(8, -22);
      ctx.lineTo(16, -8);
      ctx.lineTo(14, 12);
      ctx.lineTo(-14, 12);
      ctx.closePath();
      ctx.fill();
    }

    // Eyes (drawn cleanly for all characters)
    const eyeY = type === 'owl' ? -3 : -2;
    const eyeSpread = type === 'owl' ? 8 : 6.5;
    if (blink) {
      ctx.strokeStyle = type === 'knight' ? '#ffe066' : '#1b102c';
      ctx.lineWidth = 2.2;
      [-eyeSpread, eyeSpread].forEach((ex) => {
        ctx.beginPath();
        ctx.moveTo(ex - 3.5, eyeY);
        ctx.lineTo(ex + 3.5, eyeY);
        ctx.stroke();
      });
    } else {
      ctx.fillStyle = type === 'knight' ? '#ffe066' : type === 'golem' ? '#102542' : '#1d1130';
      [-eyeSpread, eyeSpread].forEach((ex) => {
        ctx.beginPath();
        ctx.arc(ex, eyeY, type === 'owl' ? 4.2 : 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 1, eyeY - 1, 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = type === 'knight' ? '#ffe066' : type === 'golem' ? '#102542' : '#1d1130';
      });
    }

    // Angry brows if impatient
    if (mood === 'impatient') {
      ctx.strokeStyle = '#ff4d6d';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-11, eyeY - 7);
      ctx.lineTo(-3, eyeY - 4);
      ctx.moveTo(11, eyeY - 7);
      ctx.lineTo(3, eyeY - 4);
      ctx.stroke();
    }

    ctx.restore();
  }

  function matchIngredients(orderIngredients, cauldronIngredients) {
    const remainingCauldron = [...cauldronIngredients];
    const slotMatched = orderIngredients.map((reqId) => {
      const idx = remainingCauldron.indexOf(reqId);
      if (idx !== -1) {
        remainingCauldron.splice(idx, 1);
        return true;
      }
      return false;
    });
    const fullMatch =
      orderIngredients.length === cauldronIngredients.length &&
      slotMatched.every(Boolean);
    return { slotMatched, fullMatch };
  }

  function drawCustomer(ctx, customer, canvasW, time, isTargeted, cauldronIngredients) {
    const { x, y, scale, type, recipe, patience, maxPatience, spawnAnim, seed } = customer;
    const ratio = Math.max(0, Math.min(1, patience / maxPatience));
    const mood = ratio < 0.28 ? 'impatient' : 'normal';
    const bob = Math.sin(time * 3.2 + seed * 5) * 2.5;
    const enterScale = Math.min(1, spawnAnim);
    const drawScale = scale * (0.6 + 0.4 * enterScale);

    // Determine match status with current cauldron
    const { slotMatched, fullMatch } = matchIngredients(recipe.ingredients, cauldronIngredients);

    // Highlight halo if targeted or fullMatch
    if (fullMatch || isTargeted) {
      ctx.save();
      ctx.strokeStyle = fullMatch ? '#4be39a' : '#f6c966';
      ctx.lineWidth = fullMatch ? 3 : 2;
      ctx.globalAlpha = fullMatch ? 0.65 + 0.25 * Math.sin(time * 8) : 0.45;
      ctx.beginPath();
      ctx.ellipse(x, y + 8 * drawScale, 32 * drawScale, 36 * drawScale, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Character sprite
    ctx.save();
    ctx.translate(x, y + bob);
    drawCharacterBody(ctx, type, drawScale, mood, time, seed);
    ctx.restore();

    // Order Bubble positioned above customer, clamped inside screen
    const ingCount = recipe.ingredients.length;
    const iconRadius = Math.max(9.5, Math.min(14, canvasW * 0.026));
    const slotGap = iconRadius * 2.15;
    const bubbleW = Math.max(86, ingCount * slotGap + 24);
    const bubbleH = 56;
    const bubbleX = Math.max(8, Math.min(canvasW - bubbleW - 8, x - bubbleW / 2));
    const bubbleY = Math.max(8, y - 92 * drawScale);

    ctx.save();
    // Bubble box
    roundedRectPath(ctx, bubbleX, bubbleY, bubbleW, bubbleH, 13);
    ctx.fillStyle = fullMatch ? 'rgba(17, 56, 42, 0.95)' : 'rgba(20, 13, 39, 0.93)';
    ctx.fill();
    ctx.lineWidth = fullMatch ? 2.5 : isTargeted ? 2 : 1.5;
    ctx.strokeStyle = fullMatch ? '#4be39a' : isTargeted ? '#f6c966' : 'rgba(255, 255, 255, 0.26)';
    ctx.stroke();

    // Pointer triangle
    const tipX = Math.max(bubbleX + 14, Math.min(bubbleX + bubbleW - 14, x));
    ctx.fillStyle = fullMatch ? 'rgba(17, 56, 42, 0.95)' : 'rgba(20, 13, 39, 0.93)';
    ctx.beginPath();
    ctx.moveTo(tipX - 6, bubbleY + bubbleH - 1);
    ctx.lineTo(tipX + 6, bubbleY + bubbleH - 1);
    ctx.lineTo(tipX, bubbleY + bubbleH + 7);
    ctx.closePath();
    ctx.fill();

    // Recipe title
    ctx.fillStyle = fullMatch ? '#7ef7be' : '#ffe599';
    ctx.font = 'bold 10.5px "Trebuchet MS", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(fullMatch ? '★ READY! ★' : recipe.name, bubbleX + bubbleW / 2, bubbleY + 5);

    // Ingredient slots inside bubble
    const totalRowW = (ingCount - 1) * slotGap;
    const startX = bubbleX + bubbleW / 2 - totalRowW / 2;
    const ingY = bubbleY + 32;

    recipe.ingredients.forEach((ingId, idx) => {
      const ix = startX + idx * slotGap;
      const matched = slotMatched[idx];

      // Slot ring
      ctx.beginPath();
      ctx.arc(ix, ingY, iconRadius + 2, 0, Math.PI * 2);
      ctx.fillStyle = matched ? 'rgba(75, 227, 154, 0.25)' : 'rgba(255, 255, 255, 0.06)';
      ctx.fill();
      if (matched) {
        ctx.strokeStyle = '#4be39a';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      drawIngredientIcon(ctx, ingId, ix, ingY, iconRadius * 0.85);
    });

    // Patience bar below bubble
    const barW = bubbleW - 16;
    const barX = bubbleX + 8;
    const barY = bubbleY + bubbleH - 6;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    roundedRectPath(ctx, barX, barY, barW, 4, 2);
    ctx.fill();

    let barColor = '#4be39a';
    if (ratio < 0.55) barColor = '#ffd43b';
    if (ratio < 0.28) barColor = '#ff4d6d';

    ctx.fillStyle = barColor;
    roundedRectPath(ctx, barX, barY, Math.max(3, barW * ratio), 4, 2);
    ctx.fill();

    ctx.restore();

    // Return hit box for tap-to-serve
    return {
      x: Math.min(bubbleX, x - 36 * drawScale),
      y: bubbleY,
      w: Math.max(bubbleW, 72 * drawScale),
      h: (y + 38 * drawScale) - bubbleY
    };
  }

  function drawCauldron(ctx, x, y, scale, time, ingredients, pulse, errorShake) {
    ctx.save();
    const shakeX = errorShake > 0 ? Math.sin(time * 55) * 6 * errorShake : 0;
    ctx.translate(x + shakeX, y);
    const s = scale * (1 + pulse * 0.09);
    ctx.scale(s, s);

    // Blended liquid color
    const hexes = ingredients.map((id) => INGREDIENTS[id].color);
    const liquidColor = blendColors(hexes);

    // Magical simmering aura
    const aura = ctx.createRadialGradient(0, -10, 12, 0, -6, 78);
    aura.addColorStop(0, ingredients.length ? liquidColor : 'rgba(130, 88, 255, 0.45)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalAlpha = ingredients.length ? 0.52 : 0.28;
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -6, 78, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Cauldron shadow on counter
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 42, 48, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iron feet
    ctx.fillStyle = '#1b162b';
    ctx.beginPath();
    ctx.ellipse(-28, 36, 9, 6, 0.3, 0, Math.PI * 2);
    ctx.ellipse(28, 36, 9, 6, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Cauldron pot belly
    const potGrad = ctx.createRadialGradient(-16, 4, 8, 0, 8, 52);
    potGrad.addColorStop(0, '#4c436b');
    potGrad.addColorStop(0.6, '#261f3d');
    potGrad.addColorStop(1, '#120d21');
    ctx.fillStyle = potGrad;
    ctx.beginPath();
    ctx.ellipse(0, 10, 48, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glowing arcane rune on front
    ctx.strokeStyle = ingredients.length ? '#ffe066' : 'rgba(246, 201, 102, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 16, 9, 0, Math.PI * 2);
    ctx.moveTo(0, 4);
    ctx.lineTo(0, 28);
    ctx.moveTo(-8, 16);
    ctx.lineTo(8, 16);
    ctx.stroke();

    // Rim
    ctx.fillStyle = '#382f57';
    ctx.strokeStyle = '#f6c966';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, -16, 44, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bubbling liquid surface
    ctx.fillStyle = liquidColor;
    ctx.beginPath();
    ctx.ellipse(0, -15, 37, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Animated bubbles on surface
    for (let i = 0; i < 4; i++) {
      const phase = (time * 1.4 + i * 0.75) % 1;
      const bx = Math.sin(i * 2.4 + time) * 20;
      const by = -16 - phase * 10;
      const br = (1 - phase) * 3.5 + 1.2;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ingredient orbs floating just above cauldron rim for immediate clarity
    if (ingredients.length > 0) {
      const gap = 26;
      const startX = -((ingredients.length - 1) * gap) / 2;
      ingredients.forEach((ingId, idx) => {
        const ox = startX + idx * gap;
        const oy = -36 + Math.sin(time * 4 + idx * 1.2) * 3;
        ctx.fillStyle = 'rgba(18, 10, 34, 0.85)';
        ctx.beginPath();
        ctx.arc(ox, oy, 11.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INGREDIENTS[ingId].glow;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        drawIngredientIcon(ctx, ingId, ox, oy, 8.5);
      });
    }

    ctx.restore();
  }

  global.PotionArt = {
    INGREDIENTS,
    CHARACTER_TYPES,
    blendColors,
    matchIngredients,
    drawIngredientIcon,
    drawPotionBottle,
    drawBackground,
    drawCustomer,
    drawCauldron
  };
})(window);
