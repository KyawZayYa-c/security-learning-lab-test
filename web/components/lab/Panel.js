export default function Panel({ id, number, title, aside, children, className = '' }) {
  return (
    <section id={id} className={`panel lab-panel ${className}`.trim()} aria-labelledby={`${id}-title`}>
      <div className="section-head">
        <span className="section-num" aria-hidden="true">{number}</span>
        <h2 id={`${id}-title`}>{title}</h2>
        {aside ? <div className="section-aside">{aside}</div> : null}
      </div>
      <div className="panel-body">{children}</div>
    </section>
  );
}
