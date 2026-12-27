import { useId, type ReactNode, type Ref } from 'react'

type Props = {
  ref: Ref<HTMLDialogElement>
  title: string
  text: string
  /** The buttons, safest first: that one gets the focus. A submit button closes the dialog. */
  children: ReactNode
}

export function Dialog({ ref, title, text, children }: Props) {
  const id = useId()
  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      onClick={(event) => {
        // The form covers the whole dialog, so this is a click on the backdrop.
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
    >
      <form method="dialog">
        <h2 id={`${id}-title`}>{title}</h2>
        <p id={`${id}-text`}>{text}</p>
        <div className="dialog-actions">{children}</div>
      </form>
    </dialog>
  )
}
