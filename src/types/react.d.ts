declare module 'react' {
  export type ReactNode = string | number | boolean | null | undefined | ReactNode[];
  export interface RefObject<T> {
    current: T | null;
  }
  export interface SyntheticEvent<T = EventTarget> {
    target: T;
    preventDefault(): void;
  }
  export interface ChangeEvent<T = HTMLElement> extends SyntheticEvent<T> {}
  export interface FormEvent<T = HTMLElement> extends SyntheticEvent<T> {}
  export function useState<T>(initial: T | (() => T)): [T, (value: T | ((prev: T) => T)) => void];
  export function useEffect(effect: () => void | (() => void), deps?: readonly unknown[]): void;
  export function useMemo<T>(factory: () => T, deps: readonly unknown[]): T;
  export function useRef<T>(initial: T | null): RefObject<T>;
  const React: Record<string, unknown>;
  export default React;
}

declare namespace JSX {
  interface IntrinsicElements {
    [elemName: string]: Record<string, unknown>;
  }
}
