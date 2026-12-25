const net = require('node:net');

const LOCAL = new Set(['localhost', '127.0.0.1', '::1']);
const connect = net.Socket.prototype.connect;

net.Socket.prototype.connect = function (...args) {
  const first = Array.isArray(args[0]) ? args[0][0] : args[0];
  const host = typeof first === 'object' ? !first.path && first.host : typeof first === 'number' && args[1];
  if (typeof host === 'string' && !LOCAL.has(host)) throw new Error(`network blocked: ${host}`);
  return connect.apply(this, args);
};
