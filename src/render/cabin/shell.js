// Body coordinates in metres. Single panes avoid sorting two overlapping glass shells.
export function shell({ box, body, blue, black, env, chrome, mesh }) {
  const T = THREE;
  const glazing = new T.MeshPhongMaterial({
    color: 0x25405a,
    envMap: env,
    combine: T.MixOperation,
    reflectivity: 0.53,
    transparent: true,
    opacity: 0.395,
    depthWrite: false,
    side: T.DoubleSide,
    shininess: 85,
    specular: 0xb2d8fd,
  });
  glazing.forceSinglePass = true;
  function pane(points) {
    // A shallow compound curve rolls reflections across the glass while
    // the perimeter stays seated against the seals and pillars.
    const [a,b,c,d]=points.map(v=>new T.Vector3(...v));
    const wind=a.z < -1 && a.x !== b.x;
    const side=a.x===b.x;
    const pos=[],uv=[],idx=[];
    const columns=side ? 10 : 20;
    for(let j=0;j<=8;j++){
      const v=j/8;
      const left=a.clone().lerp(d,v), right=b.clone().lerp(c,v);
      for(let i=0;i<=columns;i++){
        const u=i/columns, point=left.clone().lerp(right,u);
        const crown=4*u*(1-u)*4*v*(1-v);
        if(side) point.x+=Math.sign(a.x)*.009*crown;
        else point.z+=(wind?-.047:.012)*crown;
        const k=pos.length/3;
        pos.push(point.x,point.y,point.z);
        // Store the windshield in the next UV tile to identify it after body forming.
        uv.push(wind ? u+2 : u,v);
        if(i&&j) idx.push(k-columns-2,k-columns-1,k,k-columns-2,k,k-1);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);
    g.computeVertexNormals();
    mesh(body, g, glazing);
  }
  // Recessed structure leaves room for the moving tyres. Outer panels are
  // formed around the wheel openings in coachwork.js.
  box(0, 0.82, 0, 1.39, 0.55, 5.14, blue, 0.07);
  box(0, 1.013, -2.12, 1.83, 0.19, 0.94, blue, 0.055);
  box(0, 1.027, 1.686, 1.87, 0.35, 1.858, blue, 0.055);
  // Remove the central region of the rear wall by building only its frame.
  box(0, 1.207, 0.764, 1.79, 0.108, 0.12, blue, 0.044);
  box(0, 1.677, 0.764, 1.745, 0.093, 0.118, blue, 0.033);
  box(0, 1.676, -0.23, 1.707, 0.052, 1.871, black, 0.021);
  box(0, 1.224, 0.709, 1.58, 0.068, 0.091, black, 0.025);
  box(0, 1.664, 0.697, 1.68, 0.05, 0.103, black, 0.021);
  pane([
    [-0.804, 1.24, 0.761],
    [0.804, 1.24, 0.761],
    [0.804, 1.645, 0.761],
    [-0.804, 1.645, 0.761],
  ]);
  pane([
    [-0.88, 1.194, -1.787],
    [0.88, 1.194, -1.787],
    [0.824, 1.7, -1.143],
    [-0.824, 1.7, -1.143],
  ]);
  box(0, 1.227, -1.747, 1.71, 0.038, 0.083, black, 0.015);
  for (const side of [-1, 1]) {
    const x = side * 0.874;
    box(0.89 * side, 1.023, -0.47, 0.10, 0.355, 2.59, blue, 0.04);
    box(0.81 * side, 1.103, -0.385, 0.04, 0.132, 2.34, black, 0.019);
    box(0.793 * side, 1.142, -0.385, 0.018, 0.015, 2.288, chrome);
    box(0.827 * side, 1.044, -0.444, 0.069, 0.325, 2.46, black, 0.028);
    box(0.891 * side, 1.19, -0.486, 0.065, 0.042, 2.56, black, 0.017);
    box(0.925 * side, 1.175, -0.486, 0.014, 0.017, 2.54, chrome);
    box(0.87 * side, 1.67, -0.245, 0.065, 0.05, 1.902, black, 0.021);
    box(0.82 * side, 1.435, 0.713, 0.155, 0.55, 0.179, blue, 0.045);
    // Two flush door frames with a recessed joint over the structural post.
    box(.857*side,1.438,-.278,.059,.485,.109,black,.014);
    for (const z of [-.31,-.246])
      box(.888*side,1.438,z,.029,.476,.059,black,.006);
    pane([
      [x, 1.2, -1.756],
      [x, 1.2, -.305],
      [x, 1.69, -.305],
      [x, 1.69, -1.13],
    ]);
    pane([
      [x, 1.2, -.251],
      [x, 1.2, .657],
      [x, 1.69, .657],
      [x, 1.69, -.251],
    ]);
    box(0.853 * side, 1.445, -1.459, 0.096, 0.094, 0.916, blue, 0.039).rotation.x = -0.664;
    box(0.802 * side, 1.44, -1.437, 0.038, 0.087, 0.841, black, 0.018).rotation.x = -0.664;
    box(0.43 * side, 1.246, -1.715, 0.761, 0.014, 0.025, black).rotation.y = side * 0.039;
    box(0.97 * side, 1.244, -1.21, 0.172, 0.071, 0.13, black, 0.03);
    box(1.024 * side, 1.308, -1.141, 0.202, 0.096, 0.021, chrome, 0.01);
  }
  return glazing;
}
