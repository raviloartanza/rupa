// One lamp on a workbench, lit by its own bulb. The container says what to show: data-level (0 to 100), data-shade,
// data-finish, data-turn (radians). Scroll moves the camera between STATIONS; a drag turns the lamp.
import * as THREE from "three/webgpu";
import { atan, emissive, float, lights, materialColor, mix as blend, mrt, mx_noise_float, mx_worley_noise_float, normalLocal, normalView, output, pass, positionLocal, positionViewDirection, positionWorld, renderOutput, saturation, select, texture, transformNormalToView, uniform, uv, vec2, vec3, vec4 } from "three/tsl";
import { bloom } from "three/addons/tsl/display/BloomNode.js";
import { dof } from "three/addons/tsl/display/DepthOfFieldNode.js";
import { fxaa } from "three/addons/tsl/display/FXAANode.js";

export const files = {
	"bench-colour.webp": "the worn wood of the bench", "bench-normal.webp": "its grain and scratches", "plaster-colour.webp": "the wall behind",
};
/** Every custom property `mount` reads, by its name without the dashes. */
export const tokenNames = [
	"color-ground", "color-ink", "color-accent",
	"object-stage-metal", "object-stage-stone", "object-stage-wood", "object-stage-wall", "object-stage-glass",
];

const LOOP = 12, HOME = -0.42; // seconds in which all that moves by itself comes round; how the lamp stands unturned
const JOINT = [1.55, 3.38, 0], BULB = [1.55, 2.72, 0], LEAN = 0.27; // the shade's joint, the bulb, and the head's lean
// Each finish of the metal: [colour left, roughness, brushed grain, lacquer, relief].
const FINISHES = { brushed: [1, 0.42, 0.7, 0.4, 1], polished: [1, 0.12, 0.01, 1, 0.1], blackened: [0.035, 0.52, 0.3, 0.16, 0.7] };
// How far each part rises when drawn apart; the dial comes forward.
const PULLED = { weight: 0.62, collar: 1.05, stem: 1.5, socket: 0.7, bulb: -0.95 };
// Each shade's profile as [radius, height].
const SHADES = {
	dome: [[1.12, 2.47], [1.105, 2.64], [0.99, 2.85], [0.8, 3.04], [0.52, 3.2], [0.26, 3.27], [0.2, 3.36], [0.13, 3.38]],
	globe: [[0.2, 1.88], [0.52, 2.15], [0.62, 2.5], [0.52, 2.85], [0.2, 3.12]],
	cone: [[0.7, 2.25], [0.24, 3.2], [0.13, 3.38]],
};
// A camera place: what it looks at, from how far round and above, what it frames [width, height] and where on the
// screen (wide, tall), and its depth of field [sharp range, spread]. As the lamp stands.
const WHOLE = { at: [0.7, 1.85, 0], round: 0, rise: 0.09, frame: [[5.4, 5], [4.3, 8.6]], seen: [[0.66, 0.54], [0.45, 0.31]], focus: [5, 2] };
const STATIONS = [
	WHOLE,
	{ at: [-0.38, 0.22, 0.84], round: -0.12, rise: 0.22, frame: [[2.4, 1.5], [1.25, 2.4]], seen: [[0.66, 0.56], [0.5, 0.36]], focus: [1.4, 3.5] }, // the dial
	{ at: [1.37, 2.7, 0.61], round: 0.08, rise: -0.4, frame: [[4, 2.9], [2.5, 4.6]], seen: [[0.64, 0.46], [0.5, 0.34]], focus: [3, 2.5] }, // under the shade
	{ at: [0.78, 2.55, 0.35], round: -0.39, rise: 0.07, frame: [[6.8, 6.6], [4.3, 9.4]], seen: [[0.6, 0.52], [0.5, 0.43]], focus: [9, 1] }, // apart
	WHOLE,
];

