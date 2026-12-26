// The container's data-level (0 to 100), -shade, -finish, and -turn (radians) say what to show; scroll moves between
// STATIONS, a drag turns the lamp.
import * as THREE from "three/webgpu";
import { atan, emissive, float, lights, materialColor, mrt, mx_noise_float, mx_worley_noise_float, normalLocal, normalMap, normalView, output, pass, positionLocal, positionViewDirection, positionWorld, saturation, select, texture, transformNormalToView, uniform, uv, vec2, vec3, vec4 } from "three/tsl";
import { bloom } from "three/addons/tsl/display/BloomNode.js";

export const files = { "bench-colour.webp": "the worn wood of the bench", "bench-normal.webp": "its grain and scratches", "plaster-colour.webp": "the wall behind" };
export const tokenNames = ["color-ground", "color-ink", "color-accent", "object-stage-metal", "object-stage-stone", "object-stage-wood", "object-stage-wall", "object-stage-glass"];

const LOOP = 8, HOME = -0.42; // seconds a loop; the unturned angle
const JOINT = [1.55, 3.38, 0], BULB = [1.55, 2.72, 0], LEAN = 0.27; // of the head
// Finishes: [colour left, roughness, grain, lacquer, relief].
const FINISHES = { brushed: [1, 0.42, 0.7, 0.4, 1], polished: [1, 0.12, 0.01, 1, 0.1], blackened: [0.035, 0.52, 0.3, 0.16, 0.7] };
// Each part's rise, drawn apart.
const PULLED = { weight: 0.62, collar: 1.05, stem: 1.5, socket: 0.7, bulb: -0.95 };
const SHADES = {
	dome: [[1.12, 2.47], [1.105, 2.64], [0.99, 2.85], [0.8, 3.04], [0.52, 3.2], [0.26, 3.27], [0.2, 3.36], [0.13, 3.38]],
	globe: [[0.2, 1.88], [0.52, 2.15], [0.62, 2.5], [0.52, 2.85], [0.2, 3.12]],
	cone: [[0.7, 2.25], [0.24, 3.2], [0.13, 3.38]],
};
// Camera places, one a screen of a story; `frame` and `seen` are [wide, tall].
const WHOLE = { at: [0.7, 1.85, 0], round: 0, rise: 0.09, frame: [[8, 5], [4.3, 8.6]], seen: [[0.66, 0.54], [0.45, 0.31]] };
const STATIONS = [
	WHOLE,
	// [wiring]
	// [code]
	{ at: [-0.38, 0.22, 0.84], round: -0.12, rise: 0.22, frame: [[2.4, 1.5], [1.25, 2.4]], seen: [[0.66, 0.56], [0.5, 0.36]] },
	{ at: [1.37, 2.7, 0.61], round: 0.08, rise: -0.4, frame: [[4, 2.9], [2.5, 4.6]], seen: [[0.64, 0.46], [0.5, 0.34]] },
	{ at: [0.78, 2.55, 0.35], round: -0.39, rise: 0.07, frame: [[6.8, 6.6], [4.3, 9.4]], seen: [[0.6, 0.52], [0.5, 0.43]] },
	WHOLE,
	// [/wiring]
];

