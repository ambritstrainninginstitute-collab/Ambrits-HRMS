import * as React from 'react';
import { cn } from '../lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';

/**
 * FormTemplate — declarative form card. Pure UI: fields are described by a
 * schema array, there is no validation or submission logic.
 *
 * field types: 'text' | 'email' | 'number' | 'password' | 'date' | 'tel' |
 *              'textarea' | 'select'
 *
 * field shape: { name, label, type, placeholder?, required?, options?: string[],
 *                hint?, colSpan?: 1 | 2 }
 *
 * Props:
 *  - title / description  → card header
 *  - fields               → field schema array
 *  - submitLabel          → primary button text (default "Save")
 *  - secondary            → optional node rendered left of the submit button
 *  - onSubmit             → NOT wired to anything; template only.
 */
export function FormTemplate({
  title,
  description,
  fields = [],
  submitLabel = 'Save',
  secondary,
  className,
}) {
  const [values, setValues] = React.useState(() =>
    Object.fromEntries(fields.map((f) => [f.name, ''])),
  );

  const setValue = (name, v) => setValues((prev) => ({ ...prev, [name]: v }));

  const renderField = (field) => {
    const common = {
      id: field.name,
      placeholder: field.placeholder,
      value: values[field.name] ?? '',
      onChange: (e) => setValue(field.name, e?.target?.value ?? e),
    };
    switch (field.type) {
      case 'textarea':
        return <Textarea rows={3} {...common} />;
      case 'select':
        return (
          <Select onValueChange={(v) => setValue(field.name, v)}>
            <SelectTrigger id={field.name} className="w-full">
              <SelectValue placeholder={field.placeholder || 'Select…'} />
            </SelectTrigger>
            <SelectContent>
              {(field.options || []).map((opt) => (
                <SelectItem key={opt} value={opt}>
                  {opt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      default:
        return <Input type={field.type || 'text'} {...common} />;
    }
  };

  return (
    <Card className={className}>
      {(title || description) && (
        <CardHeader>
          {title && <CardTitle>{title}</CardTitle>}
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
      )}
      <CardContent>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {fields.map((field) => (
            <div
              key={field.name}
              className={cn('flex flex-col gap-2', field.colSpan === 2 && 'md:col-span-2')}
            >
              <Label htmlFor={field.name}>
                {field.label}
                {field.required && <span className="text-red-500">*</span>}
              </Label>
              {renderField(field)}
              {field.hint && <p className="text-muted text-xs">{field.hint}</p>}
            </div>
          ))}
        </div>
        <div className="mt-6 flex items-center justify-end gap-3">
          {secondary}
          <Button variant="gradient" type="button">
            {submitLabel}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