const { clamp, lerp: mix, smoothstep } = THREE.MathUtils, fade = (from, to, x) => smoothstep(x, from, to);
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function colour(value) {
	const paint = document.createElement("canvas").getContext("2d"); paint.fillStyle = value; paint.fillRect(0, 0, 1, 1);
	const [r, g, b] = paint.getImageData(0, 0, 1, 1).data;
	return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
}
const tiled = (made, data) => Object.assign(made, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8, colorSpace: data ? THREE.NoColorSpace : THREE.SRGBColorSpace, needsUpdate: true });
// A texture drawn on a canvas; `data` marks gloss or relief, not colour.
function painted(width, height, draw, data) {
	const canvas = Object.assign(document.createElement("canvas"), { width, height }); draw(canvas.getContext("2d"));
	return tiled(new THREE.CanvasTexture(canvas), data);
}
// Honed travertine, solid: side and top cut the same layers.
function travertine(material) {
	const at = positionLocal, grain = mx_noise_float(at.mul(48));
	const depth = at.y.add(mx_noise_float(at.mul(2.8)).mul(0.03)).add(grain.mul(0.004));
	const layers = (fine) => mx_noise_float(vec3(depth.mul(fine), at.xz.mul(2)));
	const band = layers(28), vein = layers(95), seam = vein.abs().smoothstep(0, 0.16).oneMinus();
	// Pits along the layers: round and soft-edged, many small, and here and there a long one.
	const hole = (scale, size, long) => {
		const place = vec3(at.x, depth.mul(long), at.z).mul(scale), near = mx_worley_noise_float(place), soft = near.fwidth().max(0.07);
		const some = mx_noise_float(place.mul(0.45)).smoothstep(0.05, 0.4); // not in every cell
		return near.smoothstep(soft.add(size), float(size).sub(soft)).mul(some);
	};
	const pit = hole(30, 0.3, 1.4).mul(band.smoothstep(-0.2, 0.3)).max(hole(11, 0.27, 2.8));
	const tone = band.mul(0.4).add(vein.mul(0.2)).add(grain.mul(0.09)).sub(seam.mul(0.09)).add(1);
	const warm = vein.sub(band).smoothstep(-0.3, 0.4).mix(vec3(1), vec3(1, 0.88, 0.73));
	material.colorNode = materialColor.mul(tone).mul(warm).mul(pit.mix(1, vec3(0.42, 0.33, 0.26)));
	material.roughnessNode = pit.mix(0.46, 0.95);
}
// A diamond knurl, 72 round a 0.165 radius, gone where too fine to see.
function knurl(material) {
	const at = positionLocal, around = atan(at.z, at.x).mul(36 / Math.PI), along = at.y.mul(36 / Math.PI / 0.165);
	const one = around.add(along).fract().sub(0.5).sign(), two = around.sub(along).fract().sub(0.5).sign();
	const slope = vec3(at.z.negate(), 0, at.x).normalize().mul(one.add(two)).add(vec3(0, one.sub(two), 0));
	const deep = select(at.y.abs().lessThan(0.047), along.fwidth().smoothstep(0.25, 0.7).oneMinus().mul(0.25), 0);
	material.normalNode = transformNormalToView(normalLocal.add(slope.mul(deep))).normalize();
}
// A face brushed straight and fine, and a little domed, so that it takes the light unevenly as turned metal does.
function brushed(material) {
	const at = positionLocal, across = at.x.mul(700), grain = mx_noise_float(vec2(across, at.z.mul(12))).mul(across.fwidth().smoothstep(0.6, 1.6).oneMinus()).mul(0.06);
	material.normalNode = transformNormalToView(normalLocal.add(vec3(at.x.mul(5).add(grain), 0, at.z.mul(5)))).normalize();
}
// Enamel on spun metal: falloff, rings, the holder's shadow.
function enamelled(material, glow) {
	const from = positionLocal.sub(vec3(0, BULB[1], 0)), far = from.length(), out = positionLocal.xz.length();
	const rings = out.mul(130).sin().mul(out.mul(29).sin().add(1)).mul(0.012).add(1);
	const holder = from.y.div(far).smoothstep(0.72, 0.9).mul(0.75).oneMinus();
	const lit = glow.mul(far.div(0.73).pow(-3.5).add(0.05)).mul(holder).mul(rings);
	material.emissiveNode = lit; material.mrtNode = mrt({ emissive: lit.mul(0.35) }); // more bloom would level it
}
// What metal and glass mirror: a small map of the room.
function surroundings(map, light, bench) {
	const { data, width, height } = map.image;
	for (let i = 0; i < width * height; i++) {
		const up = ((Math.floor(i / width) + 0.5) / height - 0.5) * Math.PI, angle = (((i % width) + 0.5) / width - 0.5) * Math.PI * 2;
		const y = Math.sin(up), z = Math.cos(up) * Math.sin(angle), round = Math.atan2(Math.cos(angle), Math.sin(angle));
		const board = (at, thin, thick) => 1 - fade(thin, thick, Math.abs(round - at));
		const lit = 1.3 * (1 - fade(-0.3, 0.05, y)) + 0.8 * (1 - fade(0.05, 0.4, Math.abs(y))) * (1 - fade(-0.9, 0.2, z));
		const pale = 1.7 * (1 - fade(0.3, 0.9, Math.abs(y - 0.25))) * Math.max(board(-1.15, 0.04, 0.12), 0.5 * board(1.6, 0.12, 0.24)) + fade(0.35, 0.95, y) * 0.08;
		["r", "g", "b"].forEach((c, n) => (data[i * 4 + n] = THREE.DataUtils.toHalfFloat(bench[c] * lit + light[c] * pale)));
	}
	map.needsUpdate = map.needsPMREMUpdate = true;
}

