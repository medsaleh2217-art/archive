declare module 'skulpt' {
  export function configure(options: {
    output?: (text: string) => void;
    read?: (filename: string) => string;
    __future__?: Record<string, boolean>;
    execLimit?: number;
  }): void;
  export function importMainWithBody(
    name: string,
    dumpJS: boolean,
    body: string,
    canSuspend?: boolean
  ): unknown;
  export const misceval: {
    asyncToPromise: <T>(fn: () => T) => Promise<T>;
  };
  export const builtinFiles: {
    files: Record<string, string>;
  };
  export const python3: Record<string, boolean>;
}

declare module '*?url' {
  const src: string;
  export default src;
}
