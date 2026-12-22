// The light of the room, made in code: a few soft boxes around the rail, so that satin
// steel has something to reflect. By Day the room is calico; in the Evening it is dark
// but for one warm lamp.
import {
  BackSide,
  Color,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  type WebGLRenderer,
} from "three";

/** A card of light: how bright, where, and how large. It faces the middle of the room. */
type Card = { colour: [number, number, number]; at: [number, number, number]; size: [number, number] };
type Room = { ceiling: [number, number, number]; floor: [number, number, number]; cards: Card[] };

const DAY: Room = {
  ceiling: [0.95, 0.9, 0.8],
  floor: [0.16, 0.13, 0.11],
  cards: [
    { colour: [5, 4.9, 4.6], at: [0, 6, 4], size: [14, 1.8] },
    { colour: [2.4, 2.3, 2.1], at: [-7, 1, 5], size: [2, 7] },
    { colour: [1.6, 1.75, 2], at: [8, 2, 3], size: [3, 6] },
    { colour: [0.09, 0.075, 0.065], at: [0, -0.8, 8], size: [20, 1] },
  ],
};

const EVENING: Room = {
  ceiling: [0.06, 0.05, 0.042],
  floor: [0.018, 0.014, 0.012],
  cards: [
    { colour: [13, 9.4, 5.8], at: [-4, 5, 5], size: [3.4, 2.2] },
    { colour: [3, 2.2, 1.45], at: [0, 7, 2], size: [16, 1.2] },
    { colour: [0.42, 0.55, 0.82], at: [8, 0, 3], size: [2.4, 7] },
    { colour: [0.5, 0.33, 0.2], at: [2, -5, 6], size: [12, 1] },
  ],
};

export function roomLight(renderer: WebGLRenderer, evening: boolean) {
  const room = evening ? EVENING : DAY;
  const scene = new Scene();
  const sphere = new SphereGeometry(20, 24, 16);
  const position = sphere.getAttribute("position");
  const shade = new Float32Array(position.count * 3);
  const colour = new Color();
  for (let i = 0; i < position.count; i++) {
    const up = Math.min(Math.max(position.getY(i) / 20 + 0.45, 0), 1);
    colour.setRGB(...room.floor).lerp(new Color(...room.ceiling), up * up);
    colour.toArray(shade, i * 3);
  }
  sphere.setAttribute("color", new Float32BufferAttribute(shade, 3));
  scene.add(new Mesh(sphere, new MeshBasicMaterial({ vertexColors: true, side: BackSide })));
  const plane = new PlaneGeometry(1, 1);
  for (const card of room.cards) {
    const mesh = new Mesh(plane, new MeshBasicMaterial({ color: new Color(...card.colour) }));
    mesh.position.set(...card.at);
    mesh.scale.set(...card.size, 1);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  }

  const maker = new PMREMGenerator(renderer);
  const target = maker.fromScene(scene, 0.015);
  maker.dispose();
  for (const object of scene.children as Mesh[]) {
    object.geometry.dispose();
    (object.material as MeshBasicMaterial).dispose();
  }
  return target;
}
