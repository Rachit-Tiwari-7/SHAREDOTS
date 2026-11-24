export type GalaxyLens = "classes" | "programs" | "cves";

export interface GalaxyNode {
  k: "cls" | "weak" | "leaf" | "prog";
  key: string;
  id: string;
  lens?: GalaxyLens;
  name: string;
  tag?: string;
  count: number;
  bounty?: number;
  logo?: string | null;
  d?: any[];
  group?: GalaxyNode;
  cls?: GalaxyNode;
  w?: GalaxyNode;
  hub?: GalaxyNode;
  sub?: any;
  weaks?: GalaxyNode[];
  leaves?: GalaxyNode[];
  [key: string]: any;
}

export interface GalaxyLayout {
  classes: GalaxyNode[];
  weaks: GalaxyNode[];
  links: any[];
  progs: GalaxyNode[];
  rb: number;
  gap: number;
  cve: any;
  ring: any[];
  cveTotal: number;
  cveHot: number;
  core: any[];
  bunches: Map<any, any>;
  programs: any;
  orbits: any[];
  [key: string]: any;
}

export type MapNode = GalaxyNode;
export type MapLens = GalaxyLens;
export type MeshLayout = GalaxyLayout;
export type FocusTarget = Record<"group" | "cls" | "weak" | "leaf" | "prog", any>;
export const EMPTY_FOCUS: FocusTarget;

export function computeLayout(data: any): GalaxyLayout;

export function initCanvasEngine(
  canvas: HTMLCanvasElement,
  svg: SVGSVGElement,
  layoutData: any,
  refs: {
    focus: { current: any };
    lens: { current: string };
    colPage?: { current: number };
    dataVer?: { current: number };
    footprint?: { current: Map<any, any> };
  },
  callbacks: {
    setFocus: (node: any) => void;
    stepOut: () => void;
    open?: (url: string) => void;
  }
): () => void;

export function fmtNum(value: number | null | undefined): string;
export function fmtCount(value: number, singular: string): string;
export function fmtBounty(value: number | null | undefined): string;
export function truncateStr(value: string, limit: number): string;
export function getLeafCountForHeight(h: number): number;
export function ensureSunflower(count: number): void;
