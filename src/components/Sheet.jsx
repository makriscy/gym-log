// Sheet.jsx — bottom sheet overlay (ported from log-screen.jsx).

export default function Sheet({ onClose, children, title }) {
  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grab"></div>
        {title ? <div className="sheet-title">{title}</div> : null}
        {children}
      </div>
    </div>
  );
}
