// Base spinner. Buttons use SubmitButton and tables use DataTable, which draw their own.
export default function Spinner({ large = false, className = '', label = 'Loading' }) {
  return <span className={`spinner${large ? ' spinner--lg' : ''} ${className}`.trim()} role="status"><span className="sr-only">{label}</span></span>
}

// Whole screen: first load or refresh.
export function PageSpinner({ label }) {
  return <main className="page-spinner"><Spinner large label={label} /></main>
}
