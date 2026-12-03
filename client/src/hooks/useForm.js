import { useCallback, useState } from 'react';

/**
 * Minimal form state helper.
 * @template T
 * @param {T} initialValues
 * @returns {{values:T, errors:Record<string,string>, setValues:Function, setErrors:Function,
 *   handleChange:(e:import('react').ChangeEvent<HTMLInputElement>)=>void, reset:()=>void}}
 */
export default function useForm(initialValues) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
  }, []);

  const reset = useCallback(() => {
    setValues(initialValues);
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { values, errors, setValues, setErrors, handleChange, reset };
}
