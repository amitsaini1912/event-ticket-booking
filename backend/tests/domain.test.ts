import { hasStarted, roundMoney } from '../src/domain/rules';

describe('domain rules', () => {
  describe('hasStarted', () => {
    const event = { dateTime: '2027-02-15T18:30:00.000Z' };

    it('is false before the start time', () => {
      expect(hasStarted(event, new Date('2027-02-15T18:29:59.999Z'))).toBe(false);
    });

    it('is true exactly at the start time', () => {
      expect(hasStarted(event, new Date('2027-02-15T18:30:00.000Z'))).toBe(true);
    });

    it('is true after the start time', () => {
      expect(hasStarted(event, new Date('2027-03-01T00:00:00.000Z'))).toBe(true);
    });
  });

  describe('roundMoney', () => {
    it('removes floating point noise', () => {
      expect(roundMoney(0.1 * 3)).toBe(0.3);
    });

    it('rounds to two decimals', () => {
      expect(roundMoney(19.999)).toBe(20);
      expect(roundMoney(12.345)).toBe(12.35);
    });
  });
});