const GLOW = 1; // layer of what glows or can hide it
const { clamp, lerp: mix, smoothstep } = THREE.MathUtils, fade = (from, to, x) => smoothstep(x, from, to);
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const nextFrame = () => new Promise((next) => requestAnimationFrame(next));
// One canvas for all: a new one takes seconds.
let paint;
function colour(value) {
	paint ??= Object.assign(document.createElement("canvas").getContext("2d", { willReadFrequently: true }), { globalCompositeOperation: "copy" });
	paint.fillStyle = "black"; paint.fillStyle = value; paint.fillRect(0, 0, 1, 1);
	const [r, g, b] = paint.getImageData(0, 0, 1, 1).data;
	return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
}
const tiled = (made, data) => Object.assign(made, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8, colorSpace: data ? THREE.NoColorSpace : THREE.SRGBColorSpace, needsUpdate: true });
// `data`: gloss or relief, not colour.
function painted(width, height, draw, data) {
	const canvas = Object.assign(document.createElement("canvas"), { width, height }); draw(canvas.getContext("2d", { willReadFrequently: true }));
	return tiled(new THREE.CanvasTexture(canvas), data);
}
// Travertine: shade (halved, to fit a picture) and gloss.
function travertine() {
	const at = positionLocal, grain = mx_noise_float(at.mul(48));
	const depth = at.y.add(mx_noise_float(at.mul(2.8)).mul(0.03)).add(grain.mul(0.004));
	const layers = (fine) => mx_noise_float(vec3(depth.mul(fine), at.xz.mul(2)));
	const band = layers(28), vein = layers(95), seam = vein.abs().smoothstep(0, 0.16).oneMinus();
	const hole = (scale, size, long) => {
		const place = vec3(at.x, depth.mul(long), at.z).mul(scale), near = mx_worley_noise_float(place), soft = near.fwidth().max(0.07);
		const some = mx_noise_float(place.mul(0.45)).smoothstep(0.05, 0.4);
		return near.smoothstep(soft.add(size), float(size).sub(soft)).mul(some);
	};
	const pit = hole(30, 0.3, 1.4).mul(band.smoothstep(-0.2, 0.3)).max(hole(11, 0.27, 2.8));
	const tone = band.mul(0.4).add(vein.mul(0.2)).add(grain.mul(0.09)).sub(seam.mul(0.09)).add(1);
	const warm = vein.sub(band).smoothstep(-0.3, 0.4).mix(vec3(1), vec3(1, 0.88, 0.73));
	return vec4(tone.mul(warm).mul(pit.mix(1, vec3(0.42, 0.33, 0.26))).mul(0.5), pit.mix(0.46, 0.95));
}
// Once: in every frame it makes a phone stutter.
async function hewn(renderer, { geometry }, material, lite) {
	const { points } = geometry.parameters, laid = geometry.attributes.uv;
	// No finer than its closest view shows.
	const [wide, tall] = lite ? [3072, 768] : renderer.getPixelRatio() > 1.5 ? [4096, 1536] : [3072, 1024];
	// Rows by length along the profile; none underneath.
	let along = 0;
	const far = points.map((point, i) => (along += i > 1 ? point.distanceTo(points[i - 1]) : 0));
	for (let i = 0; i < laid.count; i++) laid.setY(i, far[i % points.length] / along);
	const picture = new THREE.RenderTarget(wide, tall, { depthBuffer: false, anisotropy: 8, generateMipmaps: true, wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter });
	const maker = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, depthTest: false, blending: THREE.NoBlending });
	maker.vertexNode = vec4(uv().mul(vec2(2, -2)).add(vec2(-1, 1)), 0, 1); maker.fragmentNode = travertine();
	const mould = new THREE.Mesh(geometry, maker), camera = new THREE.OrthographicCamera();
	mould.frustumCulled = false;
	await renderer.compileAsync(mould, camera);
	picture.scissorTest = true; renderer.autoClear = false;
	for (let x = 0; x < wide; x += 1024) {
		picture.scissor.set(x, 0, 1024, tall); renderer.setRenderTarget(picture); renderer.render(mould, camera);
		await nextFrame();
	}
	renderer.setRenderTarget(null); renderer.autoClear = true; maker.dispose();
	const kept = texture(picture.texture);
	material.colorNode = materialColor.mul(kept.rgb.mul(2)); material.roughnessNode = kept.a;
	return picture;
}
// Rounded ridges, gone where too fine to hold still.
function knurl(material) {
	const at = positionLocal, around = atan(at.z, at.x).mul(72), along = at.y.mul(72 / 0.165);
	const a = around.add(along), b = around.sub(along), one = a.sin(), two = b.sin();
	const slope = vec3(at.z.negate(), 0, at.x).normalize().mul(one.add(two)).add(vec3(0, one.sub(two), 0));
	const deep = select(at.y.abs().lessThan(0.047), a.fwidth().max(b.fwidth()).smoothstep(1.6, 4).oneMinus().mul(0.3), 0);
	material.normalNode = transformNormalToView(normalLocal.add(slope.mul(deep))).normalize();
}
// A little domed, so light falls unevenly.
function brushed(material) {
	const at = positionLocal, across = at.x.mul(700), grain = mx_noise_float(vec2(across, at.z.mul(12))).mul(across.fwidth().smoothstep(0.6, 1.6).oneMinus()).mul(0.06);
	material.normalNode = transformNormalToView(normalLocal.add(vec3(at.x.mul(5).add(grain), 0, at.z.mul(5)))).normalize();
}
function enamelled(material, glow) {
	const from = positionLocal.sub(vec3(0, BULB[1], 0)), far = from.length(), out = positionLocal.xz.length();
	const rings = out.mul(130).sin().mul(out.mul(29).sin().add(1)).mul(0.012).add(1);
	const holder = from.y.div(far).smoothstep(0.72, 0.9).mul(0.75).oneMinus();
	const lit = glow.mul(far.div(0.73).pow(-3.5).add(0.05)).mul(holder).mul(rings);
	material.emissiveNode = lit; material.mrtNode = mrt({ emissive: lit.mul(0.35) });
}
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

