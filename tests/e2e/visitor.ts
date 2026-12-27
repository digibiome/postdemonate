import { randomBytes } from 'node:crypto';
import { test as base } from '@playwright/test';

/**
 * Gives each test its own visitor address. A production build limits how often one address may ask
 * for its session, and every test would otherwise count as the same visitor.
 */
export const test = base.extend({
  extraHTTPHeaders: async ({}, provide) => {
    const [a, b, c] = randomBytes(3);
    await provide({ 'cf-connecting-ip': `10.${a}.${b}.${c}` });
  },
});
