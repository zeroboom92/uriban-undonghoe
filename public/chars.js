// 전자칠판과 학생 화면이 함께 쓰는 3D 동물 선수
const COLORS = ['#f4533c', '#ffb300', '#2fae57', '#1f9be0', '#6a5be8', '#ef5da0', '#ff7f1f', '#12a99a', '#b8325a', '#8cc21f'];
const ZONES = [
  { name: '빨강', bg: '#ef4a3a', dark: '#b92c1f' },
  { name: '파랑', bg: '#2b82e6', dark: '#175aab' },
  { name: '노랑', bg: '#ffc21f', dark: '#c98c00' },
  { name: '초록', bg: '#2fae57', dark: '#1c7d3a' },
];
const Chars = (() => {
  const V = THREE, cache = {}, INK = '#2a1d18';
  // 여러 도형을 색까지 넣어 하나로 합침 (그리는 횟수를 줄여 오래된 컴퓨터에서도 가볍게)
  function merge(parts) {
    const pos = [], nor = [], col = [], k = new V.Color();
    for (const [g0, color] of parts) {
      const g = g0.index ? g0.toNonIndexed() : g0; k.set(color);
      pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
      for (let i = 0; i < g.attributes.position.count; i++) col.push(k.r, k.g, k.b);
    }
    const o = new V.BufferGeometry();
    o.setAttribute('position', new V.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new V.Float32BufferAttribute(nor, 3)); o.setAttribute('color', new V.Float32BufferAttribute(col, 3));
    return o;
  }
  const ball = (x, y, z, a, b, c, rz = 0, n = 18) => new V.SphereGeometry(1, n, Math.round(n * .7)).scale(a, b, c).rotateZ(rz).translate(x, y, z);
  const cone = (x, y, z, r, h, rz = 0) => new V.ConeGeometry(r, h, 14).rotateZ(rz).translate(x, y, z);
  const bar = (x, y, z, w, h, rz) => new V.BoxGeometry(w, h, .05).rotateZ(rz).translate(x, y, z);
  const arc = (x, y, z, r, a0, len) => new V.TorusGeometry(r, .022, 6, 12, len).rotateZ(a0).translate(x, y, z);
  // 0곰 1토끼 2고양이 3개구리 4병아리 5돼지 6강아지 7판다
  const FUR = ['#a8683c', '#fff4ee', '#f7a145', '#79c944', '#ffd93b', '#ffaec0', '#f6e2bd', '#ffffff'];
  const LIMB = ['#8d532d', '#ffe3da', '#e98d2f', '#5fae2f', '#ff9420', '#f58fa6', '#c98d50', '#2d2a33'];
  function head(kind, mood) {
    const key = kind + mood; if (cache[key]) return cache[key];
    const f = FUR[kind], l = LIMB[kind], a = [[ball(0, 1.4, 0, .64, .57, .56, 0, 26), f]], add = (g, c) => a.push([g, c]);
    for (const s of [-1, 1]) {
      if (kind === 0) { add(ball(s * .46, 1.86, 0, .19, .19, .12), f); add(ball(s * .46, 1.86, .07, .11, .11, .08), '#e0ab7d'); }
      if (kind === 1) { add(ball(s * .24, 2.22, -.02, .13, .46, .09, -s * .14), f); add(ball(s * .245, 2.22, .045, .07, .34, .06, -s * .14), '#ff9db4'); }
      if (kind === 2) { add(cone(s * .4, 1.95, 0, .2, .42, -s * .32), f); add(cone(s * .39, 1.92, .07, .11, .28, -s * .32), '#ffd9c0'); for (const y of [1.3, 1.38]) add(bar(s * .55, y, .3, .24, .022, s * (y - 1.34) * 3), '#fff'); }
      if (kind === 3) { add(ball(s * .3, 1.9, .1, .22, .22, .2), f); add(ball(s * .3, 1.92, .2, .16, .16, .13), '#fff'); }
      if (kind === 5) add(cone(s * .4, 1.9, .05, .18, .3, -s * .7), l);
      if (kind === 6) add(ball(s * .62, 1.42, 0, .14, .36, .2, s * .2), l);
      if (kind === 7) { add(ball(s * .47, 1.87, 0, .2, .2, .13), l); add(ball(s * .25, 1.42, .46, .16, .19, .09, s * .5), l); }
      add(ball(s * .43, 1.24, .4, .1, .065, .05), kind === 7 || kind === 1 ? '#ffb0be' : '#ff8d83');
    }
    if (kind === 4) { add(ball(0, 2.02, 0, .07, .2, .07), '#ff9420'); add(ball(-.1, 1.98, 0, .05, .15, .05, .6), '#ff9420'); add(ball(.1, 1.98, 0, .05, .15, .05, -.6), '#ff9420'); }
    if (kind === 2) for (const x of [-.13, 0, .13]) add(ball(x, 1.9 - Math.abs(x) * .4, .2, .035, .12, .1), '#c96a16');
    // 얼굴
    const fy = kind === 3 ? 1.93 : 1.44, fx = kind === 3 ? .3 : .24, fz = kind === 3 ? .315 : kind === 7 ? .54 : .51;
    if (kind === 4) { add(cone(0, 0, 0, .13, .26).rotateX(Math.PI / 2).translate(0, 1.3, .62), '#ff9420'); }
    else if (kind === 5) { add(ball(0, 1.3, .54, .2, .14, .1), '#ff86a0'); for (const s of [-1, 1]) add(ball(s * .07, 1.3, .63, .03, .05, .02), '#a83a55'); }
    else if (kind !== 3) { add(ball(0, 1.25, .46, .23, .17, .15), kind === 0 ? '#e8c39c' : '#fff'); add(ball(0, 1.32, .6, .075, .05, .04), kind === 1 ? '#ff7f9c' : INK); }
    const mz = kind === 3 ? .55 : kind === 5 || kind === 4 ? .5 : .61, my = kind === 5 || kind === 4 ? 1.12 : 1.22;
    for (const s of [-1, 1]) {
      if (mood === 'sad') { add(bar(s * fx, fy + .045, fz + .03, .19, .045, -s * .5), INK); add(bar(s * fx, fy - .045, fz + .03, .19, .045, s * .5), INK); }
      else if (mood === 'happy') add(arc(s * fx, fy - .04, fz + .02, .085, 0, Math.PI).scale(1, 1, 1), INK);
      else { add(ball(s * fx, fy, fz, .078, .105, .05), INK); add(ball(s * fx + .025, fy + .04, fz + .045, .027, .032, .015), '#fff'); }
    }
    if (mood === 'sad') add(ball(0, my - .03, mz - .02, .05, .06, .03), '#7a2430');
    else if (mood === 'happy') add(ball(0, my - .04, mz - .03, .11, .085, .05), '#b5323f');
    else if (kind !== 4) add(arc(0, my + .02, mz - .01, .075, Math.PI * 1.15, Math.PI * .7), INK);
    // 꼬리
    if (kind === 1 || kind === 7) add(ball(0, .55, -.4, .13, .13, .13), kind === 7 ? l : f);
    if (kind === 6 || kind === 2) add(ball(.05, .72, -.46, .07, .26, .07, -.35), l);
    return cache[key] = merge(a);
  }
  const shirtGeo = () => cache.shirt ||= merge([[ball(0, .68, 0, .43, .46, .38), '#fff'], [new V.TorusGeometry(.6, .055, 8, 28).rotateX(Math.PI / 2 - .12).scale(1.02, 1, .93).translate(0, 1.64, 0).scale(.93, 1, .93), '#fff']]);
  const foot = () => cache.foot ||= ball(0, -.2, .07, .15, .1, .21, 0, 12);
  const arm = () => cache.arm ||= ball(0, -.17, 0, .1, .24, .1, 0, 12);
  const furMat = new V.MeshStandardMaterial({ vertexColors: true, roughness: .72 });
  const mats = {}, mat = c => mats[c] ||= new V.MeshStandardMaterial({ color: c, roughness: .7 });
  function make(kind, color) {
    const g = new V.Group(), body = new V.Group(), m = (geo, mt) => { const x = new V.Mesh(geo, mt); x.castShadow = true; return x; };
    const h = m(head(kind, 'ok'), furMat), s = m(shirtGeo(), mat(COLORS[color % 10]));
    const fl = m(foot(), mat(LIMB[kind])), fr = m(foot(), mat(LIMB[kind])), al = m(arm(), mat(FUR[kind])), ar = m(arm(), mat(FUR[kind]));
    if (kind === 7) al.material = ar.material = mat(LIMB[7]);
    fl.position.set(-.2, .3, 0); fr.position.set(.2, .3, 0); al.position.set(-.4, .88, .04); ar.position.set(.4, .88, .04);
    body.add(h, s, al, ar); g.add(body, fl, fr);
    let mood = 'ok';
    return { g, body, setColor: c => { s.material = mat(c); }, base: COLORS[color % 10],
      // walk: 걷는 위상, arms: 0 내림 / 1 앞으로(당기기) / 2 만세
      pose(o) {
        const md = o.sad ? 'sad' : o.happy ? 'happy' : 'ok'; if (md !== mood) { mood = md; h.geometry = head(kind, md); }
        const w = o.walk ? Math.sin(o.walk) : 0;
        fl.position.z = w * .22; fr.position.z = -w * .22; fl.position.y = .3 + Math.max(0, Math.cos(o.walk || 1.57)) * (o.walk ? .14 : 0); fr.position.y = .3 + Math.max(0, -Math.cos(o.walk || 1.57)) * (o.walk ? .14 : 0);
        body.position.y = o.walk ? Math.abs(Math.cos(o.walk)) * .06 : 0; body.rotation.z = w * .05;
        const a = o.arms || 0; al.rotation.set(a === 1 ? -1.5 : a === 2 ? 0 : -w * .7, 0, a === 2 ? -2.6 : a === 1 ? .35 : -.45); ar.rotation.set(a === 1 ? -1.5 : a === 2 ? 0 : w * .7, 0, a === 2 ? 2.6 : a === 1 ? -.35 : .45);
      } };
  }
  function lights(scene) {
    scene.add(new V.HemisphereLight('#e8f6ff', '#c79a68', 1.9));
    const sun = new V.DirectionalLight('#fff0d2', 2.5); sun.position.set(-9, 18, 13); scene.add(sun, sun.target); return sun;
  }
  return { make, merge, ball, cone, lights, mat };
})();
