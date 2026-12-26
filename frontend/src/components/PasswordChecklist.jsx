import { Check, Circle } from 'lucide-react';

const RULES = [
  { label: '8+ chars', test: (v) => v.length >= 8 },
  { label: 'Uppercase', test: (v) => /[A-Z]/.test(v) },
  { label: 'Lowercase', test: (v) => /[a-z]/.test(v) },
  { label: 'Number', test: (v) => /\d/.test(v) },
  { label: 'Symbol', test: (v) => /[^A-Za-z0-9]/.test(v) },
];

export default function PasswordChecklist({ value = '' }) {
  if (!value) return null;
  return (
    <div className="pw-checklist" aria-live="polite">
      {RULES.map((rule) => {
        const met = rule.test(value);
        return (
          <span key={rule.label} className={`pw-rule ${met ? 'met' : ''}`}>
            {met ? <Check size={12} /> : <Circle size={10} />}
            {rule.label}
          </span>
        );
      })}
    </div>
  );
}
