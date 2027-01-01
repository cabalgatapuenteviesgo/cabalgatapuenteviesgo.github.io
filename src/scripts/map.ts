import L from 'leaflet';

const mapElement = document.querySelector<HTMLDivElement>('#route-map');

if (mapElement) {
  const mapData = window.CABALGATA_MAP;

  if (!mapData || !Array.isArray(mapData.points) || !Array.isArray(mapData.routes)) {
    throw new Error('No se ha podido cargar la cartografía del recorrido.');
  }

  const map = L.map(mapElement, {
    scrollWheelZoom: false,
    zoomControl: true,
  });

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
  }).addTo(map);

  L.control.scale({ imperial: false }).addTo(map);

  const accessControl = new L.Control({ position: 'topright' });
  accessControl.onAdd = () => {
    const control = L.DomUtil.create('div', 'map-access-control');
    const icon = document.createElement('span');
    const label = document.createElement('span');

    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '♿';
    label.textContent = 'Celebración accesible';
    control.setAttribute('aria-label', 'Celebración accesible para personas con movilidad reducida');
    control.append(icon, label);
    L.DomEvent.disableClickPropagation(control);
    return control;
  };
  accessControl.addTo(map);

  const xyToLatLng = ([x, y]: [number, number]): L.LatLngTuple => [
    43.300149859217 - 0.000004999863 * y,
    -3.966999957016 + 0.000005899846 * x,
  ];

  const mapPoints = mapData.points.map((point) => {
    if (point.id === 'P') {
      return {
        ...point,
        name: 'Salida de la comitiva',
        type: 'Salida',
        desc: 'Presa del Pas en Puente Viesgo.',
      };
    }

    if (point.id === 'S') {
      return {
        ...point,
        name: 'Escena Posada',
        type: 'Ubicación aproximada',
        desc: 'La posición de esta escena es aproximada.',
      };
    }

    if (point.id === 'T') {
      return {
        ...point,
        name: 'Jardines del Ayuntamiento de Puente Viesgo',
        type: 'Tronos de los Reyes',
        desc: 'Escenario de los tronos de los Reyes Magos.',
      };
    }

    if (point.id === 'O') {
      return {
        ...point,
        name: 'Oficios',
        type: 'Escena',
        desc: 'Lavandería, herrería, carpintería, panadería, labores textiles y asador.',
      };
    }

    return point;
  });

  mapPoints.push({
    id: 'O',
    name: 'Oficios',
    type: 'Escena',
    desc: 'Lavandería, herrería, carpintería, panadería, labores textiles y asador.',
    lat: 43.299335,
    lon: -3.9644122,
    xy: [433.9, 158],
  });

  const makePopup = (title: string, type: string, description: string) => {
    const content = document.createElement('div');
    const label = document.createElement('p');
    const heading = document.createElement('h3');
    const copy = document.createElement('p');

    label.className = 'map-popup-type';
    label.textContent = type;
    heading.className = 'map-popup-title';
    heading.textContent = title;
    copy.className = 'map-popup-copy';
    copy.textContent = description;
    content.append(label, heading, copy);
    return content;
  };

  const routeLayers = new Map<string, L.Polyline>();
  const routeBounds: L.LatLngTuple[] = [];

  for (const route of mapData.routes) {
    const locations = route.path.map(xyToLatLng);
    const line = L.polyline(locations, {
      color: route.color,
      weight: 5,
      opacity: 0.88,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(map);

    line.bindPopup(makePopup(route.name, 'Comitiva', 'Itinerario del Auto Sacramental y la Cabalgata.'));
    routeLayers.set(route.id, line);
    routeBounds.push(...locations);
  }

  const pointMarkers = new Map<string, L.Marker>();

  for (const point of mapPoints) {
    const pinClass = point.id === 'P'
      ? 'map-pin map-pin--start'
      : 'map-pin';
    const pinLabel = point.id === 'P' ? '↗' : point.id === 'S' ? 'E' : point.id;
    const icon = L.divIcon({
      className: 'map-pin-wrap',
      html: `<span class="${pinClass}">${pinLabel}</span>`,
      iconSize: [31, 31],
      iconAnchor: [15, 15],
    });
    const marker = L.marker([point.lat, point.lon], { icon }).addTo(map);

    marker.bindPopup(makePopup(point.name, point.type, point.desc));
    pointMarkers.set(point.id, marker);
  }

  const parkingPlaces = [
    { lat: 43.300739, lon: -3.966423 },
    { lat: 43.2980589, lon: -3.9680722 },
    { lat: 43.2954649, lon: -3.9686793 },
    { lat: 43.2990042, lon: -3.9623349 },
    { lat: 43.2963262, lon: -3.9650965 },
  ];

  for (const parking of parkingPlaces) {
    routeBounds.push([parking.lat, parking.lon]);
    const icon = L.divIcon({
      className: 'map-pin-wrap',
      html: '<span class="map-pin map-pin--parking">P</span>',
      iconSize: [35, 35],
      iconAnchor: [17, 17],
    });
    const marker = L.marker([parking.lat, parking.lon], { icon }).addTo(map);

    marker.bindPopup('Parking público gratuito');
  }

  map.fitBounds(L.latLngBounds(routeBounds), { padding: [30, 30], maxZoom: 16 });

  const routeButtons = document.querySelectorAll<HTMLButtonElement>('.route-filter');

  for (const button of routeButtons) {
    button.addEventListener('click', () => {
      const selectedRoute = button.dataset.route;

      if (!selectedRoute) {
        return;
      }

      for (const [routeId, layer] of routeLayers) {
        if (selectedRoute === 'all' || routeId === selectedRoute) {
          layer.addTo(map);
        } else {
          layer.removeFrom(map);
        }
      }

      for (const otherButton of routeButtons) {
        const isSelected = otherButton === button;
        otherButton.classList.toggle('is-active', isSelected);
        otherButton.setAttribute('aria-pressed', String(isSelected));
      }
    });
  }

  const stopButtons = document.querySelectorAll<HTMLButtonElement>('.stop-item[data-point]');

  for (const button of stopButtons) {
    button.addEventListener('click', () => {
      const pointId = button.dataset.point;
      const marker = pointId ? pointMarkers.get(pointId) : undefined;

      if (marker) {
        map.flyTo(marker.getLatLng(), 17, { duration: 0.6 });
        marker.openPopup();
      }
    });
  }
}
