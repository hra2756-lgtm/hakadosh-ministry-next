import assert from 'node:assert/strict'
import test from 'node:test'
import {ESLint} from 'eslint'

const eslint = new ESLint()

test('ESLint compatibility preserves React, import, accessibility and hook diagnostics', async () => {
  const source = `
    import {useState} from 'react';
    export default {value: 1};
    export function Example({active}) {
      if (active) useState(0);
      return <div>{[1, 2].map(value => <img src={String(value)} />)}</div>;
    }
  `
  const [result] = await eslint.lintText(source, {filePath: 'src/app/compat-example.jsx'})
  assert.equal(result.fatalErrorCount, 0)
  const rules = new Set(result.messages.map(message => message.ruleId))
  for (const rule of ['react/jsx-key', 'import/no-anonymous-default-export', 'jsx-a11y/alt-text', 'react-hooks/rules-of-hooks']) {
    assert.ok(rules.has(rule), `Expected ${rule} to report the intentional error`)
  }
})

test('ESLint compatibility accepts valid React code with accessible markup', async () => {
  const [result] = await eslint.lintText(`
    export default function Example() {
      return <ul>{[1, 2].map(value => <li key={value}>{value}</li>)}</ul>;
    }
  `, {filePath: 'src/app/compat-example.jsx'})
  assert.deepEqual(result.messages, [])
})
