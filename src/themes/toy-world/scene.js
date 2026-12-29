// A moulded toy planet in code: two tones of light, ink lines, day and night. The page drives it: element.world (see `pattern`); data-face,
// -close, -flags, -hour, -turn (radians), -<place>, -stands (see STANDS), -picking, -lift; [data-pin] signs; [data-clear] words and keys;
// [data-orbit] a box the planet stands in, else scroll walks STATIONS. It sends `pick` for a building pressed; element.spotAt(x, y) finds a free spot.
import*as THREE from "three"; import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
export const files={};
export const tokenNames=[
	"toy-world-land","toy-world-meadow","toy-world-sand","toy-world-sea","toy-world-deep","toy-world-foam","toy-world-rock","toy-world-snow",
	"toy-world-leaf","toy-world-pine","toy-world-wood","toy-world-wall","toy-world-roof","toy-world-slate","toy-world-petal","toy-world-gold",
	"toy-world-skin","toy-world-cloud","toy-world-lamp","toy-world-night","toy-world-outline","toy-world-sunlight","toy-world-shade",
	"color-accent","scheme","duration-move","duration-scene",];
const TINT=Object.fromEntries(tokenNames.map((name,i) => [name.split("-").pop().toUpperCase().replace("OUTLINE","INK"),i]));
const {SAND,ROCK,SNOW,LEAF,PINE,WOOD,WALL,ROOF,SLATE,GOLD,SKIN,CLOUD,LAMP,INK,ACCENT}=TINT;
const [SOLID,WINDOW,SWAY,BOB,LIT,CLOTH,SKY]=Array(7).keys(); const R=10,TAU=Math.PI*2,LOOP=8,SEA_LEVEL=-0.08,LIFT=0.1; // LOOP: seconds in which all self movement comes round
const {abs,atan2,cos,floor,hypot,max,min,PI,sin}=Math; const {clamp,lerp:mix,smoothstep,degToRad:rad,radToDeg:deg}=THREE.MathUtils;
const {Vector2,Vector3,Matrix4,Quaternion,Mesh,InstancedMesh,DataTexture,BufferAttribute,BufferGeometry,Group,LinearFilter,OneFactor}=THREE;
const v3=(x=0,y=0,z=0) => new Vector3(x,y,z); const UP=v3(0,1,0),ONE=v3(1,1,1);
const towards=(lat,lon) => v3(cos(rad(lat))*sin(rad(lon)),sin(rad(lat)),cos(rad(lat))*cos(rad(lon))); // degrees; 0, 0 faces the camera
const calm=() => window.matchMedia("(prefers-reduced-motion: reduce)").matches; const nextFrame=() => new Promise((next) => requestAnimationFrame(next)); let seed=7;
const clock=() => performance.now(); // the building's clock: nothing drawn reads it
// [measure] what each stage of the start takes, told to a page that measures it
let lapped=0,waited=0; const lap=(name) => {const end=clock(); if (name) performance.measure?.(`scene ${name}`,{start:lapped,end}); else waited=0; lapped=end;};
const rested=(since) => (since === undefined ? performance.measure?.("scene waiting between slices",{start:clock() - waited}) : (waited+=clock() - since));
// [/measure]
// Built in 8 ms slices, several a frame.
let sliced=0; const breathe=async () => {const now=clock(); if (now - sliced < 8) return;
	await (globalThis.scheduler?.yield?.() ?? new Promise((next) => {const {port1,port2}=new MessageChannel(); port1.onmessage=() => next(port1.close()); port2.postMessage(0);})); sliced=clock(); rested(now);};
const random=(from=0,to=1) => from + (((seed=(seed*16807) % 2147483647) - 1)/2147483646)*(to - from);
// The camera, a row a screen. lat, lon: the spot looked at; up: its height above the disc's middle, in degrees (0 the whole face, 45 a place);
// near: the planet's size (1: the first screen's); wide, tall: its middle as shares of the window; sun: lat, lon. A story screen takes its
// place's lat and lon, up 45, near 1.45, a sun to the west.
const STATIONS=[
	{lat:-24,lon:-2,up:0,near:1,wide:[0.69,0.82],tall:[0.5,0.84],sun:[14,-44]},
	// [wiring]
	// [code]
	{lat:1,lon:-36,up:44,near:1.45,wide:[0.7,0.6],tall:[0.5,0.55],sun:[18,-66]}, {lat:37,lon:17,up:46,near:1.45,wide:[0.7,0.6],tall:[0.5,0.55],sun:[-8,-98]},
	{lat:-12,lon:-2,up:0,near:0.82,wide:[0.68,0.58],tall:[0.5,0.66],sun:[14,-44]},
	// [/wiring]
]; const VISIT={wide:{up:32,near:1.75,x:0.66,y:0.53},tall:{up:30,near:1.55,x:0.5,y:0.34}}; // an opened place
// --- The ground by direction: height, sea, meadows, paths.
const lattice=(x,y,z) => {let n=Math.imul(x,374761393) ^ Math.imul(y,668265263) ^ Math.imul(z,1274126177); n=Math.imul(n ^ (n >>> 13),1103515245); return ((n ^ (n >>> 16)) >>> 0)/4294967296;};
const eased=(t) => t*t*(3 - 2*t);
function noise(x,y,z) {
	const i=floor(x),j=floor(y),k=floor(z),u=eased(x - i),v=eased(y - j),w=eased(z - k);
	const near=mix(mix(lattice(i,j,k),lattice(i + 1,j,k),u),mix(lattice(i,j + 1,k),lattice(i + 1,j + 1,k),u),v);
	return mix(near,mix(mix(lattice(i,j,k + 1),lattice(i + 1,j,k + 1),u),mix(lattice(i,j + 1,k + 1),lattice(i + 1,j + 1,k + 1),u),v),w);}
const fbm=(d,scale,off) => noise(d.x*scale + off,d.y*scale,d.z*scale)*0.68 + noise(d.x*scale*2.3,d.y*scale*2.3 + off,d.z*scale*2.3)*0.32;
const degrees=(a,b) => deg(Math.acos(clamp(a.dot(b),-1,1)));
function landscape({places,spots={},seas,hills,routes,rail}) {
	const spot=(end) => towards(...(places[end]?.at ?? end));
	// Last of each: cosine of the angle past which it changes nothing.
	const water=seas.map(([lat,lon,r]) => [towards(lat,lon),r,cos(rad(min(180,r + 14)))]),high=[...hills,...Object.values(spots).map((at) => [...at,9,0.1,6])].map(([lat,lon,r,h,flat]) => [towards(lat,lon),r,h,flat,cos(rad(r))]);
	const axis=towards(...rail),step=v3(),leg=v3(); const legs=routes.map(([a,b]) => {
		const from=spot(a),to=spot(b),side=v3().crossVectors(from,to).normalize();
		const points=Array.from({length:13},(_,i) => from.clone().lerp(to,i/12).addScaledVector(side,sin((i/12)*TAU)*0.035).normalize());
		return around(points,points.slice(1).map((point,i) => around([points[i],point],[points[i],point])));});
	// A ball about each leg and each path: outside it, nothing is near.
	function around(points,holds) {const middle=points[0].clone().add(points.at(-1)).multiplyScalar(0.5); return [middle,(max(...points.map((point) => point.distanceTo(middle))) + 0.047) ** 2,holds];}
	const along=(d) => {// degrees to the nearest path, where one is within 2.7
		let near=9; for (const [middle,reach,path] of legs) if (d.distanceToSquared(middle) <= reach) for (const [at,within,[a,b]] of path) {
			if (d.distanceToSquared(at) > within) continue; leg.subVectors(b,a);
			near=min(near,step.subVectors(d,a).addScaledVector(leg,-clamp(step.dot(leg)/leg.lengthSq(),0,1)).lengthSq());}
		return deg(Math.sqrt(near));}; return (d,detail,painting) => {// a picture of the ground asks no height
		let sea=0,wobble; for (const [at,r,past] of water) if (d.dot(at) > past) sea=max(sea,clamp(0.5 + (r + (wobble??=(fbm(d,3.2,11) - 0.5)*17) - degrees(d,at))/11,0,1));
		const dry=1 - smoothstep(sea,0.2,0.45); let height=painting ? 0 : max(0,fbm(d,2.6,5) - 0.52)*1.5;
		if (!painting) for (const [at,r,h,flat,past] of high) if (d.dot(at) > past) height=mix(height,h,smoothstep(clamp((r - degrees(d,at))/(r - flat),0,1),0,1));
		const line=abs(90 - degrees(d,axis)); height=mix(SEA_LEVEL,height*smoothstep(line,2.5,7),dry); // level along the railway
		if (!detail) return {height,sea}; const path=dry > 0.9 && line > 3 ? clamp(0.5 + (1.25 - along(d))*0.35,0,1) : 0;
		return {height,sea,path,meadow:clamp(0.5 + (fbm(d,5.5,29) - 0.6)*4,0,1)*dry};};}
