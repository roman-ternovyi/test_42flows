// Load environment variables from .env
import 'dotenv/config';

// Limit ONNX Runtime threads to prevent mutex conflicts
process.env.OMP_NUM_THREADS = '1';
process.env.ORT_NUM_THREADS = '1';

import * as fs from 'fs';
import * as path from 'path';
import { LLMService } from '../src/services/llm.service.js';
import { ExtractionService } from '../src/services/extraction.service.js';
import testCases from './fixtures/test-cases.json' with { type: 'json' };

const FAILED_TESTS_FILE = path.join(import.meta.dirname, '.failed-tests.json');

interface TestCase {
  id: number;
  input: string;
  expectedChartType: string;
  expectedLabels: string[];
  expectedValues?: number[];
  expectedSeriesCount: number;
  expectedSeriesNames?: string[];
  expectedSeries?: { name: string; values: number[] }[];
}

interface TestResult {
  id: number;
  passed: boolean;
  input: string;
  expected: {
    chartType: string;
    labels: string[];
    values?: number[];
    seriesCount: number;
  };
  actual: {
    chartType: string;
    labels: string[];
    values: number[];
    seriesCount: number;
  };
  errors: string[];
  duration: number;
}

function loadFailedTestIds(): number[] {
  try {
    if (fs.existsSync(FAILED_TESTS_FILE)) {
      const data = fs.readFileSync(FAILED_TESTS_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch (e) {
    console.log('⚠️ Could not load failed tests file, running all tests');
  }
  return [];
}

function saveFailedTestIds(ids: number[]): void {
  fs.writeFileSync(FAILED_TESTS_FILE, JSON.stringify(ids, null, 2));
}

async function runTest(
  testCase: TestCase,
  extractionService: ExtractionService,
): Promise<TestResult> {
  const start = Date.now();
  const errors: string[] = [];

  try {
    const { data } = await extractionService.extractAll(testCase.input);
    const duration = Date.now() - start;

    // Compare chart type
    if (data.chartType !== testCase.expectedChartType) {
      errors.push(`Chart type: expected "${testCase.expectedChartType}", got "${data.chartType}"`);
    }

    // Compare labels
    const labelsMatch = JSON.stringify(data.labels) === JSON.stringify(testCase.expectedLabels);
    if (!labelsMatch) {
      errors.push(
        `Labels: expected ${JSON.stringify(testCase.expectedLabels)}, got ${JSON.stringify(data.labels)}`,
      );
    }

    // Compare values (for single-series)
    if (testCase.expectedValues && testCase.expectedSeriesCount === 1) {
      const valuesMatch = JSON.stringify(data.values) === JSON.stringify(testCase.expectedValues);
      if (!valuesMatch) {
        errors.push(
          `Values: expected ${JSON.stringify(testCase.expectedValues)}, got ${JSON.stringify(data.values)}`,
        );
      }
    }

    // Compare series count (for multi-series)
    const actualSeriesCount = data.series?.length ?? 1;
    if (actualSeriesCount !== testCase.expectedSeriesCount) {
      errors.push(
        `Series count: expected ${testCase.expectedSeriesCount}, got ${actualSeriesCount}`,
      );
    }

    return {
      id: testCase.id,
      passed: errors.length === 0,
      input: testCase.input.substring(0, 50) + (testCase.input.length > 50 ? '...' : ''),
      expected: {
        chartType: testCase.expectedChartType,
        labels: testCase.expectedLabels,
        values: testCase.expectedValues,
        seriesCount: testCase.expectedSeriesCount,
      },
      actual: {
        chartType: data.chartType,
        labels: data.labels,
        values: data.values,
        seriesCount: actualSeriesCount,
      },
      errors,
      duration,
    };
  } catch (error) {
    return {
      id: testCase.id,
      passed: false,
      input: testCase.input.substring(0, 50) + '...',
      expected: {
        chartType: testCase.expectedChartType,
        labels: testCase.expectedLabels,
        values: testCase.expectedValues,
        seriesCount: testCase.expectedSeriesCount,
      },
      actual: {
        chartType: 'ERROR',
        labels: [],
        values: [],
        seriesCount: 0,
      },
      errors: [`Exception: ${error}`],
      duration: Date.now() - start,
    };
  }
}

async function main() {
  const args = process.argv.slice(2);
  const failedOnly = args.includes('--failed-only') || args.includes('-f');

  console.log('🧪 Starting Test Runner');
  console.log('==================================\n');

  // Initialize LLM
  console.log('🔄 Initializing LLM...');
  const llmService = LLMService.getInstance();
  await llmService.initialize();
  console.log('✅ LLM ready\n');

  // Create extraction service
  const extractionService = new ExtractionService(llmService);

  const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  // Determine which tests to run
  let testsToRun: TestCase[];
  const previousFailedIds = loadFailedTestIds();

  if (failedOnly && previousFailedIds.length > 0) {
    testsToRun = (testCases as TestCase[]).filter((tc) => previousFailedIds.includes(tc.id));
    console.log(
      `📋 Running ${testsToRun.length} previously failed tests: [${previousFailedIds.join(', ')}]\n`,
    );
  } else {
    testsToRun = testCases as TestCase[];
    console.log(`📋 Running all ${testsToRun.length} tests\n`);
  }

  const startTime = Date.now();
  const results: TestResult[] = [];

  for (let i = 0; i < testsToRun.length; i++) {
    const tc = testsToRun[i];
    console.log(`🔄 Running test #${tc.id}...`);
    const result = await runTest(tc, extractionService);
    results.push(result);
    console.log(`   ${result.passed ? '✅' : '❌'} ${result.duration}ms`);

    // Wait between tests (skip after last test)
    if (i < testsToRun.length - 1) {
      console.log(`   ⏳ Cooling down...\n`);
      await delay(3000);
    }
  }

  const totalTime = Date.now() - startTime;

  // Print results
  console.log('\n📊 Results:');
  console.log('===========\n');

  let passed = 0;
  let failed = 0;
  const failedIds: number[] = [];

  for (const result of results) {
    const status = result.passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${status} | Test #${result.id} | ${result.duration}ms`);
    console.log(`   Input: "${result.input}"`);
    console.log(`   Expected: ${result.expected.chartType} | Actual: ${result.actual.chartType}`);

    if (!result.passed) {
      for (const error of result.errors) {
        console.log(`   ⚠️  ${error}`);
      }
      failed++;
      failedIds.push(result.id);
    } else {
      passed++;
    }
    console.log('');
  }

  // Save failed test IDs for next run
  saveFailedTestIds(failedIds);

  // Summary
  console.log('📈 Summary:');
  console.log('===========');
  console.log(`Tests run: ${testsToRun.length}`);
  console.log(`Passed: ${passed} (${((passed / testsToRun.length) * 100).toFixed(1)}%)`);
  console.log(`Failed: ${failed} (${((failed / testsToRun.length) * 100).toFixed(1)}%)`);
  console.log(`Total time: ${totalTime}ms`);

  if (failedIds.length > 0) {
    console.log(`\n💡 Re-run failed tests only: npm test -- --failed-only`);
  } else if (failedOnly && previousFailedIds.length > 0) {
    console.log(`\n🎉 All previously failed tests now pass! Run full suite: npm test`);
  }

  // Exit with appropriate code
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error('❌ Test runner failed:', error);
  process.exit(1);
});
