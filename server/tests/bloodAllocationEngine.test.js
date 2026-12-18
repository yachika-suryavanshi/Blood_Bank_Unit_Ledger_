const test = require('node:test');
const assert = require('node:assert/strict');
const {
  PriorityQueue,
  getCompatibleDonorGroups,
  validateUnitTransition,
  rankPendingRequests,
  allocateUnitsForRequest,
  computeStockOverview,
} = require('../engine/bloodAllocationEngine');

test('PriorityQueue (Min-Heap) maintains ascending order and O(log n) pop', () => {
  const pq = new PriorityQueue((a, b) => a - b);
  [15, 3, 22, 1, 9, 5].forEach((n) => pq.push(n));

  assert.equal(pq.size(), 6);
  assert.equal(pq.peek(), 1);
  assert.deepEqual(pq.toSortedArray(), [1, 3, 5, 9, 15, 22]);
  assert.equal(pq.pop(), 1);
  assert.equal(pq.pop(), 3);
  assert.equal(pq.size(), 4);
});

test('ABO/Rh compatibility matrix enforces safe donor-recipient matching', () => {
  assert.deepEqual(getCompatibleDonorGroups('O-'), ['O-']);
  assert.deepEqual(getCompatibleDonorGroups('AB+'), ['AB+', 'AB-', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-']);
  assert.deepEqual(getCompatibleDonorGroups('A-'), ['A-', 'O-']);
  assert.deepEqual(getCompatibleDonorGroups('INVALID'), []);
});

test('rankPendingRequests prioritizes Critical > High > Medium > Low with FIFO tie-breaker', () => {
  const requests = [
    { requestId: 'R1', urgency: 'Low', status: 'Pending', createdAt: '2026-11-01T10:00:00Z' },
    { requestId: 'R2', urgency: 'Critical', status: 'Pending', createdAt: '2026-11-02T10:00:00Z' },
    { requestId: 'R3', urgency: 'Critical', status: 'Pending', createdAt: '2026-11-01T08:00:00Z' },
    { requestId: 'R4', urgency: 'High', status: 'Fulfilled', createdAt: '2026-11-01T07:00:00Z' },
    { requestId: 'R5', urgency: 'Medium', status: 'Pending', createdAt: '2026-11-01T09:00:00Z' },
  ];

  const ranked = rankPendingRequests(requests).map((r) => r.requestId);
  assert.deepEqual(ranked, ['R3', 'R2', 'R5', 'R1']);
});

test('allocateUnitsForRequest prefers exact blood group and earliest expiry (FEFO), ignoring expired/failed', () => {
  const refDate = new Date('2026-11-30T00:00:00Z');
  const units = [
    { unitId: 'U-EXPIRED', bloodGroup: 'A+', status: 'Available', screeningStatus: 'Passed', expiryDate: '2026-11-20' },
    { unitId: 'U-FAILED', bloodGroup: 'A+', status: 'Available', screeningStatus: 'Failed', expiryDate: '2026-12-05' },
    { unitId: 'U-ONEG-EARLY', bloodGroup: 'O-', status: 'Available', screeningStatus: 'Passed', expiryDate: '2026-12-01' },
    { unitId: 'U-A-LATE', bloodGroup: 'A+', status: 'Available', screeningStatus: 'Passed', expiryDate: '2026-12-20' },
    { unitId: 'U-A-EARLY', bloodGroup: 'A+', status: 'Available', screeningStatus: 'Passed', expiryDate: '2026-12-03' },
  ];

  const plan = allocateUnitsForRequest('A+', 3, units, refDate);
  assert.equal(plan.ok, true);
  assert.deepEqual(
    plan.allocated.map((u) => u.unitId),
    ['U-A-EARLY', 'U-A-LATE', 'U-ONEG-EARLY']
  );

  const insufficient = allocateUnitsForRequest('A+', 4, units, refDate);
  assert.equal(insufficient.ok, false);
  assert.match(insufficient.reason, /Insufficient compatible blood units/);
});

test('validateUnitTransition blocks unsafe transitions and expired/unscreened releases', () => {
  const refDate = new Date('2026-11-30T00:00:00Z');

  const failedUnit = { unitId: 'U1', status: 'Quarantined', screeningStatus: 'Failed', expiryDate: '2026-12-20' };
  assert.equal(validateUnitTransition(failedUnit, 'Available', refDate).valid, false);
  assert.equal(validateUnitTransition(failedUnit, 'Discarded', refDate).valid, true);

  const expiredUnit = { unitId: 'U2', status: 'Quarantined', screeningStatus: 'Passed', expiryDate: '2026-11-15' };
  assert.equal(validateUnitTransition(expiredUnit, 'Available', refDate).valid, false);

  const issuedUnit = { unitId: 'U3', status: 'Issued', screeningStatus: 'Passed', expiryDate: '2026-12-20' };
  assert.equal(validateUnitTransition(issuedUnit, 'Available', refDate).valid, false);
});

test('computeStockOverview classifies Out of Stock, Low Stock, and Available accurately', () => {
  const refDate = new Date('2026-11-30T00:00:00Z');
  const units = [
    ...Array.from({ length: 5 }, (_, i) => ({
      unitId: `OP-${i}`,
      bloodGroup: 'O+',
      status: 'Available',
      screeningStatus: 'Passed',
      expiryDate: '2026-12-10',
    })),
    { unitId: 'AP-1', bloodGroup: 'A+', status: 'Available', screeningStatus: 'Passed', expiryDate: '2026-12-10' },
  ];

  const overview = computeStockOverview(units, refDate);
  const oPos = overview.find((g) => g.group === 'O+');
  const aPos = overview.find((g) => g.group === 'A+');
  const abNeg = overview.find((g) => g.group === 'AB-');

  assert.equal(oPos.stockStatus, 'Available');
  assert.equal(aPos.stockStatus, 'Low Stock');
  assert.equal(abNeg.stockStatus, 'Out of Stock');
});