let terrain; const ground=(d) => R + terrain(d).height;
// --- Moulded shapes; fewer corners when small.
let fine=1; const made=new Map(); const once=(key,make) => made.get(key) ?? made.set(key,make()).get(key);
const seg=(n,least=4) => max(least,Math.round(n*fine)); const round=(r) => seg(r < 0.06 ? 5 : r < 0.12 ? 7 : r < 0.25 ? 9 : r < 0.5 ? 11 : 16,5); const lathe=(points,around) => new THREE.LatheGeometry(points.map(([x,y]) => new Vector2(x,y)),around);
const drum=(r,h,top=r,sides) => {// soft rims: radius below, height, radius above
	const around=!sides ? round(r) : sides < 8 ? sides : seg(sides,6),e=min(r,top || r,h)*0.24;
	return once(`drum ${r} ${h} ${top} ${around}`,() => lathe(r < 0.1 ? [[0,0],[r,0],[top,h],[0,h]] : [[0,0],[r - e,0],[r,e],...(top < 0.05 ? [[top,h]] : [[top,h - e],[top - e,h]]),[0,h]],around));
};
const ball=(r) => once(`ball ${r}`,() => (r < 0.03 ? new THREE.OctahedronGeometry(r) : new THREE.SphereGeometry(r,round(r),seg(round(r)*0.7))));
const dome=(r) => once(`dome ${r}`,() => new THREE.SphereGeometry(r,round(r) + 3,seg(5,3),0,TAU,0,PI/2));
const flat=(w,h,d) => once(`flat ${w} ${h} ${d}`,() => new THREE.BoxGeometry(w,h,d));
const box=(w,h,d,e=0.28) => (fine < 1 && max(w,h,d) < 0.4 ? flat(w,h,d) : once(`box ${w} ${h} ${d} ${e}`,() => new RoundedBoxGeometry(w,h,d,1,min(w,h,d)*e)));
const ring=(r,t,arc=TAU) => once(`ring ${r} ${t} ${arc}`,() => new THREE.TorusGeometry(r,t,seg(5,3),seg(r < 0.15 ? 11 : 20,8),arc));
const pill=(r,len) => once(`pill ${r} ${len}`,() => new THREE.CapsuleGeometry(r,len,2,round(r)));
// --- Merged: a mesh per place and per side of the rest, hidden sides undrawn.
const WAYS=Array.from({length:8},(_,i) => v3(i & 1 ? 1 : -1,i & 2 ? 1 : -1,i & 4 ? 1 : -1).normalize());
function gather(ways=[UP]) {
	const lists=ways.map(() => []),p=v3(),set={shade:[],lamps:[],tops:[]}; set.add=(shape,tint,matrix,ink,kind,extra) => {
		p.setFromMatrixPosition(matrix).normalize(); lists[ways.reduce((best,way,i) => (way.dot(p) > ways[best].dot(p) ? i : best),0)].push({shape,tint,matrix,ink,kind,extra});
	}; set.bake=(i=0) => merge(lists[i],set.tops); return set;}
// extra: ink width, kind, the kind's number
function merge(parts,tops) {
	parts.sort((a,b) => !a.ink - !b.ink); // the uninked last: the outline's pass stops short of them
	const tally=(count) => parts.reduce((sum,{shape}) => sum + count(shape),0),points=tally((shape) => shape.attributes.position.count);
	const position=new Float32Array(points*3),normal=position.slice(),extra=position.slice(),tint=new Float32Array(points);
	const index=new Uint32Array(tally((shape) => (shape.index ?? shape.attributes.position).count)),p=v3(),high=v3(),turned=new THREE.Matrix3();
	let at=0,corner=0; for (const part of parts) {
		const {position:P,normal:N}=part.shape.attributes,list=part.shape.index; turned.getNormalMatrix(part.matrix); high.set(0,0,0);
		for (let i=0; i < (list ?? P).count; i++) index[corner++]=at + (list ? list.getX(i) : i); for (let i=0; i < P.count; i++,at++) {
			const own=P.getX(i) + 0.3; // cloth: distance from the pole
			p.fromBufferAttribute(P,i).applyMatrix4(part.matrix).toArray(position,at*3); if (p.lengthSq() > high.lengthSq()) high.copy(p);
			extra.set([part.ink,part.kind,part.kind === SWAY ? max(0,p.length() - part.extra)*0.55 : part.kind === CLOTH ? own : part.extra],at*3);
			p.fromBufferAttribute(N,i).applyMatrix3(turned).normalize().toArray(normal,at*3); tint[at]=part.tint;} tops.push(high.clone());}
	const geometry=new BufferGeometry(); for (const [name,list,size] of [["position",position,3],["normal",normal,3],["extra",extra,3],["tint",tint,1]]) geometry.setAttribute(name,new BufferAttribute(list,size));
	geometry.userData.inked=parts.reduce((sum,{shape,ink}) => sum + (ink ? (shape.index ?? shape.attributes.position).count : 0),0); return geometry.setIndex(new BufferAttribute(index,1));}
function outlined(geometry) {// the same buffers, up to the last inked part
	const {inked}=geometry.userData; if (!(inked < geometry.index.count)) return geometry; const edge=new BufferGeometry().setIndex(geometry.index); for (const name in geometry.attributes) edge.setAttribute(name,geometry.attributes[name]); edge.setDrawRange(0,inked); return edge;}
const quat=new Quaternion(),euler=new THREE.Euler(); const local=(x=0,y=0,z=0,r,s) => new Matrix4().compose(v3(x,y,z),r ? quat.setFromEuler(euler.set(...r)).clone() : new Quaternion(),s === undefined ? ONE : typeof s === "number" ? v3(s,s,s) : v3(...s));
function frameAt(dir,turn=0) {// x east, y up, z south
	const east=v3().crossVectors(UP,dir).normalize(),south=v3().crossVectors(east,dir); return new Matrix4().makeBasis(east,dir,south).multiply(new Matrix4().makeRotationY(turn));}
function stand(set,dir,turn=0,size=1,base=ground(dir)) {// stands one thing on the ground
	const frame=frameAt(dir,turn).setPosition(dir.clone().multiplyScalar(base)).scale(v3(size,size,size));
	const put=(shape,tint,x=0,y=0,z=0,{r,s,ink=1,kind=SOLID,phase=0}={}) =>
		set.add(shape,tint,frame.clone().multiply(local(x,y,z,r,s)),ink,kind,kind === SWAY ? base : phase);
	put.soft=(radius,dark=0.3) => set.shade.push([dir,deg((radius*size)/R),dark]);
	put.lamp=(x,y,z,reach=0.5,kind=0) => set.lamps.push([v3(x,y,z).applyMatrix4(frame),reach*size,kind]); put.frame=frame; // light: glow, pool, gleam on water, turning beam
	put.dir=(x,z) => v3(x,0,z).applyMatrix4(frame).normalize(); return put;}
function plot(set,lat,lon,facing=0) {// a patch of ground, z towards `facing`
	const centre=towards(lat,lon),frame=frameAt(centre,facing),east=v3().setFromMatrixColumn(frame,0),south=v3().setFromMatrixColumn(frame,2);
	const dirAt=(x,z) => centre.clone().multiplyScalar(R).addScaledVector(east,x).addScaledVector(south,z).normalize();
	return Object.assign((x,z,turn=0,size=1,base) => stand(set,dirAt(x,z),facing + turn,size,base),{dir:dirAt,facing});}
/* STANDS, in data-stands as JSON by the name of a place or a spot: { kind, away, site, figures, flags }. A spot shows the building of
   `kind`; a place is taken off by `away`; `site` is a building site in its scaffold; figures and flags, five at most each. */
const scaffold=(o) => {// round a building site: poles, planks behind and at the sides, a striped bar in front, and a crane
	for (const x of [-0.72,0.72]) for (const z of [-0.6,0.6]) o(flat(0.07,z < 0 ? 1.5 : 0.9,0.07),WOOD,x,z < 0 ? 0.72 : 0.42,z,{ink:0.8});
	for (const y of [0.72,1.34]) o(box(1.62,0.09,0.24,0.3),SAND,0,y,-0.6,{ink:0.8}); for (const x of [-0.72,0.72]) o(box(0.2,0.09,1.2,0.3),SAND,x,0.72,0,{ink:0.8});
	o(flat(0.05,1.6,0.05),WOOD,0,0.72,-0.6,{r:[0,0,1.0],ink:0.6}); for (let i=0; i < 8; i++) o(flat(0.2,0.14,0.06),i % 2 ? SNOW : ROOF,-0.7 + i*0.2,0.3,0.84,{ink:0.5});
	for (const x of [-0.62,0.62]) o(flat(0.06,0.4,0.06),INK,x,0.17,0.84,{ink:0});
	o(drum(0.07,2.3,0.06,6),GOLD,1.12,0,0.1); o(box(1.5,0.12,0.12,0.3),GOLD,0.62,2.28,0.1); o(flat(0.3,0.2,0.2),SLATE,1.34,2.28,0.1); o(flat(0.025,0.6,0.025),INK,0,1.95,0.1,{ink:0.4}); o(box(0.3,0.22,0.24,0.2),ACCENT,0,1.56,0.1);};
const pad=(o) => (o(drum(0.95,0.12,0.86,18),SAND,0,-0.04,0),o(ring(0.72,0.035),WALL,0,0.09,0,{r:[PI/2,0,0],ink:0})); // a free spot
const ROUND=[[-0.95,1.1],[0.98,1.05],[-0.36,1.42],[0.42,1.46],[0.02,1.8], [1.48,-0.14],[1.02,-1.02],[0.05,-1.4],[-0.94,-1.02],[-1.48,-0.14]]; // figures, then flags
/* --- The kit. at = plot(set, lat, lon, facing) is a place; o = at(x, z, turn, size) stands a thing; o(shape, TINT.X, x, y, z, { r, s, ink, kind })
   puts a part (y the foot; the middle for ball, box, flat, ring, pill). kind: SWAY, BOB, WINDOW, LIT. o.soft(radius) shades the ground,
   o.lamp(x, y, z, reach, kind) lights the night. Each thing below takes o. A build may be async, awaiting breathe() where it is long. */
function tree(o,leaf=LEAF,near=true) {// near false: far off
	o(drum(0.09,0.45,0.07,near ? 7 : 5),WOOD,0,-0.03,0,{kind:SWAY,ink:0.7}); o(ball(near ? 0.36 : 0.24),leaf,0,0.66,0,{kind:SWAY,s:near ? 1 : 1.5});
	o(ball(near ? 0.22 : 0.11),leaf,0.2,0.9,0.08,{kind:SWAY,s:near ? 1 : 2}); o.soft(0.5);}
function pine(o) { o(drum(0.08,0.26,0.07,5),WOOD,0,-0.03,0,{ink:0.7});
	for (const [r,h,y] of [[0.36,0.46,0.18],[0.29,0.4,0.45],[0.21,0.36,0.7]]) o(drum(r,h,0.02,8),PINE,0,y,0,{kind:SWAY}); o.soft(0.45);}
