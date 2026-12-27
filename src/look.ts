/** How the board looks in this browser. Not part of anybody's projects, so it is never exported. */
export type Look = {
  /** Size of a todo's text, in px. Everything else inside a project follows it. */
  text: number
  /** Width of a column, in px, or null to follow the window. */
  width: number | null
}

export const TEXT = { min: 14, max: 22 }
export const WIDTH = { min: 280, max: 720 }
export const DEFAULT_LOOK: Look = { text: 16, width: null }

const within = (value: unknown, { min, max }: { min: number; max: number }) =>
  typeof value === 'number' && value >= min && value <= max

export function parseLook(raw: string | null): Look {
  try {
    const { text, width } = JSON.parse(raw ?? '{}')
    return {
      text: within(text, TEXT) ? text : DEFAULT_LOOK.text,
      width: within(width, WIDTH) ? width : DEFAULT_LOOK.width,
    }
  } catch {
    return DEFAULT_LOOK
  }
}
