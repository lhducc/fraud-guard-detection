import {
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  Shape,
  ExtrudeGeometry,
  Texture,
  WebGLRenderer,
  Vector2,
  SRGBColorSpace,
} from "three";

// Coordinates trace the bevels of the studio render in its original square.
const contour = [
  [155, 322],
  [204, 260],
  [1037, 66],
  [1086, 112],
  [1086, 126],
  [1125, 166],
  [1063, 731],
  [568, 1167],
  [542, 1148],
  [155, 744],
] as const;

export function mountShield(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return;
  const renderer = new WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  const camera = new PerspectiveCamera(32, 1, 0.1, 10);
  camera.position.z = 1 / Math.tan((16 * Math.PI) / 180);
  const scene = new Scene();
  const shape = new Shape(
    contour.map(([x, y]) => new Vector2(x / 627 - 1, 1 - y / 627)),
  );
  const geometry = new ExtrudeGeometry(shape, {
    depth: 0.048,
    bevelEnabled: false,
  });
  geometry.translate(0, 0, -0.048);
  const texture = new Texture(image);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  const surface = new ShaderMaterial({
    uniforms: { art: { value: texture }, light: { value: 0 } },
    vertexShader: `varying vec2 sampleUv;
 void main(){
   sampleUv=position.xy*.5+.5;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
    fragmentShader: `uniform sampler2D art;
 uniform float light;
 varying vec2 sampleUv;
 void main(){
   vec3 base=texture2D(art,sampleUv).rgb;
   float band=1.-smoothstep(0.,.135,abs(sampleUv.x+.32*sampleUv.y-light));
   vec3 shine=vec3(.48,.76,1.)*band*sqrt(base.b)*.42;
   gl_FragColor=vec4(base+shine,1.);
   #include <colorspace_fragment>
 }`,
  });
  const side = new MeshBasicMaterial({ color: 0x174689 });
  const shield = new Mesh(geometry, [surface, side]);
  scene.add(shield);
  const resize = new ResizeObserver(() => {
    const size = Math.min(
      1280,
      Math.round(canvas.clientWidth * window.devicePixelRatio),
    );
    if (size > 0) renderer.setSize(size, size, false);
  });
  resize.observe(canvas);
  const pointer = new Vector2();
  function move(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    pointer.set(
      (event.clientX / window.innerWidth) * 2 - 1,
      (event.clientY / window.innerHeight) * 2 - 1,
    );
  }
  function reset() {
    pointer.set(0, 0);
  }
  let frame = 0,
    elapsed = 0,
    last = 0;
  function draw(time: number) {
    frame = requestAnimationFrame(draw);
    if (time - last < 32) return;
    elapsed += Math.min(50, time - last) / 1000;
    last = time;
    shield.rotation.y +=
      (pointer.x * 0.19 +
        Math.sin(elapsed * 0.82) * 0.095 -
        shield.rotation.y) *
      0.095;
    shield.rotation.x +=
      (pointer.y * 0.14 + Math.cos(elapsed * 0.7) * 0.046 - shield.rotation.x) *
      0.095;
    shield.position.y = Math.sin(elapsed * 1.25) * 0.024;
    surface.uniforms.light!.value =
      (elapsed % 6) * 0.42 - 0.26 + pointer.x * 0.26;
    renderer.render(scene, camera);
    if (!canvas.hasAttribute("data-ready"))
      canvas.setAttribute("data-ready", "");
  }
  const observer = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry?.isIntersecting) frame = requestAnimationFrame(draw);
  });
  observer.observe(canvas);
  window.addEventListener("pointermove", move);
  document.addEventListener("pointerleave", reset);
  return () => {
    observer.disconnect();
    resize.disconnect();
    cancelAnimationFrame(frame);
    window.removeEventListener("pointermove", move);
    document.removeEventListener("pointerleave", reset);
    canvas.removeAttribute("data-ready");
    texture.dispose();
    geometry.dispose();
    surface.dispose();
    side.dispose();
    renderer.dispose();
  };
}
