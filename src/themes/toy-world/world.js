// Whirligig's world: its four places, what lies between them, and what moves there, all composed
// from the scene's kit. The page hands it to the scene (app.tsx); none of it reaches a prompt.

/** Latitude, longitude. */
const AT = { harbour: [3, -26], observatory: [37, 17], garden: [-5, 25], workshop: [36, -22] };
const SEAS = [[-24, -52, 26], [4, 172, 48], [20, 100, 13], [-64, 40, 30], [44, -112, 17]]; // latitude, longitude, radius
const HILLS = [[37, 17, 13, 0.25, 8], [-33, 14, 13, 0.55, 3], [20, -5, 10, 0.3, 2], [30, 150, 16, 0.8, 2]]; // and height, flat top
const PEAKS = [[63, 58, 1.5], [55, 78, 1], [57, -86, 1.25], [68, -40, 0.85]]; // latitude, longitude, size
const ROUTES = [["harbour", "workshop"], ["workshop", "observatory"], ["observatory", "garden"], ["garden", [-6, 74]], ["harbour", [-13, -3]], [[-13, -3], "garden"]];
const RAIL = [60, 14]; // the axis of the railway's circle
/** Free ground for the lessons of the studio, each by the name the studio gives it. */
const SPOTS = { meadow: [14, 6], orchard: [-6, -8], shore: [14, -42], ridge: [38, -2], hollow: [20, 30], point: [0, 44], ferry: [-20, 16], down: [38, -46], lookout: [42, 42], field: [18, -18] };
const WOODS = [[52, -55, 17], [66, 5, 16], [44, 62, 14], [-22, -8, 10], [-38, 48, 17], [-28, 100, 15], [16, -82, 17], [-12, -108, 15], [58, 140, 16], [-40, -60, 14], [-45, 150, 18], [24, 58, 9], [-50, -5, 16], [8, -135, 16], [70, -150, 16], [46, -10, 7], [-40, 98, 14]];