const rock=(o,s=1) => (o(ball(0.11),ROCK,0,0.05*s,0,{s:[s*2,s*1.45,s*1.7],r:[0.2,random(0,3),0.3]}),o.soft(0.3*s,0.22));
function house(o,roof=ROOF,w=0.78,h=0.5,d=0.66,wall=WALL) {
	o(box(w,h,d,0.12),wall,0,h/2 - 0.02,0); const slope=0.72,rise=Math.tan(slope)*(w/2),length=w/2/cos(slope) + 0.12;
	const gable=once(`gable ${w} ${d}`,() => new THREE.ExtrudeGeometry(new THREE.Shape([[-w/2,0],[w/2,0],[0,rise]].map(([x,y]) => new Vector2(x,y))),{depth:d - 0.02,bevelEnabled:false}));
	o(gable,wall,0,h - 0.02,0.01 - d/2,{ink:0}); for (const side of [-1,1]) o(box(length,0.11,d + 0.16,0.45),roof,side*w*0.26,h + rise*0.5,0,{r:[0,0,-side*slope]});
	o(pill(0.06,d + 0.1),roof,0,h + rise + 0.02,0,{r:[PI/2,0,0],ink:0.7}); o(flat(0.18,0.28,0.05),WOOD,-w*0.18,0.12,d/2,{ink:0.6});
	for (const [x,z,turn] of [[w*0.22,d/2,0],[w/2,0,PI/2],[-w/2,0,PI/2],[w*0.14,-d/2,0]]) {
		o(flat(0.2,0.2,0.04),INK,x,h*0.55,z,{r:[0,turn,0],ink:0}); o(flat(0.15,0.16,0.07),SNOW,x,h*0.55,z,{r:[0,turn,0],kind:WINDOW,ink:0});}
	o.soft(w*0.85); o.lamp(0,0.02,d/2 + 0.25,w*1.1,1); o.lamp(w*0.22,h*0.55,d/2 + 0.06,0.3);}
function tower(o,band=ROOF) {// a lighthouse with a turning beam
	o(drum(0.55,0.22,0.46,9),ROCK,0,-0.06,0); [[0.34,0.31],[0.31,0.28],[0.28,0.26],[0.26,0.23]].forEach(([r,top],i) => o(drum(r,0.42,top,12),i % 2 ? band : WALL,0,0.16 + i*0.41,0));
	o(drum(0.34,0.09,0.34,12),INK,0,1.8,0); o(drum(0.17,0.3,0.17,8),LAMP,0,1.88,0,{kind:LIT,ink:0.7});
	for (let i=0; i < 4; i++) o(flat(0.03,0.3,0.03),INK,cos(i*1.57 + 0.78)*0.18,2.03,sin(i*1.57 + 0.78)*0.18,{ink:0});
	o(drum(0.27,0.3,0.02,12),band,0,2.17,0); o(ball(0.055),GOLD,0,2.5,0); o(flat(0.17,0.27,0.06),SLATE,0,0.3,0.33,{ink:0.6});
	o(ball(0.06),SNOW,0,1.1,0.29,{kind:WINDOW,s:[1,1.4,0.5]}); o.soft(0.75); o.lamp(0,2.03,0,1.1); o.lamp(0,2.03,0,4.2,3);}
function lamp(o) { o(drum(0.035,0.66,0.028,5),INK,0,0,0,{ink:0.5}); o(ball(0.09),GOLD,0,0.72,0,{kind:LIT}); o(drum(0.075,0.05,0.02,7),SLATE,0,0.79,0,{ink:0.4});
	o.soft(0.18,0.2); o.lamp(0,0.72,0,0.55); o.lamp(0,0.02,0,1,1);}
function figure(o,shirt,hat) {// push the result to `arms`: it waves
	for (const x of [-0.06,0.06]) o(pill(0.04,0.1),INK,x,0.08,0,{ink:0}); o(pill(0.12,0.1),shirt,0,0.29,0); o(ball(0.11),SKIN,0,0.53,0);
	for (const x of [-0.04,0.04]) o(flat(0.026,0.03,0.01),INK,x,0.54,0.108,{ink:0}); o(dome(0.118),hat,0,0.57,0);
	o(drum(0.15,0.025,0.15,9),hat,0,0.562,0,{ink:0.6}); o(pill(0.035,0.14),shirt,-0.15,0.27,0,{r:[0,0,-0.35],ink:0.7}); o.soft(0.25,0.28);
	return {frame:o.frame.clone().multiply(local(0.14,0.38,0)),shirt};}
function boat(o,hull,sail) { o(pill(0.2,0.42),hull,0,0.07,0,{r:[PI/2,0,0],s:[1,1,0.62],kind:BOB}); o(box(0.32,0.05,0.6,0.4),WOOD,0,0.17,0,{kind:BOB,ink:0.6});
	o(drum(0.022,0.82,0.018,5),WOOD,0,0.16,0.04,{kind:BOB,ink:0.6}); o(drum(0.3,0.56,0.015,3),sail,0.02,0.36,-0.08,{s:[0.14,1,1],kind:BOB});
	o(flat(0.02,0.1,0.16),ACCENT,0,1.0,0.12,{kind:BOB,ink:0.5}); o(ball(0.055),LAMP,0,0.27,-0.34,{kind:WINDOW,ink:0.4}); o.lamp(0,0.27,-0.34,0.4); o.lamp(0,0.02,-0.62,0.34,2);}
function fence(at,from,to,z) {// pickets along x
	for (let x=from; x <= to; x+=0.25) {
		const o=at(x,z + sin(x*1.3)*0.08); o(box(0.07,0.24,0.05,0.45),WALL,0,0.1,0,{ink:0.6}); o(flat(0.25,0.035,0.03),WALL,0.125,0.13,0,{ink:0});}}
// --- The railway: a great circle about `axis`, bridging water.
const railFrames=(axis) => { const east=v3().crossVectors(UP,axis).normalize(),north=v3().crossVectors(axis,east); return (angle,lift=LIFT) => {
		const up=east.clone().multiplyScalar(cos(angle)).addScaledVector(north,-sin(angle)),ahead=v3().crossVectors(up,axis).normalize();
		return new Matrix4().makeBasis(ahead,up,v3().crossVectors(ahead,up)).setPosition(up.multiplyScalar(R + lift));};};
function railway(set,onRail) { for (let i=0; i < 120; i++) {
		const frame=onRail((i/120)*TAU,0),wet=terrain(v3().setFromMatrixPosition(frame).normalize()).sea;
		const put=(shape,tint,x,y,z,ink=0) => set.add(shape,tint,frame.clone().multiply(local(x,y,z)),ink,SOLID,0);
		put(flat(0.12,0.04,0.46),WOOD,0,LIFT - 0.02,0); for (const z of [-0.13,0.13]) put(flat(0.53,0.03,0.035),ROCK,0,LIFT + 0.012,z); if (wet < 0.45) continue;
		put(box(0.56,0.1,0.62),SAND,0,LIFT - 0.085,0,0.45); if (i % 3 === 0) put(drum(0.14,0.3,0.11,6),ROCK,0,SEA_LEVEL - 0.1,0,0.9);
		for (const z of [-0.29,0.29]) if (i % 2 === 0) put(flat(0.04,0.17,0.04),WALL,0,LIFT - 0.05,z,0.5);}}
const train=(o) => {// ahead towards x
	const wheel=(r,wide,x,z) => o(drum(r,wide,r,8),INK,x,r,z,{r:[PI/2,0,0],ink:0.5}); o(box(0.62,0.08,0.34,0.3),INK,0,0.1,0);
	o(drum(0.16,0.36,0.16,10),ROOF,-0.06,0.27,0,{r:[0,0,-PI/2]}); o(box(0.24,0.36,0.34,0.2),SLATE,-0.18,0.32,0); o(box(0.31,0.07,0.4,0.4),ROOF,-0.18,0.53,0);
	o(flat(0.1,0.13,0.36),SNOW,-0.16,0.36,0,{kind:WINDOW,ink:0.4}); o(drum(0.055,0.2,0.08,7),INK,0.18,0.36,0); o(dome(0.075),GOLD,0.03,0.41,0);
	o(drum(0.13,0.14,0.02,4),GOLD,0.34,0.14,0,{r:[0,0,-PI/2]}); o(ball(0.05),LAMP,0.31,0.29,0,{kind:LIT});
	for (const x of [-0.19,0.03,0.21]) for (const z of [-0.18,0.18]) wheel(0.085,0.05,x,z - 0.025); for (const [x,body,roof] of [[-0.62,WALL,ROOF],[-1.17,GOLD,SLATE]]) {
		o(box(0.44,0.24,0.32,0.2),body,x,0.26,0); o(box(0.48,0.08,0.37,0.45),roof,x,0.41,0); for (const w of [-0.11,0.11]) o(flat(0.12,0.1,0.34),SNOW,x + w,0.28,0,{kind:WINDOW,ink:0.4});
		for (const w of [-0.13,0.13]) for (const z of [-0.17,0.17]) wheel(0.072,0.045,x + w,z - 0.022);}};
const cloud=(o) => [[0.62,0,0,0],[0.42,0.62,-0.08,0.05],[0.46,-0.6,-0.06,0],[0.34,0.2,0.36,0.05],[0.26,1.02,-0.18,0]].forEach(([r,x,y,z]) => o(ball(r),CLOUD,x,y,z,{s:[1,0.78,1]}));
const flag=(o) => { o(drum(0.035,1.25,0.03,6),WOOD,0,-0.05,0); o(ball(0.07),GOLD,0,1.24,0); o(once("cloth",() => new THREE.BoxGeometry(0.6,0.36,0.05,8,1,1)),ACCENT,0.33,1.0,0,{kind:CLOTH});};
const sunShape=(o) => { o(ball(0.55),GOLD,0,0,0,{kind:SKY}); for (let i=0; i < 9; i++) o(pill(0.07,0.16),GOLD,-sin(i*(TAU/9))*0.92,cos(i*(TAU/9))*0.92,0,{r:[0,0,i*(TAU/9)],kind:SKY});};
const moonShape=(o) => { o(ball(0.5),SNOW,0,0,0,{kind:SKY}); for (const [x,y,r] of [[-0.18,0.14,0.13],[0.2,-0.08,0.09],[-0.03,-0.24,0.07]]) o(ball(r),ROCK,x,y,0.45,{s:[1,1,0.3],kind:SKY,ink:0.4});};
function shapeOf(build) {// what moves casts no shade and lights no pool of its own
	const set=gather(),put=(shape,tint,x,y,z,{r,s,ink=1,kind=SOLID,phase=0}={}) => set.add(shape,tint,local(x,y,z,r,s),ink,kind,phase);
	build(Object.assign(put,{soft() {},lamp() {},frame:new Matrix4(),dir:(x,z) => v3(x,0,z).normalize()})); return set.bake();}
const KIT={
	THREE,R,LOOP,TINT,SOLID,WINDOW,SWAY,BOB,LIT,CLOTH,SEA_LEVEL,towards,random,local,frameAt,stand,plot,breathe,ground:(d) => ground(d),land:(d) => terrain(d,true),
	drum,ball,dome,box,flat,ring,pill,lathe,once,tree,pine,rock,house,tower,lamp,figure,boat,fence,spring:(value,damping) => spring(value,damping),};
