import Icon from './Icon'

export default function PageHeading({ eyebrow, title, description, icon = 'overview' }) {
  return <header className="page-heading">
    <div className="page-heading-label"><Icon name={icon} size={18}/><span>{eyebrow}</span></div>
    <h1>{title}</h1>
    {description && <p>{description}</p>}
  </header>
}
