/**
 * Engine 2: Logic & Rule — Blood Allocation & Lifecycle Engine
 *
 * Hand-built Data Structure: Binary Min-Heap (PriorityQueue)
 * Reason for choosing a Binary Min-Heap:
 * - Blood bank triage and FEFO (First-Expired, First-Out) inventory allocation
 *   repeatedly need the highest-priority item (most urgent patient request, or
 *   earliest-expiring compatible blood unit).
 * - A Min-Heap supports O(log n) insertion and O(log n) minimum extraction,
 *   and O(1) peek, avoiding repeated O(n log n) full-array re-sorting when
 *   allocating units or queuing emergency requests.
 */

class PriorityQueue {
  constructor(comparator) {
    this.heap = [];
    this.compare = comparator;
  }

  size() {
    return this.heap.length;
  }

  isEmpty() {
    return this.heap.length === 0;
  }

  peek() {
    return this.heap.length > 0 ? this.heap[0] : null;
  }

  push(item) {
    this.heap.push(item);
    this._bubbleUp(this.heap.length - 1);
  }

  pop() {
    if (this.heap.length === 0) return null;
    const top = this.heap[0];
    const last = this.heap.pop();
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this._sinkDown(0);
    }
    return top;
  }

  toSortedArray() {
    const copy = new PriorityQueue(this.compare);
    copy.heap = [...this.heap];
    const result = [];
    while (!copy.isEmpty()) {
      result.push(copy.pop());
    }
    return result;
  }

  _bubbleUp(index) {
    let idx = index;
    while (idx > 0) {
      const parentIdx = Math.floor((idx - 1) / 2);
      if (this.compare(this.heap[idx], this.heap[parentIdx]) < 0) {
        [this.heap[idx], this.heap[parentIdx]] = [this.heap[parentIdx], this.heap[idx]];
        idx = parentIdx;
      } else {
        break;
      }
    }
  }

  _sinkDown(index) {
    let idx = index;
    const length = this.heap.length;
    while (true) {
      const left = 2 * idx + 1;
      const right = 2 * idx + 2;
      let smallest = idx;

      if (left < length && this.compare(this.heap[left], this.heap[smallest]) < 0) {
        smallest = left;
      }
      if (right < length && this.compare(this.heap[right], this.heap[smallest]) < 0) {
        smallest = right;
      }

      if (smallest !== idx) {
        [this.heap[idx], this.heap[smallest]] = [this.heap[smallest], this.heap[idx]];
        idx = smallest;
      } else {
        break;
      }
    }
  }
}

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

// Directed Compatibility Map: recipient blood group -> compatible RBC donor groups
const COMPATIBLE_DONOR_GROUPS = {
  'O-': ['O-'],
  'O+': ['O+', 'O-'],
  'A-': ['A-', 'O-'],
  'A+': ['A+', 'A-', 'O+', 'O-'],
  'B-': ['B-', 'O-'],
  'B+': ['B+', 'B-', 'O+', 'O-'],
  'AB-': ['AB-', 'A-', 'B-', 'O-'],
  'AB+': ['AB+', 'AB-', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-'],
};

const URGENCY_WEIGHT = {
  Critical: 1,
  High: 2,
  Medium: 3,
  Low: 4,
};

const VALID_UNIT_TRANSITIONS = {
  Quarantined: ['Available', 'Discarded'],
  Available: ['Reserved', 'Issued', 'Quarantined', 'Discarded'],
  Reserved: ['Available', 'Issued', 'Quarantined', 'Discarded'],
  Issued: [],
  Discarded: [],
};

function isUnitExpired(unit, referenceDate = new Date()) {
  if (!unit || !unit.expiryDate) return true;
  const exp = new Date(unit.expiryDate);
  const ref = new Date(referenceDate);
  // Compare calendar day boundaries in UTC so a unit expiring today is usable until end of day
  const expDay = Date.UTC(exp.getUTCFullYear(), exp.getUTCMonth(), exp.getUTCDate());
  const refDay = Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate());
  return expDay < refDay;
}

function getCompatibleDonorGroups(recipientGroup) {
  return COMPATIBLE_DONOR_GROUPS[recipientGroup] || [];
}

