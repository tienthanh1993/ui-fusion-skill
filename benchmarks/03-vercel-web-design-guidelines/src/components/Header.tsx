import { Layers, Plus, ShieldCheck } from 'lucide-react'
import type { Environment, NavSection } from '../types'

interface HeaderProps {
  activeSection: NavSection
  onSelectSection: (section: NavSection) => void
  environment: Environment
  onChangeEnvironment: (env: Environment) => void
  onOpenNewPayout: () => void
  buildSectionHref: (section: NavSection) => string
}

const NAV_ITEMS: NavSection[] = ['Settlements', 'Merchants', 'Rules']

export function Header({
  activeSection,
  onSelectSection,
  environment,
  onChangeEnvironment,
  onOpenNewPayout,
  buildSectionHref,
}: HeaderProps) {
  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, section: NavSection) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return
    }
    e.preventDefault()
    onSelectSection(section)
  }

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="topbar-left">
          <a
            href={buildSectionHref('Settlements')}
            className="brand"
            onClick={(e) => handleNavClick(e, 'Settlements')}
          >
            <div className="brand-mark" aria-hidden="true">
              <Layers size={18} aria-hidden="true" />
            </div>
            <div className="brand-text">
              <span className="brand-name" translate="no">
                LedgerPulse
              </span>
              <span className="brand-sub">Treasury Ops</span>
            </div>
          </a>

          <nav className="nav-links" aria-label="Workspace navigation">
            {NAV_ITEMS.map((item) => (
              <a
                key={item}
                href={buildSectionHref(item)}
                className={`nav-link ${activeSection === item ? 'active' : ''}`}
                aria-current={activeSection === item ? 'page' : undefined}
                onClick={(e) => handleNavClick(e, item)}
              >
                {item}
              </a>
            ))}
          </nav>
        </div>

        <div className="topbar-actions">
          <div className="env-selector">
            <label htmlFor="workspace-env" className="sr-only">
              Workspace environment
            </label>
            <ShieldCheck
              size={14}
              aria-hidden="true"
              className={environment === 'Production' ? 'env-dot-prod' : 'env-dot-sandbox'}
            />
            <select
              id="workspace-env"
              name="environment"
              autoComplete="off"
              value={environment}
              onChange={(e) => onChangeEnvironment(e.target.value as Environment)}
              className="env-select"
            >
              <option value="Production">Production</option>
              <option value="Sandbox">Sandbox</option>
            </select>
          </div>

          <button type="button" className="btn-primary" onClick={onOpenNewPayout}>
            <Plus size={16} aria-hidden="true" />
            <span>New Payout</span>
          </button>
        </div>
      </div>
    </header>
  )
}
