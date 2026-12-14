export default function InstructorView({ instructor, lab }) {
  return (
    <div className="instructor-wrap">
      <div className="studio-lead-row">
        <div>
          <p className="mini-label">Instructor mode</p>
          <h3>Teach it without notes</h3>
          <p className="studio-sub">{instructor.intro}</p>
        </div>
        <div className="score-chip" data-done="true">
          <strong>Lab {lab.number}</strong>
          <span>Teaching notes</span>
        </div>
      </div>

      <div className="instructor-grid">
        <section className="instructor-card">
          <span className="mini-label">Teaching notes</span>
          <div className="note-stack">
            {instructor.notes.map((note, index) => (
              <div className="teach-note" key={note.title}>
                <span className="teach-num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <h4>{note.title}</h4>
                  <p>{note.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="instructor-card">
          <span className="mini-label">Real-world development scenarios</span>
          <div className="note-stack">
            {instructor.scenarios.map((scenario) => (
              <div className="scenario-card" key={scenario.title}>
                <h4>{scenario.title}</h4>
                <p>{scenario.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="instructor-card">
          <span className="mini-label">Common developer mistakes</span>
          <ul className="mistake-list">
            {instructor.mistakes.map((mistake) => (
              <li key={mistake}>
                <span aria-hidden="true">!</span>
                <p>{mistake}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="instructor-card">
          <span className="mini-label">Explain it back</span>
          <p className="instructor-hint">
            Use these prompts with a partner. If you can answer without looking at the page, you own
            the concept.
          </p>
          <ol className="teach-back-list">
            {instructor.teachBack.map((prompt) => (
              <li key={prompt}>{prompt}</li>
            ))}
          </ol>
        </section>
      </div>

      <div className="studio-note studio-note-muted">
        <strong>Teaching boundary</strong>
        <p>
          Keep every demonstration on this machine and use only the dummy data in the lab. Do not ask
          learners to test a real account, a public website, or a network service.
        </p>
      </div>
    </div>
  );
}