/* A world. places (keyboard order): at, flag [x, z], facing (turn or spot), build(at, arms, actors), which may return act(state, seconds, calm)
   for data-<name>. spots { name: [lat, lon] } are free ground, and kinds { name: build(o) } what may stand there (data-stands). actors(o => o(...), count) is an InstancedMesh in planet space: setMatrixAt(i,
   spot.frame.clone().multiply(kit.local(x, y, z))) with spot = at(x, z), then instanceMatrix.needsUpdate. seas [lat, lon, radius]; hills [lat, lon, radius, height, flat]; routes; rail axis;
   around(set, arms) returns steps; movers() returns [{ build, count, sky, shadow, pose(i, seconds) }]. */
export const pattern=(kit) => ({
	places:{ square:{at:[3,-26], flag:[1.2,0.3], build(at,arms) {
			kit.house(at(-0.5,-0.3,0.3)); kit.house(at(0.6,-0.2,-0.4),TINT.SLATE); kit.tree(at(1.2,0.5)); kit.lamp(at(0,0.6)); arms.push(kit.figure(at(0.2,0.8),TINT.GOLD,TINT.ROOF));}},},
	seas:[[-24,-54,27],[4,172,48]], hills:[[36,16,12,0.4,6]], routes:[["square",[36,16]]], rail:[60,14], spots:{green:[16,8]}, kinds:{cottage:(o) => kit.house(o,TINT.GOLD)},
	around:(set) => [() => { for (let i=0; i < 160; i++) {
			const dir=kit.towards(kit.random(-55,65),kit.random(-180,180)),here=kit.land(dir);
			if (here.sea < 0.3) (i % 3 ? kit.tree : kit.pine)(kit.stand(set,dir),undefined,false);}}],});
// --- LINE: the body inside out, pushed out by a width on the screen (BEHIND: silhouette only).
const VERTEX = `
attribute float tint; attribute vec3 extra; uniform float time,ink; uniform vec2 size; uniform vec3 lean; uniform mat4 unturn;
varying vec3 vAt,vHome,vNormal; varying float vTint,vKind; void main() { mat4 place=modelMatrix;
	#ifdef USE_INSTANCING
	place=modelMatrix*instanceMatrix;
	#endif
	vec4 at=place*vec4(position,1.0); vec3 n=normalize(mat3(place)*normal); float beat=time*1.5708;
	if (abs(extra.y-2.0)<0.5) at.xyz+=(lean+vec3(sin(beat+at.x*1.7),0.0,cos(beat+at.z*1.3))*0.035)*extra.z*extra.z;
	if (abs(extra.y-3.0)<0.5) at.xyz+=normalize(at.xyz)*sin(beat*2.0+extra.z)*0.035;
	if (abs(extra.y-5.0)<0.5) at.xyz+=normalize(mat3(place)*vec3(0.0,0.0,1.0))*sin(beat*4.0-extra.z*8.0)*extra.z*0.16; vAt=at.xyz;
	vHome = (unturn * at).xyz; // on the planet itself, unturned
	vNormal=n; vTint=tint; vKind=extra.y; gl_Position=projectionMatrix*viewMatrix*at;
	#ifdef LINE
	vec2 out2=(mat3(viewMatrix)*n).xy*vec2(projectionMatrix[0][0],projectionMatrix[1][1])*size;
	gl_Position.xy+=normalize(out2+1e-5)*extra.x*ink*clamp(length(place[0].xyz)*3.0-0.1,0.0,1.0)*2.0/size*gl_Position.w;
	#ifdef BEHIND
	gl_Position.z+=0.0017*gl_Position.w;
	#endif
	#endif
}`;
// The ground reads `map` (sea, meadow, path, shade), painted once.
const FRAGMENT = `
uniform sampler2D atlas,map; uniform vec3 sun; uniform float time,ink; varying vec3 vAt,vHome,vNormal; varying float vTint,vKind;
vec3 tone(int i) { return texelFetch(atlas,ivec2(i,0),0).rgb; }
float over(float edge,float x) { float w=fwidth(x)*0.7+1e-5; return smoothstep(edge-w,edge+w,x); } void main() {
	#ifdef LINE
	gl_FragColor=vec4(tone(INK),ALPHA);
	#else
	vec3 n=normalize(vNormal); vec3 base=tone(int(vTint+0.5)); float open=1.0;
	#ifdef GROUND
	vec3 d=normalize(vHome); vec4 f=texture(map,vec2(atan(d.x,d.z)/6.28318+0.5,asin(clamp(d.y,-1.0,1.0))/3.14159+0.5));
	float wide=fwidth(f.r)+1e-5; base=mix(tone(LAND),tone(MEADOW),over(0.5,f.g)); base=mix(base,tone(SAND),max(over(0.5,f.b),over(0.27,f.r)));
	vec3 water=mix(tone(SEA),tone(DEEP),over(0.86,f.r)); float foam=abs(f.r-0.645-0.05*sin(time*1.5708));
	water=mix(water,tone(FOAM),1.0-smoothstep(ink*0.5,ink*0.5+1.0,foam/wide)); base=mix(base,water,over(0.5,f.r));
	base=mix(base,tone(INK),1.0-smoothstep(ink*0.36,ink*0.36+1.0,abs(f.r-0.5)/wide));
	#endif
	vec3 to=normalize(cameraPosition-vAt); float facing=clamp(dot(n,to),0.0,1.0);
	#ifdef GROUND
	open=f.a*mix(0.84,1.0,smoothstep(0.0,0.55,facing))*(0.94+0.1*dot(n,sun));
	#endif
	float day=smoothstep(-0.2,0.14,dot(normalize(vAt),sun)); float lit=smoothstep(-0.02,0.09,dot(n,sun)); vec3 c=base*mix(tone(SHADE),tone(SUNLIGHT)*1.04,lit);
	#ifndef GROUND
	if (vTint>2.5) c+=smoothstep(0.972,0.99,dot(reflect(-sun,n),to))*lit*0.16;
	#endif
	c += pow(1.0 - facing, 3.0) * 0.13 * tone(CLOUD); c *= mix(vec3(1.0), vec3(1.16, 0.83, 0.7), smoothstep(0.55, 0.0, abs(day - 0.45))); // dusk
	// Night: blue-violet, a high moon on the left rimming.
	vec3 moonward=normalize((vec4(-0.55,0.65,0.3,0.0)*viewMatrix).xyz); float moon=smoothstep(0.0,0.12,dot(n,moonward));
	float value=dot(base,vec3(0.21,0.72,0.07)); vec3 dark=mix(tone(NIGHT)*(0.25+1.4*value),base*tone(NIGHT)*2.6,0.35)*(0.72+0.6*moon);
	dark+=tone(CLOUD)*(pow(1.0-facing,2.5)*(0.1+0.3*moon)+moon*0.02); float glint=smoothstep(0.95,0.99,dot(reflect(-moonward,n),to))*0.22;
	#ifdef GROUND
	glint*=over(0.5,f.r);
	#endif
	dark+=tone(CLOUD)*glint; c=mix(dark,c,day); if (abs(vKind-1.0)<0.5) c=mix(c,tone(LAMP),0.97*(1.0-day));
	if (abs(vKind-4.0)<0.5) c=tone(LAMP)*mix(1.15,0.96,day); if (abs(vKind-6.0)<0.5) c=base*(0.9+0.16*facing); gl_FragColor=vec4(c*open,1.0);
	#endif
	#include <colorspace_fragment>
}`;
// Lights and stars, one additive draw. kind 0 glow, 1 pool, 2 gleam, 3 beam, 4 star off the words.
const GLOW_VERTEX = `
attribute vec3 spot; attribute vec2 look; uniform vec3 sun; uniform mat4 planetAt; uniform float time,night; uniform vec4 disc; uniform vec2 size,hush;
varying vec2 vUv; varying float vKind,vNight; void main() { vUv=position.xy; vKind=look.y; if (look.y>3.5) { vec2 at=disc.xy+vec2(cos(spot.x),-sin(spot.x))*disc.z*spot.y;
		vNight=night*step(hush.x,at.x)+night*(1.0-step(hush.x,at.x))*step(hush.y,at.y); at+=position.xy*look.x*vNight*disc.w/1200.0;
		gl_Position=vec4(at.x/size.x*2.0-1.0,1.0-at.y/size.y*2.0,0.999,1.0); return; }
	vec3 n=normalize(spot),east=normalize(cross(vec3(0.0,1.0,0.0),n)),south=cross(east,n);
	vNight=1.0-smoothstep(-0.2,0.14,dot(normalize((planetAt*vec4(spot,1.0)).xyz),sun)); float reach=look.x*vNight; vec3 lay=vec3(0.0);
	if (look.y>0.5 && look.y<1.5) lay=(east*position.x+south*position.y)*reach;
	if (look.y>1.5 && look.y<2.5) lay=(east*position.x*0.42+south*position.y*1.5)*reach; if (look.y>2.5) {
		float a=time*0.785398,along=position.x*0.5+0.5; vec3 way=east*cos(a)+south*sin(a),side=south*cos(a)-east*sin(a);
		lay=(way*along+side*position.y*along*0.16)*reach; vUv=vec2(along,position.y); } vec4 seen=viewMatrix*planetAt*vec4(spot+lay,1.0);
	if (look.y<0.5) { seen.xy+=position.xy*reach; seen.z+=0.6; } gl_Position=projectionMatrix*seen;
}`;
const GLOW_FRAGMENT = `
uniform sampler2D atlas; varying vec2 vUv; varying float vKind,vNight; void main() { float r=length(vUv),a=max(0.0,1.0-r);
	a*=a*(vKind<0.5?0.36:vKind<1.5?0.3:0.45); if (vKind>2.5) a=(1.0-vUv.x)*(1.0-vUv.y*vUv.y)*0.34;
	if (vKind>3.5) a=smoothstep(1.0,0.7,pow(abs(vUv.x),0.55)+pow(abs(vUv.y),0.55)); gl_FragColor=vec4(texelFetch(atlas,ivec2(LAMP,0),0).rgb*a*vNight,0.0);
	#include <colorspace_fragment>
}`;
let paint;
function colour(value) {paint ??= Object.assign(document.createElement("canvas").getContext("2d",{willReadFrequently:true}),{globalCompositeOperation:"copy"});
	paint.fillStyle = "black"; paint.fillStyle=value; paint.fillRect(0,0,1,1); return paint.getImageData(0,0,1,1).data;}
