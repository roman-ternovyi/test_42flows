export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

export class Logger {
  private static level: LogLevel = LogLevel.INFO;
  private static isProduction: boolean = process.env.NODE_ENV === 'production';

  static initialize() {
    const levelEnv = (process.env.LOG_LEVEL || 'INFO').toUpperCase();
    if (levelEnv === 'DEBUG') this.level = LogLevel.DEBUG;
    else if (levelEnv === 'WARN') this.level = LogLevel.WARN;
    else if (levelEnv === 'ERROR') this.level = LogLevel.ERROR;
    else this.level = LogLevel.INFO;
  }

  static debug(message: string, context?: Record<string, any>) {
    this.log(LogLevel.DEBUG, message, context);
  }

  static info(message: string, context?: Record<string, any>) {
    this.log(LogLevel.INFO, message, context);
  }

  static warn(message: string, context?: Record<string, any>) {
    this.log(LogLevel.WARN, message, context);
  }

  static error(message: string, error?: unknown, context?: Record<string, any>) {
    const errorMsg = error instanceof Error ? error.stack || error.message : String(error);
    this.log(LogLevel.ERROR, message, { ...context, error: errorMsg });
  }

  private static log(level: LogLevel, message: string, context?: Record<string, any>) {
    if (level < this.level) return;

    const timestamp = new Date().toISOString();
    const levelName = LogLevel[level];

    if (this.isProduction) {
      console.log(
        JSON.stringify({
          timestamp,
          level: levelName,
          message,
          ...context,
        }),
      );
    } else {
      const color = this.getColor(level);
      const reset = '\x1b[0m';
      const gray = '\x1b[90m';

      let logLine = `${gray}[${timestamp}]${reset} ${color}[${levelName}]${reset} ${message}`;

      if (context) {
        logLine += `\n${JSON.stringify(context, null, 2)}`;
      }

      console.log(logLine);
    }
  }

  private static getColor(level: LogLevel): string {
    switch (level) {
      case LogLevel.DEBUG:
        return '\x1b[34m'; // Blue
      case LogLevel.INFO:
        return '\x1b[32m'; // Green
      case LogLevel.WARN:
        return '\x1b[33m'; // Yellow
      case LogLevel.ERROR:
        return '\x1b[31m'; // Red
      default:
        return '\x1b[37m'; // White
    }
  }
}

// Auto-initialize
Logger.initialize();
