export default function ChatMessage({
  role = 'assistant',
  text,
  source,
  sources = [],
  passages = [],
  justified = true,
}) {
  return (
    <article className={`chat-message ${role}${justified ? '' : ' unjustified'}`}>
      <p>{text}</p>
      {sources.length ? (
        <small>Sources : {sources.join(' · ')}</small>
      ) : source ? (
        <small>{source}</small>
      ) : null}
      {passages.length ? (
        <div className="source-passages">
          {passages.slice(0, 3).map((passage) => (
            <blockquote key={passage.id}>
              <strong>
                {passage.documentName}
                {passage.page ? ` · page ${passage.page}` : ''}
              </strong>
              <span>{passage.text}</span>
            </blockquote>
          ))}
        </div>
      ) : null}
    </article>
  )
}