const millis=(value,fallback) => (!value ? fallback : /ms\s*$/.test(value) ? +value.trim().slice(0,-2) : +value.trim().slice(0,-1)*1000);
export function stage(world=pattern,{small=false}={}) {
	seed=7; fine=small ? 0.64 : 1; made.clear(); const atlas=new DataTexture(new Uint8Array(32*4),32,1); atlas.colorSpace=THREE.SRGBColorSpace;
	const painted=new Uint8Array(512*256*4),map=new DataTexture(painted,512,256); Object.assign(map,{magFilter:LinearFilter,minFilter:LinearFilter,wrapS:THREE.RepeatWrapping});
	const scene=new THREE.Scene(),planet=new Group(),camera=new THREE.PerspectiveCamera(30,1,1,160); scene.add(planet); const shared=Object.fromEntries(Object.entries({
		atlas,map,sun:v3(0,0,1),time:0,ink:2,size:new Vector2(1,1),lean:v3(),unturn:new Matrix4(),planetAt:planet.matrixWorld,night:0,disc:new THREE.Vector4(),hush:new Vector2(),
	}).map(([name,value]) => [name,{value}])); const materials=[]; const shader=(vertexShader,fragmentShader,extra={},defines={}) => {
		materials.push(new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms:shared,defines:{...TINT,ALPHA:"1.0",...defines},...extra})); return materials.at(-1);
	}; const back={side:THREE.BackSide}; const body=shader(VERTEX,FRAGMENT),lines=shader(VERTEX,FRAGMENT,back,{LINE:""}),rim=shader(VERTEX,FRAGMENT,back,{LINE:"",BEHIND:""});
	const draw=(geometry,parent=planet,count=0,outline=lines,fill=body) => { const [both,line]=[[fill,geometry],[outline,outlined(geometry)]].map(([look,shape]) => {
			const mesh=count ? new InstancedMesh(shape,look,count) : new Mesh(shape,look); mesh.frustumCulled=false; parent.add(mesh); return mesh;
		}); if (count) line.instanceMatrix=both.instanceMatrix; both.line=line; both.show=(on) => (both.visible=line.visible=on);
		both.pose=(matrix) => [both,line].forEach((mesh) => ((mesh.matrixAutoUpdate=false),mesh.matrix.copy(matrix),(mesh.matrixWorldNeedsUpdate=true))); return both;};
	const out={scene,planet,camera,shared,atlas,map,materials,arms:[],places:{},sides:[],others:[],lamps:[],acts:[]}; out.build=async () => {
		await breathe(); const spec=world(KIT); terrain=landscape(spec); const onRail=(out.onRail=railFrames(towards(...spec.rail)));
		const cut=small ? 26 : 34,globe=new THREE.BoxGeometry(2,2,2,cut,cut,cut);
		const {position,normal}=globe.attributes,extra=new Float32Array(position.count*3),p=v3(),dirs=[],wet=[]; for (let i=0; i < position.count; i++) {
			if (i % 128 === 0) await breathe();
			const dir=p.fromBufferAttribute(position,i).normalize().clone(),here=terrain(dir); dirs.push(dir); wet.push(here.sea); extra.set([1.25,0,0],i*3);
			p.multiplyScalar(R + here.height).toArray(position.array,i*3);}
		globe.computeVertexNormals(); for (let i=0; i < position.count; i++) if (wet[i] > 0.45 || p.fromBufferAttribute(normal,i).dot(dirs[i]) > 0.985) dirs[i].toArray(normal.array,i*3);
		globe.setAttribute("extra",new BufferAttribute(extra,3)); globe.setAttribute("tint",new BufferAttribute(new Float32Array(position.count),1));
		lap("globe"); const turns=Array.from({length:512},(_,i) => rad(((i + 0.5)/512)*360 - 180)),east=turns.map(sin),front=turns.map(cos);
		const pixel=(i,j,to=v3()) => {const up=rad(((j + 0.5)/256)*180 - 90),out=cos(up); return to.set(out*east[(i + 512) % 512],sin(up),out*front[(i + 512) % 512]);},dir=v3(); for (let j=0; j < 256; j++) {
			for (let i=0; i < 512; i++) {const here=terrain(pixel(i,j,dir),true,true),o=(j*512 + i)*4; painted[o]=here.sea*255; painted[o + 1]=here.meadow*255; painted[o + 2]=here.path*255; painted[o + 3]=255;}
			await breathe();}
		lap("ground picture"); const shade=[],keep=(set) => (shade.push(...set.shade),out.lamps.push(...set.lamps)); for (const [name,place] of Object.entries(spec.places)) {
			const group=new Group(),set=gather(),dir=towards(...place.at); group.matrixAutoUpdate=false; planet.add(group);
			out.places[name]={...place,group,dir,tops:set.tops}; await breathe(); const at=plot(set,...place.at,Array.isArray(place.facing) ? facing(place.at,place.facing) : place.facing);
			const act=await place.build(at,out.arms,(build,count=1) => draw(shapeOf(build),group,count)); if (act) out.acts.push([name,act]); await breathe(); draw(set.bake(),group);
			set.tops.sort((a,b) => b.length() - a.length()).splice(60); keep(set); await breathe();}
			out.sites=[...Object.entries(spec.places).map(([name,{at,facing:to}]) => ({name,place:out.places[name],at,turn:Array.isArray(to) ? facing(at,to) : to})),
				...Object.entries(spec.spots ?? {}).map(([name,at]) => ({name,at,turn:0}))].map((site) => {// each with its footing, and where its figures and flags stand
				const dir=towards(...site.at),high=terrain(dir).height,here=plot(null,...site.at,site.turn),frame=frameAt(dir,site.turn).setPosition(dir.clone().multiplyScalar(R + high)).scale(v3(1.4,1.4,1.4));
				return {...site,dir,high,frame,round:ROUND.map(([x,z]) => {const to=here.dir(x,z); return {dir:to,high:terrain(to).height};})};});
			out.kinds=[]; for (const [kind,build] of Object.entries(spec.kinds ?? {})) {out.kinds.push([kind,draw(shapeOf(build),planet,out.sites.length)]); await breathe();}
		lap("places"); const rest=gather(WAYS); railway(rest,onRail); await breathe(); for (const step of spec.around(rest,out.arms)) {step(); await breathe();}
		lap("surroundings"); for (const [i,way] of WAYS.entries()) {out.sides.push([way,draw(rest.bake(i))]); await breathe();} keep(rest); lap("merging");
		const sun=towards(...STATIONS[0].sun),away=(dir) => sun.clone().negate().addScaledVector(dir,sun.dot(dir)).normalize(); // Shade under each thing, fainter away from the sun.
		for (const [dir,reach,dark] of shade.flatMap(([dir,reach,dark]) => [[dir,reach,dark],[dir.clone().addScaledVector(away(dir),rad(reach)).normalize(),reach,dark*0.6]])) {
			await breathe();
			const lat=deg(Math.asin(clamp(dir.y,-1,1))),lon=deg(atan2(dir.x,dir.z)),span=reach*1.35,across=span/max(0.2,cos(rad(lat)));
			for (let j=floor(((lat - span + 90)/180)*256); j <= ((lat + span + 90)/180)*256; j++)
				for (let i=floor(((lon - across + 180)/360)*512); i <= ((lon + across + 180)/360)*512; i++)
					if (j >= 0 && j <= 255) painted[(j*512 + ((i + 512) % 512))*4 + 3]*=1 - dark*smoothstep(1.35 - degrees(pixel(i,j),dir)/reach,0,0.8);}
		map.needsUpdate=true; draw(globe,planet,0,lines,shader(VERTEX,FRAGMENT,{},{GROUND:""})); lap("shade"); await breathe();
		out.others=(spec.movers?.() ?? []).map(({build,count=1,...one}) => ({...one,count,mesh:draw(shapeOf(build),planet,count)})); await breathe();
		const moving=(build,count,parent=planet,outline) => draw(shapeOf(build),parent,count,outline); const shadows=new InstancedMesh(
			new THREE.CircleGeometry(1,12).rotateX(-PI/2), shader(VERTEX,FRAGMENT,{transparent:true,depthWrite:false},{LINE:"",ALPHA:"0.24"}),
			out.others.reduce((sum,one) => sum + (one.shadow ? one.count : 0),6 + out.sites.length),
		); shadows.frustumCulled=false; planet.add(shadows); out.movers={ trains:moving(train,2), puffs:moving((o) => o(ball(0.14),CLOUD),14),
			arms:moving((o) => (o(pill(0.035,0.14),SNOW,0,0.09,0,{ink:0.7}),o(ball(0.042),SKIN,0,0.2,0,{ink:0.6})),out.arms.length),
				flags:moving(flag,out.sites.length*5), scaffolds:moving(scaffold,out.sites.length), pads:moving(pad,out.sites.length), halos:moving((o) => o(ring(1.2,0.11),ACCENT,0,0.1,0,{r:[PI/2,0,0]}),out.sites.length),
				folk:moving((o) => figure(o,GOLD,ROOF),out.sites.length*3), pals:moving((o) => figure(o,SLATE,ACCENT),out.sites.length*2), clouds:moving(cloud,10,scene,rim), sun:moving(sunShape,0,scene), moon:moving(moonShape,0,scene), shadows,}; await breathe();
		const stars=Array.from({length:70},(_,i) => [v3((i/70)*TAU*7.3,random(1.07,1.55),0),random(2.5,6),4]); // trains' lamps last
		const lights=[...out.lamps,...stars,[v3(0,R + 1,0),0.6,0],[v3(0,R + 1,0),0.6,0]];
		const discs=new THREE.InstancedBufferGeometry(),each=(get,size) => new THREE.InstancedBufferAttribute(new Float32Array(lights.flatMap(get)),size);
		discs.setAttribute("position",new BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3)); discs.setIndex([0,1,2,0,2,3]);
		discs.setAttribute("spot",each(([at]) => at.toArray(),3)); discs.setAttribute("look",each(([,reach,kind]) => [reach,kind],2)); discs.instanceCount=lights.length;
		const adding={transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:OneFactor,blendDst:OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:OneFactor};
		out.glows=new Mesh(discs,shader(GLOW_VERTEX,GLOW_FRAGMENT,adding)); out.glows.frustumCulled=false; scene.add(out.glows); lap("movers and lights");
	}; return out;}
