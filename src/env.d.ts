/// <reference types="astro/client" />

declare module 'three' {
  const THREE: Record<string, unknown>;
  export = THREE;
}

declare module 'vanta/dist/vanta.fog.min' {
  interface VantaEffect {
    destroy(): void;
  }

  interface VantaFogOptions {
    el: HTMLElement;
    THREE: Record<string, unknown>;
    mouseControls?: boolean;
    touchControls?: boolean;
    gyroControls?: boolean;
    minHeight?: number;
    minWidth?: number;
    highlightColor?: number;
    midtoneColor?: number;
    lowlightColor?: number;
    baseColor?: number;
    blurFactor?: number;
    speed?: number;
    zoom?: number;
    scale?: number;
  }

  export default function FOG(options: VantaFogOptions): VantaEffect;
}

declare module 'vanta/src/vanta.fog.js' {
  interface VantaEffect {
    destroy(): void;
  }

  interface VantaFogOptions {
    el: HTMLElement;
    THREE: Record<string, unknown>;
    mouseControls?: boolean;
    touchControls?: boolean;
    gyroControls?: boolean;
    minHeight?: number;
    minWidth?: number;
    highlightColor?: number;
    midtoneColor?: number;
    lowlightColor?: number;
    baseColor?: number;
    blurFactor?: number;
    speed?: number;
    zoom?: number;
    scale?: number;
  }

  export default function FOG(options: VantaFogOptions): VantaEffect;
}
