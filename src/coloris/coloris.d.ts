interface ColorisOptions {
  el?: string;
  parent?: string | HTMLElement;
  theme?: "default" | "large" | "polaroid" | "pill";
  themeMode?: "light" | "dark" | "auto";
  rtl?: boolean;
  wrap?: boolean;
  margin?: number;
  format?: "hex" | "rgb" | "hsl" | "auto";
  formatToggle?: boolean;
  swatches?: string[];
  swatchesOnly?: boolean;
  alpha?: boolean;
  forceAlpha?: boolean;
  focusInput?: boolean;
  selectInput?: boolean;
  inline?: boolean;
  defaultColor?: string;
  clearButton?: boolean;
  clearLabel?: string;
  closeButton?: boolean;
  closeLabel?: string;
  onChange?: (color: string, input: HTMLInputElement) => void;
  a11y?: {
    open?: string;
    close?: string;
    clear?: string;
    marker?: string;
    hueSlider?: string;
    alphaSlider?: string;
    input?: string;
    format?: string;
    swatch?: string;
    instruction?: string;
  };
}

interface ColorisStatic {
  (options?: ColorisOptions | string): void;
  set(options: ColorisOptions): void;
  wrap(selector?: string): void;
  close(): void;
  setInstance(selector: string, options: ColorisOptions): void;
  removeInstance(selector: string): void;
  updatePosition(): void;
  ready(callback: () => void): void;
}

declare global {
  interface Window {
    Coloris: ColorisStatic;
  }
}

export {};
