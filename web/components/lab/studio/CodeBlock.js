export default function CodeBlock({
  label,
  language = 'text',
  tone = 'neutral',
  source = '',
  highlight = [],
  className = '',
}) {
  const lines = String(source).split('\n');
  const highlighted = new Set(highlight);

  return (
    <figure className={`code-block ${className}`.trim()} data-tone={tone}>
      <figcaption className="code-block-head">
        <span>{label ?? 'Code'}</span>
        <span>{language}</span>
      </figcaption>
      <div className="code-scroll" tabIndex={0} role="region" aria-label={label ?? 'Code example'}>
        <div className="code-lines">
          {lines.map((line, index) => (
            <div
              key={`${index}-${line.slice(0, 12)}`}
              className={`code-line ${highlighted.has(index + 1) ? 'is-highlight' : ''}`.trim()}
            >
              <span className="code-line-num" aria-hidden="true">{index + 1}</span>
              <code>{line === '' ? ' ' : line}</code>
            </div>
          ))}
        </div>
      </div>
    </figure>
  );
}
