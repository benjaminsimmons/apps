import { useState } from 'react';
import type { JSX } from 'react';
import type { CustomField } from './types.ts';
import type { DragRowProps } from './useDragOrder.ts';
import { FIELD_TYPES } from './customFields.ts';

export interface CustomFieldRowProps {
  field: CustomField;
  /** Makes the row draggable; spread onto the `<li>`. */
  rowProps: DragRowProps
  /** True while another field is dragged over this one. */
  over: boolean
  onEdit: (changes: { name: string; options?: string[] }) => boolean
  onDelete: () => void
  /** Undefined for the first field. */
  onUp?: () => void
  /** Undefined for the last field. */
  onDown?: () => void
}

export function CustomFieldRow(props: CustomFieldRowProps): JSX.Element {
  const { field, rowProps, over, onEdit, onDelete, onUp, onDown } = props;
  
  const [name, setName] = useState(field.name);
  const [options, setOptions] = useState((field.options ?? []).join('\n'));
  const [saved, setSaved] = useState(false);
  const [confirming, setConfirming] = useState(false);
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newOptions = field.type === 'choice' ? options.split('\n') : undefined;
    const success = onEdit({ name, options: newOptions });
    setSaved(success);
  };
  
  if (confirming) {
    return (
      <li data-field={field.id} className="drop-target">
        <p>Delete this field? Tasks stop showing it. What is in it stays in your file.</p>
        <button type="button" className="danger" onClick={onDelete}>Yes, delete this field</button>
        <button type="button" className="secondary" onClick={() => setConfirming(false)}>Keep it</button>
      </li>
    );
  }
  
  return (
    <li data-field={field.id} className={over ? 'drop-target' : ''} {...rowProps}>
      <form className="field-edit" onSubmit={handleSubmit}>
        <input
          type="text"
          autoComplete="off"
          aria-label={'Field name: ' + field.name}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSaved(false);
          }}
        />
        <span>{FIELD_TYPES.find((t) => t.type === field.type)?.label}</span>
        {field.type === 'choice' && (
          <textarea
            rows={4}
            aria-label={'Options for ' + field.name + ', one on each line'}
            value={options}
            onChange={(e) => {
              setOptions(e.target.value);
              setSaved(false);
            }}
          />
        )}
        <button type="submit" className="secondary" aria-label={'Save field: ' + field.name}>Save</button>
      </form>
      
      {onUp && (
        <button type="button" className="secondary" aria-label={'Move up: ' + field.name} onClick={onUp}>↑</button>
      )}
      {onDown && (
        <button type="button" className="secondary" aria-label={'Move down: ' + field.name} onClick={onDown}>↓</button>
      )}
      
      <button type="button" className="danger" aria-label={'Delete field: ' + field.name} onClick={() => setConfirming(true)}>Delete</button>
      
      {saved && (
        <p role="status">Field saved.</p>
      )}
    </li>
  );
}