export function world(kit) {
	const { THREE, R, TINT, WINDOW, SWAY, BOB, LIT, SEA_LEVEL, LOOP, spring, towards, random, local, frameAt, stand, plot, ground, land, drum, ball, dome, box, flat, ring, pill, lathe, once } = kit;
	const { tree, pine, rock, house, tower, lamp, figure, boat, fence } = kit;
	const { LAND, MEADOW, SAND, SEA, FOAM, ROCK, SNOW, LEAF, PINE, WOOD, WALL, ROOF, SLATE, PETAL, GOLD, LAMP, NIGHT, INK, ACCENT } = TINT;
	const TAU = Math.PI * 2;
	const turning = {}; // where the sails, the great cog, and the ducks turn, once their places stand

	// --- What only this world has.
	const bush = (o) => (o(ball(0.2), LEAF, 0, 0.1, 0, { kind: SWAY }), o(ball(0.14), LEAF, 0.18, 0.08, 0.04, { kind: SWAY }), o.soft(0.32, 0.22));
	/** A bed of n flowers, w by d either way of its middle. */
	function flowers(o, tint, n, w, d) {
		for (let i = 0; i < n; i++) {
			const x = random(-w, w), z = random(-d, d), h = random(0.12, 0.2);
			o(flat(0.024, h, 0.024), PINE, x, h / 2, z, { ink: 0, kind: SWAY });
			o(ball(0.065), tint, x, h + 0.02, z, { s: [1, 0.7, 1], kind: SWAY, ink: 0.55 });
			o(ball(0.022), GOLD, x, h + 0.07, z, { kind: SWAY, ink: 0 });
		}
	}
	/** A round yard painted on the world: a cap of the ball itself. */
	const yard = (at, r, tint) => at(0, 0, 0, 1, 0)(once(`cap ${r}`, () => new THREE.SphereGeometry(R + 0.015, 28, 3, 0, TAU, 0, r / R)), tint, 0, 0, 0, { ink: 0.9 });
	/** A round house under a dome with a slit and a telescope. */
	function domed(o) {
		o(drum(0.92, 0.12, 0.86, 18), ROCK, 0, -0.03, 0);
		o(drum(0.74, 0.55, 0.72, 18), WALL, 0, 0.06, 0);
		o(ring(0.73, 0.055), SLATE, 0, 0.6, 0, { r: [Math.PI / 2, 0, 0] });
		o(dome(0.7), SNOW, 0, 0.62, 0);
		o(ring(0.67, 0.14, Math.PI * 0.58), INK, 0, 0.62, 0, { r: [0, -Math.PI / 2, 0.08], ink: 0 });
		o(drum(0.13, 0.82, 0.16, 10), SLATE, 0, 0.98, 0.18, { r: [0.86, 0, 0] });
		for (const t of [0.2, 0.78]) o(ring(0.16, 0.03), GOLD, 0, 0.98 + Math.cos(0.86) * t, 0.18 + Math.sin(0.86) * t, { r: [Math.PI / 2 + 0.86, 0, 0], ink: 0.6 });
		o(ball(0.055), GOLD, 0, 1.34, -0.05);
		o(flat(0.24, 0.34, 0.06), WOOD, 0, 0.2, 0.73, { ink: 0.7 });
		for (const a of [-1.15, -0.6, 0.6, 1.15, 2.2, -2.2]) {
			o(ring(0.085, 0.022), INK, Math.sin(a) * 0.74, 0.36, Math.cos(a) * 0.74, { r: [0, a, 0], ink: 0 });
			o(ball(0.082), SNOW, Math.sin(a) * 0.72, 0.36, Math.cos(a) * 0.72, { r: [0, a, 0], s: [1, 1, 0.4], kind: WINDOW, ink: 0 });
		}
		o.soft(1.15);
		o.lamp(0, 0.05, 1.05, 1.1, 1);
		o.lamp(0, 1.25, 0.45, 0.45);
	}
	function windmill(o) {
		o(drum(0.5, 1.35, 0.31, 14), WALL, 0, -0.04, 0);
		o(ring(0.36, 0.045), WOOD, 0, 1.02, 0, { r: [Math.PI / 2, 0, 0], ink: 0.7 });
		o(drum(0.41, 0.48, 0.03, 14), SLATE, 0, 1.3, 0);
		o(flat(0.22, 0.36, 0.08), WOOD, 0, 0.16, 0.46, { ink: 0.8 });
		o(ball(0.08), SNOW, 0, 0.72, 0.38, { s: [1, 1, 0.5], kind: WINDOW });
		o.soft(0.85);
		o.lamp(0, 0.72, 0.45, 0.35);
	}
	const sails = (o) => {
		o(drum(0.09, 0.14, 0.07), GOLD, 0, 0, -0.04, { r: [Math.PI / 2, 0, 0] });
		for (let i = 0; i < 4; i++) {
			const a = i * (Math.PI / 2), c = Math.cos(a), s = Math.sin(a), along = (d, side = 0) => [c * side - s * d, s * side + c * d, 0.02];
			o(flat(0.045, 0.95, 0.04), WOOD, ...along(0.48), { r: [0, 0, a], ink: 0.6 });
			o(box(0.24, 0.66, 0.03, 0.45), SNOW, ...along(0.6, 0.13), { r: [0, 0, a], ink: 0.8 });
			for (const d of [0.4, 0.6, 0.8]) o(flat(0.24, 0.022, 0.045), WOOD, ...along(d, 0.13), { r: [0, 0, a], ink: 0 });
		}
	};
	const cog = (o) => {
		o(ring(0.22, 0.055), GOLD, 0, 0, 0);
		for (let i = 0; i < 10; i++) o(box(0.09, 0.11, 0.09, 0.3), GOLD, -Math.sin(i * (TAU / 10)) * 0.3, Math.cos(i * (TAU / 10)) * 0.3, 0, { r: [0, 0, i * (TAU / 10)], ink: 0.8 });
		for (const r of [0, TAU / 3, -TAU / 3]) o(flat(0.06, 0.44, 0.05), GOLD, 0, 0, 0, { r: [0, 0, r], ink: 0.4 });
		o(drum(0.08, 0.1, 0.08), INK, 0, 0, -0.04, { r: [Math.PI / 2, 0, 0] });
	};
	/** A glasshouse: a vault of pale panes over its ribs. */
	function glasshouse(o) {
		o(box(1.2, 0.24, 0.82, 0.14), WALL, 0, 0.08, 0);
		o(once("vault", () => new THREE.CylinderGeometry(0.4, 0.4, 1.1, 12, 1, false, -Math.PI / 2, Math.PI)), FOAM, 0, 0.2, 0, { r: [-Math.PI / 2, 0, Math.PI / 2], s: [1, 1, 1.1], kind: WINDOW });
		for (const x of [-0.55, -0.18, 0.18, 0.55]) o(ring(0.405, 0.028, Math.PI), SLATE, x, 0.2, 0, { r: [0, Math.PI / 2, 0], s: [1.1, 1.1, 1], ink: 0.6 });
		o(pill(0.035, 1.1), SLATE, 0, 0.645, 0, { r: [0, 0, Math.PI / 2], ink: 0.6 });
		o(ball(0.07), GOLD, 0, 0.72, 0);
		o.soft(0.9);
		o.lamp(0, 0.3, 0.3, 0.9);
	}
	/** A small range: three crags, each with its cap of snow. */
	function mountain(o) {
		for (const [x, z, r, h, n] of [[0, 0, 1.35, 1.95, 7], [1.05, 0.45, 0.82, 1.15, 6], [-0.75, 0.8, 0.62, 0.8, 5]]) {
			o(drum(r, h, r * 0.1, n), ROCK, x, -0.2, z, { r: [0, x * 2, 0] });
			o(drum(r * 0.46, h * 0.4, r * 0.09, n), SNOW, x, h * 0.62 - 0.2, z, { r: [0, x * 2, 0] });
		}
		o.soft(1.9, 0.25);
	}
	function sheep(o) {
		o(ball(0.2), SNOW, 0, 0.23, 0, { s: [1, 0.86, 1.2] });
		for (const [x, y, z] of [[0.11, 0.32, -0.05], [-0.1, 0.33, 0.06], [0, 0.27, -0.2]]) o(ball(0.11), SNOW, x, y, z, { ink: 0.5 });
		o(ball(0.095), INK, 0, 0.33, 0.25, { s: [0.85, 1, 1], ink: 0 });
		for (const s of [-1, 1]) for (const z of [-0.11, 0.12]) o(flat(0.05, 0.14, 0.05), INK, s * 0.09, 0.07, z, { ink: 0 });
		o.soft(0.36, 0.25);
	}
	const wave = (arms, o, shirt, hat) => arms.push(figure(o, shirt, hat));
	const shift = (frame, x, y, z, r, s) => frame.clone().multiply(local(x, y, z, r, s));
	/** What an activity's answer is made of: a clock of its own, and numbers that follow their aim on springs. */
	function answering(count, damping = 0.72) {
		const followers = Array.from({ length: count }, () => spring(0, damping));
		let last = 0, dt = 0, calm = false;
		return {
			tick(seconds, still) {
				dt = Math.min(0.1, Math.max(0, seconds - last));
				[last, calm] = [seconds, still];
				return dt;
			},
			follow(i, to, seconds = 0.6) {
				if (calm) followers[i].set(to);
				else followers[i].step(to, seconds, dt);
				return followers[i].value;
			},
		};
	}
	const settle = (mesh) => (mesh.instanceMatrix.needsUpdate = true);

	// --- The four places.
	async function harbour(at, arms, actors) {
		// The quay, and the pier out over the water.
		for (let x = -1.3; x <= 1.31; x += 0.52) at(x, 0.55)(box(0.54, 0.2, 0.46, 0.18), SAND, 0, 0.02, 0);
		for (let i = 0; i < 9; i++) {
			const o = at(0.15, 0.92 + i * 0.19, 0, 1, R + SEA_LEVEL);
			o(flat(0.62, 0.07, 0.165), WOOD, 0, 0.19, 0, { ink: 0.7 });
			if (i % 3 === 2) for (const x of [-0.31, 0.31]) o(drum(0.055, 0.36, 0.055, 6), WOOD, x, -0.04, 0, { ink: 0.7 });
		}
		tower(at(-1.45, 0.55, 0, 1.12));
		house(at(1.15, -0.15, -0.35, 1.08), SLATE, 0.95, 0.52, 0.72);
		await kit.breathe(); // the longest of the places: a turn for the browser
		for (const [x, z] of [[-0.72, 0.42], [-0.5, 0.52]]) {
			const o = at(x, z);
			o(drum(0.12, 0.3, 0.1, 9), ROOF, 0, 0.11, 0, { ink: 0.8 });
			for (const y of [0.18, 0.32]) o(ring(0.118, 0.016), INK, 0, y, 0, { r: [Math.PI / 2, 0, 0], ink: 0 });
		}
		const crane = at(-0.22, 0.45);
		crane(drum(0.06, 1.05, 0.045, 7), SLATE, 0, 0.1, 0);
		crane(box(0.09, 0.09, 0.85, 0.3), SLATE, 0, 1.13, 0.3, { r: [-0.18, 0, 0] });
		crane(flat(0.014, 0.45, 0.014), INK, 0, 0.98, 0.68, { ink: 0 });
		crane(box(0.2, 0.18, 0.2, 0.2), GOLD, 0, 0.7, 0.68, { ink: 0.8 });
		for (const x of [-1.0, -0.05, 0.62, 1.05]) at(x, 0.76)(drum(0.05, 0.13, 0.07, 6), INK, 0, 0.12, 0, { ink: 0.4 });
		wave(arms, at(0.05, 0.5, 0.1, 1.15, ground(at.dir(0.05, 0.5)) + 0.12), SLATE, ROOF);
		lamp(at(-0.95, 0.25));
		lamp(at(0.85, 0.66));
		// Moored boats and buoys.
		boat(at(0.95, 1.55, 0.5, 1.1, R + SEA_LEVEL), ROOF, SNOW);
		for (const [x, z] of [[-0.35, 2.85], [1.25, 2.55], [-1.85, 1.6]]) {
			const o = at(x, z, 0, 1, R + SEA_LEVEL);
			o(ball(0.12), ROOF, 0, 0.05, 0, { kind: BOB, phase: x * 4 });
			o(flat(0.028, 0.22, 0.028), INK, 0, 0.23, 0, { kind: BOB, phase: x * 4, ink: 0.4 });
			o(ball(0.05), LAMP, 0, 0.36, 0, { kind: WINDOW, ink: 0.6 });
			o.lamp(0, 0.36, 0, 0.3);
			o.lamp(0, 0.02, -0.3, 0.25, 2);
		}
		// The activity: four crates, loaded left or right. She lists to the heavier side, and sails
		// out a little when she sits level. State: the sides chosen, "!" once level.
		const WEIGHTS = [3, 1, 2, 2], sizes = WEIGHTS.map((w) => 0.13 + w * 0.04);
		const berth = at(-0.85, 1.95, -at.facing, 1.6, R + SEA_LEVEL); // its x is the screen's, its z comes forward
		const quay = WEIGHTS.map((_, i) => at(-0.62 + i * 0.3, 0.6, -at.facing).frame);
		const barge = actors((o) => {
			o(box(0.9, 0.18, 0.56, 0.45), ROOF, 0, 0.06, 0);
			o(box(0.82, 0.05, 0.48, 0.3), SAND, 0, 0.16, 0, { ink: 0.6 });
			o(flat(0.035, 0.6, 0.035), WOOD, 0, 0.46, -0.22);
			o(flat(0.22, 0.14, 0.02), SNOW, 0.12, 0.68, -0.22, { ink: 0.7 });
			o(ball(0.05), LAMP, -0.38, 0.24, -0.2, { kind: WINDOW, ink: 0.5 });
		});
		const crates = actors((o) => {
			o(box(1, 1, 1, 0.12), GOLD, 0, 0.5, 0);
			o(flat(1.04, 0.16, 1.04), WOOD, 0, 0.5, 0, { ink: 0 });
		}, 4);
		const answer = answering(6);
		return (state, seconds, still) => {
			answer.tick(seconds, still);
			const sides = state.replace("!", ""), level = state.endsWith("!");
			const weigh = (side) => [...sides].reduce((sum, s, i) => sum + (s === side ? WEIGHTS[i] : 0), 0);
			const lean = answer.follow(4, (weigh("L") - weigh("R")) * 0.075, 0.9);
			const out = answer.follow(5, +level, 2.6);
			const deck = shift(berth.frame, 0, Math.sin(seconds * 1.5708) * 0.012, out * 0.75, [0, 0, lean + Math.sin(seconds * 3.1416) * 0.012]);
			barge.setMatrixAt(0, deck);
			const stacked = { L: 0, R: 0 };
			sizes.forEach((size, i) => {
				const side = sides[i];
				const aboard = answer.follow(i, +Boolean(side), 0.55);
				const y = side ? stacked[side] : 0;
				if (side) stacked[side] += size;
				const there = shift(deck, side === "R" ? 0.24 : -0.24, 0.185 + y / 1.6, 0.02, undefined, size / 1.6);
				const here = shift(quay[i], 0, 0.12, 0, undefined, size);
				// From the quay to the deck in one hop.
				const from = new THREE.Vector3().setFromMatrixPosition(here), to = new THREE.Vector3().setFromMatrixPosition(there);
				const way = Math.min(1, Math.max(0, aboard));
				const mid = from.lerp(to, way).addScaledVector(from.clone().normalize(), Math.sin(way * Math.PI) * 0.5);
				crates.setMatrixAt(i, (way > 0.5 ? there : here).clone().setPosition(mid));
			});
			settle(barge);
			settle(crates);
		};
	}

	function observatory(at, arms, actors) {
		// Its hill: two moulded steps with boulders at their feet.
		const hill = at(0, -0.1);
		hill(once("mound", () => lathe([[2.35, -0.45], [2, -0.02], [1.72, 0.33], [1.42, 0.52], [1.05, 0.57], [0, 0.58]], 28)), MEADOW, 0, 0, 0);
		for (const [a, r, s] of [[-2.2, 1.85, 1.5], [1.9, 1.8, 1.9], [2.6, 1.9, 1], [-1.2, 1.9, 1.1], [0.95, 1.75, 0.8], [-0.55, 1.2, 0.7]]) hill(ball(0.22), ROCK, Math.sin(a) * r, 0.1, Math.cos(a) * r, { s: [s, s * 0.8, s], r: [0.3, a, 0.2] });
		for (let i = 0; i < 5; i++) hill(box(0.46, 0.1, 0.2, 0.3), SAND, 0.28, 0.54 - i * 0.12, 1.3 + i * 0.19, { ink: 0.7 });
		hill.soft(2.3, 0.25);
		const top = (x, z, turn = 0, size = 1) => at(x, z, turn, size, ground(at.dir(x, z)) + THREE.MathUtils.lerp(0.55, 0.12, THREE.MathUtils.clamp((Math.hypot(x, z + 0.1) - 1.2) / 0.8, 0, 1)));
		const house = top(-0.15, -0.15, 0, 1.12);
		domed(house);
		// A small telescope on its legs, and who looks through it.
		const glass = top(0.8, 0.5, -0.6, 1.15);
		for (let i = 0; i < 3; i++) glass(flat(0.036, 0.42, 0.036), INK, Math.sin(i * 2.09) * 0.07, 0.2, Math.cos(i * 2.09) * 0.07, { r: [-Math.cos(i * 2.09) * 0.26, 0, Math.sin(i * 2.09) * 0.26], ink: 0.3 });
		glass(drum(0.055, 0.46, 0.08, 9), ROOF, 0, 0.38, -0.12, { r: [0.95, 0, 0] });
		wave(arms, top(0.42, 0.72, 0.5, 1.15), GOLD, SLATE);
		for (const [x, z, s] of [[-1.55, 0.35, 1.1], [-1.4, -0.65, 0.85], [1.55, -0.45, 1], [-0.75, -1.55, 1.2], [0.65, -1.5, 0.9], [1.75, 0.45, 0.8]]) pine(top(x, z, x, s));
		lamp(top(-0.72, 0.72));
		// The activity: five stars joined in their order light up over the dome, whose shutters
		// draw apart. State: how many are joined.
		const sky = shift(house.frame, 0, 0, 0, [0, 0.25, 0]); // over the dome, facing the visitor
		const points = [[18, 70], [34, 30], [58, 52], [72, 14], [90, 46]].map(([x, y]) => new THREE.Vector3((x - 54) / 52, 1.42 + (70 - y) / 100, 0.35));
		const stars = actors((o) => {
			o(ball(0.14), LAMP, 0, 0, 0, { s: [1, 0.3, 0.3], kind: LIT });
			o(ball(0.14), LAMP, 0, 0, 0, { s: [0.3, 1, 0.3], kind: LIT });
			o(ball(0.06), LAMP, 0, 0, 0, { kind: LIT });
		}, 5);
		const links = actors((o) => o(flat(1, 0.028, 0.028), GOLD, 0.5, 0, 0, { ink: 0.6 }), 4);
		const shutters = actors((o) => o(ring(0.71, 0.04, Math.PI * 0.62), SLATE, 0, 0, 0, { r: [0, -Math.PI / 2, 0.03], ink: 0.7 }), 2);
		const answer = answering(10, 0.6), turnTo = new THREE.Quaternion(), along = new THREE.Vector3(1, 0, 0);
		return (state, seconds, still) => {
			answer.tick(seconds, still);
			const joined = parseInt(state, 10) || 0;
			points.forEach((point, i) => {
				const on = answer.follow(i, +(joined > i), 0.5);
				const twinkle = 1 + Math.sin(seconds * 3.1416 + i * 1.3) * 0.08;
				stars.setMatrixAt(i, shift(sky, point.x, point.y, point.z, [0, 0, (1 - on) * 1.6], Math.max(0, on) * twinkle));
				if (i === 4) return;
				const way = points[i + 1].clone().sub(point), drawn = answer.follow(5 + i, +(joined > i + 1), 0.45);
				const m = new THREE.Matrix4().compose(point, turnTo.setFromUnitVectors(along, way.clone().normalize()), new THREE.Vector3(way.length() * drawn, +(drawn > 0.01), +(drawn > 0.01)));
				links.setMatrixAt(i, sky.clone().multiply(m));
			});
			const open = answer.follow(9, +(joined > 0), 1.1);
			for (const side of [0, 1]) shutters.setMatrixAt(side, shift(house.frame, (side ? 1 : -1) * (0.165 + open * 0.17), 0.62, 0));
			stars.show(joined > 0);
			links.show(joined > 1);
			[stars, links, shutters].forEach(settle);
		};
	}

	function garden(at, arms, actors) {
		yard(at, 1.75, MEADOW);
		glasshouse(at(0.6, -0.55, -0.25, 1.1));
		// Three beds in their borders.
		for (const [x, z, tint, turn] of [[-0.62, -0.12, PETAL, 0.2], [0.3, 0.52, GOLD, -0.1], [1.25, 0.28, ACCENT, 0.35]]) {
			const bed = at(x, z, turn);
			bed(box(0.72, 0.12, 0.44, 0.4), WOOD, 0, 0.03, 0);
			flowers(at(x, z, turn, 1, ground(at.dir(x, z)) + 0.09), tint, 12, 0.28, 0.15);
			bed.soft(0.5, 0.25);
		}
		// The pond, its stones, and its lilies.
		const pond = at(-0.72, 0.78);
		turning.pond = pond.frame;
		pond(drum(0.55, 0.05, 0.55, 20), SEA, 0, 0.012, 0, { ink: 0 });
		for (let i = 0; i < 17; i++) pond(ball(0.085), i % 3 ? ROCK : SNOW, Math.sin(i * 0.37) * 0.58, 0.05, Math.cos(i * 0.37) * 0.58, { s: [1, 0.66, random(0.8, 1.2)], ink: 0.7 });
		for (const [x, z] of [[-0.2, 0.16], [0.24, -0.1], [0.08, 0.28]]) pond(drum(0.11, 0.02, 0.11, 8), LEAF, x, 0.062, z, { ink: 0.5 });
		pond(ball(0.045), PETAL, -0.2, 0.11, 0.16, { ink: 0.5 });
		// Fruit trees, the hive, the fence, and the gardener with a can.
		for (const [x, z, s] of [[-1.35, -0.35, 1.15], [-0.6, -1.0, 1], [1.55, -0.75, 1.2]]) {
			const o = at(x, z, x * 2, s);
			tree(o);
			for (let i = 0; i < 9; i++) {
				const a = i * 2.4, b = 0.2 + (i % 3) * 0.38;
				o(ball(0.055), ROOF, Math.sin(a) * Math.cos(b) * 0.37, 0.66 + Math.sin(b - 0.3) * 0.34, Math.cos(a) * Math.cos(b) * 0.37, { kind: SWAY, ink: 0.4 });
			}
		}
		const hive = at(-0.05, -1.05, 0, 1.2);
		hive(box(0.26, 0.05, 0.26, 0.3), WOOD, 0, 0.1, 0);
		for (const [r, y] of [[0.12, 0.17], [0.11, 0.25], [0.085, 0.32]]) hive(ring(r * 0.62, r * 0.42), GOLD, 0, y, 0, { r: [Math.PI / 2, 0, 0], ink: 0.7 });
		hive(ball(0.03), INK, 0, 0.18, 0.12, { ink: 0 });
		fence(at, -1.3, 1.71, 1.28);
		const who = at(0.95, 0.72, -0.3, 1.15);
		wave(arms, who, PETAL, GOLD);
		who(drum(0.075, 0.13, 0.065, 9), SLATE, -0.24, 0.1, 0.06, { ink: 0.8 });
		who(flat(0.034, 0.16, 0.034), SLATE, -0.33, 0.19, 0.06, { r: [0, 0, 0.95], ink: 0.6 });
		who(ring(0.055, 0.012, Math.PI), INK, -0.24, 0.23, 0.06, { ink: 0 });
		// The activity: two paints mixed give the colour of the flower that grows in the middle
		// bed, watered twice. State: the two paints, then how often it was watered.
		const MIX = { GG: GOLD, PP: PETAL, SS: SLATE, GP: ROOF, GS: LEAF, PS: NIGHT };
		const soil = at(0.3, 0.55, -at.facing, 1.8, ground(at.dir(0.3, 0.55)) + 0.09);
		const stem = actors((o) => {
			o(flat(0.045, 0.62, 0.045), PINE, 0, 0.31, 0, { ink: 0.7 });
			for (const s of [-1, 1]) o(ball(0.11), LEAF, s * 0.1, 0.22 + s * 0.05, 0, { s: [1.2, 0.25, 0.6], r: [0, 0, s * 0.5], ink: 0.8 });
		});
		const head = actors((o) => {
			for (let i = 0; i < 7; i++) o(ball(0.13), ROOF, Math.sin(i * (TAU / 7)) * 0.17, Math.cos(i * (TAU / 7)) * 0.17, 0, { s: [1, 1, 0.45] });
		});
		const eye = actors((o) => o(ball(0.1), GOLD, 0, 0, 0, { s: [1, 1, 0.6] }));
		const paint = new THREE.InstancedBufferAttribute(new Float32Array([ROOF]), 1);
		head.geometry.setAttribute("tint", paint);
		const answer = answering(2, 0.55);
		return (state, seconds, still) => {
			answer.tick(seconds, still);
			const paints = [...state.slice(0, 2)].sort().join(""), watered = +state.slice(2) || 0;
			if (paints.length === 2) {
				paint.array[0] = MIX[paints];
				paint.needsUpdate = true;
			}
			const grown = answer.follow(0, paints.length < 2 ? 0 : [0.25, 0.65, 1][watered], 0.9);
			const open = answer.follow(1, +(watered > 1), 0.8);
			const sway = Math.sin(seconds * 1.5708) * 0.05;
			const stood = shift(soil.frame, 0, 0, 0, [0, 0, sway]);
			stem.setMatrixAt(0, shift(stood, 0, 0, 0, undefined, [Math.min(1, grown * 2), grown, Math.min(1, grown * 2)]));
			const crown = shift(stood, 0, 0.66 * grown, 0.02, [-0.35, 0, sway * 2]);
			head.setMatrixAt(0, shift(crown, 0, 0, 0, undefined, Math.max(0, open) * 1.15));
			eye.setMatrixAt(0, shift(crown, 0, 0, 0.05, undefined, grown * (0.6 + 0.5 * Math.max(0, open))));
			for (const mesh of [stem, head, eye]) {
				mesh.show(paints.length === 2);
				settle(mesh);
			}
		};
	}

	function workshop(at, arms, actors) {
		yard(at, 1.7, SAND);
		const barn = at(0.35, -0.35, -0.15, 1.12);
		house(barn, ROOF, 1.3, 0.72, 0.95, WALL);
		barn(flat(0.46, 0.5, 0.05), SLATE, 0.14, 0.23, 0.48);
		for (const r of [-0.72, 0.72]) barn(flat(0.04, 0.62, 0.02), WALL, 0.14, 0.23, 0.51, { r: [0, 0, r], ink: 0 });
		barn(ring(0.13, 0.035), INK, 0, 1.02, 0.49, { ink: 0 });
		barn(ball(0.12), SNOW, 0, 1.02, 0.46, { s: [1, 1, 0.35], kind: WINDOW, ink: 0 });
		barn(box(0.18, 0.56, 0.18, 0.2), ROCK, -0.38, 1.12, -0.18);
		barn(box(0.25, 0.08, 0.25, 0.3), INK, -0.38, 1.42, -0.18, { ink: 0 });
		const mill = at(-1.05, -0.15, 0.25, 1.15);
		windmill(mill);
		// The bench with its tools, planks, barrels, and who makes things.
		const bench = at(0.15, 0.62, 0.15, 1.1);
		bench(box(0.78, 0.08, 0.36, 0.3), WOOD, 0, 0.3, 0);
		for (const [x, z] of [[-0.32, -0.12], [0.32, -0.12], [-0.32, 0.12], [0.32, 0.12]]) bench(flat(0.06, 0.28, 0.06), WOOD, x, 0.14, z, { ink: 0.6 });
		bench(box(0.14, 0.09, 0.11, 0.3), SLATE, -0.22, 0.39, 0, { ink: 0.7 });
		bench(flat(0.04, 0.2, 0.04), GOLD, -0.1, 0.36, 0.04, { r: [0, 0, -1.4], ink: 0.4 });
		for (const [x, c] of [[0.05, ACCENT], [0.17, SLATE], [0.29, GOLD]]) bench(box(0.09, 0.09, 0.09, 0.2), c, x, 0.385, 0.02, { ink: 0.6 });
		bench.soft(0.55);
		for (let i = 0; i < 5; i++) at(1.25, 0.05, 0.15)(flat(0.66, 0.06, 0.17), i % 2 ? WOOD : SAND, (i % 2) * 0.06, 0.05 + Math.floor(i / 2) * 0.07, (i % 2) * 0.19 - 0.08, { ink: 0.7 });
		for (const [x, z, c] of [[-0.5, 0.72, SLATE], [1.05, 0.55, ROOF]]) {
			const o = at(x, z);
			o(drum(0.14, 0.32, 0.12, 9), c, 0, 0, 0);
			for (const y of [0.08, 0.23]) o(ring(0.138, 0.018), INK, 0, y, 0, { r: [Math.PI / 2, 0, 0], ink: 0 });
			o.soft(0.25);
		}
		wave(arms, at(0.82, 0.78, -0.55, 1.15), ROOF, SLATE);
		for (const [x, z, s] of [[1.55, -0.55, 1], [-1.75, 0.45, 0.85]]) pine(at(x, z, 0, s));
		lamp(at(-0.35, 1.0));
		turning.sails = mill.frame.clone().multiply(local(0, 1.12, 0.5));
		turning.cog = barn.frame.clone().multiply(local(0.69, 0.52, 0.06, [0, Math.PI / 2, 0]));
		// The activity: three pegs between the crank's wheel and the mill's, each for a small wheel
		// or a big one. State: a letter for each peg ("0" bare, "s", "b"); right is "bsb".
		const board = at(0.3, 1.6, -at.facing, 1.5), PEGS = [-0.66, -0.32, 0, 0.32, 0.66], RADII = { 0: 0, s: 0.12, b: 0.2 };
		for (const x of [-0.78, 0.78]) board(flat(0.08, 0.66, 0.08), WOOD, x, 0.3, -0.04);
		board(box(1.68, 0.52, 0.07, 0.3), WOOD, 0, 0.42, -0.05);
		for (const x of PEGS) board(drum(0.03, 0.1, 0.03, 6), INK, x, 0.42, -0.01, { r: [Math.PI / 2, 0, 0], ink: 0.5 });
		board.soft(0.9, 0.22);
		const wheels = actors((o) => {
			o(ring(0.68, 0.2), GOLD, 0, 0, 0, { ink: 0.9 });
			for (let i = 0; i < 9; i++) o(flat(0.24, 0.3, 0.22), GOLD, -Math.sin(i * (TAU / 9)) * 0.95, Math.cos(i * (TAU / 9)) * 0.95, 0, { r: [0, 0, i * (TAU / 9)], ink: 0.8 });
			for (const r of [0, TAU / 3, -TAU / 3]) o(flat(0.2, 1.3, 0.16), GOLD, 0, 0, 0, { r: [0, 0, r], ink: 0 });
			o(ball(0.26), ROOF, 0, 0, 0.06, { ink: 0.8 });
		}, 5);
		const answer = answering(3, 0.6), angles = [0, 0, 0, 0, 0];
		turning.extra = 0;
		return (state, seconds, still) => {
			const dt = answer.tick(seconds, still), pegs = (state || "000").padEnd(3, "0");
			// The crank turns by itself; each right wheel passes the turn on, and a big one where a
			// small one belongs only shudders.
			let driven = true;
			for (let i = 0; i < 5; i++) {
				const letter = i === 0 || i === 4 ? "crank" : pegs[i - 1];
				const radius = letter === "crank" ? 0.14 : answer.follow(i - 1, RADII[letter], 0.45);
				const right = letter === "crank" ? i === 0 || driven : letter === "bsb"[i - 1];
				driven &&= right;
				const jams = !right && letter === "b";
				if (driven && !still) angles[i] += ((i % 2 ? -1 : 1) * dt * 0.16) / Math.max(0.1, radius);
				const shudder = jams && !still ? Math.sin(seconds * 26) * 0.05 : 0;
				wheels.setMatrixAt(i, shift(board.frame, PEGS[i], 0.42, 0.06, [0, 0, angles[i] + shudder], Math.max(0, radius) * 0.95));
			}
			// And the mill, once the last wheel turns.
			if (pegs === "bsb" && !still) turning.extra -= dt * 2.4;
			settle(wheels);
		};
	}

	// --- Everything between the places, a step at a time so that the page stays free meanwhile.
	const axis = towards(...RAIL);
	const degrees = (a, b) => THREE.MathUtils.radToDeg(a.angleTo(b));
	const taken = [
		...PEAKS.map(([lat, lon, s]) => [towards(lat, lon), 9 * s]),
		...Object.values(AT).map((at) => [towards(...at), 13]),
		...Object.values(SPOTS).map((at) => [towards(...at), 8]),
		...[[-5, 74, 12], [36, 178, 9], [14, 118, 8], [9, -5, 6], [-9, 8, 10], [-34, -4, 7]].map(([lat, lon, r]) => [towards(lat, lon), r]),
	];
	const free = (dir, here, spare = 0) => !here.path && Math.abs(90 - degrees(dir, axis)) > 4.2 && taken.every(([at, r]) => degrees(dir, at) > r + spare);
	/** Anywhere on the ball, not crowded towards its poles. */
	const anywhere = (from, to) => towards(THREE.MathUtils.radToDeg(Math.asin(random(from, to))), random(-180, 180));

	const around = (set, arms) => [
		() => {
			for (const [lat, lon, s] of PEAKS) {
				const o = stand(set, towards(lat, lon), lon, s);
				mountain(o);
				for (const [x, z] of [[-1.3, -0.2], [0.55, 1.25], [1.5, -0.5], [-0.1, -1.4]]) pine(stand(set, o.dir(x, z), 0, s * 0.9));
			}
		},
		// The far ocean: islands with a palm or a hut, and boats under sail.
		() => {
			for (const [lat, lon, s, hut] of [[10, 160, 1.3, 1], [-16, -172, 1, 0], [30, -162, 0.8, 0]]) {
				const isle = stand(set, towards(lat, lon), lon, s, R + SEA_LEVEL);
				isle(dome(0.95), SAND, 0, -0.06, 0, { s: [1, 0.34, 0.85] });
				isle(dome(0.6), LAND, -0.1, 0.12, 0, { s: [1, 0.4, 0.9], ink: 0.7 });
				if (hut) house(stand(set, isle.dir(-0.3, 0), 0, s * 0.75, R + 0.2), ROOF);
				tree(stand(set, isle.dir(0.4, 0.15), 1, s, R + 0.1), MEADOW, false);
				rock(stand(set, isle.dir(0.75, -0.3), 2, s, R), 1);
			}
			for (const [lat, lon, sail, turn] of [[-8, 150, SNOW, 0.7], [26, 172, GOLD, -0.9], [-30, -168, ROOF, 2.2], [2, -158, SNOW, -2]]) boat(stand(set, towards(lat, lon), turn, 1.3, R + SEA_LEVEL), sail === SNOW ? ROOF : SLATE, sail);
		},
		// The village on the eastern side, whose windows show at night.
		() => {
			const town = plot(set, -5, 74, -0.9);
			[[0, 0, ROOF, 0.2], [1.05, 0.2, SLATE, -0.3], [-1.2, 0.35, GOLD, 0.5], [0.5, -1.05, PINE, -0.1], [-0.65, -0.95, ROOF, 0.3], [1.7, -0.9, ROOF, 0.6]].forEach(([x, z, roof, turn]) => house(town(x, z, turn, 1.05), roof));
			const clock = town(0.1, 1.05, -0.2, 1.1);
			clock(box(0.44, 1.2, 0.44, 0.16), WALL, 0, 0.56, 0);
			clock(drum(0.36, 0.5, 0.02, 4), SLATE, 0, 1.16, 0, { r: [0, Math.PI / 4, 0] });
			clock(ball(0.13), SNOW, 0, 0.9, 0.22, { s: [1, 1, 0.3], kind: WINDOW });
			clock(flat(0.02, 0.09, 0.02), INK, 0, 0.93, 0.27, { ink: 0 });
			clock.soft(0.5);
			for (const [x, z] of [[-0.45, 0.75], [0.75, 0.85], [-1.55, -0.3], [1.8, 0.45]]) lamp(town(x, z));
			wave(arms, town(-0.3, 1.25, 0.3, 1.1), SLATE, WOOD);
		},
		// A second hamlet on the far side, and a camp.
		() => {
			const far = plot(set, 36, 178, 0.4);
			[[0, 0, SLATE, 0], [1.1, 0.3, ROOF, -0.4], [-1.05, 0.45, ACCENT, 0.4]].forEach(([x, z, roof, turn]) => house(far(x, z, turn), roof));
			lamp(far(0.45, 0.85));
			const camp = plot(set, 14, 118, -0.6);
			for (const [x, z, c, turn] of [[-0.5, -0.1, ROOF, 0.4], [0.6, -0.35, GOLD, -0.5]]) {
				const o = camp(x, z, turn);
				o(drum(0.48, 0.62, 0.02, 4), c, 0, -0.02, 0, { r: [0, Math.PI / 4, 0] });
				o(drum(0.19, 0.3, 0.01, 4), INK, 0, -0.01, 0.2, { r: [-0.16, Math.PI / 4, 0], ink: 0 });
				o.soft(0.6);
				o.lamp(0, 0.15, 0.45, 0.45);
			}
			const fire = camp(0.05, 0.6);
			for (const r of [0, 1.05, 2.1]) fire(pill(0.045, 0.34), WOOD, 0, 0.05, 0, { r: [Math.PI / 2, 0, r], ink: 0.6 });
			fire(drum(0.13, 0.32, 0.01, 7), GOLD, 0, 0.07, 0, { kind: LIT });
			fire(drum(0.07, 0.2, 0.01, 6), ROOF, 0.06, 0.07, 0.07, { kind: LIT, ink: 0.4 });
			fire.lamp(0, 0.2, 0, 0.8);
			fire.lamp(0, 0.02, 0, 1.3, 1);
			wave(arms, camp(-0.5, 0.75, 0.9), PINE, ROOF);
			wave(arms, camp(0.6, 0.7, -0.9), PETAL, SLATE);
		},
		// A flock in the near meadow, and a field in furrows with its scarecrow and hay.
		() => {
			const meadow = plot(set, 9, -5, 0.1);
			for (const [x, z, turn] of [[-0.45, -0.1, 0.6], [0.3, 0.3, -0.9], [0.55, -0.45, 2.4], [-0.15, 0.55, 0.1]]) sheep(meadow(x, z, turn, 1.05));
			const farm = plot(set, -9, 8, 0.25);
			for (let row = 0; row < 5; row++) {
				const z = -0.72 + row * 0.36;
				farm(0, z)(pill(0.085, 1.9), WOOD, 0, -0.02, 0, { r: [0, 0, Math.PI / 2], ink: 0.7 });
				for (let x = -0.9; x <= 0.91; x += row % 2 ? 0.36 : 0.18) {
					const o = farm(x, z, random(0, 3));
					if (!(row % 2)) o(drum(0.028, 0.26, 0.05, 5), GOLD, 0, 0.03, 0, { r: [random(-0.14, 0.14), 0, random(-0.14, 0.14)], ink: 0.45, kind: SWAY });
					else {
						o(ball(0.11), row === 1 ? MEADOW : ROOF, 0, 0.12, 0, { s: [1, row === 1 ? 0.85 : 0.72, 1] });
						o(flat(0.05, 0.07, 0.05), row === 1 ? LAND : PINE, 0, 0.21, 0, { ink: 0.4 });
					}
				}
			}
			const crow = farm(1.35, -0.3, -0.3, 1.1);
			crow(flat(0.06, 0.6, 0.06), WOOD, 0, 0.27, 0, { ink: 0.6 });
			crow(pill(0.03, 0.46), WOOD, 0, 0.42, 0, { r: [0, 0, Math.PI / 2], ink: 0.6 });
			crow(drum(0.17, 0.26, 0.08, 9), ROOF, 0, 0.26, 0);
			crow(ball(0.11), SAND, 0, 0.62, 0);
			crow(dome(0.12), SLATE, 0, 0.66, 0);
			crow(drum(0.17, 0.03, 0.17, 10), SLATE, 0, 0.65, 0, { ink: 0.6 });
			for (const [x, z, s] of [[-1.45, 0.1, 1], [-1.4, 0.65, 0.75], [1.3, 0.55, 0.9]]) {
				const o = farm(x, z, random(0, 3), s);
				o(drum(0.24, 0.34, 0.1, 10), GOLD, 0, -0.02, 0);
				for (const y of [0.09, 0.2]) o(ring(0.23 - y * 0.42, 0.014), WOOD, 0, y, 0, { r: [Math.PI / 2, 0, 0], ink: 0 });
				o.soft(0.3);
			}
		},
		// A picnic under one great tree, an island with a palm, and mushrooms.
		() => {
			const picnic = plot(set, -34, -4, 0.3);
			const shady = picnic(-0.6, -0.3, 1, 1.75);
			tree(shady, MEADOW);
			for (let i = 0; i < 12; i++) shady(ball(0.04), PETAL, Math.sin(i * 2.4) * 0.34, 0.66 + Math.cos(i * 1.7) * 0.22, Math.cos(i * 2.4) * 0.34, { kind: SWAY, ink: 0 });
			const cloth = picnic(0.45, 0.2, 0.3);
			cloth(box(0.8, 0.05, 0.66, 0.4), ROOF, 0, 0.02, 0, { ink: 0.6 });
			for (const x of [-0.2, 0.2]) cloth(flat(0.11, 0.055, 0.64), SNOW, x, 0.025, 0, { ink: 0 });
			cloth(box(0.2, 0.14, 0.15, 0.4), WOOD, -0.12, 0.11, -0.05, { ink: 0.6 });
			cloth(ball(0.06), PETAL, 0.18, 0.09, 0.14, { ink: 0.5 });
			cloth(drum(0.05, 0.13, 0.03, 8), SLATE, 0.22, 0.05, -0.12, { ink: 0.5 });
			wave(arms, picnic(1.05, 0.15, -0.8, 1.1), GOLD, ROOF);
			const isle = plot(set, -30, -64, 0.4)(0, 0);
			isle(dome(0.82), SAND, 0, -0.08, 0, { s: [1, 0.36, 0.86] });
			for (const [r, y] of [[0.075, 0.3], [0.066, 0.52], [0.058, 0.73], [0.05, 0.92]]) isle(drum(r, 0.25, r * 0.86, 7), WOOD, y * y * 0.22, y - 0.14, 0, { r: [0, 0, -y * 0.4], ink: 0.7 });
			for (let i = 0; i < 6; i++) isle(ball(0.3), i % 2 ? LEAF : PINE, 0.26 + Math.cos(i * 1.047) * 0.25, 1.1, Math.sin(i * 1.047) * 0.25, { s: [1, 0.16, 0.36], r: [0, -i * 1.047, -0.38], kind: SWAY });
			for (const x of [0.2, 0.32]) isle(ball(0.06), WOOD, x, 1.04, 0.05, { ink: 0.6 });
			rock(plot(set, -31, -61)(0, 0), 1);
			const patch = plot(set, -24, 12, 0);
			for (const [x, z, s] of [[0, 0, 1.3], [0.28, 0.12, 0.9], [-0.18, 0.2, 0.75]]) {
				const o = patch(x, z, 0, s);
				o(drum(0.055, 0.18, 0.05, 6), WALL, 0, 0, 0, { ink: 0.6 });
				o(dome(0.15), ROOF, 0, 0.15, 0, { s: [1, 0.8, 1] });
				for (const a of [0, 2.2, 4.3]) o(ball(0.028), SNOW, Math.sin(a) * 0.1, 0.245, Math.cos(a) * 0.1, { ink: 0 });
				o.soft(0.24, 0.2);
			}
		},
		// The woods.
		...[0, 1, 2].map((third) => () => {
			WOODS.forEach(([lat, lon, spread], wood) => {
				if (wood % 3 !== third) return;
				for (let i = 0; i < spread * 1.15; i++) {
					const dir = towards(lat + random(-spread, spread) * 0.62, lon + random(-spread, spread) * 0.8), here = land(dir);
					if (here.sea > 0.28 || !free(dir, here)) continue;
					const o = stand(set, dir, random(0, TAU), random(0.72, 1.2), R + here.height);
					if (here.height > 0.55 || wood % 3 === 1) pine(o);
					else if (i % 7 === 3) bush(o);
					else tree(o, i % 9 === 4 ? MEADOW : LEAF, false);
				}
			});
		}),
		// Stones, shrubs, and flowers, everywhere else.
		() => {
			for (let i = 0; i < 360; i++) {
				const dir = anywhere(-0.92, 0.96), here = land(dir);
				if (here.sea > 0.3 || (here.sea < 0.001 && i % 4 > 1) || !free(dir, here, -2)) continue;
				const o = stand(set, dir, random(0, TAU), random(0.6, 1.1), R + here.height);
				if (here.sea > 0.001) rock(o, 0.7);
				else if (i % 4 === 0) bush(o);
				else if (i % 4 === 1) flowers(o, [PETAL, GOLD, SNOW][i % 3], 3, 0.22, 0.22);
				else rock(o, 0.55);
			}
		},
		// Strokes on the water.
		() => {
			for (let i = 0, drawn = 0; i < 900 && drawn < 80; i++) {
				const dir = anywhere(-0.85, 0.9);
				if (land(dir).sea < 0.9) continue;
				drawn++;
				const o = stand(set, dir, random(-0.2, 0.2), 1, R + SEA_LEVEL);
				for (const [x, z, len] of [[0, 0, 0.16], [0.14, 0.13, 0.04]]) o(flat(len + 0.05, 0.03, 0.045), FOAM, x, 0.012, z, { ink: 0, kind: BOB, phase: i });
			}
		},
	];

	// --- The studio's lessons, each a small building of its own that can stand on any spot.
	/** A tent of stripes under a pennant. */
	function tent(o) {
		for (let i = 0; i < 8; i++) o(once(`tent ${i}`, () => new THREE.ConeGeometry(0.78, 0.72, 2, 1, true, (i * TAU) / 8, TAU / 8)), i % 2 ? SNOW : ACCENT, 0, 0.82, 0, { ink: 0.7 });
		o(drum(0.66, 0.46, 0.7, 8), WALL, 0, 0, 0);
		o(flat(0.3, 0.4, 0.06), INK, 0, 0.2, 0.66, { ink: 0 });
		o(drum(0.025, 0.45, 0.02, 5), WOOD, 0, 1.15, 0);
		o(flat(0.3, 0.17, 0.04), GOLD, 0.16, 1.5, 0);
	}
	function bridge(o) {
		o(drum(0.82, 0.06, 0.82, 20), SEA, 0, -0.01, 0, { ink: 0.6 });
		for (const x of [-0.72, 0.72]) {
			o(box(0.36, 0.7, 0.62, 0.2), ROCK, x, 0.32, 0);
			o(box(0.44, 0.12, 0.7, 0.3), SNOW, x, 0.7, 0);
			o(drum(0.03, 0.62, 0.02, 5), WOOD, x, 0.74, 0);
			o(flat(0.3, 0.18, 0.04), ACCENT, x + 0.16, 1.24, 0);
		}
		for (let i = 0; i < 7; i++) {
			const a = (i / 6) * Math.PI;
			o(box(0.27, 0.11, 0.54, 0.3), ROOF, -Math.cos(a) * 0.54, 0.66 + Math.sin(a) * 0.42, 0, { r: [0, 0, Math.cos(a) * 0.85], ink: 0.9 });
			for (const z of [-0.26, 0.26]) o(flat(0.045, 0.24, 0.045), WOOD, -Math.cos(a) * 0.54, 0.82 + Math.sin(a) * 0.42, z, { ink: 0.5 });
		}
	}
	function fold(o) {
		for (let i = 0; i < 16; i++) {
			const a = (i / 16) * TAU;
			if (i === 0) continue; // the gate is open
			o(box(0.07, 0.28, 0.06, 0.45), WALL, Math.sin(a) * 0.82, 0.12, Math.cos(a) * 0.82, { r: [0, a, 0], ink: 0.6 });
			o(flat(0.32, 0.04, 0.03), WALL, Math.sin(a + 0.19) * 0.81, 0.16, Math.cos(a + 0.19) * 0.81, { r: [0, a + 0.19, 0], ink: 0 });
		}
		for (const [x, z] of [[-0.3, 0.2], [0.34, -0.1], [-0.02, -0.38]]) {
			o(ball(0.19), SNOW, x, 0.22, z, { s: [1, 0.86, 1.2] });
			o(ball(0.09), INK, x, 0.3, z + 0.23, { ink: 0 });
			for (const s of [-1, 1]) o(flat(0.05, 0.12, 0.05), INK, x + s * 0.08, 0.06, z, { ink: 0 });
		}
	}
	function bakery(o) {
		house(o, ROOF, 0.98, 0.56, 0.78);
		o(box(0.18, 0.42, 0.18, 0.2), ROCK, 0.26, 1.02, -0.14);
		o(ball(0.09), SNOW, 0.28, 1.34, -0.14);
		for (let i = 0; i < 5; i++) o(flat(0.15, 0.04, 0.3), i % 2 ? SNOW : ACCENT, -0.32 + i * 0.16, 0.46, 0.5, { r: [0.5, 0, 0], ink: 0.6 });
		o(pill(0.09, 0.16), GOLD, -0.62, 0.3, 0.52, { r: [0, 0, Math.PI / 2] });
		o(box(0.3, 0.16, 0.24, 0.2), WOOD, -0.62, 0.1, 0.52);
	}
	function mast(o) {
		o(box(0.7, 0.4, 0.6, 0.14), WALL, -0.3, 0.18, 0);
		o(dome(0.38), SLATE, -0.3, 0.38, 0, { s: [1, 0.7, 0.9] });
		o(drum(0.045, 1.5, 0.03, 6), WOOD, 0.42, 0, 0);
		for (let i = 0; i < 3; i++) {
			const a = (i * TAU) / 3;
			o(flat(0.34, 0.025, 0.025), INK, 0.42 + Math.cos(a) * 0.17, 1.5, Math.sin(a) * 0.17, { r: [0, -a, 0], ink: 0.4 });
			o(ball(0.085), ACCENT, 0.42 + Math.cos(a) * 0.34, 1.5, Math.sin(a) * 0.34, { s: [1, 0.8, 1] });
		}
		o(flat(0.42, 0.14, 0.14), GOLD, 0.62, 1.0, 0);
		o(ball(0.09), SNOW, -0.3, 0.24, 0.32, { s: [1, 1, 0.4], kind: WINDOW });
	}
	function post(o) {
		house(o, SLATE, 0.86, 0.6, 0.66);
		o(flat(0.34, 0.2, 0.04), SNOW, 0.12, 0.44, 0.35);
		o(drum(0.16, 0.4, 0.16, 12), PETAL, 0.66, 0, 0.42);
		o(dome(0.17), PETAL, 0.66, 0.4, 0.42);
		o(flat(0.18, 0.04, 0.03), INK, 0.66, 0.29, 0.58, { ink: 0 });
		o(box(0.3, 0.2, 0.22, 0.2), SAND, -0.64, 0.1, 0.44);
		o(box(0.2, 0.16, 0.18, 0.2), GOLD, -0.62, 0.28, 0.44);
	}
	function hide(o) {
		o(drum(0.78, 0.07, 0.74, 20), SEA, 0.08, -0.01, 0.12, { ink: 1 });
		for (let i = 0; i < 9; i++) {
			const a = (i / 9) * TAU;
			o(ball(0.13), ROCK, 0.08 + Math.sin(a) * 0.8, 0.02, 0.12 + Math.cos(a) * 0.8, { s: [1, 0.6, 1], ink: 0.7 });
		}
		for (const [x, z] of [[-0.55, -0.45], [-0.42, -0.56], [0.66, -0.36], [-0.68, -0.3]]) {
			o(drum(0.02, 0.45, 0.012, 4), PINE, x, 0, z, { kind: SWAY, ink: 0.4 });
			o(pill(0.04, 0.09), WOOD, x, 0.48, z, { kind: SWAY, ink: 0.5 });
		}
		o(ball(0.14), SNOW, -0.1, 0.12, 0.2, { s: [1, 0.72, 1.3] });
		o(ball(0.09), SNOW, -0.1, 0.25, 0.34);
		o(drum(0.03, 0.08, 0.01, 6), GOLD, -0.1, 0.24, 0.42, { r: [Math.PI / 2, 0, 0], ink: 0.4 });
		o(drum(0.3, 0.06, 0.3, 9), LEAF, 0.4, 0.03, 0.3, { ink: 0.6 });
		o(ball(0.07), PETAL, 0.4, 0.13, 0.3);
	}
	function owl(o) {
		o(drum(0.17, 0.95, 0.11, 8), WOOD, -0.3, -0.03, -0.1);
		o(ball(0.5), PINE, -0.34, 1.15, -0.18);
		o(ball(0.34), PINE, -0.78, 0.82, -0.1);
		o(pill(0.06, 0.62), WOOD, 0.14, 0.62, -0.02, { r: [0, 0, Math.PI / 2], ink: 0.8 });
		o(ball(0.27), WOOD, 0.26, 0.94, 0.02, { s: [1, 1.18, 0.95] });
		o(ball(0.17), SAND, 0.26, 0.86, 0.2, { s: [1, 1.1, 0.6], ink: 0.6 });
		for (const s of [-1, 1]) {
			o(ball(0.1), SNOW, 0.26 + s * 0.11, 1.08, 0.22, { kind: WINDOW });
			o(ball(0.042), INK, 0.26 + s * 0.11, 1.08, 0.31, { ink: 0 });
			o(drum(0.07, 0.17, 0.005, 5), WOOD, 0.26 + s * 0.15, 1.18, 0, { r: [0, 0, -s * 0.45], ink: 0.8 });
		}
		o(drum(0.035, 0.09, 0.004, 4), GOLD, 0.26, 1.0, 0.29, { r: [Math.PI, 0, 0], ink: 0.4 });
	}
	function dial(o) {
		o(drum(0.82, 0.14, 0.76, 20), ROCK, 0, -0.04, 0);
		o(drum(0.62, 0.07, 0.6, 20), SNOW, 0, 0.1, 0, { ink: 0.6 });
		for (let i = 0; i < 12; i++) o(flat(0.04, 0.02, 0.14), INK, Math.sin((i / 12) * TAU) * 0.46, 0.18, Math.cos((i / 12) * TAU) * 0.46, { r: [0, (i / 12) * TAU, 0], ink: 0 });
		o(flat(0.06, 0.74, 0.06), SLATE, 0, 0.44, -0.04, { r: [-0.55, 0, 0] });
		o(ball(0.09), GOLD, 0, 0.76, -0.24);
		o(flat(0.06, 0.02, 0.52), WOOD, 0.14, 0.19, 0.2, { r: [0, 0.55, 0], ink: 0 });
	}
	function cabin(o) {
		house(o, GOLD, 0.92, 0.54, 0.72);
		tree(o, MEADOW);
	}

	// --- What moves besides the trains and clouds; `sky` things keep off the words.
	const duck = (o) => {
		o(ball(0.11), TINT.SNOW, 0, 0.07, 0, { s: [1, 0.72, 1.3] });
		o(ball(0.07), SNOW, 0, 0.17, 0.1);
		o(drum(0.03, 0.07, 0.01, 6), GOLD, 0, 0.165, 0.15, { r: [Math.PI / 2, 0, 0], ink: 0.4 });
		o(drum(0.04, 0.09, 0.01, 6), SNOW, 0, 0.08, -0.14, { r: [-1.1, 0, 0], ink: 0.5 });
	};
	const gull = (o) => {
		o(ball(0.09), SNOW, 0, 0, 0, { s: [0.85, 0.8, 1.5] });
		for (const s of [-1, 1]) {
			o(ball(0.13), SNOW, s * 0.14, 0.07, 0, { s: [1.25, 0.18, 0.62], r: [0, -s * 0.2, s * 0.45], ink: 0.8 });
			o(ball(0.09), SLATE, s * 0.33, 0.11, -0.04, { s: [1.3, 0.2, 0.55], r: [0, -s * 0.45, s * 0.05], ink: 0.8 });
		}
		o(drum(0.03, 0.08, 0.008, 6), GOLD, 0, -0.01, 0.12, { r: [Math.PI / 2, 0, 0], ink: 0.4 });
	};
	const balloon = (o) => {
		for (let i = 0; i < 8; i++) o(once(`gore ${i}`, () => new THREE.SphereGeometry(0.72, 3, 12, (i * TAU) / 8, TAU / 8)), i % 2 ? SNOW : ACCENT, 0, 1.35, 0, { s: [1, 1.12, 1], ink: 0.9 });
		o(drum(0.18, 0.22, 0.3, 10), ACCENT, 0, 0.42, 0);
		o(box(0.32, 0.24, 0.32, 0.2), WOOD, 0, 0, 0);
		for (const [x, z] of [[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]]) o(flat(0.024, 0.42, 0.024), INK, x, 0.31, z, { ink: 0 });
		o(ball(0.06), LAMP, 0, 0.3, 0, { kind: LIT, ink: 0.4 });
	};
	const whale = (o) => {
		o(pill(0.42, 0.55), SLATE, 0, 0, 0, { r: [Math.PI / 2, 0, 0], s: [1, 1, 0.8] });
		o(ball(0.36), SNOW, 0, -0.14, 0.18, { s: [0.95, 0.6, 1.4], ink: 0.5 });
		o(pill(0.11, 0.4), SLATE, 0, 0.08, -0.82, { r: [1.15, 0, 0] });
		for (const s of [-1, 1]) {
			o(ball(0.2), SLATE, s * 0.2, 0.3, -1.02, { s: [1.2, 0.3, 0.7], r: [0, s * 0.5, 0] });
			o(ball(0.04), INK, s * 0.34, 0.1, 0.5, { ink: 0 });
		}
		for (let i = 0; i < 3; i++) o(ball(0.07 - i * 0.012), FOAM, (i - 1) * 0.12, 0.62 + (i === 1 ? 0.16 : 0), 0.2, { ink: 0.6 });
	};
	const above = (lat, lon, lift, turn) => {
		const dir = towards(lat, lon);
		return frameAt(dir, turn).setPosition(dir.multiplyScalar(R + lift));
	};
	const spun = (frame, angle) => frame.clone().multiply(local(0, 0, 0, [0, 0, angle]));
	const movers = () => [
		// An eighth of the loop is a quarter turn of the sails, and the cog passes three teeth.
		{ build: sails, pose: (i, t) => spun(turning.sails, (-t / LOOP) * Math.PI * 1.5 + turning.extra) },
		{ build: cog, pose: (i, t) => spun(turning.cog, (t / LOOP) * (TAU / 10) * 6) },
		{
			build: duck,
			count: 3,
			pose(i, t) {
				const a = (t / LOOP) * (TAU / 3) + i * (TAU / 3);
				return turning.pond.clone().multiply(local(Math.cos(a) * 0.27, 0.05 + Math.sin((t / LOOP) * TAU * 4 + i) * 0.008, -Math.sin(a) * 0.27, [0, a + Math.PI, 0]));
			},
		},
		{
			build: gull,
			count: 4,
			sky: true,
			shadow: 0.16,
			pose(i, t) {
				const round = (t / LOOP) * TAU, a = round + i * 1.57 + (i % 2) * 0.4, r = 0.8 + i * 0.14;
				return above(-6, -42, 1.75 + (i % 3) * 0.3, 0).multiply(local(Math.cos(a) * r, Math.sin(a * 2 + i) * 0.12, -Math.sin(a) * r, [0, a + Math.PI, Math.sin(round * 3 + i) * 0.2]));
			},
		},
		{ build: balloon, sky: true, shadow: 0.6, pose: (i, t) => above(-1 + Math.sin((t / LOOP) * TAU), 1, 1.5 + Math.sin((t / LOOP) * TAU) * 0.22, 0.4) },
		{ build: whale, pose: (i, t) => above(-35, -40, -0.2 + Math.sin((t / LOOP) * TAU) * 0.3, 2.2) },
	];

	return {
		places: {
			harbour: { at: AT.harbour, facing: [-24, -52], flag: [1.75, 0.25], build: harbour },
			observatory: { at: AT.observatory, facing: -0.25, flag: [-0.9, 0.85], build: observatory },
			garden: { at: AT.garden, facing: -0.2, flag: [-1.55, 0.95], build: garden },
			workshop: { at: AT.workshop, facing: 0.3, flag: [1.6, 0.75], build: workshop },
		},
		seas: SEAS,
		hills: HILLS,
		routes: ROUTES,
		rail: RAIL,
		around,
		movers,
		spots: SPOTS,
		kinds: { bridge, fold, bakery, mast, post, hide, owl, dial, tent, cabin },
	};
}
