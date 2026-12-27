import { Search } from 'lucide-react'
import { QUICK_FILTERS, SORT_OPTIONS } from '../utils/tasks'

export default function FilterBar({ search, onSearch, filter, onFilter, counts, sort, onSort, projects, projectId, onProject }) {
  return (
    <div className="filter-bar">
      <div className="search">
        <Search size={18} className="search__icon" aria-hidden="true" />
        <input
          type="search"
          className="form-control search__input"
          placeholder="Search tasks"
          aria-label="Search tasks"
          enterKeyHint="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
        />
      </div>

      <div className="chip-row" role="group" aria-label="Show">
        {QUICK_FILTERS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className={`chip chip--${id}`}
            aria-pressed={filter === id}
            onClick={() => onFilter(id)}
          >
            {label}
            {id !== 'all' && counts[id] > 0 && <span className="chip__count">{counts[id]}</span>}
          </button>
        ))}
      </div>

      <div className="filter-bar__selects">
        <select
          className="form-select form-select-sm d-lg-none"
          aria-label="Project"
          value={projectId}
          onChange={(e) => onProject(e.target.value)}
        >
          <option value="">All projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <label className="sort-select">
          <span className="sort-select__label">Sort</span>
          <select className="form-select form-select-sm" value={sort} onChange={(e) => onSort(e.target.value)}>
            {SORT_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>{option.label}</option>
            ))}
          </select>
        </label>
      </div>
    </div>
  )
}
