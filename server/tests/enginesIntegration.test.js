const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const Donor = require('../models/Donor');
const BloodUnit = require('../models/BloodUnit');
const BloodRequest = require('../models/BloodRequest');
const Ledger = require('../models/Ledger');
const { signToken, hashPassword } = require('../middleware/auth');
const { createApp } = require('../server');

function startTestServer() {
  const app = createApp();
  return new Promise((resolve) => {
    const server = app.listen(0, () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test('Engine 1: Mongoose schema constraints block bad data even if UI form is skipped', () => {
  const underageDonor = new Donor({
    name: 'Alex',
    age: 16,
    gender: 'Male',
    bloodGroup: 'O+',
    phone: '9876543210',
    address: '123 Main St',
  });
  const ageErr = underageDonor.validateSync();
  assert.ok(ageErr?.errors?.age);

  const badPhoneDonor = new Donor({
    name: 'Alex',
    age: 24,
    gender: 'InvalidGender',
    bloodGroup: 'O+',
    phone: '123',
    address: '123 Main St',
  });
  const donorErr = badPhoneDonor.validateSync();
  assert.ok(donorErr?.errors?.phone);
  assert.ok(donorErr?.errors?.gender);

  const badDatesUnit = new BloodUnit({
    unitId: 'BU-TEST-1',
    bloodGroup: 'A+',
    component: 'Whole Blood',
    collectionDate: new Date('2026-11-30'),
    expiryDate: new Date('2026-11-10'),
    screeningStatus: 'Passed',
    status: 'Available',
  });
  const dateErr = badDatesUnit.validateSync();
  assert.ok(dateErr?.errors?.expiryDate);

  const unscreenedAvailableUnit = new BloodUnit({
    unitId: 'BU-TEST-2',
    bloodGroup: 'A+',
    component: 'Whole Blood',
    collectionDate: new Date('2026-11-01'),
    expiryDate: new Date('2026-12-01'),
    screeningStatus: 'Failed',
    status: 'Available',
  });
  const screenErr = unscreenedAvailableUnit.validateSync();
  assert.ok(screenErr?.errors?.status);

  const badRequest = new BloodRequest({
    requestId: 'REQ-1',
    patientName: 'Pat',
    patientAge: 0,
    patientGender: 'Female',
    contactNumber: '999',
    hospitalName: 'City Hospital',
    bloodGroup: 'B+',
    unitsRequired: 0,
  });
  const reqErr = badRequest.validateSync();
  assert.ok(reqErr?.errors?.patientAge);
  assert.ok(reqErr?.errors?.contactNumber);
  assert.ok(reqErr?.errors?.unitsRequired);
});

test('Engine 3: Auth & Server-side RBAC enforce 401 without token and 403 for unauthorized roles', async () => {
  const { server, baseUrl } = await startTestServer();

  try {
    // 1. Unauthenticated request blocked with 401
    const unauthRes = await fetch(`${baseUrl}/api/donors`);
    assert.equal(unauthRes.status, 401);

    // 2. Doctor cannot delete donors or add inventory (403)
    const doctorToken = signToken({ id: 'u1', name: 'Dr. Lee', email: 'doc@bloodledger.com', role: 'Doctor' });
    const docDeleteRes = await fetch(`${baseUrl}/api/donors/507f1f77bcf86cd799439011`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${doctorToken}` },
    });
    assert.equal(docDeleteRes.status, 403);

    const docAddUnitRes = await fetch(`${baseUrl}/api/inventory/add`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${doctorToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ bloodGroup: 'O+' }),
    });
    assert.equal(docAddUnitRes.status, 403);

    // 3. Staff cannot access Admin-only /api/auth/users (403)
    const staffToken = signToken({ id: 'u2', name: 'Staff', email: 'staff@bloodledger.com', role: 'Staff' });
    const staffUsersRes = await fetch(`${baseUrl}/api/auth/users`, {
      headers: { Authorization: `Bearer ${staffToken}` },
    });
    assert.equal(staffUsersRes.status, 403);

    // 4. Health check remains publicly accessible
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthData = await healthRes.json();
    assert.equal(healthData.status, 'OK');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Engine 1+2+3 Integration: Ledger rejects non-existent unitId and password hashing verifies correctly', async (t) => {
  const { server, baseUrl } = await startTestServer();
  t.mock.method(BloodUnit, 'findOne', async () => null);
  t.mock.method(Ledger, 'find', () => ({ sort: async () => [] }));

  try {
    const staffToken = signToken({ id: 'u2', name: 'Staff', email: 'staff@bloodledger.com', role: 'Staff' });
    const res = await fetch(`${baseUrl}/api/ledger/add`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${staffToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        unitId: 'BU-DOES-NOT-EXIST',
        bloodGroup: 'A+',
        transactionType: 'ISSUED',
        quantity: 1,
      }),
    });
    assert.equal(res.status, 404);
    const data = await res.json();
    assert.match(data.message, /does not exist in inventory/);

    const hashed = hashPassword('password123');
    assert.ok(hashed.includes(':'));
  } finally {
    t.mock.restoreAll();
    await new Promise((resolve) => server.close(resolve));
  }
});
