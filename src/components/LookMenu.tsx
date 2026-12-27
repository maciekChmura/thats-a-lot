import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { DEFAULT_LOOK, TEXT, WIDTH, type Look } from '../look'
import { store } from '../store'
import { ColumnIcon } from './icons'

/** The dock's menu for the text size and the column width. */
export function LookMenu({ look }: { look: Look }) {
  const id = useId()
  const menu = useRef<HTMLDivElement>(null)
  // What the stylesheet makes of the setting: the window can limit or decide it.
  const [column, setColumn] = useState({ width: WIDTH.min, max: WIDTH.max })
  const readColumn = () => {
    const styles = getComputedStyle(menu.current!)
    const px = (name: string) => Math.round(parseFloat(styles.getPropertyValue(name)))
    setColumn({ width: px('--column'), max: Math.min(WIDTH.max, px('--column-max')) })
  }
  useLayoutEffect(readColumn, [look.width])

  return (
    <>
      <button
        type="button"
        className="button quiet look"
        popoverTarget={id}
        title="Text size and column width"
        aria-label="Text size and column width"
      >
        Aa
      </button>
      <div ref={menu} id={id} popover="auto" className="menu" onToggle={readColumn}>
        <Slider
          label="Text size"
          min={TEXT.min}
          max={TEXT.max}
          step={1}
          value={look.text}
          onChange={(text) => store.setLook({ text })}
          less={<span style={{ fontSize: 13 }}>A</span>}
          more={<span style={{ fontSize: 20 }}>A</span>}
        />
        <Slider
          label="Column width"
          min={WIDTH.min}
          max={column.max}
          step={10}
          value={column.width}
          onChange={(width) => store.setLook({ width })}
          less={<ColumnIcon width={5} />}
          more={<ColumnIcon width={13} />}
        />
        <button
          type="button"
          disabled={look.text === DEFAULT_LOOK.text && look.width === DEFAULT_LOOK.width}
          onClick={() => store.setLook(DEFAULT_LOOK)}
        >
          Reset
        </button>
      </div>
    </>
  )
}

type SliderProps = {
  label: string
  min: number
  max: number
  step: number
  value: number
  onChange: (value: number) => void
  less: ReactNode
  more: ReactNode
}

function Slider({ label, min, max, step, value, onChange, less, more }: SliderProps) {
  const shown = Math.min(max, min + Math.round((value - min) / step) * step)
  return (
    <label className="slider">
      {label}
      <span className="slider-row">
        <span aria-hidden="true">{less}</span>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={shown}
          aria-valuetext={`${value} pixels`}
          style={{ '--fill': (shown - min) / (max - min) } as CSSProperties}
          onChange={(event) => onChange(event.target.valueAsNumber)}
        />
        <span aria-hidden="true">{more}</span>
      </span>
    </label>
  )
}