function facing([lat,lon],to) {// turns a place towards a spot
	const frame=frameAt(towards(lat,lon)),way=towards(...to).sub(towards(lat,lon)); return atan2(way.dot(v3().setFromMatrixColumn(frame,0)),way.dot(v3().setFromMatrixColumn(frame,2)));}
export function light(set) {return (tokens) => {
		tokenNames.forEach((name,i) => {const value=tokens[name];
			if (i < 24) set.atlas.image.data.set(colour(value || "grey"),i*4); else if (name === "scheme") set.nightly=value === "dark";
			else set.times[name]=millis(value,800); }); set.atlas.needsUpdate=true;};}
function spring(value=0,damping=1) { return {value, speed:0,
		step(to,seconds,dt) { const k=(5/seconds) ** 2; for (let left=dt; left > 0; left-=1/120) {
				const h=min(left,1/120); this.speed+=((to - this.value)*k - this.speed*2*damping*Math.sqrt(k))*h; this.value+=this.speed*h;}
			return this.value;}, set(to) {[this.value,this.speed]=[to,0];},};}
const wrap=(angle) => angle - TAU*Math.round(angle/TAU);
// Each sign (w by h, foot 12 above x, y; `far`: on the rim) goes clear of `words` ([left, top, right, bottom]), other signs, and the bar,
// a small step at most and never nearer another place: else it is `shy`.
export function lay(signs,words,width,height,top=84) {
	const boxed=(s,[x,y]) => [x - s.w/2,y - 12 - s.h,x + s.w/2,y - 12],clash=([a,b,c,d],[l,t,r,u]) => a < r + 8 && c > l - 8 && b < u + 8 && d > t - 8;
	const on=(s,x,y) => [clamp(x,s.w/2 + 8,max(s.w/2 + 8,width - s.w/2 - 8)),clamp(y,top + s.h,max(top + s.h,height - 16))];
	const taken=[...words],places=signs.filter((s) => !s.far).map((s) => [s,s.x,s.y]);
	for (const s of [...signs].sort((a,b) => !!a.far - !!b.far || (b.rank ?? 0) - (a.rank ?? 0) || b.y - a.y)) {
		const [x,y]=s.far ? on(s,s.x,s.y) : [s.x,s.y],free=([px,py]) => abs(px - x) <= s.w/2 + 8 && py - y <= s.h*1.5 && y - py <= s.h*0.75 // down is over its own place; a far one was brought in first
			&& on(s,px,py).join() === [px,py].join() && !taken.some((b) => clash(boxed(s,[px,py]),b)) && (s.far || places.every(([o,ox,oy]) => o === s || hypot(px - x,py - y) < hypot(px - ox,py - oy)));
		const cost=([px,py,side]) => hypot(px - x,py - y) - (side === s.was ? 16 : 0); // the side it stepped to before, while nearly as near
		const past=taken.flatMap(([l,t,r,u]) => [[l - 8 - s.w/2,y,0],[r + 8 + s.w/2,y,1],[x,t + 4,2],[x,u + 20 + s.h,3]]).sort((a,b) => cost(a) - cost(b)),spot=[on(s,x,y),...past].find(free);
		s.shy=!spot; [s.x,s.y]=spot ?? on(s,x,y); if (spot) {s.was=spot[2]; taken.push(boxed(s,spot));}}
	for (const s of signs) {const [l,t,r,b]=boxed(s,[s.x,s.y]); // what a sign says, 200 by 52, comes out on a side with nothing in the way
		const tags=[["over",s.x - 100,t - 64],["right",r + 12,(t + b)/2 - 26],["left",l - 212,(t + b)/2 - 26],["under",s.x - 100,b + 16]];
		s.side=(tags.find(([,x,y]) => x >= 0 && y >= top && x + 200 <= width && y + 52 <= height && !taken.some((box) => clash([x,y,x + 200,y + 52],box))) ?? tags[t - 64 < top ? 3 : 0])[0];}
	return signs;}
