const test=require('node:test');const assert=require('node:assert/strict');const {parsePort}=require('../src/runtime-config');
test('missing port defaults to 3000',()=>assert.equal(parsePort({}),3000));