// `textures` in the order of `files`; `lite` for a phone.
export function stage(textures, { lite = false } = {}) {
	const [wood, grain, plaster] = textures, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.2, 60);
	const glow = uniform(new THREE.Color()), facing = positionViewDirection.dot(normalView).saturate();
	const standard = (parameters) => new THREE.MeshStandardNodeMaterial(parameters);
	// See-through: premultiplied over the weighed picture; alpha 0 adds.
	const over = { mrtNode: mrt({ output }), blending: THREE.CustomBlending, blendSrc: THREE.DstAlphaFactor };
	const coated = (parameters, more) => (lite ? standard(parameters) : new THREE.MeshPhysicalNodeMaterial({ ...parameters, ...more }));
	const streaks = painted(4, 512, (g) => {
		g.fillStyle = "white"; g.fillRect(0, 0, 4, 512); g.fillStyle = "black";
		for (let y = 0; y < 512; y++) { g.globalAlpha = 0.45 * THREE.MathUtils.seededRandom(y); g.fillRect(0, y, 4, 1); }
	}, true);
	wood.repeat.set(6, 3.4); grain.repeat.set(6, 3.4); plaster.repeat.set(5, 2.25);
	const drawing = painted(512, 374, (g) => {
		g.fillStyle = "white"; g.fillRect(0, 0, 512, 374); Object.assign(g, { strokeStyle: "black", globalAlpha: 0.4 });
		g.stroke(new Path2D("M80 293h140v-27H80z M150 266V127l17-33 53-15 43 11 7 23 M200 167h140a70 53 0 0 0-140 0 M60 333h407 M270 40v280"));
	});
	const materials = {
		metal: coated({ metalness: 1, bumpMap: streaks, roughnessMap: lite ? null : streaks }, { anisotropy: 0.7, clearcoat: 0.4, clearcoatRoughness: 0.12 }),
		trim: coated({ metalness: 1, roughness: lite ? 0.26 : 0.32 }, { clearcoat: 0.5, clearcoatRoughness: 0.15 }),
		knob: standard({ metalness: 1, roughness: 0.3 }), steel: standard({ metalness: 1, roughness: 0.45 }),
		face: coated({ metalness: 1 }, { anisotropy: 0.6 }),
		bench: standard({ roughness: 0.78 }), block: standard({ roughness: 0.6 }), wall: standard({ roughness: 0.95 }), stone: standard({}),
		enamel: standard({ roughness: 0.22, side: THREE.DoubleSide }), mark: standard({ roughness: 0.22 }),
		cord: standard({ roughness: 0.75 }), paper: standard({ map: drawing, roughness: 0.86 }),
		opal: standard({ roughness: 0.18 }),
		glass: standard({ roughness: 0.03, transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, ...over }),
		wire: standard({ roughness: 1 }),
	};
	brushed(materials.face);
	// Soft for free: each bias step reads a half-size copy.
	const far = positionWorld.z.negate().smoothstep(0.3, 3), soft = (map, by) => texture(map).bias(by);
	materials.bench.colorNode = saturation(soft(wood, far.mul(3)).rgb.mul(materialColor), 0.66);
	materials.bench.normalNode = normalMap(soft(grain, far.mul(3)));
	materials.wall.colorNode = soft(plaster, 3).mul(materialColor);
	materials.block.colorNode = saturation(texture(wood, uv().mul(0.3)).rgb.mul(materialColor), 0.66);
	materials.opal.emissiveNode = glow.mul(facing.pow(3).mul(1.1).add(0.28)).mul(vec3(1, 0.93, 0.85));
	materials.wire.emissiveNode = glow.mul(38); enamelled(materials.enamel, glow);
	materials.glass.emissiveNode = glow.mul(facing.pow(6).mul(2.5));
	// Too bright to multisample: the glass thins at its edge.
	materials.glass.opacityNode = facing.smoothstep(0, 0.3).mul(0.14);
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
	const up = (x, y, z) => [x - JOINT[0], y - JOINT[1], z - JOINT[2]];
	const on = (part, object, position) => put(object, position, undefined, parts[part]);
	const stone = on("foot", lathe([[0, 0], [0.83, 0], [0.86, 0.03], [0.86, 0.3], [0.845, 0.33], [0.8, 0.345], [0, 0.345]], materials.stone));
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
	inside(tube(cage, 0.009, materials.wire, true), parts.bulb);
	const shades = Object.fromEntries(Object.keys(SHADES).map((name) => [name, group(head, up(1.55, 0, 0))]));
	const rim = (radius, thick, height, shade) => (inside(ring(radius, thick, trim), shade, [0, height, 0]).rotation.x = Math.PI / 2);
	const spun = (profile, inset, shade) => [inside(lathe(profile, finish, 128), shade), inside(lathe(profile.map(([r, y]) => [r * inset, y - 0.012]).reverse(), enamel, 128), shade)];
	spun(curved(SHADES.dome), 0.975, shades.dome); rim(1.112, 0.03, 2.47, shades.dome); inside(lathe([[0.13, 3.38], [0.13, 3.42], [0.075, 3.43], [0.06, 3.47], [0, 3.48]], trim, 64), shades.dome);
	inside(mesh(new THREE.SphereGeometry(0.62, 96, 64), materials.opal), shades.globe, [0, 2.5, 0]);
	inside(lathe([[0.3, 3.05], [0.28, 3.14], [0.18, 3.18], [0.13, 3.38]], trim, 64), shades.globe);
	spun(SHADES.cone, 0.96, shades.cone); rim(0.695, 0.02, 2.25, shades.cone);

	sheet(40, 22, materials.bench, [0, 0, 6.6]); put(mesh(new THREE.PlaneGeometry(40, 18), materials.wall), [0, 8, -4.4]);
	// Contact shadows: [x, z, half width, half depth, dark].
	materials.bench.outputNode = vec4(output.rgb.mul([[0, 0, 1.3, 1.3, 0.8], [-3, -0.75, 0.95, 0.65, 0.8], [-3.8, -0.05, 0.55, 0.55, 0.8], [2.1, 1.48, 0.32, 0.32, 0.7], [2.5, 1.15, 0.32, 0.32, 0.7], [-1.7, 1.95, 0.95, 0.14, 0.5]].reduce((all, [x, z, w, d, dark]) => all.mul(positionWorld.xz.sub(vec2(x, z)).div(vec2(w, d)).length().remapClamp(0.35, 1, 1 - dark, 1)), float(1))), 1);
	sheet(2.9, 2.1, materials.paper, [-1.75, 0.012, 1.15], 0.32);
	const pencil = group(scene, [-1.7, 0.07, 1.95]); pencil.rotation.y = 0.5;
	for (const [piece, along] of [[rod(0.055, 0.055, 1.7, block, 6), 0], [rod(0.006, 0.055, 0.2, block, 6), -0.95], [rod(0.058, 0.058, 0.13, trim), 0.9]]) put(piece, [along, 0, 0], lying, pencil);
	put(slab(1.15, 0.62, 0.44, block, 0.035), [-3, 0.035, -0.75], [0, 0.42, 0]); put(slab(0.55, 0.55, 0.26, block, 0.03), [-3.8, 0.03, -0.05], [0, -0.2, 0]);
	for (const [material, at] of [[trim, [2.05, 0.05, 1.5]], [trim, [2.5, 0.05, 1.15]], [materials.steel, [2.12, 0.14, 1.48]]]) put(ring(0.16, 0.05, material), at, flat);
	put(tube([[0, 0.09, -0.83], [-0.15, 0.04, -1.5], [-1.1, 0.04, -2.1], [-2.3, 0.04, -1.75], [-3.3, 0.04, -2.5], [-6, 0.04, -2.2]], 0.038, materials.cord));
	const spot = Object.assign(new THREE.SpotLight(), { penumbra: 0.4, decay: 1.4, castShadow: true });
	spot.shadow.mapSize.setScalar(lite ? 512 : 1024); Object.assign(spot.shadow, { radius: lite ? 5 : 9, blurSamples: lite ? 8 : 16, bias: -0.0002, normalBias: 0.02, autoUpdate: false });
	// A long depth range streaks the soft shadows' edges.
	Object.assign(spot.shadow.camera, { near: 1, far: 9 });
	const inner = new THREE.PointLight(), ambient = new THREE.AmbientLight();
	scene.add(spot, spot.target, inner, ambient);
	// Opal is lit from inside only: the cone's edge would cut across it.
	if (!lite) materials.opal.lightsNode = lights([inner, ambient]);
	const environment = new THREE.DataTexture(new Uint16Array(256 * 128 * 4), 256, 128, THREE.RGBAFormat, THREE.HalfFloatType);
	Object.assign(environment, { mapping: THREE.EquirectangularReflectionMapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
	scene.environment = environment;
	if (lite) {
		const halo = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, ...over });
		halo.colorNode = vec4(glow.mul(uv().distance(0.5).mul(2).oneMinus().saturate().pow(2.2).mul(0.5)), 0);
		put(new THREE.Sprite(halo), up(...BULB), undefined, head).scale.setScalar(1.3);
	}
	lamp.traverse((node) => node.layers.enable(GLOW));
	return { scene, camera, materials, glow, lamp, head, parts, shades, stone, dial, spot, inner, ambient, environment };
}

