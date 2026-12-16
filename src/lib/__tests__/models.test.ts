import { describe, expect, it } from 'vitest';
import {
  MODEL_CATALOG,
  type ModelTier,
  type ProviderId,
} from '../models';

const providers: ProviderId[] = [
  'openai',
  'anthropic',
  'google',
  'mistral',
  'deepseek',
  'groq',
];
const tiers: ModelTier[] = ['flagship', 'mid', 'small'];

describe('model catalog coverage', () => {
  it('includes flagship, mid, and small models for all six providers', () => {
    const catalogProviders = new Set(MODEL_CATALOG.map((model) => model.provider));
    const missingTiers = providers.flatMap((provider) => {
      const providerTiers = new Set(
        MODEL_CATALOG.filter((model) => model.provider === provider).map(
          (model) => model.tier
        )
      );
      return tiers
        .filter((tier) => !providerTiers.has(tier))
        .map((tier) => `${provider}:${tier}`);
    });

    expect(catalogProviders).toEqual(new Set(providers));
    expect(missingTiers).toEqual([]);
  });
});
