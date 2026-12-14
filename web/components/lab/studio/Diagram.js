export default function Diagram({ diagram }) {
  if (!diagram) return null;

  if (diagram.type === 'flow') {
    return (
      <figure className="diagram">
        <div className="flow-line">
          {diagram.items.map((item, index) => (
            <div className="flow-node" key={item.label}>
              <span className="flow-node-num" aria-hidden="true">{index + 1}</span>
              <strong>{item.label}</strong>
              <span>{item.detail}</span>
            </div>
          ))}
        </div>
        {diagram.caption ? <figcaption>{diagram.caption}</figcaption> : null}
      </figure>
    );
  }

  if (diagram.type === 'query') {
    return (
      <figure className="diagram diagram-query">
        <div className="query-parts">
          {diagram.parts.map((part, index) => (
            <span
              className="query-part"
              data-tone={part.tone ?? 'plain'}
              key={`${index}-${part.text.slice(0, 8)}`}
            >
              {part.text}
            </span>
          ))}
        </div>
        {diagram.caption ? <figcaption>{diagram.caption}</figcaption> : null}
        <div className="query-legend">
          <span><i data-tone="plain" /> query structure</span>
          <span><i data-tone="value" /> developer quotes / value</span>
          <span><i data-tone="danger" /> injected syntax</span>
          <span><i data-tone="comment" /> comment</span>
          <span><i data-tone="dead" /> removed by the comment</span>
        </div>
      </figure>
    );
  }

  return null;
}
