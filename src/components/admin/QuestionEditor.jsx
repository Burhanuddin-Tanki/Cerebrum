import { useState } from 'react'

const blank = { type: 'mcq', difficulty: 'medium', question: '', options: ['', '', '', ''], correct_answer: '', explanation: '' }

export default function QuestionEditor({ initial, onSave, onCancel }) {
  const start = { ...blank, ...initial, options: initial?.options ? [...initial.options] : [...blank.options] }
  const [form, setForm] = useState(start)
  const [correctIndex, setCorrectIndex] = useState(Math.max(start.options.indexOf(start.correct_answer), 0))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))
  const setOption = (i) => (e) =>
    setForm((f) => ({ ...f, options: f.options.map((o, j) => (j === i ? e.target.value : o)) }))

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    const isMcq = form.type === 'mcq'
    const payload = {
      type: form.type,
      difficulty: form.difficulty,
      question: form.question,
      options: isMcq ? form.options : null,
      correct_answer: isMcq ? form.options[correctIndex] : form.correct_answer,
      explanation: form.explanation,
    }
    const problem = await onSave(payload)
    if (problem) {
      setError(problem)
      setSaving(false)
    }
  }

  return (
    <form className="q-editor card" onSubmit={handleSubmit}>
      <div className="q-editor-row">
        <label>
          Type
          <select value={form.type} onChange={set('type')}>
            <option value="mcq">Multiple choice</option>
            <option value="subjective">Written</option>
          </select>
        </label>
        <label>
          Difficulty
          <select value={form.difficulty} onChange={set('difficulty')}>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </label>
      </div>
      <label>
        Question
        <textarea rows={3} value={form.question} onChange={set('question')} required />
      </label>
      {form.type === 'mcq' ? (
        <fieldset className="q-editor-options">
          <legend>Options (select the correct one)</legend>
          {form.options.map((opt, i) => (
            <div key={i} className="q-editor-option">
              <input
                type="radio"
                name="correct"
                checked={correctIndex === i}
                onChange={() => setCorrectIndex(i)}
                aria-label={`Option ${'ABCD'[i]} is correct`}
              />
              <span className="option-letter">{'ABCD'[i]}</span>
              <input value={opt} onChange={setOption(i)} placeholder={`Option ${'ABCD'[i]}`} required />
            </div>
          ))}
        </fieldset>
      ) : (
        <label>
          Model answer
          <textarea rows={4} value={form.correct_answer} onChange={set('correct_answer')} required />
        </label>
      )}
      <label>
        Explanation
        <textarea rows={2} value={form.explanation} onChange={set('explanation')} />
      </label>
      {error && <div className="error-msg">{error}</div>}
      <div className="row-gap">
        <button type="submit" className="btn btn-primary btn-small" disabled={saving} style={{ width: 'auto' }}>
          {saving ? 'Saving…' : 'Save question'}
        </button>
        <button type="button" className="btn btn-secondary btn-small" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}
