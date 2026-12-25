import styles from "./RdSegmented.module.css";

interface RdSegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface RdSegmentedProps<T extends string> {
  options: RdSegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function RdSegmented<T extends string>({ options, value, onChange, className }: RdSegmentedProps<T>) {
  return (
    <div className={`${styles.row} ${className ?? ""}`} role="radiogroup">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          className={`${styles.option} ${value === option.value ? styles.optionActive : ""}`}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
