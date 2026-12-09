import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import { resetLocalHomologacaoDb } from '../services/localStore';

// Garante que os testes de UI sejam determinísticos mesmo quando houver um .env real configurado
vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: false,
  useSupabaseBackend: false,
  isLocalDemoModeForced: () => false,
  setLocalDemoModeForced: vi.fn(),
  supabase: null,
}));

beforeEach(() => {
  resetLocalHomologacaoDb();
});

afterEach(() => {
  cleanup();
});