export async function mount(container, tokens) {
	const world=container.world ?? (container.dataset.world === undefined ? pattern : await new Promise((given) => container.addEventListener("world",() => given(container.world),{once:true})));
	lap(); const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:"high-performance"}); await breathe();
	const set=stage(world,{small:min(window.innerWidth,window.innerHeight) < 600}); const times=(set.times={}),relit=light(set),data=container.dataset;
	const relight=(next) => (relit(next),container.toggleAttribute("data-nightly",!!set.nightly)); relight(tokens); lap("renderer"); await set.build(); await breathe(); // a dark look lives by night
	const {scene,planet,camera,shared,movers,arms,sites}=set; let stands={},told,laid=false; const here=(site) => stands[site.name] ?? {};
	const standing=(site) => (site.place ? !here(site).away : !!here(site).kind);
	const story=container.closest("[data-story]") ?? container.parentElement,screens=[...story.querySelectorAll(":scope > section")],orbit=story.querySelector("[data-orbit]");
	const scrolled=() => screens.slice(1).reduce((sum,screen) => sum + clamp(1 - screen.getBoundingClientRect().top/window.innerHeight,0,1),0);
	const pins=sites.map(({name}) => ({name,w:0,h:0}));
	const words=screens.map((screen) => screen.querySelector("[data-clear]")),marked=() => [...(screens[0] ?? story).querySelectorAll("[data-clear]")]; let kept=marked(),boxes=[],width=1,height=1,tall=false,time=0,frame=0,began,held=false,scale=1,aired=-1,freely=1;
	let clears=[],radius=1,middle={x:0,y:0},night=0; for (const site of sites) Object.assign(site,{up:spring(0,0.6),built:spring(1,0.7),flags:spring(0,0.6),folk:spring(0,0.7),hop:spring(0,0.55),lift:spring(0,0.55),tops:site.place?.tops ?? [site.dir.clone().multiplyScalar(R + site.high + 1.3)]});
	const at=spring(scrolled()),shut=spring(0),turned=spring(0),hour=spring(0); const spin={yaw:spring(0),pitch:spring(0),speed:0,held:null},pointer={x:-999,y:-999};
	const orient=new Quaternion(),tip=new Quaternion(),m=new Matrix4(),p=v3(),q=v3(),seen=v3(),size3=v3(),sunHome=v3();
	const stationAt=(where) => clamp(where,0,STATIONS.length - 1),clearAt=(where) => clears[clamp(Math.round(where),0,clears.length - 1)]; const measure=() => {
		clears=words.map((el) => el && {right:el.offsetLeft + el.offsetWidth,bottom:el.offsetTop + el.offsetHeight}); if (orbit) kept=marked(); // a page with a box may change which they are
		boxes=kept.map((el) => {const a=el.getBoundingClientRect(),b=(screens[0] ?? container).getBoundingClientRect(); return [a.left - b.left,a.top - b.top,a.right - b.left,a.bottom - b.top];});
		for (const pin of pins) if (pin.element?.isConnected) [pin.w,pin.h]=[pin.element.offsetWidth,pin.element.offsetHeight];
	}; const project=(point) => {seen.copy(point).project(camera); return [(seen.x + 1)*width*0.5,(1 - seen.y)*height*0.5];};
	const room=(where,onPlanet) => {// nothing in the sky covers words
		const clear=clearAt(at.value); if (!clear || freely <= 0) return 1; const [x,y]=project(onPlanet ? q.copy(where).applyMatrix4(planet.matrixWorld) : where);
		return mix(1,smoothstep(hypot(max(0,x - clear.right),max(0,y - clear.bottom)),30,150),freely);};
	const framed=(i) => {// in the page's box, where it gives one; else a station framed clear of its words
		if (orbit) {const box=orbit.getBoundingClientRect(),home=container.getBoundingClientRect();
			return {lat:0,lon:0,up:0,r:max(1,min(box.width,box.height)/2),x:box.left - home.left + box.width/2,y:box.top - home.top + box.height/2};}
		const s=STATIONS[i],clear=clears[i],base=min(height*(tall ? 0.42 : 0.57),width*(tall ? 0.66 : 0.36));
		const [across,down]=tall ? s.tall : s.wide; let r=base*s.near,x=across*width,y=down*height; if (clear && tall) y=max(y,clear.bottom + (i ? r*1.08 + 20 : r*1.04 + 96));
		else if (clear && i) r=min(r,(x - clear.right - 24)/1.05); // wide: later screens shrink the world
		else if (clear) x=max(x,clear.right + r*1.08 + 20);
		return {lat:s.lat,lon:s.lon,up:s.up,r,x,y};}; const view=(where) => {
		const from=max(0,min(STATIONS.length - 2,floor(where))),to=min(from + 1,STATIONS.length - 1),way=smoothstep(where - from,0.04,0.96); const a=framed(from),b=framed(to),of=(key) => mix(a[key],b[key],way);
		return {from,to,way,lat:of("lat"),lon:a.lon + deg(wrap(rad(b.lon - a.lon)))*way,up:of("up"),r:of("r"),x:of("x"),y:of("y")};};
	const step=(dt) => {
		const still=calm(),move=(times["duration-move"] ?? 750)/1000,far=(times["duration-scene"] ?? 1400)/1000;
		const ease=(s,to,seconds) => (still || abs(to - s.value) < 1e-3 ? (s.set(to),to) : s.step(to,seconds,dt));
		const face=data.face,done=(data.flags || "").split(","),where=ease(at,scrolled(),move),close=ease(shut,+(data.close || 0),far*0.8);
		ease(turned,+(data.turn || 0),move); ease(hour,+(data.hour || 0),far);
		if (data.stands !== told) {told=data.stands; try {stands=JSON.parse(told || "{}") ?? {};} catch {stands={};}}
		for (const site of sites) {const {kind,site:unbuilt,figures=0,flags=0}=here(site),up=+standing(site),built=+!unbuilt; site.kind=kind ?? site.kind;
			if (laid && ((built && !site.was) || (up && !site.stood))) site.hop.speed+=4; [site.was,site.stood]=[built,up]; // it hops as it is finished or set down
			if (!laid) {site.up.set(up); site.built.set(built); site.folk.set(figures);}
			ease(site.up,up,move); ease(site.built,built,far*0.6); ease(site.folk,figures,move); ease(site.flags,max(+done.includes(site.name),min(5,flags)),move);
			ease(site.lift,+(data.lift === site.name),move*0.6); site.hop.step(0,0.55,dt);}
		laid=true; const free=1 - clamp(where,0,1),faced=sites.find((site) => site.name === face); if (spin.held === null) {
			if (faced) {
				const [lat,lon]=faced.at,now=view(stationAt(where)); ease(spin.yaw,spin.yaw.value + wrap(-rad(lon) + rad(now.lon) - spin.yaw.value - turned.value),far);
				ease(spin.pitch,rad(lat - (orbit ? +(orbit.dataset.up ?? 22) : tall ? VISIT.tall.up : VISIT.wide.up)) - rad(now.lat - now.up),far); spin.speed=0;
			} else {spin.yaw.value+=spin.speed*dt; spin.speed*=Math.exp(-dt*1.5); ease(spin.pitch,0,far);} if (free === 0) ease(spin.yaw,TAU*Math.round(spin.yaw.value/TAU),far);}
		shared.lean.value.set(-clamp(spin.speed*0.16 + spin.yaw.speed*0.16,-0.22,0.22),0,0); freely=1 - close; return {where,close,free};};
	const pose=({where,close,free}) => {
		const now=view(stationAt(where)),turn=calm() ? 0 : (time/LOOP)*TAU,near=close*free,visit=tall ? VISIT.tall : VISIT.wide,low=held || calm() ? 0 : (1 - min(1,time/(orbit ? 0.9 : 1.2)))**3;
		radius=mix(now.r,(now.r/mix(STATIONS[now.from].near,STATIONS[now.to].near,now.way))*visit.near,near);
		const yaw=-rad(now.lon) + (spin.yaw.value + turned.value)*free + sin(turn)*0.035,pitch=rad(now.lat - now.up) + spin.pitch.value*free;
		planet.quaternion.copy(tip.setFromAxisAngle(p.set(1,0,0),pitch)).multiply(orient.setFromAxisAngle(UP,yaw)); planet.rotateOnWorldAxis(p.set(0,0,1),low*(orbit ? 2.4 : 1)); // z: the light stays
		const f=height/2/Math.tan(rad(camera.fov/2)),distance=hypot((f*R)/radius,R); camera.position.set(0,0,distance); camera.aspect=width/height;
		const e=rad(mix(now.up,visit.up,near)),rise=(f*(R + 0.6)*sin(e))/(distance - (R + 0.6)*cos(e)); // the looked at point lands where asked
		middle={x:mix(now.x,visit.x*width,near) - (orbit ? low*(now.x + now.r) : 0),y:mix(now.y,visit.y*height,near) + rise + (orbit ? 0 : low*height)}; // into its box it rolls from the side
		camera.setViewOffset(width,height,width/2 - middle.x,height/2 - middle.y,width,height); camera.updateMatrixWorld(); planet.updateMatrixWorld(true);
		shared.unturn.value.copy(planet.matrixWorld).invert();
		const a=STATIONS[set.nightly ? 0 : now.from].sun,b=STATIONS[set.nightly ? 0 : now.to].sun; // in a dark look data-hour brings dawn
		sunHome.copy(towards(...a)).lerp(towards(...b),now.way).normalize(); sunHome.applyAxisAngle(UP,-PI*(set.nightly ? 1 - hour.value*0.85 : hour.value));
		shared.sun.value.copy(sunHome).applyQuaternion(planet.quaternion); night=shared.night.value=1 - smoothstep(shared.sun.value.z,-0.45,0.45);
		[movers.sun,movers.moon].forEach((mover,i) => {
			const angle=PI*(0.745 - night + i); p.set(cos(angle)*(tall ? 8.5 : 12),sin(angle)*13.6,-2);
			mover.pose(m.compose(p,orient.setFromAxisAngle(q.set(0,0,1),turn/9),size3.setScalar(max(1e-4,room(p,false)))));
		}); p.set(0,0,1).applyQuaternion(tip.copy(planet.quaternion).invert()); const limit=cos(min(PI,Math.acos(R/max(R,hypot(distance,((middle.x - width/2)*distance)/f))) + 1.02));
		for (const [way,mesh] of set.sides) mesh.show(way.dot(p) > limit);};
	const animate=() => {// the same again after LOOP seconds
		const still=calm(),t=still ? 0 : time,turn=(t/LOOP)*TAU,lamps=set.glows.geometry.attributes.spot; shared.time.value=t;
		for (let i=0; i < 2; i++) {// half a turn repeats the picture
			const lead=1.1 + i*PI + (t/LOOP)*PI; movers.trains.setMatrixAt(i,set.onRail(lead,LIFT + 0.03));
			p.set(0.45,0.3,0).applyMatrix4(set.onRail(lead,LIFT + 0.03)); lamps.setXYZ(lamps.count - 1 - i,p.x,p.y,p.z);
			[0,0.062,0.116].forEach((behind,car) => movers.shadows.setMatrixAt(i*3 + car,m.copy(set.onRail(lead - behind,0.025)).scale(size3.set(0.36,1,0.26))));
			for (let puff=0; puff < 7; puff++) {
				const age=((((t*2 + puff) % 7) + 7) % 7)/7; set.onRail(lead - age*0.105,LIFT + 0.55 + age*0.62).decompose(p,orient,q);
				movers.puffs.setMatrixAt(i*7 + puff,m.compose(p,orient,size3.setScalar(sin(min(1,age*1.15)*PI)*(0.55 + age*0.75))));}}
		lamps.needsUpdate=true; arms.forEach((arm,i) => {
			p.setFromMatrixPosition(arm.frame).applyMatrix4(planet.matrixWorld); const front=p.z > 2,[x,y]=project(p);
			if (front && hypot(x - pointer.x,y - pointer.y) < 46) arm.until=time + 1.6; const up=still ? 0 : +(time < (arm.until ?? 0));
			arm.speed=(arm.speed ?? 0) + ((up - (arm.wave ?? 0))*40 - (arm.speed ?? 0)*9)*0.016; arm.wave=(arm.wave ?? 0) + arm.speed*0.016;
			movers.arms.setMatrixAt(i,m.copy(arm.frame).multiply(local(0,0,0,[0,0,-(mix(2.7,0.45,arm.wave) + sin(t*9)*0.42*arm.wave)])));
		}); let blob=6; // movers; what flies keeps off the words
		for (const {mesh,count,sky,shadow,pose:posed} of set.others) for (let i=0; i < count; i++) {
				m.copy(posed(i,t)); mesh.setMatrixAt(i,sky ? m.scale(size3.setScalar(max(1e-4,room(p.setFromMatrixPosition(m),true)))) : m); if (!shadow) continue;
				p.setFromMatrixPosition(m).normalize(); orient.setFromUnitVectors(UP,p);
				movers.shadows.setMatrixAt(blob++,m.compose(q.copy(p).multiplyScalar(ground(p) + 0.03),orient,size3.setScalar(shadow)));}
		for (let c=0; c < 10; c++) {
			const [count,k,lat,speed,far,lean,phase]=c < 4 ? [4,c,6,1,12.6,0.14,0.72] : [6,c - 4,65,-1,12.3,-0.12,0.86];
			const lon=phase + (k/count)*TAU + ((speed*t)/LOOP)*(TAU/count);
			p.set(sin(lon)*cos(rad(lat)),sin(rad(lat)),cos(lon)*cos(rad(lat))).applyAxisAngle(q.set(0,0,1),lean).multiplyScalar(far + sin(turn + lon)*0.08);
			movers.clouds.setMatrixAt(c,m.compose(p,orient.setFromAxisAngle(UP,lon),size3.setScalar((tall ? 0.8 : 1.05)*(c < 4 ? 1 : 0.74)*max(1e-4,room(p,false)))));}
		let pals=0,folk=0; sites.forEach((site,i) => {
			const {dir,frame}=site,up=max(0,site.up.value),built=clamp(site.built.value,0,1),hop=site.hop.value,lift=max(0,site.lift.value),high=R + site.high;
			const wide=up*(1 - hop*0.14),tallness=up*(1 + hop*0.3)*mix(0.4,1,built),there=up > 0.01,pick=!site.place && (data.lift === site.name || (data.picking !== undefined && !here(site).kind));
			if (site.place) {// about its own foot
				const about=new Quaternion().setFromUnitVectors(UP,dir); m.compose(p.copy(dir).multiplyScalar(R + hop*0.3),about,size3.set(wide,tallness,wide));
				site.place.group.visible=there; site.place.group.matrix.copy(m).multiply(new Matrix4().compose(q.copy(dir).multiplyScalar(R),about,ONE).invert()); site.place.group.matrixWorldNeedsUpdate=true;
			} else if (there) movers.shadows.setMatrixAt(blob++,m.compose(p.copy(dir).multiplyScalar(high + 0.03),orient.setFromUnitVectors(UP,dir),size3.setScalar(0.95*up)));
			for (const [kind,mesh] of set.kinds) {m.copy(frame).setPosition(p.copy(dir).multiplyScalar(high + hop*0.3 + lift*0.4)); mesh.setMatrixAt(i,m.scale(!site.place && there && kind === site.kind ? size3.set(wide,tallness,wide) : size3.setScalar(0)));}
			const poles=max(there ? up*clamp((1 - built)*3,0,1) : 0,lift),big=orbit ? 1.2 : 1,named=!site.place && data.lift === site.name; // the scaffold topples as the building is finished
			movers.scaffolds.setMatrixAt(i,m.copy(frame).setPosition(p.copy(dir).multiplyScalar(high + lift*0.4)).multiply(local(0,0,0,[0,0,-built*(poles > lift)*1.5],[poles*big,poles*(1 - built*0.5*(poles > lift))*big,poles*big])));
			movers.pads.setMatrixAt(i,m.copy(frame).setPosition(p.copy(dir).multiplyScalar(high + lift*0.4)).scale(size3.setScalar(pick ? big*(1 + lift*0.3) : 0)));
			movers.halos.setMatrixAt(i,m.copy(frame).setPosition(p).scale(size3.setScalar(named ? lift*(still ? 1 : 1 + sin(t*5)*0.06) : 0)));
			for (let j=0; j < 5; j++) {// figures bob, flags stand in a half ring behind; a place's first flag where it says
				const who=clamp(site.folk.value - j,0,1),at=site.round[j],mesh=j % 2 ? movers.pals : movers.folk,n=j % 2 ? pals++ : folk++;
				mesh.setMatrixAt(n,frameAt(at.dir,sin(t*1.7 + i + j*2.1)*0.5).setPosition(p.copy(at.dir).multiplyScalar(R + at.high + abs(sin(t*3.1 + j*1.9 + i))*0.05*who)).scale(size3.setScalar(who*0.95)));
				const fly=clamp(site.flags.value - j,0,1.2),own=j === 0 && site.place,foot=own ? (site.foot??=plot(null,...site.at,0).dir(...site.place.flag)) : site.round[5 + j].dir;
				movers.flags.setMatrixAt(i*5 + j,frameAt(foot,-0.25).setPosition(p.copy(foot).multiplyScalar(own ? (site.footing??=ground(foot)) : R + site.round[5 + j].high)).scale(size3.set(max(0,fly*(2 - fly)),fly,max(0,fly)).multiplyScalar(own ? 1.75 : 1.15)));
			}
}); for (const [name,act] of set.acts) act(data[name] || "",time,still);
		for (const mesh of [...Object.values(movers),...set.others.map((other) => other.mesh)]) if (mesh.isInstancedMesh) mesh.instanceMatrix.needsUpdate=true;};
	const meet=(pin,i) => {// a sign the page has drawn since the last look
		if (pin.element?.isConnected || !(pin.element=story.querySelector(`[data-pin="${pin.name}"]`))) return; [pin.w,pin.h]=[pin.element.offsetWidth,pin.element.offsetHeight]; watch.observe(pin.element);
		const {element}=pin,hop=() => !calm() && (sites[i].hop.speed+=5); hear(element,"pointerenter",hop); hear(element,"focus",() => {hop(); if (element.matches(":focus-visible")) data.face=pin.name;});};
	const label=(where) => {// each place's sign above its skyline, or at the rim
		if (orbit) measure(); // a page with a box moves what is to be kept clear: a bar that sticks, a panel that comes and goes
		const home=container.getBoundingClientRect(),off=(screens[0]?.getBoundingClientRect().top ?? home.top) - home.top,shown=[];
		const skyline=sites.map((site) => site.tops.map((top) => project(p.copy(top).applyMatrix4(planet.matrixWorld))));
		const words=boxes.map(([l,t,r,b]) => [l,t + off,r,b + off]),ceiling=orbit ? max(8 - home.top,...words.map(([l,t,r,b]) => (r - l > width*0.9 && t < height*0.7 ? b + 20 : 8))) : 84; // under a bar across the top
		pins.forEach((pin,i) => {
			meet(pin,i); if (!pin.element?.offsetParent || !standing(sites[i])) return; const dir=q.copy(sites[i].dir).applyQuaternion(planet.quaternion),far=dir.z < 0.16,[dx,dy]=[dir.x,dir.y];
			const [ax,ay]=project(p.copy(sites[i].dir).multiplyScalar(R + 0.5).applyMatrix4(planet.matrixWorld));
			const one={pin,w:pin.w,h:pin.h,far,x:ax,y:ay,turn:0,was:pin.was,rank:pin.element.hasAttribute("aria-current") ? 2 : +!pin.element.hasAttribute("data-built")}; if (far) {
				const length=hypot(dx,dy) || 1; [one.x,one.y,one.turn]=[middle.x + (dx/length)*radius,middle.y - (dy/length)*radius,deg(atan2(-dy,dx))];
			} else {for (const [x,y] of skyline[i]) if (abs(x - ax) < pin.w/2 + 10) one.y=min(one.y,y); one.y-=12; if (orbit) one.y=max(one.y,ceiling + pin.h);}
			shown.push(one);
		}); const parent=shown[0]?.pin.element.offsetParent.getBoundingClientRect();
		for (const {pin,x,y,far,turn,shy,was,side} of lay(shown,words,width,height,ceiling)) {
			const style=pin.element.style; pin.was=was;
			style.setProperty("--x",(x + home.left - parent.left).toFixed(1)); style.setProperty("--y",(y + home.top - parent.top).toFixed(1));
			style.setProperty("--turn",`${turn.toFixed(0)}deg`); if (orbit) pin.element.dataset.side=side;
			pin.element.toggleAttribute("data-far",far); pin.element.toggleAttribute("data-shy",shy); pin.element.toggleAttribute("data-laid",held || calm() || time > 0.9 + min(pins.indexOf(pin),6)*(orbit ? 0.05 : 0.2));}
		screens.forEach((screen,i) => screen.toggleAttribute("data-away",abs(where - i) > 0.55));
		const dusk=Math.round(night*100); if (dusk!==aired) story.style.setProperty("--globe-night",(aired=dusk));
	}; const render=(seconds,shownNow=true) => {
		const dt=clamp(seconds - time,0,0.1); time=seconds; const state=step(dt); pose(state); animate(); renderer.setClearColor(0,0); if (!shownNow) return;
		const clear=clearAt(state.where); shared.disc.value.set(middle.x,middle.y,radius,width); shared.hush.value.set(clear?.right ?? 0,clear?.bottom ?? 0);
		renderer.render(scene,camera); label(state.where);};
	const ratio=() => max(min(1,window.devicePixelRatio),min(2,window.devicePixelRatio)*scale); const resize=() => {
		width=container.clientWidth || 1; height=container.clientHeight || 1; tall=width < height*0.9; renderer.setPixelRatio(ratio());
		renderer.setSize(width,height,false); shared.size.value.set(width*ratio(),height*ratio()); shared.disc.value.w=width; shared.ink.value=(tall ? 1.6 : 2.1)*ratio(); measure();};
	const listening=new AbortController(),{signal}=listening; const hear=(target,type,run,more) => target?.addEventListener(type,run,{signal,...more}); // the planet follows the hand
	const redraw=() => !frame && calm() && renderer.domElement.isConnected && render(time);
	const inside=(event) => {const home=container.getBoundingClientRect(); return [event.clientX - home.left,event.clientY - home.top];}; let press;
	const near=(x,y,take,reach) => {let best="",least=reach; for (const site of sites) {if (!take(site)) continue; p.copy(site.dir).multiplyScalar(R + site.high + 0.5).applyMatrix4(planet.matrixWorld); if (p.z < R*0.35) continue;
		const [sx,sy]=project(p),away=hypot(sx - x,sy - y); if (away < least) [least,best]=[away,site.name];} return best;};
	container.spotAt=(x,y) => {const [px,py]=inside({clientX:x,clientY:y}); // the free spot nearest a point of the window that is over the planet
		return hypot(px - middle.x,py - middle.y) > radius*1.15 ? "" : near(px,py,(site) => !site.place && !here(site).kind,Infinity);};
	hear(container,"pointerdown",(event) => {
		const [x,y]=inside(event); if (!event.isPrimary || event.button !== 0 || hypot(x - middle.x,y - middle.y) > radius*1.12) return;
		press=spin.held=[event.clientX,event.clientY,event.timeStamp]; spin.speed=spin.yaw.speed=spin.pitch.speed=0; container.setAttribute("data-held",""); }); hear(window,"pointermove",(event) => {
		[pointer.x,pointer.y]=inside(event); if (spin.held) {
			const [x,y,then]=spin.held,dx=(event.clientX - x)/radius,dy=(event.clientY - y)/radius; spin.yaw.value+=dx;
			spin.pitch.value=clamp(spin.pitch.value + dy*0.8,-0.55,0.55);
			spin.speed=mix(spin.speed,clamp(dx/max(0.008,(event.timeStamp - then)/1000),-5,5),0.5); spin.held=[event.clientX,event.clientY,event.timeStamp];}
		redraw(); },{passive:true}); const letGo=(event) => {
		if (!spin.held) return; if (event.timeStamp - spin.held[2] > 90 || calm()) spin.speed=0; spin.held=null; container.removeAttribute("data-held");
		if (event.type !== "pointerup") return; const [x,y,then]=press,moved=hypot(event.clientX - x,event.clientY - y);
		if (moved > 8) {if (!+data.close) delete data.face;} // turned by hand, it no longer looks at a place
		else if (event.timeStamp - then < 600) {const name=near(...inside(event),standing,radius*0.12 + 28); if (name) container.dispatchEvent(new CustomEvent("pick",{detail:name}));}
	}; for (const kind of ["pointerup","pointercancel"]) hear(window,kind,letGo);
	hear(document.documentElement,"pointerleave",() => (pointer.x=pointer.y=-999));
	renderer.domElement.ariaHidden = "true"; resize(); renderer.initTexture(set.atlas); render(time,false); await breathe(); await renderer.compileAsync(scene,camera); lap("compiling");
	await nextFrame(); renderer.initTexture(set.map); await nextFrame(); container.prepend(renderer.domElement); const watch=new ResizeObserver(() => (resize(),render(time)));
	for (const el of [container,...words,...kept]) if (el) watch.observe(el); render(time); lap("first drawing"); rested();
	const stop=() => (cancelAnimationFrame(frame),(frame=0),(began=undefined));
	const loop=(milliseconds) => {began ??= milliseconds - time*1000; render((milliseconds - began)/1000); frame=requestAnimationFrame(loop);};
	const changes=new MutationObserver(redraw); changes.observe(container,{attributes:true}); hear(window,"scroll",redraw,{passive:true});
	const apply=(next) => ((scale=next),resize(),render(time));
	const give=(next,before) => ({take:() => ((before=scale),apply(next)),undo:() => apply(before)}); // weak devices give up pixels only
	const full=min(2,window.devicePixelRatio),away=() => screens.forEach((screen) => screen.removeAttribute("data-away")); return {
		steps:[full*0.8 > 1 && give(0.8),full > 1 && give(0)].filter((s) => !!s), update:(next) => (relight(next),render(time)),
		seek(seconds) {
			held=true; stop(); time=min(time,seconds); for (let left=min(2,seconds - time); left > 0.1; left-=0.1) render(time + 0.1,false); render(seconds);},
		start() {held=false; if (calm()) render(time); else frame ||= requestAnimationFrame(loop);},
		stop() {stop(); if (!held) away();}, dispose() {
			stop(); listening.abort(); watch.disconnect(); changes.disconnect(); away(); delete container.spotAt; scene.traverse((node) => node.geometry?.dispose());
			[...set.materials,set.atlas,set.map,renderer].forEach((each) => each.dispose()); renderer.domElement.remove();
			renderer.forceContextLoss();},};} // else it stays, with all it holds, until the browser clears it away