export function light(set) {
	return (tokens) => {
		const token = (name) => {
			if (!tokens[name]) console.warn(`No --${name} on :root: the scene paints grey.`);
			return colour(tokens[name] || "grey");
		};
		const ink = token("color-ink"), wood = token("object-stage-wood"), stone = token("object-stage-stone"), glass = token("object-stage-glass");
		const lamp = token("color-accent"); lamp.multiplyScalar(1 / Math.max(lamp.r, lamp.g, lamp.b, 0.05)).lerp(colour("white"), 0.5);
		Object.assign(set, { lampColour: lamp, metalColour: token("object-stage-metal") }); set.ambient.color.copy(token("color-ground"));
		const paint = {
			trim: [set.metalColour], knob: [set.metalColour], steel: [ink, 0.4], bench: [wood, 2.6], block: [wood, 1.6], wall: [token("object-stage-wall"), 1.5], stone: [stone, 0.72], enamel: [ink, 0.14], mark: [ink, 0.9],
			cord: [stone, 0.07], paper: [ink, 0.34], opal: [glass, 0.7], glass: [glass], wire: [glass, 0],
		};
		for (const [name, [value, much = 1]] of Object.entries(paint)) set.materials[name].color.copy(value).multiplyScalar(much);
		surroundings(set.environment, lamp, wood.clone().multiply(lamp).multiplyScalar(0.55));
	};
}

