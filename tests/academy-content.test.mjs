import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { presenter } from '../docs/.vitepress/theme/components/context-decisions/presentation.mjs'
import { handoverMarkdown, initialState, transition } from '../docs/.vitepress/theme/components/context-decisions/simulation.mjs'

const read = file => readFileSync(new URL('../docs/' + file, import.meta.url), 'utf8')

for (const language of ['fr','ro']) {
  test(language + ' reuses the same validation contract and decision outcomes', () => {
    const t = presenter(JSON.parse(read('.vitepress/theme/components/context-copy.json'))[language])
    const state = initialState()
    const preview = transition(state, 'preview')
    assert.notEqual(t(preview.consequence), preview.consequence)
    assert.match(t(preview.consequence), /Reference is required/)
    assert.match(t(preview.consequence), /Amount must be positive/)
    assert.equal(preview.preview.status, 'failed')
    assert.match(t(state.loaded.spec.content), /amount <= 0/)
    assert.match(read(language + '/interactive/context-engineering-lab/index.md'), /ContextDecisionLab language=/)
  })
  test(language + ' study maps and decks supply translated titles without changing paths', () => {
    for (const id of ['associate-study-map','developer-study-map','study-map','permissions-deep-dive','skills-deep-dive','mcp-protocol']) {
      const file = 'public/academy/' + id
      const html = read(file + '.html')
      const title = html.match(/<title>(.+)<\/title>/)[1]
      const window = {}
      runInNewContext(read(file + '.languages.js'), {window})
      assert.ok(window.lessonCopy[language][title], id)
      assert.ok(html.includes(id + '.languages.js'))
    }
  })
}

for (const language of ['fr', 'ro']) {
  test(language + ' handovers translate action history while keeping the original filenames and validation messages', () => {
    const t = presenter(JSON.parse(read('.vitepress/theme/components/context-copy.json'))[language])
    let state = initialState()
    for (const [action, source] of [['preview'], ['refresh', 'spec'], ['load', 'code'], ['investigate'], ['preview'], ['save']]) {
      state = transition(state, action, source)
    }
    const text = t(handoverMarkdown(state.handover))
    assert.doesNotMatch(text, / to r2|^- load:|Retained claims|Actual code execution/m)
    for (const literal of ['Reference is required', 'Amount must be positive', 'task-brief.md', 'specification.md', 'src/entries.mjs']) {
      assert.ok(text.includes(literal), literal)
    }
  })
}
