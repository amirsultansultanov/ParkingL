import { X, Users, Clock, Banknote, ShieldCheck, MapPin } from 'lucide-react';
import { formatDistance, estimateWalkingMinutes } from '../utils/geo';

const TYPE_LABELS = {
  underground: 'Подземная',
  street: 'Уличная',
  mall: 'Паркинг ТРЦ',
  guarded: 'Охраняемая',
};

function getStatusInfo(freeSpots, totalSpots) {
  if (freeSpots <= 0) {
    return { label: 'Мест нет', variant: 'full' };
  }
  const ratio = freeSpots / Math.max(1, totalSpots);
  if (ratio <= 0.25) {
    return { label: 'Мало мест', variant: 'low' };
  }
  return { label: 'Свободно', variant: 'available' };
}

function formatPrice(pricePerHour) {
  if (!pricePerHour || pricePerHour === 0) return 'Бесплатно';
  return `${pricePerHour.toLocaleString('ru-RU')} сум/ч`;
}

export default function ParkingBottomSheet({
  parking,
  distanceMeters,
  onClose,
}) {
  const isOpen = Boolean(parking);

  if (!parking) {
    return (
      <>
        <div className="sheet-backdrop" aria-hidden="true" />
        <aside className="parking-sheet" aria-hidden="true" />
      </>
    );
  }

  const status = getStatusInfo(parking.freeSpots, parking.totalSpots);
  const freePercent = Math.min(
    100,
    Math.max(0, Math.round((parking.freeSpots / Math.max(1, parking.totalSpots)) * 100))
  );
  const walkingMinutes =
    typeof distanceMeters === 'number'
      ? estimateWalkingMinutes(distanceMeters)
      : null;

  return (
    <>
      <div
        className={`sheet-backdrop ${isOpen ? 'sheet-backdrop--open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`parking-sheet ${isOpen ? 'parking-sheet--open' : ''}`}
        role="dialog"
        aria-label={parking.name}
      >
        <div className="sheet-handle" />

        <div className="sheet-header">
          <div className="sheet-title-group">
            <h2 className="sheet-title">{parking.name}</h2>
            <p className="sheet-subtitle">
              <span>
                {parking.address} · {parking.district}
              </span>
              {typeof distanceMeters === 'number' && (
                <span className="sheet-distance-pill">
                  <MapPin size={12} />
                  {formatDistance(distanceMeters)}
                  {walkingMinutes ? ` · ~${walkingMinutes} мин пешком` : ''}
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            className="sheet-close-btn"
            onClick={onClose}
            aria-label="Закрыть карточку парковки"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sheet-metrics">
          <div className="metric-card">
            <div className="metric-card__top">
              <span className="metric-card__label">Свободно мест</span>
              <span className={`status-badge status-badge--${status.variant}`}>
                {status.label}
              </span>
            </div>
            <div className="metric-card__value">
              <span>{parking.freeSpots}</span>
              <span className="metric-card__sub">из {parking.totalSpots}</span>
            </div>
            <div className="progress-track">
              <div
                className={`progress-fill progress-fill--${status.variant}`}
                style={{ width: `${freePercent}%` }}
              />
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-card__top">
              <span className="metric-card__label">Пользователей сейчас</span>
            </div>
            <div className="metric-card__value">
              <Users size={19} strokeWidth={2.2} />
              <span>{parking.activeUsers}</span>
            </div>
            <div className="metric-card__sub" style={{ marginTop: 6, fontSize: 12 }}>
              На площадке
            </div>
          </div>
        </div>

        <div className="sheet-meta-row">
          <span className="meta-pill">
            <Banknote size={15} />
            {formatPrice(parking.pricePerHour)}
          </span>
          <span className="meta-pill">
            <Clock size={15} />
            {parking.workingHours}
          </span>
          <span className="meta-pill">
            <ShieldCheck size={15} />
            {TYPE_LABELS[parking.type] || parking.type}
          </span>
        </div>

        {Array.isArray(parking.tags) && parking.tags.length > 0 && (
          <div className="sheet-tags">
            {parking.tags.map((tag) => (
              <span key={tag} className="tag-chip">
                {tag}
              </span>
            ))}
          </div>
        )}
      </aside>
    </>
  );
}
