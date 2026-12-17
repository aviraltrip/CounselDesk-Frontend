import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { paginatedSchema } from '../src/api/contracts/common';
import { collegeSchema, roundSchema, seatPoolSchema } from '../src/api/contracts/e1';
import { e2FailedJobSchema, e2HealthSchema, e2ResultItemSchema, e2RoundStatusSchema } from '../src/api/contracts/e2';
import { e3HealthSchema } from '../src/api/contracts/e3';

const SAMPLES_DIR = path.resolve(__dirname, '../../docs/samples');

function readSample(relPath: string): unknown {
  const full = path.join(SAMPLES_DIR, relPath);
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

describe('Phase 0 real sample contract checks', () => {
  it('parses E2 health sample', () => {
    const raw = readSample('e2/health.json') as { success: boolean; data: unknown };
    expect(raw.success).toBe(true);
    expect(e2HealthSchema.parse(raw.data)).toEqual({ engine: 'e2', status: 'ok' });
  });

  it('parses E2 rounds list sample', () => {
    const raw = readSample('e2/rounds.json') as { success: boolean; data: unknown };
    expect(raw.success).toBe(true);
    const rounds = z.array(e2RoundStatusSchema).parse(raw.data);
    expect(rounds).toHaveLength(3);
  });

  it('parses E2 round status, results, and failed jobs samples', () => {
    const statusRaw = readSample('e2/round_status.json') as { data: unknown };
    expect(e2RoundStatusSchema.parse(statusRaw.data).state).toBe('RUNNING');

    const resultsRaw = readSample('e2/round_results.json') as { data: unknown };
    expect(z.array(e2ResultItemSchema).parse(resultsRaw.data).length).toBeGreaterThan(0);

    const failedRaw = readSample('e2/jobs_failed.json') as { data: unknown };
    expect(z.array(e2FailedJobSchema).parse(failedRaw.data)).toEqual([]);
  });

  it('parses live E3 health and ROUND_NOT_LOADED samples', () => {
    const healthRaw = readSample('e3/health.json') as { success: boolean; data: unknown };
    expect(healthRaw.success).toBe(true);
    expect(e3HealthSchema.parse(healthRaw.data).engine).toBe('e3');

    const errRaw = readSample('e3/api_v1_rounds_1.json') as {
      success: boolean;
      error: { code: string; message: string };
    };
    expect(errRaw.success).toBe(false);
    expect(errRaw.error.code).toBe('ROUND_NOT_LOADED');
  });

  it('parses live E1 health and paginated catalogue samples', () => {
    expect(readSample('e1/health_live.json')).toEqual({ status: 'ok' });
    expect(readSample('e1/health_ready.json')).toEqual({ status: 'ready' });
    expect(paginatedSchema(collegeSchema).parse(readSample('e1/colleges.json')).items.length).toBeGreaterThan(0);
    expect(paginatedSchema(roundSchema).parse(readSample('e1/rounds_2026.json')).items).toHaveLength(3);
    expect(paginatedSchema(seatPoolSchema).parse(readSample('e1/seat_pools_2026.json')).items.length).toBeGreaterThan(0);
  });
});