// The picture, and on a large screen the glow apart. A bright sample weighs less (in alpha, divided out), else
// before tone mapping it takes its pixel: edges step.
function passes(renderer, set, lite) {
	const { scene, camera } = set, weight = output.r.max(output.g).max(output.b).mul(2).sub(1).max(1).reciprocal();
	const picture = pass(scene, camera, { samples: 4 }).setMRT(mrt({ output: vec4(output.rgb.mul(weight), weight) }));
	const drawn = picture.getTextureNode(), sampled = [picture];
	let colour = drawn.rgb.div(drawn.a), halo;
	if (!lite) {
		const emitting = pass(scene, camera, { samples: 4 }).setResolutionScale(0.25).setMRT(mrt({ output, emissive }));
		emitting.setLayers(Object.assign(new THREE.Layers(), { mask: 1 << GLOW }));
		halo = bloom(emitting.getTextureNode("emissive"), 0.45, 0.5, 0);
		// At a quarter each blur is a size up: weights move down one.
		halo.setResolutionScale(0.25); halo.bloomTintColors.forEach((tint, i) => tint.setScalar([2, 1, 1, 1, 0][i]));
		colour = colour.add(halo.rgb); sampled.unshift(emitting);
	}
	const pipeline = new THREE.RenderPipeline(renderer, vec4(colour, 1));
	return {
		pipeline,
		async compile() { for (const each of sampled) { camera.layers.set(each === picture ? 0 : GLOW); await each.compileAsync(renderer); } },
		sample(samples) {
			for (const { options, renderTarget } of sampled)
				if (renderTarget.samples !== samples) { options.samples = renderTarget.samples = samples; renderTarget.dispose(); }
		},
		dispose: () => [pipeline, ...sampled, halo].forEach((each) => each?.dispose()),
	};
}

