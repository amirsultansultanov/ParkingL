import { AlertCircle } from 'lucide-react';

export default function MapLegendOrToast({ toastMessage }) {
  return (
    <>
      {toastMessage && (
        <div className="toast-banner" role="status" aria-live="polite">
          <AlertCircle size={16} />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="map-legend" aria-label="Обозначение заполненности парковок">
        <span className="legend-item">
          <span className="legend-dot legend-dot--available" />
          Свободно
        </span>
        <span className="legend-item">
          <span className="legend-dot legend-dot--low" />
          Мало мест
        </span>
        <span className="legend-item">
          <span className="legend-dot legend-dot--full" />
          Занято
        </span>
      </div>
    </>
  );
}
