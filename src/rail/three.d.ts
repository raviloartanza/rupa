// The part of `three` the rail scene uses. three ships no types of its own and the
// application adds no package for them, so they are written here: a new use of three is
// declared first.
declare module "three" {
  export class Vector2 {
    constructor(x?: number, y?: number);
    set(x: number, y: number): this;
  }
  export class Vector3 {
    constructor(x?: number, y?: number, z?: number);
    x: number;
    y: number;
    z: number;
    set(x: number, y: number, z: number): this;
    copy(vector: Vector3): this;
    applyMatrix4(matrix: Matrix4): this;
  }
  export class Vector4 {
    set(x: number, y: number, z: number, w: number): this;
  }
  export class Matrix3 {
    set(...values: number[]): this;
  }
  export class Matrix4 {
    elements: number[];
    set(...values: number[]): this;
    fromArray(values: number[]): this;
    copy(matrix: Matrix4): this;
    clone(): Matrix4;
    invert(): this;
    multiply(matrix: Matrix4): this;
    premultiply(matrix: Matrix4): this;
    determinant(): number;
    setPosition(x: number, y: number, z: number): this;
    makeTranslation(x: number, y: number, z: number): this;
    makeRotationZ(angle: number): this;
    makeScale(x: number, y: number, z: number): this;
  }
  export class Color {
    constructor(r?: number, g?: number, b?: number);
    setRGB(r: number, g: number, b: number): this;
    lerp(color: Color, alpha: number): this;
    toArray(array: Float32Array, offset: number): Float32Array;
  }

  export class BufferAttribute {
    constructor(array: Float32Array, itemSize: number);
    readonly count: number;
    needsUpdate: boolean;
    getX(index: number): number;
    getY(index: number): number;
    getZ(index: number): number;
    setX(index: number, x: number): this;
    clone(): BufferAttribute;
  }
  export class Float32BufferAttribute extends BufferAttribute {}
  export class InstancedBufferAttribute extends BufferAttribute {}
  export class BufferGeometry {
    index: unknown;
    boundingBox: { min: Vector3; max: Vector3 } | null;
    getAttribute(name: string): BufferAttribute;
    setAttribute(name: string, attribute: BufferAttribute): this;
    deleteAttribute(name: string): this;
    computeBoundingBox(): void;
    translate(x: number, y: number, z: number): this;
    rotateZ(angle: number): this;
    toNonIndexed(): BufferGeometry;
    dispose(): void;
  }
  export class PlaneGeometry extends BufferGeometry {
    constructor(width: number, height: number, across?: number, down?: number);
  }
  export class SphereGeometry extends BufferGeometry {
    constructor(radius: number, around?: number, down?: number);
  }
  export class CylinderGeometry extends BufferGeometry {
    constructor(top: number, bottom: number, height: number, around?: number, along?: number, open?: boolean);
  }

  export class Curve<Point> {
    getPoints(divisions?: number): Point[];
    getPointAt(at: number): Point;
  }
  export class LineCurve3 extends Curve<Vector3> {
    constructor(from: Vector3, to: Vector3);
  }
  export class CubicBezierCurve3 extends Curve<Vector3> {
    constructor(from: Vector3, first: Vector3, second: Vector3, to: Vector3);
  }
  export class CurvePath<Point> extends Curve<Point> {
    add(curve: Curve<Point>): void;
  }
  export class TubeGeometry extends BufferGeometry {
    constructor(path: Curve<Vector3>, steps?: number, radius?: number, around?: number);
  }

  export interface IUniform<Value = unknown> {
    value: Value;
  }
  export class Material {
    dispose(): void;
    customProgramCacheKey: () => string;
    onBeforeCompile: (shader: { uniforms: Record<string, IUniform>; vertexShader: string; fragmentShader: string }) => void;
  }
  export class MeshBasicMaterial extends Material {
    constructor(parameters: { color?: Color; vertexColors?: boolean; side?: number });
  }
  export class MeshStandardMaterial extends Material {
    constructor(parameters: { color?: Color; metalness?: number; roughness?: number });
  }
  export class ShaderMaterial extends Material {
    constructor(parameters: {
      uniforms: Record<string, IUniform>;
      vertexShader: string;
      fragmentShader: string;
      transparent?: boolean;
      depthWrite?: boolean;
      side?: number;
    });
  }

  export class Object3D {
    visible: boolean;
    frustumCulled: boolean;
    renderOrder: number;
    matrix: Matrix4;
    matrixAutoUpdate: boolean;
    matrixWorldNeedsUpdate: boolean;
    position: Vector3;
    scale: Vector3;
    children: Object3D[];
    add(object: Object3D): this;
    remove(object: Object3D): this;
    lookAt(x: number, y: number, z: number): void;
  }
  export class Mesh extends Object3D {
    constructor(geometry: BufferGeometry, material: Material);
    geometry: BufferGeometry;
    material: Material;
  }
  export class InstancedMesh extends Mesh {
    constructor(geometry: BufferGeometry, material: Material, count: number);
    count: number;
    instanceMatrix: { needsUpdate: boolean; setUsage(usage: number): void };
    setMatrixAt(index: number, matrix: Matrix4): void;
  }
  export class Scene extends Object3D {
    environment: Texture | null;
  }
  export class OrthographicCamera extends Object3D {
    constructor(left: number, right: number, top: number, bottom: number, near: number, far: number);
    right: number;
    bottom: number;
    updateProjectionMatrix(): void;
  }
  export class PointLight extends Object3D {
    constructor(color: number, intensity: number, distance: number, decay: number);
    color: Color;
    intensity: number;
  }

  export class Texture {
    generateMipmaps: boolean;
    minFilter: number;
    dispose(): void;
  }
  export class CanvasTexture extends Texture {
    constructor(canvas: HTMLCanvasElement);
  }
  export class WebGLRenderTarget {
    texture: Texture;
    dispose(): void;
  }
  export class WebGLRenderer {
    constructor(parameters: { canvas: HTMLCanvasElement; alpha?: boolean; antialias?: boolean; powerPreference?: "high-performance" });
    toneMapping: number;
    setPixelRatio(ratio: number): void;
    setSize(width: number, height: number): void;
    render(scene: Scene, camera: OrthographicCamera): void;
    dispose(): void;
    forceContextLoss(): void;
  }
  export class PMREMGenerator {
    constructor(renderer: WebGLRenderer);
    fromScene(scene: Scene, sigma?: number): WebGLRenderTarget;
    dispose(): void;
  }

  export const ACESFilmicToneMapping: number;
  export const BackSide: number;
  export const DoubleSide: number;
  export const DynamicDrawUsage: number;
  export const LinearFilter: number;
}

declare module "three/addons/geometries/RoundedBoxGeometry.js" {
  import { BufferGeometry } from "three";
  export class RoundedBoxGeometry extends BufferGeometry {
    constructor(width: number, height: number, depth: number, segments?: number, radius?: number);
  }
}

declare module "three/addons/utils/BufferGeometryUtils.js" {
  import { BufferGeometry } from "three";
  export function mergeGeometries(geometries: BufferGeometry[]): BufferGeometry;
}
