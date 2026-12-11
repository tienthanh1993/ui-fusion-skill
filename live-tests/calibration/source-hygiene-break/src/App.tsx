import { useState } from 'react'

const LOCALE = 'en-US'
const fmt = new Intl.NumberFormat(LOCALE)

export function App() {
  const [items, setItems] = useState<string[]>(['LP-101'])
  const [refCode, setRefCode] = useState('')

  const handleDelete = (id: string) => setItems((list) => list.filter((x) => x !== id))

  return (
    <div>
      <header className="brand">LedgerPulse</header>
      <div onClick={() => handleDelete('LP-101')}>Quick action</div>
      <table>
        <tbody>
          {items.map((id) => (
            <tr key={id} tabIndex={0}>
              <td>{id}</td>
              <td>{fmt.format(1200)}</td>
            </tr>
          ))}
          <tr data-test="guarded-row"
            data-amount={items.length > 0 ? 'active' : 'empty'}
            onClick={(event) => {
              if (window.getSelection()?.toString() || (event.target as HTMLElement).closest('button')) return
              handleDelete('LP-101')
            }}
          >
            <td><button type="button" onClick={() => handleDelete('LP-101')}>Guarded row with child action</button></td>
          </tr>
          <tr data-example="onClick" className={items.map((id) => id).join(' ')}>
            <td><button type="button" onClick={() => handleDelete('LP-101')}>Native child action only</button></td>
          </tr>
        </tbody>
      </table>
      <dialog open>
        <form onSubmit={(e) => e.preventDefault()}>
          <input
            id="ref-code"
            name="refCode"
            placeholder="Enter reference..."
            value={refCode}
            onChange={(e) => setRefCode(e.target.value)}
            onPaste={(e) => e.preventDefault()}
          />
          <button type="submit">Save</button>
        </form>
      </dialog>
    </div>
  )
}