// What stands in the scene; `textures` in the order of `files`, `lite` for a phone.
export function stage(textures, { lite = false } = {}) {
	const [wood, grain, plaster] = textures, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.2, 60);
	// What glows takes this: the light's colour times its level.
	const glow = uniform(new THREE.Color()), facing = positionViewDirection.dot(normalView).saturate();
	const standard = (parameters) => new THREE.MeshStandardNodeMaterial(parameters);
	const coated = (parameters, more) => (lite ? standard(parameters) : new THREE.MeshPhysicalNodeMaterial({ ...parameters, ...more }));
	const streaks = painted(4, 512, (g) => {
		g.fillStyle = "white"; g.fillRect(0, 0, 4, 512); g.fillStyle = "black";
		for (let y = 0; y < 512; y++) { g.globalAlpha = 0.45 * THREE.MathUtils.seededRandom(y); g.fillRect(0, y, 4, 1); }
	}, true);
	wood.repeat.set(6, 3.4); grain.repeat.set(6, 3.4); plaster.repeat.set(5, 2.25);
	const drawing = painted(512, 374, (g) => { // A working drawing in pencil.
		g.fillStyle = "white"; g.fillRect(0, 0, 512, 374); Object.assign(g, { strokeStyle: "black", globalAlpha: 0.4 });
		g.stroke(new Path2D("M80 293h140v-27H80z M150 266V127l17-33 53-15 43 11 7 23 M200 167h140a70 53 0 0 0-140 0 M60 333h407 M270 40v280"));
	});
	const materials = {
		metal: coated({ metalness: 1, bumpMap: streaks, roughnessMap: lite ? null : streaks }, { anisotropy: 0.7, clearcoat: 0.4, clearcoatRoughness: 0.12 }),
		trim: coated({ metalness: 1, roughness: lite ? 0.26 : 0.32 }, { clearcoat: 0.5, clearcoatRoughness: 0.15 }),
		knob: standard({ metalness: 1, roughness: 0.3 }), steel: standard({ metalness: 1, roughness: 0.45 }),
		face: coated({ metalness: 1 }, { anisotropy: 0.6 }),
		bench: standard({ map: wood, normalMap: grain, roughness: 0.78 }),
		block: standard({ roughness: 0.6 }),
		wall: standard({ map: plaster, bumpMap: lite ? null : plaster, bumpScale: 2, roughness: 0.95 }),
		stone: standard({}),
		enamel: standard({ roughness: 0.22, side: THREE.DoubleSide }), mark: standard({ roughness: 0.22 }),
		cord: standard({ roughness: 0.75 }), paper: standard({ map: drawing, roughness: 0.86 }),
		opal: standard({ roughness: 0.18 }),
		glass: standard({ roughness: 0.03, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide }),
		wire: standard({ roughness: 1 }), shadow: new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, color: "black" }),
	};
	travertine(materials.stone); brushed(materials.face);
	materials.bench.colorNode = saturation(materialColor, 0.66);
	materials.block.colorNode = saturation(texture(wood, uv().mul(0.3)).rgb.mul(materialColor), 0.66); // end grain
	// Opal glass lets the light through itself: most where it is seen straight on, and warm.
	materials.opal.emissiveNode = glow.mul(facing.pow(3).mul(1.1).add(0.28)).mul(vec3(1, 0.93, 0.85));
	materials.wire.emissiveNode = glow.mul(38); enamelled(materials.enamel, glow);
	materials.glass.emissiveNode = glow.mul(facing.pow(6).mul(2.5));
	const { metal: finish, face, trim, enamel, block } = materials;

	const put = (object, position = [0, 0, 0], rotation = [0, 0, 0], parent = scene) => {
		object.position.set(...position); object.rotation.set(...rotation); parent.add(object);
		return object.isMesh ? Object.assign(object, { castShadow: true, receiveShadow: true }) : object;
	};
	const group = (parent, position) => put(new THREE.Group(), position, undefined, parent), points = (list) => list.map(([x, y]) => new THREE.Vector2(x, y));
	const mesh = (geometry, material) => new THREE.Mesh(geometry, material);
	const curved = (profile) => new THREE.SplineCurve(points(profile)).getPoints(40).map(({ x, y }) => [x, y]);
	const lathe = (profile, material, segments = 96) => mesh(new THREE.LatheGeometry(points(profile), segments), material);
	const tube = (path, radius, material, closed = false) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path.map((p) => v(...p)), closed), 160, radius, 14, closed), material);
	const slab = (w, d, depth, material, bevel = 0.02) =>
		mesh(new THREE.ExtrudeGeometry(new THREE.Shape(points([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]])), { depth, bevelThickness: bevel, bevelSize: bevel }).rotateX(-Math.PI / 2), material);
	const rod = (top, bottom, length, material, sides = 24) => mesh(new THREE.CylinderGeometry(top, bottom, length, sides), material);
	const ring = (radius, thick, material) => mesh(new THREE.TorusGeometry(radius, thick, 12, 96), material);
	const sheet = (w, d, material, at, turn = 0) => put(mesh(new THREE.PlaneGeometry(w, d), material), at, [-Math.PI / 2, 0, turn]);
	const flat = [Math.PI / 2, 0, 0], lying = [0, 0, Math.PI / 2];
	// What surrounds the light casts no shadow.
	const inside = (object, parent, position) => Object.assign(put(object, position, undefined, parent), { castShadow: false, receiveShadow: false });

	const lamp = group(scene), head = group(lamp, JOINT); head.quaternion.setFromAxisAngle(v(-Math.cos(HOME), 0, -Math.sin(HOME)), LEAN);
	const parts = Object.fromEntries(["foot", "weight", "collar", "dial", "stem"].map((name) => [name, group(lamp)]));
	Object.assign(parts, { socket: group(head), bulb: group(head) });
	const up = (x, y, z) => [x - JOINT[0], y - JOINT[1], z - JOINT[2]]; // a place on the lamp, as the head counts it
	const on = (part, object, position) => put(object, position, undefined, parts[part]);
	on("foot", lathe([[0, 0], [0.83, 0], [0.86, 0.03], [0.86, 0.3], [0.845, 0.33], [0.8, 0.345], [0, 0.345]], materials.stone));
	on("weight", lathe([[0, 0.04], [0.62, 0.04], [0.62, 0.2], [0, 0.2]], materials.steel));
	on("collar", lathe([[0.36, 0.345], [0.36, 0.375], [0.33, 0.39], [0.16, 0.42], [0.1, 0.5], [0.095, 0.62], [0.06, 0.63]], trim));
	const dial = group(parts.dial, [0, 0.175, 0.93]), knob = [[0, -0.065], [0.155, -0.065], [0.165, -0.055], [0.165, 0.055], [0.155, 0.065], [0, 0.065]];
	knurl(materials.knob); put(lathe(knob, materials.knob), undefined, flat, dial);
	put(rod(0.115, 0.125, 0.03, face, 64), [0, 0, 0.075], flat, dial);
	put(slab(0.02, 0.012, 0.07, materials.mark, 0.003), [0, 0.04, 0.092], undefined, dial);
	const arch = [[0, 0.55, 0], [0, 1.6, 0], [0.04, 2.75, 0], [0.3, 3.48, 0], [0.9, 3.85, 0], [1.43, 3.72, 0], JOINT];
	on("stem", tube(arch, 0.055, finish)); on("stem", lathe([[0.06, 0], [0.075, 0.02], [0.075, 0.09], [0.058, 0.12]], trim), [0, 0.6, 0]);
	inside(lathe([[0, 2.96], [0.13, 2.96], [0.16, 2.99], [0.16, 3.04], [0.145, 3.05], [0.16, 3.07], [0.16, 3.3], [0.11, 3.36], [0.06, 3.4], [0, 3.4]], trim, 64), parts.socket, up(1.55, 0, 0));
	inside(lathe(curved([[0, 2.36], [0.13, 2.39], [0.23, 2.49], [0.27, 2.64], [0.23, 2.79], [0.14, 2.89], [0.11, 2.96]]), materials.glass, 64), parts.bulb, up(1.55, 0, 0));
	const cage = Array.from({ length: 18 }, (_, i) => up(1.55 + Math.cos((i / 9) * Math.PI) * 0.08, i % 2 ? 2.84 : 2.54, Math.sin((i / 9) * Math.PI) * 0.08));
	inside(tube(cage, 0.009, materials.wire, true), parts.bulb); // the filament
	const shades = Object.fromEntries(Object.keys(SHADES).map((name) => [name, group(head, up(1.55, 0, 0))]));
	const rim = (radius, thick, height, shade) => (inside(ring(radius, thick, trim), shade, [0, height, 0]).rotation.x = Math.PI / 2);
	// A shade spun from metal: the finish outside, enamel within.
	const spun = (profile, inset, shade) => [inside(lathe(profile, finish, 128), shade), inside(lathe(profile.map(([r, y]) => [r * inset, y - 0.012]).reverse(), enamel, 128), shade)];
	spun(curved(SHADES.dome), 0.975, shades.dome); rim(1.112, 0.03, 2.47, shades.dome); inside(lathe([[0.13, 3.38], [0.13, 3.42], [0.075, 3.43], [0.06, 3.47], [0, 3.48]], trim, 64), shades.dome);
	inside(mesh(new THREE.SphereGeometry(0.62, 96, 64), materials.opal), shades.globe, [0, 2.5, 0]);
	inside(lathe([[0.3, 3.05], [0.28, 3.14], [0.18, 3.18], [0.13, 3.38]], trim, 64), shades.globe);
	spun(SHADES.cone, 0.96, shades.cone); rim(0.695, 0.02, 2.25, shades.cone);

	// The bench, the wall, and things of the work.
	sheet(40, 22, materials.bench, [0, 0, 6.6]); put(mesh(new THREE.PlaneGeometry(40, 18), materials.wall), [0, 8, -4.4]);
	// Contact shadows on the bench (x -6 to 6, z -4 to 3): [x, z, half width, half depth, how dark].
	materials.shadow.opacityNode = [[0, 0, 1.3, 1.3, 0.8], [-3, -0.75, 0.95, 0.65, 0.8], [-3.8, -0.05, 0.55, 0.55, 0.8], [2.1, 1.48, 0.32, 0.32, 0.7], [2.5, 1.15, 0.32, 0.32, 0.7], [-1.7, 1.95, 0.95, 0.14, 0.5]].reduce((sum, [x, z, w, d, dark]) => blend(sum, 1, positionWorld.xz.sub(vec2(x, z)).div(vec2(w, d)).length().remapClamp(0.35, 1, dark, 0)), float(0));
	sheet(12, 7, materials.shadow, [0, 0.004, -0.5]).castShadow = false; sheet(2.9, 2.1, materials.paper, [-1.75, 0.012, 1.15], 0.32);
	const pencil = group(scene, [-1.7, 0.07, 1.95]); pencil.rotation.y = 0.5;
	for (const [piece, along] of [[rod(0.055, 0.055, 1.7, block, 6), 0], [rod(0.006, 0.055, 0.2, block, 6), -0.95], [rod(0.058, 0.058, 0.13, trim), 0.9]]) put(piece, [along, 0, 0], lying, pencil);
	put(slab(1.15, 0.62, 0.44, block, 0.035), [-3, 0.035, -0.75], [0, 0.42, 0]); put(slab(0.55, 0.55, 0.26, block, 0.03), [-3.8, 0.03, -0.05], [0, -0.2, 0]);
	for (const [material, at] of [[trim, [2.05, 0.05, 1.5]], [trim, [2.5, 0.05, 1.15]], [materials.steel, [2.12, 0.14, 1.48]]]) put(ring(0.16, 0.05, material), at, flat); // washers
	put(tube([[0, 0.09, -0.83], [-0.15, 0.04, -1.5], [-1.1, 0.04, -2.1], [-2.3, 0.04, -1.75], [-3.3, 0.04, -2.5], [-6, 0.04, -2.2]], 0.038, materials.cord));
	// Light: a cone from the bulb (the only shadows), a small light in the shade, a faint fill, the room's reflection.
	const spot = Object.assign(new THREE.SpotLight(), { penumbra: 0.4, decay: 1.4, castShadow: true });
	spot.shadow.mapSize.setScalar(lite ? 512 : 1024); Object.assign(spot.shadow, { radius: lite ? 5 : 9, blurSamples: lite ? 8 : 16, bias: -0.0002, normalBias: 0.02, autoUpdate: false });
	// A long depth range streaks the soft shadows' edges.
	Object.assign(spot.shadow.camera, { near: 1, far: 9 });
	const inner = new THREE.PointLight(), ambient = new THREE.AmbientLight();
	scene.add(spot, spot.target, inner, ambient);
	// Opal is lit from inside only: the cone's edge would cut a line across it.
	if (!lite) materials.opal.lightsNode = lights([inner, ambient]);
	const environment = new THREE.DataTexture(new Uint16Array(256 * 128 * 4), 256, 128, THREE.RGBAFormat, THREE.HalfFloatType);
	Object.assign(environment, { mapping: THREE.EquirectangularReflectionMapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
	scene.environment = environment;
	if (lite) {
		const halo = new THREE.SpriteNodeMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
		halo.colorNode = glow.mul(uv().distance(0.5).mul(2).oneMinus().saturate().pow(2.2).mul(0.5));
		put(new THREE.Sprite(halo), up(...BULB), undefined, head).scale.setScalar(1.3);
	}
	return { scene, camera, materials, glow, lamp, head, parts, shades, dial, spot, inner, ambient, environment, arch };
}

// Colours from the tokens; returns what sets them again.
export function light(set) {
	return (tokens) => {
		const token = (name) => {
			if (!tokens[name]) console.warn(`The scene was not given --${name} and paints grey in its place: declare it on :root.`);
			return colour(tokens[name] || "grey");
		};
		const ink = token("color-ink"), wood = token("object-stage-wood"), stone = token("object-stage-stone"), glass = token("object-stage-glass");
		// The light is the accent at full strength.
		const lamp = token("color-accent"); lamp.multiplyScalar(1 / Math.max(lamp.r, lamp.g, lamp.b, 0.05)).lerp(colour("white"), 0.5);
		Object.assign(set, { lampColour: lamp, metalColour: token("object-stage-metal") }); set.ambient.color.copy(token("color-ground"));
		const paint = { // [colour, how much of it]
			trim: [set.metalColour], knob: [set.metalColour], steel: [ink, 0.4], bench: [wood, 2.6], block: [wood, 1.6], wall: [token("object-stage-wall"), 1.5], stone: [stone, 0.72], enamel: [ink, 0.14], mark: [ink, 0.9],
			cord: [stone, 0.07], paper: [ink, 0.34], opal: [glass, 0.7], glass: [glass], wire: [glass, 0],
		};
		for (const [name, [value, much = 1]] of Object.entries(paint)) set.materials[name].color.copy(value).multiplyScalar(much);
		surroundings(set.environment, lamp, wood.clone().multiply(lamp).multiplyScalar(0.55));
	};
}

function hull(points) {
	const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turns = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0;
	const half = (list) => list.reduce((out, p) => { while (out.length > 1 && !turns(...out.slice(-2), p)) out.pop(); return [...out, p]; }, []).slice(0, -1);
	return [...half(sorted), ...half(sorted.reverse())];
}

// A large screen's passes: a glow round what is lit, far things soft, and tone mapping once, at the end.
function passes(renderer, set) {
	const scenePass = pass(set.scene, set.camera); scenePass.setMRT(mrt({ output, emissive }));
	const halo = bloom(scenePass.getTextureNode("emissive"), 0.45, 0.5, 0), focus = uniform(10), range = uniform(4), spread = uniform(2);
	const pipeline = new THREE.RenderPipeline(renderer); pipeline.outputColorTransform = false;
	const compose = (deep) => {
		let seen = scenePass.getTextureNode("output");
		if (deep) seen = dof(seen, scenePass.getViewZNode(), focus, range, spread);
		const film = renderOutput(vec4(seen.rgb.add(halo.rgb), 1), THREE.NeutralToneMapping, THREE.SRGBColorSpace);
		pipeline.outputNode = renderOutput(fxaa(film), THREE.NoToneMapping, THREE.NoColorSpace, true); pipeline.needsUpdate = true;
	};
	compose(true);
	return { scenePass, pipeline, compose, focus, range, spread, dispose: () => [pipeline, scenePass, halo].forEach((each) => each.dispose()) };
}

// Starts the scene in `container`; `steps` are what to give up, in order, when frames are slow.
export async function mount(container, tokens, options = {}) {
	const folder = (options.files ?? "files").replace(/\/?$/, "/");
	const lite = window.matchMedia("(max-width: 767px)").matches, renderer = new THREE.WebGPURenderer({ antialias: lite, powerPreference: "high-performance" });
	await renderer.init();
	Object.assign(renderer, { toneMapping: THREE.NeutralToneMapping, dithering: true, frameAutoUpdate: false }); // each drawing is its own frame
	Object.assign(renderer.shadowMap, { enabled: true, type: THREE.VSMShadowMap }); // soft, and without grain
	const textures = await Promise.all(
		Object.keys(files).map(async (name) => {
			const even = name.includes("normal") ? [128, 128, 255, 255] : name.includes("bench") ? [112, 74, 48, 255] : [128, 128, 128, 255]; // An even surface for a file that does not arrive.
			const loaded = await new THREE.TextureLoader().loadAsync(`${folder}${name}`).catch(() => new THREE.DataTexture(new Uint8Array(even), 1, 1));
			if (lite && loaded.image.width > 512) loaded.image = painted(512, 512, (g) => g.drawImage(loaded.image, 0, 0, 512, 512)).image;
			return tiled(loaded, !name.includes("colour"));
		}),
	);
	const set = stage(textures, { lite }), relight = light(set); relight(tokens);
	const { scene, camera, materials, lamp, head, parts, shades, spot, inner } = set, film = lite ? null : passes(renderer, set);

	let ratio = Math.min(window.devicePixelRatio, 1.5), width = 1, height = 1, time = 0, frame = 0, began, shadowed, sought;
	const story = container.closest("[data-story]") ?? container;
	const screens = [...story.querySelectorAll(":scope > section")];
	// Later screens count as they come in: a tall one reads at its own station.
	const scrolled = () => screens.slice(1).reduce((sum, screen) => sum + clamp(1 - screen.getBoundingClientRect().top / window.innerHeight, 0, 1), 0);
	// A screen's words wait for the camera; told no station, all show.
	const wait = (at) => screens.forEach((screen, i) => screen.toggleAttribute("data-away", Math.abs(at - i) > 0.4));
	const wanted = ({ level = 70, shade, finish, turn = 0 } = container.dataset) =>
		({ level: Number(level) / 100, shade: shade in SHADES ? shade : "dome", finish: FINISHES[finish] ?? FINISHES.brushed, turn: Number(turn) });
	const first = wanted();
	const now = { ...first, at: scrolled(), dome: 0, globe: 0, cone: 0, x: 0, y: 0, [first.shade]: 1 };
	const aim = { x: 0, y: 0, drag: 0 };

	const draw = (seconds) => {
		const step = clamp(seconds - time, 0, 0.1), still = calm(), goal = wanted(); time = seconds;
		const ease = (from, to, tau) => (still || Math.abs(to - from) < 2e-4 ? to : from + (to - from) * (1 - Math.exp(-step / tau)));
		now.level = ease(now.level, goal.level, 0.19); now.at = ease(now.at, scrolled(), 0.24);
		now.turn = ease(now.turn, goal.turn + aim.drag, 0.2); now.finish = now.finish.map((value, i) => ease(value, goal.finish[i], 0.25));
		for (const name of Object.keys(SHADES)) now[name] = ease(now[name], Number(name === goal.shade), 0.16);
		now.x = ease(now.x, still ? 0 : aim.x, 0.18); now.y = ease(now.y, still ? 0 : aim.y, 0.18);
		const round = still ? 0 : (seconds / LOOP) * Math.PI * 2, at = clamp(now.at, 0, STATIONS.length - 1);

		lamp.rotation.y = HOME + now.turn * (1 - fade(0, 0.75, at) * (1 - fade(3.25, 4, at)));
		const apart = fade(2.3, 2.95, at) * (1 - fade(3.2, 3.85, at));
		for (const [part, by] of Object.entries(PULLED)) parts[part].position.y = apart * by;
		parts.dial.position.z = apart * 0.85;
		head.position.y = JOINT[1] + apart * 0.3; set.dial.rotation.z = -now.level * 4.4;
		for (const [name, shape] of Object.entries(shades)) {
			const grown = mix(0.7, 1, now[name]); shape.visible = now[name] > 0.01; shape.scale.setScalar(grown); shape.position.y = -JOINT[1] * grown;
		}
		lamp.updateMatrixWorld(true);

		// The lights stand at the filament. A bulb turned down goes warm before it goes out.
		const level = now.level ** 1.7, { r, g, b } = set.lampColour;
		const warm = spot.color.setRGB(r, g * mix(0.5, 1, fade(0, 0.75, now.level)), b * mix(0.22, 1, fade(0, 0.8, now.level)));
		set.glow.value.setRGB(warm.r, warm.g * mix(0.7, 0.92, now.level), warm.b * 0.7).multiplyScalar((0.012 + level) * (1 + 0.04 * Math.sin(round * 17) * Math.sin(round * 5)));
		inner.color.copy(warm); spot.intensity = level * (now.dome * 95 + now.cone * 130 + now.globe * 45); spot.angle = 1.22 - now.cone * 0.35;
		inner.intensity = level * (now.dome * 2.6 + now.cone * 2 + now.globe * 7); set.ambient.intensity = 0.5 + level * 2;
		scene.environmentIntensity = 0.015 + level * 0.75;
		head.localToWorld(spot.position.set(0, BULB[1] - JOINT[1], 0)); head.localToWorld(spot.target.position.set(0, -6, 0));
		inner.position.copy(spot.position);
		// Shadows are redrawn only when what casts them moves.
		const posed = `${lamp.rotation.y.toFixed(3)} ${apart.toFixed(3)} ${goal.shade} ${now.cone.toFixed(1)}`;
		if (posed !== shadowed) { spot.shadow.needsUpdate = true; shadowed = posed; }

		const [much, rough, grain, lacquer, depth] = now.finish, metal = materials.metal;
		metal.color.copy(set.metalColour).multiplyScalar(much); metal.roughness = lite ? rough * (1 - lacquer * 0.25) : rough * 1.25; metal.bumpScale = 0.5 * depth;
		if (!lite) Object.assign(metal, { anisotropy: grain, clearcoat: lacquer });
		materials.face.color.copy(metal.color); materials.face.roughness = metal.roughness + 0.08;

		const from = Math.min(STATIONS.length - 2, Math.floor(at)), way = fade(0.08, 0.92, at - from);
		const tall = width < height * 0.8 ? 1 : 0, half = Math.tan((camera.fov * Math.PI) / 360);
		const [a, c] = [from, from + 1].map((i) => {
			const s = STATIONS[i];
			const far = Math.max(s.frame[tall][1] / 2 / half, s.frame[tall][0] / 2 / (half * (width / height)));
			return [...s.at, Math.log(far), s.round, s.rise, ...s.seen[tall], ...s.focus];
		});
		const [x, y, z, distance, side, above, seenX, seenY, sharp, blur] = a.map((value, i) => mix(value, c[i], way));
		const to = v(x, y, z), far = Math.exp(distance);
		const swing = side + now.x * 0.06 + Math.sin(round) * 0.022, rise = above + now.y * 0.035 + Math.cos(round) * 0.008;
		camera.position.setFromSphericalCoords(far, Math.PI / 2 - rise, swing).add(to); camera.position.y = Math.max(0.45, camera.position.y);
		camera.lookAt(to);
		camera.setViewOffset(width, height, (0.5 - seenX) * width, (0.5 - seenY) * height, width, height);
		camera.updateMatrixWorld(); renderer.updateFrame(step);
		if (film) {
			film.focus.value = camera.position.distanceTo(to); film.range.value = sharp; film.spread.value = blur;
			film.pipeline.render();
		} else renderer.render(scene, camera);
		wait(at);
		hide(at, goal.shade);
	};

	// [data-behind] is cut where the lamp stands in front, by an evenodd path: its outlines must not overlap.
	// Each outline is the lamp's (shade, foot, stem): give those of what you put in `stage`.
	const behind = [...story.querySelectorAll("[data-behind]")];
	const hide = (at, shade) => {
		if (!behind.length) return;
		const seen = (object, x, y, z) => {
			const p = object.localToWorld(v(x, y, z)).project(camera);
			return [((p.x + 1) / 2) * width, ((1 - p.y) / 2) * height];
		};
		const turned = (object, profile) =>
			hull(profile.flatMap(([r, h]) => Array.from({ length: 24 }, (_, i) => seen(object, Math.cos((i / 12) * Math.PI) * r, h, Math.sin((i / 12) * Math.PI) * r))));
		const stem = [[0, 0.63, 0], ...set.arch.slice(1, 5)].map((p) => seen(lamp, ...p));
		const thick = (height / camera.position.distanceTo(lamp.position) / Math.tan((camera.fov * Math.PI) / 360) / 2) * 0.072;
		const shapes = [turned(shades[shade], SHADES[shade]), turned(lamp, [[0.86, 0.02], [0.86, 0.34]]),
			[...stem.map(([x, y]) => [x - thick, y]), ...stem.reverse().map(([x, y]) => [x + thick, y - thick * 0.4])]];
		const around = container.getBoundingClientRect();
		for (const element of behind) {
			const box = element.getBoundingClientRect();
			const holes = shapes.map((shape) => `M${shape.map(([x, y]) => `${(x + around.left - box.left).toFixed(1)} ${(y + around.top - box.top).toFixed(1)}`).join("L")}Z`);
			element.style.clipPath = at > 0.5 || !box.width ? "" : `path(evenodd, "M-4000 -4000H8000V8000H-4000Z${holes.join("")}")`;
		}
	};

	const size = () => {
		width = container.clientWidth || 1; height = container.clientHeight || 1; renderer.setPixelRatio(ratio); renderer.setSize(width, height, false);
		camera.aspect = width / height; camera.updateProjectionMatrix();
	};
	const again = () => (size(), draw(time));

	const listening = new AbortController(), { signal } = listening;
	// Under reduced motion no loop runs: each change draws its one frame, once the scene is on the page.
	const redraw = () => !frame && calm() && renderer.domElement.isConnected && draw(time);
	let held;
	const moved = ({ clientX, clientY }) => {
		aim.x = clamp((clientX / window.innerWidth) * 2 - 1, -1, 1); aim.y = clamp((clientY / window.innerHeight) * 2 - 1, -1, 1);
		if (held !== undefined) { aim.drag += (clientX - held) * 0.009; held = clientX; redraw(); }
	};
	window.addEventListener("pointermove", moved, { passive: true, signal });
	container.addEventListener("pointerdown", (event) => event.isPrimary && event.button === 0 && (held = event.clientX), { signal });
	for (const over of ["pointerup", "pointercancel"]) window.addEventListener(over, () => (held = undefined), { signal });
	document.documentElement.addEventListener("pointerleave", () => (aim.x = aim.y = 0), { signal });

	renderer.domElement.ariaHidden = "true"; size();
	// A task of its own, so that neither half of the start blocks for long.
	await new Promise((next) => requestAnimationFrame(next));
	await (film ? film.scenePass.compileAsync(renderer) : renderer.compileAsync(scene, camera));
	container.prepend(renderer.domElement); const watch = new ResizeObserver(again); watch.observe(container); draw(time);

	const stop = () => (cancelAnimationFrame(frame), (frame = 0), (began = undefined));
	const loop = (milliseconds) => ((began ??= milliseconds - time * 1000), draw((milliseconds - began) / 1000), (frame = requestAnimationFrame(loop)));
	const changes = new MutationObserver(redraw);
	changes.observe(container, { attributes: true }); window.addEventListener("scroll", redraw, { passive: true, signal });
	const resolution = (value) => () => ((ratio = Math.min(ratio, value)), again()), flatten = () => (film.compose(false), again());
	const smallerShadows = () => (spot.shadow.mapSize.setScalar(256), (shadowed = ""), again());

	return {
		steps: [resolution(1), resolution(0.75), film ? flatten : smallerShadows],
		update: (next) => (relight(next), draw(time)),
		seek(seconds) { sought = true; stop(); time = Math.min(time, seconds); draw(seconds); },
		start() { if (calm()) draw(time); else frame ||= requestAnimationFrame(loop); },
		stop: () => (stop(), sought || wait()), // what a seek drew stays
		dispose() {
			stop(); wait(); listening.abort(); watch.disconnect(); changes.disconnect();
			scene.traverse((node) => {
				for (const map of ["map", "bumpMap", "normalMap"]) node.material?.[map]?.dispose();
				node.geometry?.dispose(); node.material?.dispose();
			});
			[...textures, set.environment, spot, film, renderer].forEach((each) => each?.dispose());
			renderer.domElement.remove();
		},
	};
}
