/**
 * Labeled input / textarea / select with inline error.
 * @param {{label:string,name:string,error?:string,as?:'input'|'textarea'|'select'}} props
 */
export default function FormField({ label, name, error, as = 'input', children, ...rest }) {
  const Tag = as;
  return (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      <Tag id={name} name={name} className={`input ${error ? 'border-red-400' : ''}`} {...rest}>
        {children}
      </Tag>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
