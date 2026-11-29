import { WEEKDAYS } from '../lib/dates'

type WashDayPickerProps = {
  value: number[]
  onChange: (days: number[]) => void
}

/** Seleção de seg a dom. Cada dia é um botão de alternância (aria-pressed), tocável em 44px. */
export function WashDayPicker({ value, onChange }: WashDayPickerProps) {
  function toggle(day: number) {
    onChange(value.includes(day) ? value.filter((d) => d !== day) : [...value, day].sort((a, b) => a - b))
  }

  return (
    <div className="washday-picker" role="group" aria-label="Dias de lavagem">
      {WEEKDAYS.map((day) => {
        const selected = value.includes(day.iso)
        return (
          <button
            key={day.iso}
            type="button"
            className={`washday ${selected ? 'is-selected' : ''}`}
            aria-pressed={selected}
            aria-label={day.long}
            onClick={() => toggle(day.iso)}
          >
            <span className="washday__short" aria-hidden="true">{day.short}</span>
            <span className="washday__check" aria-hidden="true">{selected ? '✓' : ''}</span>
          </button>
        )
      })}
    </div>
  )
}
