'use strict';
// Minimal JSON-Schema subset validator (no dependencies).
// Supports: type (incl. arrays of types, "integer"), enum, required, properties,
// additionalProperties:false, items, minItems, minLength, minimum, maximum, $ref to #/$defs/*.
const fs = require('fs');
const path = require('path');

const SCHEMA = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'schema', 'storyboard.schema.json'), 'utf8'));

function typeOf(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (typeof v === 'number') return Number.isInteger(v) ? 'integer' : 'number';
  return typeof v;
}

function matchesType(v, t) {
  const actual = typeOf(v);
  return actual === t || (t === 'number' && actual === 'integer');
}

function check(value, schema, where, errors, root) {
  if (schema.$ref) {
    const key = schema.$ref.replace('#/$defs/', '');
    return check(value, root.$defs[key], where, errors, root);
  }
  if (schema.type) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some(t => matchesType(value, t))) {
      errors.push(`${where}: expected ${types.join('|')}, got ${typeOf(value)}`);
      return;
    }
  }
  if (schema.enum && !schema.enum.includes(value)) {
    errors.push(`${where}: ${JSON.stringify(value)} is not one of ${schema.enum.join(', ')}`);
  }
  if (typeof value === 'string' && schema.minLength && value.length < schema.minLength) {
    errors.push(`${where}: string shorter than ${schema.minLength}`);
  }
  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) errors.push(`${where}: ${value} < ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum) errors.push(`${where}: ${value} > ${schema.maximum}`);
  }
  if (Array.isArray(value)) {
    if (schema.minItems && value.length < schema.minItems) errors.push(`${where}: needs at least ${schema.minItems} item(s)`);
    if (schema.items) value.forEach((v, i) => check(v, schema.items, `${where}[${i}]`, errors, root));
  }
  if (typeOf(value) === 'object') {
    for (const key of schema.required || []) {
      if (!(key in value)) errors.push(`${where}: missing required "${key}"`);
    }
    const props = schema.properties || {};
    for (const [key, v] of Object.entries(value)) {
      if (props[key]) check(v, props[key], `${where}.${key}`, errors, root);
      else if (schema.additionalProperties === false) errors.push(`${where}: unknown field "${key}"`);
    }
  }
}

function validateSchema(plan) {
  const errors = [];
  check(plan, SCHEMA, 'plan', errors, SCHEMA);
  return errors;
}

module.exports = { validateSchema, SCHEMA };