// `steps`: taken in order when frames are slow, and undone.
export async function mount(container, tokens, options = {}) {
	const folder = (options.files ?? "files").replace(/\/?$/, "/");
	const lite = window.matchMedia("(max-width: 767px)").matches, renderer = new THREE.WebGPURenderer({ alpha: false, powerPreference: "high-performance" }); // bare ground weighs too
	await renderer.init();
	Object.assign(renderer, { toneMapping: THREE.NeutralToneMapping, dithering: true, frameAutoUpdate: false });
	Object.assign(renderer.shadowMap, { enabled: true, type: THREE.VSMShadowMap });
	const textures = await Promise.all(
		Object.keys(files).map(async (name) => {
			const even = name.includes("normal") ? [128, 128, 255, 255] : name.includes("bench") ? [112, 74, 48, 255] : [128, 128, 128, 255];
			const loaded = await new THREE.TextureLoader().loadAsync(`${folder}${name}`).catch(() => new THREE.DataTexture(new Uint8Array(even), 1, 1));
			if (lite && loaded.image.width > 512) loaded.image = painted(512, 512, (g) => g.drawImage(loaded.image, 0, 0, 512, 512)).image;
			return tiled(loaded, !name.includes("colour"));
		}),
	);
	const set = stage(textures, { lite }), relight = light(set); relight(tokens);
	const { scene, camera, materials, lamp, head, parts, shades, spot, inner } = set, film = passes(renderer, set, lite);

	const quality = { scale: 1, detail: 1, samples: 4 };
	let width = 1, height = 1, time = 0, frame = 0, began, shadowed, sought;
	const story = container.closest("[data-story]") ?? container;
	const screens = [...story.querySelectorAll(":scope > section")];
	const scrolled = () => screens.slice(1).reduce((sum, screen) => sum + clamp(1 - screen.getBoundingClientRect().top / window.innerHeight, 0, 1), 0);
	const wait = (at) => screens.forEach((screen, i) => screen.toggleAttribute("data-away", Math.abs(at - i) > 0.4));
	const wanted = ({ level = 70, shade, finish, turn = 0 } = container.dataset) =>
		({ level: Number(level) / 100, shade: shade in SHADES ? shade : "dome", finish: FINISHES[finish] ?? FINISHES.brushed, turn: Number(turn) });
	const first = wanted();
	const now = { ...first, at: scrolled(), dome: 0, globe: 0, cone: 0, x: 0, y: 0, [first.shade]: 1 };
	const aim = { x: 0, y: 0, drag: 0 }, led = {};
	const draw = (seconds, shown = true) => {
		const step = clamp(seconds - time, 0, 0.1), still = calm(), goal = wanted(); time = seconds;
		const ease = (from, to, tau) => (still || Math.abs(to - from) < 2e-4 ? to : from + (to - from) * (1 - Math.exp(-step / tau)));
		// Two easings in a row: from rest to rest.
		const glide = (key, from, to) => ease(from, (led[key] = ease(led[key] ?? from, to, 0.15)), 0.15);
		now.level = ease(now.level, goal.level, 0.1); now.at = ease(now.at, scrolled(), 0.24);
		now.turn = glide("turn", now.turn, goal.turn); now.finish = now.finish.map((value, i) => glide(i, value, goal.finish[i]));
		for (const name of Object.keys(SHADES)) now[name] = glide(name, now[name], Number(name === goal.shade));
		now.x = ease(now.x, still ? 0 : aim.x, 0.18); now.y = ease(now.y, still ? 0 : aim.y, 0.18);
		const round = still ? 0 : (seconds / LOOP) * Math.PI * 2, at = clamp(now.at, 0, STATIONS.length - 1);
		// The lamp comes on once, from the first start(): filament, shade, what stands by, then the room. seek() shows it lit.
		const on = (from, to) => (sought || still ? 1 : fade(from, to, time / 1.4));
		renderer.domElement.style.opacity = on(0, 0.2);

		lamp.rotation.y = HOME + (now.turn + aim.drag) * (1 - fade(0, 0.75, at) * (1 - fade(3.25, 4, at)));
		const apart = fade(2.3, 2.95, at) * (1 - fade(3.2, 3.85, at));
		for (const [part, by] of Object.entries(PULLED)) parts[part].position.y = apart * by;
		parts.dial.position.z = apart * 0.85;
		head.position.y = JOINT[1] + apart * 0.3; set.dial.rotation.z = -now.level * 4.4;
		for (const [name, shape] of Object.entries(shades)) {
			const grown = fade(0.3, 0.95, now[name]); shape.visible = grown > 0; shape.scale.setScalar(grown); shape.position.y = -JOINT[1] * grown;
		}
		lamp.updateMatrixWorld(true);

		const level = now.level ** 1.7, { r, g, b } = set.lampColour;
		const warm = spot.color.setRGB(r, g * mix(0.5, 1, fade(0, 0.75, now.level)), b * mix(0.22, 1, fade(0, 0.8, now.level)));
		set.glow.value.setRGB(warm.r, warm.g * mix(0.7, 0.92, now.level), warm.b * 0.7).multiplyScalar((0.012 + level * on(0, 0.4)) * (1 + 0.04 * Math.sin(round * 17) * Math.sin(round * 5)));
		inner.color.copy(warm); spot.intensity = level * (now.dome * 95 + now.cone * 130 + now.globe * 45) * on(0.35, 0.8); spot.angle = 1.22 - now.cone * 0.35;
		const room = level * on(0.5, 1);
		// Until the room is lit, its wall and bench give off the page's own ground, tone mapping's toe made good.
		const ground = set.ambient.color, low = Math.min(ground.r, ground.g, ground.b), toe = Math.min(0.04, Math.sqrt(low) * 0.4 - low);
		for (const { emissive } of [set.materials.wall, set.materials.bench]) emissive.copy(ground).addScalar(toe).multiplyScalar(1 - on(0.5, 1));
		inner.intensity = level * (now.dome * 2.6 + now.cone * 2 + now.globe * 7) * on(0.2, 0.6); set.ambient.intensity = 0.5 + room * 2;
		scene.environmentIntensity = 0.015 + room * 0.75;
		head.localToWorld(spot.position.set(0, BULB[1] - JOINT[1], 0)); head.localToWorld(spot.target.position.set(0, -6, 0));
		inner.position.copy(spot.position);
		const posed = `${lamp.rotation.y.toFixed(3)} ${apart.toFixed(3)} ${goal.shade} ${now[goal.shade].toFixed(1)}`;
		if (posed !== shadowed) { spot.shadow.needsUpdate = true; shadowed = posed; }

		const [much, rough, grain, lacquer, depth] = now.finish, metal = materials.metal;
		metal.color.copy(set.metalColour).multiplyScalar(much); metal.roughness = lite ? rough * (1 - lacquer * 0.25) : rough * 1.25; metal.bumpScale = 0.5 * depth;
		if (!lite) Object.assign(metal, { anisotropy: grain, clearcoat: lacquer });
		materials.face.color.copy(metal.color); materials.face.roughness = metal.roughness + 0.08;

		const from = Math.max(0, Math.min(STATIONS.length - 2, Math.floor(at))), way = fade(0.08, 0.92, at - from);
		const tall = width < height * 0.8 ? 1 : 0, half = Math.tan((camera.fov * Math.PI) / 360);
		const [a, c] = [from, Math.min(from + 1, STATIONS.length - 1)].map((i) => {
			const s = STATIONS[i];
			const far = Math.max(s.frame[tall][1] / 2 / half, s.frame[tall][0] / 2 / (half * (width / height)));
			return [...s.at, Math.log(far), s.round, s.rise, ...s.seen[tall]];
		});
		const [x, y, z, distance, side, above, seenX, seenY] = a.map((value, i) => mix(value, c[i], way));
		const to = v(x, y, z), far = Math.exp(distance);
		const swing = side + now.x * 0.06 + Math.sin(round) * 0.022, rise = above + now.y * 0.035 + Math.cos(round) * 0.008;
		camera.position.setFromSphericalCoords(far, Math.PI / 2 - rise, swing).add(to); camera.position.y = Math.max(0.45, camera.position.y);
		camera.lookAt(to);
		const aside = tall ? 0 : clamp((1.6 - camera.aspect) * 0.27, 0, 0.07) * (1 - fade(0, 1, at));
		camera.setViewOffset(width, height, (0.5 - seenX - aside) * width, (0.5 - seenY) * height, width, height);
		camera.updateMatrixWorld(); renderer.updateFrame(step);
		if (!shown) return;
		film.pipeline.render();
		wait(at);
	};

	// 1 to 2 device pixels a CSS one.
	const ratio = () => Math.max(Math.min(1, window.devicePixelRatio), Math.min(2, window.devicePixelRatio) * quality.scale);
	const size = () => {
		width = container.clientWidth || 1; height = container.clientHeight || 1; renderer.setPixelRatio(ratio()); renderer.setSize(width, height, false);
		camera.aspect = width / height; camera.updateProjectionMatrix();
	};
	const again = () => (size(), draw(time));

	const listening = new AbortController(), { signal } = listening;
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
	for (const map of textures) { renderer.initTexture(map); await nextFrame(); }
	const stone = await hewn(renderer, set.stone, materials.stone, lite);
	// Only what is seen compiles ahead: camera first.
	draw(time, false); for (const shape of Object.values(shades)) { shape.visible = true; shape.scale.setScalar(1); }
	await film.compile();
	container.prepend(renderer.domElement); const watch = new ResizeObserver(again); watch.observe(container); draw(time);

	const stop = () => (cancelAnimationFrame(frame), (frame = 0), (began = undefined));
	const loop = (milliseconds) => ((began ??= milliseconds - time * 1000), draw((milliseconds - began) / 1000), (frame = requestAnimationFrame(loop)));
	const changes = new MutationObserver(redraw);
	changes.observe(container, { attributes: true }); window.addEventListener("scroll", redraw, { passive: true, signal });
	// Blur in texels: soft at any size.
	const apply = (change) => {
		Object.assign(quality, change);
		const { mapSize } = spot.shadow, points = (lite ? 512 : 1024) * quality.detail;
		if (mapSize.x !== points) {
			mapSize.setScalar(points); Object.assign(spot.shadow, { radius: (lite ? 5 : 9) * quality.detail, blurSamples: (lite ? 8 : 16) * quality.detail });
			shadowed = "";
		}
		film.sample(quality.samples); again();
	};
	const give = (change, before) => ({ take: () => apply(change, (before = { ...quality })), undo: () => apply(before) });
	const steps = [give({ detail: 0.5 }), ratio() * 0.8 > 1 && give({ scale: 0.8 }), ratio() > 1 && give({ scale: 0 }), !lite && give({ samples: 0 })].filter((step) => !!step);

	return {
		steps,
		update: (next) => (relight(next), draw(time)),
		seek(seconds) { sought = true; stop(); time = Math.min(time, seconds); draw(seconds); },
		start() { if (calm()) draw(time); else frame ||= requestAnimationFrame(loop); },
		stop: () => (stop(), sought || wait()),
		dispose() {
			stop(); wait(); listening.abort(); watch.disconnect(); changes.disconnect();
			scene.traverse((node) => {
				for (const map of ["map", "bumpMap"]) node.material?.[map]?.dispose();
				node.geometry?.dispose(); node.material?.dispose();
			});
			[...textures, stone, set.environment, spot, film, renderer].forEach((each) => each.dispose());
			renderer.domElement.remove();
		},
	};
}
