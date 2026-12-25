import { redactForbidden } from "./sentinels.js";

export interface Logger {
  info(message: string): void;
  warn(message: string): void;
  error(message: string): void;
  setForbidden(values: readonly string[]): void;
  readonly buffer: readonly string[];
}

export interface LoggerOptions {
  forbidden?: readonly string[];
  write?: (line: string) => void;
}

export function createLogger(options: LoggerOptions = {}): Logger {
  const buffer: string[] = [];
  let forbidden = [...(options.forbidden ?? [])];
  const write = options.write ?? ((line: string) => {
    process.stderr.write(`${line}\n`);
  });

  const emit = (level: string, message: string): void => {
    const safe = redactForbidden(message, forbidden);
    const line = `${level} ${safe}`;
    buffer.push(line);
    write(line);
  };

  return {
    info(message: string): void {
      emit("info", message);
    },
    warn(message: string): void {
      emit("warn", message);
    },
    error(message: string): void {
      emit("error", message);
    },
    setForbidden(values: readonly string[]): void {
      forbidden = [...values];
    },
    get buffer(): readonly string[] {
      return buffer;
    },
  };
}

export function publicErrorMessage(
  message: string,
  forbidden: readonly string[],
): string {
  return redactForbidden(message, forbidden);
}
