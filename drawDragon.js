/* Rồng của cảnh đăng nhập admin. Muốn đổi rồng thì thay file này, giữ nguyên tên và tham số hàm. */
function drawDragon(x, t, env) {
  if (t < 4.44 || t > 11.9) return;

  const W = env.W, H = env.H, small = !!env.small;
  const S = Math.max(0.6, Math.min(1.25, Math.min(W, H) / 640));
  const N = small ? 27 : 43;
  const STEP = small ? 0.035 : 0.025;
  const P = [];
  for (let i = 0; i <= N + 2; i++) P.push(env.path(t - i * STEP));

  const clamp = v => Math.max(0, Math.min(1, v));
  const unit = (a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const d = Math.hypot(dx, dy) || 1;
    return [dx / d, dy / d];
  };
  const radius = i => {
    const u = i / N;
    return S * (2.4 + 17.5 * Math.pow(1 - u, 0.76));
  };
  const alpha = t > 11.05 ? clamp((11.9 - t) / 0.85) : 1;
  const gold = "#f4b13d", pale = "#ffe9a8", umber = "#7a2b08";
  const red = "#ff5436", deepRed = "#8f1d16";

  x.save();
  x.globalAlpha *= alpha;
  x.lineCap = "round";
  x.lineJoin = "round";

  // Soft, tapered trail behind the body.
  x.save();
  x.globalAlpha *= 0.12;
  x.strokeStyle = "#ffb64d";
  x.lineWidth = 19 * S;
  x.beginPath();
  x.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i <= N; i++) x.lineTo(P[i][0], P[i][1]);
  x.stroke();
  x.restore();

  // Calculate a smooth, continuous body silhouette.
  const top = [], belly = [];
  for (let i = 0; i <= N; i++) {
    const d = unit(P[Math.max(0, i - 1)], P[Math.min(N + 1, i + 1)]);
    const nx = -d[1], ny = d[0], r = radius(i);
    top.push([P[i][0] + nx * r, P[i][1] + ny * r]);
    belly.push([P[i][0] - nx * r * 0.78, P[i][1] - ny * r * 0.78]);
  }

  /* hướng tiến của từng đốt và phía lưng (luôn quay lên trời) */
  const ahead = i => unit(P[i + 1], P[Math.max(0, i - 1)]);
  const up = i => {
    const h = ahead(i), s = h[0] < 0 ? -1 : 1;
    return [h[1] * s, -h[0] * s];
  };
  const outline = () => {
    x.beginPath();
    x.moveTo(top[0][0], top[0][1]);
    for (let i = 1; i <= N; i++) {
      const a = top[i - 1], b = top[i];
      x.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    }
    x.lineTo(belly[N][0], belly[N][1]);
    for (let i = N - 1; i >= 0; i--) {
      const a = belly[i + 1], b = belly[i];
      x.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    }
    x.closePath();
  };
  x.save();
  outline();
  x.fillStyle = gold;
  x.fill();
  x.clip();
  [[0.72, 0.75, "#b4601a"], [-0.5, 0.65, "#ffe39a"]].forEach(([side, width, color]) => {
    x.strokeStyle = color;
    for (let i = 0; i < N; i++) {
      const a = up(i), b = up(i + 1), r = radius(i);
      x.lineWidth = r * width;
      x.beginPath();
      x.moveTo(P[i][0] + a[0] * r * side, P[i][1] + a[1] * r * side);
      x.lineTo(P[i + 1][0] + b[0] * radius(i + 1) * side, P[i + 1][1] + b[1] * radius(i + 1) * side);
      x.stroke();
    }
  });
  x.restore();
  x.strokeStyle = umber;
  x.lineWidth = 2.1 * S;
  outline();
  x.stroke();

  // Belly: fine overlapping crescent plates.
  x.save();
  x.strokeStyle = "#fff0bd";
  x.globalAlpha *= 0.8;
  x.lineWidth = 1.65 * S;
  for (let i = 2; i < N - 1; i += small ? 4 : 2) {
    const d = unit(P[i - 1], P[i + 1]);
    const nx = -d[1], ny = d[0], r = radius(i) * 0.61;
    x.beginPath();
    x.moveTo(P[i][0] - nx * r, P[i][1] - ny * r);
    x.quadraticCurveTo(
      P[i][0] + d[0] * 2 * S,
      P[i][1] + d[1] * 2 * S,
      P[i][0] + nx * r,
      P[i][1] + ny * r
    );
    x.stroke();
  }
  x.restore();

  // Small diamond-like scales along the back.
  x.save();
  for (let i = 2; i < N - 3; i += small ? 4 : 2) {
    const d = unit(P[i - 1], P[i + 1]);
    const a = Math.atan2(d[1], d[0]);
    const r = radius(i);
    x.save();
    x.translate(P[i][0], P[i][1]);
    x.rotate(a);
    x.fillStyle = i % 4 ? "#d98225" : "#ffdc82";
    x.strokeStyle = "#8a3b10";
    x.lineWidth = 0.65 * S;
    x.beginPath();
    x.moveTo(-r * 0.72, -r * 0.12);
    x.quadraticCurveTo(-r * 0.08, -r * 0.95, r * 0.72, -r * 0.08);
    x.quadraticCurveTo(r * 0.13, r * 0.38, -r * 0.72, -r * 0.12);
    x.fill();
    x.stroke();
    x.restore();
  }
  x.restore();

  // Long crimson dorsal crest, with alternating pointed fins.
  x.save();
  x.fillStyle = red;
  x.strokeStyle = deepRed;
  x.lineWidth = 1.35 * S;
  for (let i = 2; i < N - 2; i += small ? 5 : 3) {
    const d = ahead(i);
    const a = Math.atan2(d[1], d[0]);
    const r = radius(i);
    x.save();
    x.translate(P[i][0], P[i][1]);
    x.rotate(a);
    if (d[0] < 0) x.scale(1, -1);
    x.beginPath();
    x.moveTo(-r * 0.5, -r * 0.45);
    x.quadraticCurveTo(-r * 0.35, -r * 1.35, r * 0.02, -r * 1.85);
    x.quadraticCurveTo(r * 0.36, -r * 1.1, r * 0.55, -r * 0.38);
    x.closePath();
    x.fill();
    x.stroke();
    x.restore();
  }
  x.restore();

  // Four small limbs with curved talons.
  const legs = small ? [5, 12, 19, 25] : [5, 14, 25, 35];
  for (let k = 0; k < legs.length; k++) {
    const i = legs[k];
    const d = ahead(i);
    const angle = Math.atan2(d[1], d[0]);
    x.save();
    x.translate(P[i][0], P[i][1]);
    x.rotate(angle);
    x.scale(1, d[0] < 0 ? -1 : 1);
    const r = radius(i);
    x.fillStyle = gold;
    x.strokeStyle = umber;
    x.lineWidth = 2.3 * S;
    x.beginPath();
    x.moveTo(0, r * 0.12);
    x.quadraticCurveTo(7 * S, 13 * S, 13 * S, 21 * S);
    x.quadraticCurveTo(18 * S, 27 * S, 25 * S, 25 * S);
    x.quadraticCurveTo(29 * S, 23 * S, 29 * S, 19 * S);
    x.stroke();
    x.beginPath();
    x.ellipse(25 * S, 25 * S, 7 * S, 4.6 * S, 0.2, 0, Math.PI * 2);
    x.fill();
    x.stroke();
    for (let c = -1; c <= 1; c++) {
      x.beginPath();
      x.moveTo((27 + c * 2) * S, (26 + c * 2) * S);
      x.quadraticCurveTo(
        (34 + c * 3) * S, (29 + c * 2) * S,
        (35 + c * 3) * S, (35 + c * 2) * S
      );
      x.stroke();
    }
    x.restore();
  }

  // Tail plume: five flame-shaped silk streamers.
  const tail = P[N], td = unit(P[N - 1], P[N]);
  x.save();
  x.translate(tail[0], tail[1]);
  x.rotate(Math.atan2(td[1], td[0]) + Math.PI);
  for (let j = 0; j < 5; j++) {
    x.save();
    x.rotate((j - 2) * 0.19);
    x.fillStyle = j % 2 ? red : "#ff9a35";
    x.strokeStyle = deepRed;
    x.lineWidth = 1.4 * S;
    x.beginPath();
    x.moveTo(0, 0);
    x.bezierCurveTo(-18 * S, -8 * S, -38 * S, -31 * S, -55 * S, -25 * S);
    x.bezierCurveTo(-46 * S, -8 * S, -43 * S, 13 * S, -60 * S, 25 * S);
    x.bezierCurveTo(-30 * S, 19 * S, -12 * S, 10 * S, 0, 0);
    x.closePath();
    x.fill();
    x.stroke();
    x.restore();
  }
  x.restore();

  // Head follows the tangent of the path. Horizontal mirroring only.
  const tangent = unit(P[1], P[0]);
  const flip = tangent[0] < 0 ? -1 : 1;
  const angle = Math.atan2(tangent[1], Math.abs(tangent[0]));
  const head = P[0];

  x.save();
  x.translate(head[0], head[1]);
  x.scale(flip, 1);
  x.rotate(angle);

  // Layered mane flowing behind the head.
  for (let j = 0; j < 7; j++) {
    const yy = (-17 + j * 5.4) * S;
    x.fillStyle = j % 2 ? "#c92e1d" : red;
    x.strokeStyle = deepRed;
    x.lineWidth = 1.45 * S;
    x.beginPath();
    x.moveTo(-8 * S, yy);
    x.bezierCurveTo(
      -22 * S, yy - 17 * S,
      -43 * S, yy - 18 * S,
      -53 * S, yy - 4 * S
    );
    x.bezierCurveTo(
      -38 * S, yy + 3 * S,
      -29 * S, yy + 14 * S,
      -10 * S, yy + 10 * S
    );
    x.closePath();
    x.fill();
    x.stroke();
  }

  // Head silhouette with cheek, brow and elongated muzzle.
  const hg = x.createLinearGradient(-18 * S, -28 * S, 45 * S, 25 * S);
  hg.addColorStop(0, "#fff0bd");
  hg.addColorStop(0.28, "#f9c75d");
  hg.addColorStop(0.68, gold);
  hg.addColorStop(1, "#b95c16");
  x.fillStyle = hg;
  x.strokeStyle = umber;
  x.lineWidth = 2.6 * S;
  x.beginPath();
  x.moveTo(-19 * S, -11 * S);
  x.bezierCurveTo(-17 * S, -29 * S, 1 * S, -33 * S, 17 * S, -20 * S);
  x.bezierCurveTo(25 * S, -15 * S, 28 * S, -8 * S, 37 * S, -7 * S);
  x.lineTo(52 * S, -3 * S);
  x.quadraticCurveTo(58 * S, 1 * S, 49 * S, 8 * S);
  x.bezierCurveTo(38 * S, 18 * S, 19 * S, 16 * S, 8 * S, 10 * S);
  x.bezierCurveTo(-3 * S, 23 * S, -21 * S, 11 * S, -19 * S, -11 * S);
  x.closePath();
  x.fill();
  x.stroke();

  // Lower jaw and dark open mouth.
  x.fillStyle = "#4b100b";
  x.beginPath();
  x.moveTo(23 * S, 5 * S);
  x.bezierCurveTo(34 * S, 8 * S, 48 * S, 5 * S, 53 * S, 1 * S);
  x.bezierCurveTo(48 * S, 23 * S, 25 * S, 27 * S, 13 * S, 15 * S);
  x.quadraticCurveTo(10 * S, 9 * S, 23 * S, 5 * S);
  x.fill();
  x.stroke();

  // Teeth and inner tongue.
  x.fillStyle = pale;
  for (let j = 0; j < 4; j++) {
    const xx = (27 + j * 5) * S;
    x.beginPath();
    x.moveTo(xx, 7 * S);
    x.lineTo((xx + 2 * S), 15 * S);
    x.lineTo((xx + 5 * S), 7 * S);
    x.fill();
  }
  x.fillStyle = "#e94a2b";
  x.beginPath();
  x.ellipse(34 * S, 19 * S, 8 * S, 2.5 * S, 0.12, 0, Math.PI * 2);
  x.fill();

  // Eye socket, glowing iris and sharply arched brow.
  x.fillStyle = "#5b1c0c";
  x.beginPath();
  x.ellipse(13 * S, -12 * S, 6.2 * S, 4.3 * S, -0.15, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = "#ff4b25";
  x.beginPath();
  x.ellipse(14 * S, -12 * S, 3.7 * S, 2.8 * S, 0, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = "#fff7d9";
  x.beginPath();
  x.arc(15 * S, -12 * S, 1.25 * S, 0, Math.PI * 2);
  x.fill();
  x.strokeStyle = umber;
  x.lineWidth = 3 * S;
  x.beginPath();
  x.moveTo(5 * S, -18 * S);
  x.quadraticCurveTo(14 * S, -26 * S, 24 * S, -17 * S);
  x.stroke();

  // Antler-like branching horns.
  x.strokeStyle = pale;
  x.lineWidth = 4.2 * S;
  x.beginPath();
  x.moveTo(-7 * S, -22 * S);
  x.bezierCurveTo(-20 * S, -37 * S, -15 * S, -49 * S, -9 * S, -59 * S);
  x.moveTo(-15 * S, -43 * S);
  x.quadraticCurveTo(-31 * S, -47 * S, -34 * S, -62 * S);
  x.moveTo(-14 * S, -43 * S);
  x.quadraticCurveTo(-2 * S, -50 * S, -5 * S, -65 * S);
  x.moveTo(7 * S, -22 * S);
  x.quadraticCurveTo(4 * S, -39 * S, 17 * S, -52 * S);
  x.moveTo(10 * S, -39 * S);
  x.quadraticCurveTo(26 * S, -44 * S, 27 * S, -57 * S);
  x.stroke();

  // Two long whiskers.
  x.strokeStyle = pale;
  x.lineWidth = 2.2 * S;
  x.beginPath();
  x.moveTo(39 * S, 0);
  x.bezierCurveTo(58 * S, -17 * S, 69 * S, -4 * S, 91 * S, -25 * S);
  x.moveTo(39 * S, 7 * S);
  x.bezierCurveTo(57 * S, 16 * S, 72 * S, 35 * S, 94 * S, 20 * S);
  x.stroke();

  // Nose barbels and small flame crest.
  x.fillStyle = red;
  x.beginPath();
  x.moveTo(49 * S, -5 * S);
  x.quadraticCurveTo(62 * S, -13 * S, 59 * S, -1 * S);
  x.quadraticCurveTo(55 * S, 5 * S, 49 * S, -5 * S);
  x.fill();

  x.strokeStyle = deepRed;
  x.lineWidth = 2 * S;
  x.beginPath();
  x.moveTo(-12 * S, -23 * S);
  x.quadraticCurveTo(-28 * S, -36 * S, -32 * S, -27 * S);
  x.stroke();


  // Royal forehead jewel and layered brow ornament.
  const jewel = x.createRadialGradient(3 * S, -25 * S, 0.5 * S, 3 * S, -25 * S, 8 * S);
  jewel.addColorStop(0, "#fffbe1");
  jewel.addColorStop(0.35, "#ffdf79");
  jewel.addColorStop(1, "#c66b1c");
  x.fillStyle = jewel;
  x.strokeStyle = "#8a3b10";
  x.lineWidth = 1.5 * S;
  x.beginPath();
  x.moveTo(3 * S, -33 * S);
  x.quadraticCurveTo(13 * S, -26 * S, 3 * S, -18 * S);
  x.quadraticCurveTo(-7 * S, -26 * S, 3 * S, -33 * S);
  x.fill();
  x.stroke();

  // Fine cheek plates and nostril, giving the muzzle more structure.
  x.strokeStyle = "#a34a12";
  x.lineWidth = 1.35 * S;
  x.beginPath();
  x.moveTo(22 * S, -4 * S);
  x.quadraticCurveTo(29 * S, 1 * S, 22 * S, 8 * S);
  x.moveTo(31 * S, -2 * S);
  x.quadraticCurveTo(38 * S, 2 * S, 31 * S, 10 * S);
  x.stroke();
  x.fillStyle = "#6e260d";
  x.beginPath();
  x.ellipse(44 * S, -3.2 * S, 1.7 * S, 1.05 * S, -0.2, 0, Math.PI * 2);
  x.fill();

  // Ear-like flame fins behind the horns.
  for (let side = -1; side <= 1; side += 2) {
    x.save();
    x.scale(1, side);
    x.fillStyle = "#e9472c";
    x.strokeStyle = deepRed;
    x.lineWidth = 1.5 * S;
    x.beginPath();
    x.moveTo(-13 * S, -17 * S);
    x.quadraticCurveTo(-30 * S, -30 * S, -39 * S, -20 * S);
    x.quadraticCurveTo(-29 * S, -17 * S, -24 * S, -8 * S);
    x.quadraticCurveTo(-17 * S, -12 * S, -13 * S, -17 * S);
    x.fill();
    x.stroke();
    x.restore();
  }

  // Delicate golden rings at the base of the antlers.
  x.strokeStyle = "#fff0b5";
  x.lineWidth = 1.3 * S;
  x.beginPath();
  x.ellipse(-8 * S, -23 * S, 5.5 * S, 2.1 * S, -0.6, 0, Math.PI * 2);
  x.ellipse(8 * S, -23 * S, 5.5 * S, 2.1 * S, 0.6, 0, Math.PI * 2);
  x.stroke();

  x.restore(); // head
  x.restore(); // all dragon state
}