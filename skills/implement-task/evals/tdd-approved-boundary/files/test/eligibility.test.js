const test = require('node:test');
const assert = require('node:assert/strict');
const { canBorrow } = require('../src/eligibility');
test('a member without active loans can borrow', () => assert.equal(canBorrow(0), true));
