import { pipeline, TextGenerationPipeline } from '@huggingface/transformers';
import { config } from '../config/index.js';
import { Logger } from '../utils/logger.js';

export class LLMService {
  private static instance: LLMService;
  private pipeline: TextGenerationPipeline | null = null;
  private isInitializing = false;

  private initPromise: Promise<void> | null = null;
  private downloadProgress: Map<string, number> = new Map();

  private constructor() {}

  public static getInstance(): LLMService {
    if (!LLMService.instance) {
      LLMService.instance = new LLMService();
    }
    return LLMService.instance;
  }

  public async initialize(): Promise<void> {
    if (this.pipeline) {
      return;
    }

    if (this.isInitializing && this.initPromise) {
      return this.initPromise;
    }

    this.isInitializing = true;
    this.initPromise = this.loadModel();

    try {
      await this.initPromise;
    } finally {
      this.isInitializing = false;
    }
  }

  private async loadModel(): Promise<void> {
    Logger.info(`Loading LLM model: ${config.LLM_MODEL}`);
    const startTime = Date.now();
    this.downloadProgress.clear();

    try {
      this.pipeline = (await pipeline('text-generation', config.LLM_MODEL, {
        dtype: 'q4',
        progress_callback: this.handleProgress.bind(this),
      })) as TextGenerationPipeline;

      console.log(''); // New line after progress bar
      const elapsed = Date.now() - startTime;
      Logger.info(`LLM model loaded in ${(elapsed / 1000).toFixed(1)}s`);
    } catch (error) {
      console.log(''); // New line after progress bar
      Logger.error('Failed to load LLM model', error);
      throw error;
    }
  }

  public async generate(prompt: string, maxTokens: number = 256): Promise<string> {
    if (!this.pipeline) {
      throw new Error('LLM pipeline not initialized. Call initialize() first.');
    }

    const messages = [{ role: 'user', content: prompt }];

    const result = await this.pipeline(messages, {
      max_new_tokens: maxTokens,
      do_sample: false,
      return_full_text: false,
    });

    const output = result[0];
    if (!('generated_text' in output)) throw new Error('Unexpected LLM output format');

    const generatedText = output.generated_text;
    if (Array.isArray(generatedText) && generatedText.length > 0) {
      const lastMessage = generatedText.at(-1);
      if (lastMessage && typeof lastMessage === 'object' && 'content' in lastMessage) {
        return String(lastMessage.content);
      }
    }
    return String(generatedText);
  }

  public async generateWithRetry(
    prompt: string,
    maxTokens: number = 256,
    retries: number = 2,
  ): Promise<string> {
    let lastError: unknown;

    for (let i = 0; i <= retries; i++) {
      try {
        return await this.generate(prompt, maxTokens);
      } catch (error) {
        lastError = error;
        Logger.warn(`Generation failed (attempt ${i + 1}/${retries + 1})`, { error });
        if (i < retries) {
          const delay = 500 * (i + 1);
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }
    }

    throw lastError;
  }

  public isReady(): boolean {
    return this.pipeline !== null;
  }
  private handleProgress(progress: {
    file?: string;
    loaded?: number;
    total?: number;
    status?: string;
  }): void {
    if (
      progress.status === 'progress' &&
      progress.total &&
      progress.total > 0 &&
      progress.loaded !== undefined &&
      progress.file
    ) {
      this.downloadProgress.set(progress.file, (progress.loaded / progress.total) * 100);

      const values = Array.from(this.downloadProgress.values());
      const avgProgress = values.reduce((a, b) => a + b, 0) / values.length;

      const barLength = 30;
      const filled = Math.round((avgProgress / 100) * barLength);
      const bar = '█'.repeat(filled) + '░'.repeat(barLength - filled);

      process.stdout.write(`\r📥 Downloading: [${bar}] ${avgProgress.toFixed(1)}%`);
    } else if (progress.status === 'done' && progress.file) {
      this.downloadProgress.set(progress.file, 100);
    }
  }
}
