import { test } from 'vite-plus/test';
import { createTestMapEngine, testMapEngineContract } from '../../src/lib/testing/index.ts';

testMapEngineContract(
  'test double',
  () => {
    const engine = createTestMapEngine();
    return { engine, snapshot: () => engine.snapshot() };
  },
  test,
);
