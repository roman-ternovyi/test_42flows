import { PrismaClient, Request, ProcessingStep } from '@prisma/client';
import type {
  ChartType,
  EChartsConfig,
  ProcessingStepData,
  RequestFilters,
  PaginatedResponse,
} from '../types/index.js';

export class RequestRepository {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  public async create(data: { inputText: string; textLength: number }): Promise<Request> {
    return this.prisma.request.create({
      data: {
        inputText: data.inputText,
        textLength: data.textLength,
        success: false, // Will be updated after processing
      },
    });
  }

  public async update(
    id: bigint,
    data: {
      chartType?: ChartType;
      chartTitle?: string;
      success: boolean;
      echartsConfig?: EChartsConfig;
      errorMessage?: string;
      processingTimeMs?: number;
    },
  ): Promise<Request> {
    return this.prisma.request.update({
      where: { id },
      data: {
        chartType: data.chartType,
        chartTitle: data.chartTitle,
        success: data.success,
        echartsConfig: data.echartsConfig as object,
        errorMessage: data.errorMessage,
        processingTimeMs: data.processingTimeMs,
      },
    });
  }

  public async addSteps(requestId: bigint, steps: ProcessingStepData[]): Promise<void> {
    await this.prisma.processingStep.createMany({
      data: steps.map((step) => ({
        requestId,
        stepType: step.type,
        startedAt: step.startedAt,
        completedAt: step.completedAt,
        durationMs: step.durationMs,
        success: step.success,
        output: step.output as object,
        errorMessage: step.error,
      })),
    });
  }

  public async findMany(
    filters: RequestFilters,
  ): Promise<PaginatedResponse<Request & { steps: ProcessingStep[] }>> {
    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const skip = (page - 1) * limit;

    const where: {
      chartType?: string;
      success?: boolean;
      createdAt?: { gte?: Date; lte?: Date };
    } = {};

    if (filters.chartType) {
      where.chartType = filters.chartType;
    }

    if (filters.success !== undefined) {
      where.success = filters.success;
    }

    if (filters.fromDate || filters.toDate) {
      where.createdAt = {};
      if (filters.fromDate) {
        where.createdAt.gte = filters.fromDate;
      }
      if (filters.toDate) {
        where.createdAt.lte = filters.toDate;
      }
    }

    const [data, total] = await Promise.all([
      this.prisma.request.findMany({
        where,
        include: { steps: true },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.request.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