function validateUnitTransition(unit, nextStatus, referenceDate = new Date()) {
  if (!unit) {
    return { valid: false, reason: 'Blood unit not found.' };
  }
  const allowed = VALID_UNIT_TRANSITIONS[unit.status];
  if (!allowed) {
    return { valid: false, reason: `Unknown current unit status "${unit.status}".` };
  }
  if (unit.status === nextStatus) {
    return { valid: false, reason: `Unit is already ${nextStatus}.` };
  }
  if (!allowed.includes(nextStatus)) {
    return {
      valid: false,
      reason: `Cannot change unit status from "${unit.status}" to "${nextStatus}".`,
    };
  }
  if (['Available', 'Reserved', 'Issued'].includes(nextStatus)) {
    if (unit.screeningStatus !== 'Passed') {
      return {
        valid: false,
        reason: `Unit cannot be marked "${nextStatus}" while screeningStatus is "${unit.screeningStatus}".`,
      };
    }
    if (isUnitExpired(unit, referenceDate)) {
      return {
        valid: false,
        reason: `Unit ${unit.unitId} is expired and can only be Discarded or Quarantined.`,
      };
    }
  }
  return { valid: true };
}

/**
 * Ranks pending requests using a Min-Heap:
 * 1. Urgency weight (Critical=1 .. Low=4)
 * 2. Oldest request createdAt first (FIFO fairness)
 */
function rankPendingRequests(requests) {
  const pq = new PriorityQueue((a, b) => {
    const wa = URGENCY_WEIGHT[a.urgency] || 99;
    const wb = URGENCY_WEIGHT[b.urgency] || 99;
    if (wa !== wb) return wa - wb;
    const ta = new Date(a.createdAt || 0).getTime();
    const tb = new Date(b.createdAt || 0).getTime();
    return ta - tb;
  });

  for (const req of requests) {
    if (req.status === 'Pending') {
      pq.push(req);
    }
  }

  return pq.toSortedArray();
}

/**
 * Selects optimal compatible units for a recipient blood group using a Min-Heap:
 * 1. Exact blood group match preferred over cross-compatible group (preserves O- universal stock)
 * 2. Earliest expiryDate first (FEFO - First-Expired, First-Out)
 */
function allocateUnitsForRequest(recipientBloodGroup, unitsRequired, units, referenceDate = new Date()) {
  const compatibleGroups = getCompatibleDonorGroups(recipientBloodGroup);
  if (compatibleGroups.length === 0) {
    return {
      ok: false,
      reason: `Unsupported blood group "${recipientBloodGroup}".`,
      allocated: [],
    };
  }

  const pq = new PriorityQueue((a, b) => {
    const aExact = a.bloodGroup === recipientBloodGroup ? 0 : 1;
    const bExact = b.bloodGroup === recipientBloodGroup ? 0 : 1;
    if (aExact !== bExact) return aExact - bExact;
    const aExp = new Date(a.expiryDate).getTime();
    const bExp = new Date(b.expiryDate).getTime();
    return aExp - bExp;
  });

  for (const unit of units) {
    if (
      unit.status === 'Available' &&
      unit.screeningStatus === 'Passed' &&
      !isUnitExpired(unit, referenceDate) &&
      compatibleGroups.includes(unit.bloodGroup)
    ) {
      pq.push(unit);
    }
  }

  if (pq.size() < unitsRequired) {
    return {
      ok: false,
      reason: `Insufficient compatible blood units for ${recipientBloodGroup}: required ${unitsRequired}, available ${pq.size()}.`,
      allocated: [],
      availableCount: pq.size(),
    };
  }

  const allocated = [];
  for (let i = 0; i < unitsRequired; i += 1) {
    allocated.push(pq.pop());
  }

  return {
    ok: true,
    allocated,
    availableCount: pq.size() + allocated.length,
  };
}

function classifyStockLevel(availableCount) {
  if (availableCount === 0) return 'Out of Stock';
  if (availableCount < 5) return 'Low Stock';
  return 'Available';
}

function computeStockOverview(units, referenceDate = new Date()) {
  return BLOOD_GROUPS.map((group) => {
    const groupUnits = units.filter((u) => u.bloodGroup === group);
    const available = groupUnits.filter(
      (u) => u.status === 'Available' && u.screeningStatus === 'Passed' && !isUnitExpired(u, referenceDate)
    ).length;
    return {
      group,
      total: groupUnits.length,
      available,
      stockStatus: classifyStockLevel(available),
    };
  });
}

module.exports = {
  PriorityQueue,
  BLOOD_GROUPS,
  COMPATIBLE_DONOR_GROUPS,
  URGENCY_WEIGHT,
  VALID_UNIT_TRANSITIONS,
  isUnitExpired,
  getCompatibleDonorGroups,
  validateUnitTransition,
  rankPendingRequests,
  allocateUnitsForRequest,
  classifyStockLevel,
  computeStockOverview,
};
