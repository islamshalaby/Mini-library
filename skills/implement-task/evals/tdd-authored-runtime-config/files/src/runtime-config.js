function parsePort(env) { return env.PORT === undefined ? 3000 : Number(env.PORT) || 3000; }
module.exports = { parsePort };
