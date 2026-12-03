import FormField from '../common/FormField.jsx';

/**
 * Editor for one MCQ question inside the quiz builder.
 * @param {{index:number, question:{text:string,options:string[],correctIndex:number},
 *   canRemove:boolean, onChange:(patch:object)=>void, onRemove:()=>void}} props
 */
export default function QuestionEditor({ index, question, canRemove, onChange, onRemove }) {
  const setOption = (oi, value) =>
    onChange({ options: question.options.map((o, i) => (i === oi ? value : o)) });

  return (
    <div className="card space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Question {index + 1}</h2>
        {canRemove && <button type="button" className="text-sm text-red-600 underline" onClick={onRemove}>Remove</button>}
      </div>
      <FormField label="Question" name={`q${index}`} value={question.text} onChange={(e) => onChange({ text: e.target.value })} />
      <div className="space-y-2">
        <p className="label">Options (select the correct one)</p>
        {question.options.map((o, oi) => (
          <div key={oi} className="flex items-center gap-2">
            <input type="radio" name={`correct${index}`} checked={question.correctIndex === oi} onChange={() => onChange({ correctIndex: oi })} />
            <input className="input" placeholder={`Option ${oi + 1}`} value={o} onChange={(e) => setOption(oi, e.target.value)} />
          </div>
        ))}
      </div>
    </div>
  );
}
