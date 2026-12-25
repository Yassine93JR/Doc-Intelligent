import { Search } from 'lucide-react'

export default function SearchBar({
  value,
  onChange,
  placeholder = 'Rechercher',
}) {
  return (
    <label className="search-bar">
      <Search size={16} />
      <input
        type="search"
        {...(value !== undefined ? { value, onChange } : { onChange })}
        placeholder={placeholder}
      />
    </label>
  )
}
