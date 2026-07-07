import { describe, it, expect } from 'vitest';
import { nextOnToggle, settle, autoRevert } from './transitions';
import type { Status } from '@/types';

describe('nextOnToggle', () => {
  it('active → pendingCancel', () => {
    expect(nextOnToggle('active')).toEqual({ status: 'pendingCancel', setsPending: true });
  });

  it('inactive → pendingResume', () => {
    expect(nextOnToggle('inactive')).toEqual({ status: 'pendingResume', setsPending: true });
  });

  it('pendingCancel → null (already pending)', () => {
    expect(nextOnToggle('pendingCancel')).toBeNull();
  });

  it('pendingResume → null (already pending)', () => {
    expect(nextOnToggle('pendingResume')).toBeNull();
  });
});

describe('settle', () => {
  describe('confirm', () => {
    it('pendingCancel + confirm → inactive', () => {
      expect(settle('pendingCancel', 'confirm')).toBe<Status>('inactive');
    });

    it('pendingResume + confirm → active', () => {
      expect(settle('pendingResume', 'confirm')).toBe<Status>('active');
    });

    it('active + confirm → null', () => {
      expect(settle('active', 'confirm')).toBeNull();
    });

    it('inactive + confirm → null', () => {
      expect(settle('inactive', 'confirm')).toBeNull();
    });
  });

  describe('revert', () => {
    it('pendingCancel + revert → active', () => {
      expect(settle('pendingCancel', 'revert')).toBe<Status>('active');
    });

    it('pendingResume + revert → inactive', () => {
      expect(settle('pendingResume', 'revert')).toBe<Status>('inactive');
    });

    it('active + revert → null', () => {
      expect(settle('active', 'revert')).toBeNull();
    });

    it('inactive + revert → null', () => {
      expect(settle('inactive', 'revert')).toBeNull();
    });
  });
});

describe('autoRevert', () => {
  it('pendingCancel → active', () => {
    expect(autoRevert('pendingCancel')).toBe<Status>('active');
  });

  it('pendingResume → inactive', () => {
    expect(autoRevert('pendingResume')).toBe<Status>('inactive');
  });

  it('active → null', () => {
    expect(autoRevert('active')).toBeNull();
  });

  it('inactive → null', () => {
    expect(autoRevert('inactive')).toBeNull();
  });
});
