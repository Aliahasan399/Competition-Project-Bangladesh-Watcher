import { lazy } from 'react';
import { createBrowserRouter } from 'react-router';
import { AppShell } from '../components/AppShell';
import { OverviewPage } from '../pages/OverviewPage';
import { NotFoundPage } from '../pages/NotFoundPage';

// Route-level code splitting: the dashboard stays in the entry chunk; hazard
// detail pages (which carry Recharts) and the map load on demand.
const MapPage = lazy(() => import('../pages/MapPage').then((module) => ({ default: module.MapPage })));
const AlertsPage = lazy(() =>
  import('../pages/AlertsPage').then((module) => ({ default: module.AlertsPage })),
);
const WeatherPage = lazy(() =>
  import('../pages/WeatherPage').then((module) => ({ default: module.WeatherPage })),
);
const AirQualityPage = lazy(() =>
  import('../pages/AirQualityPage').then((module) => ({ default: module.AirQualityPage })),
);
const EarthquakesPage = lazy(() =>
  import('../pages/EarthquakesPage').then((module) => ({ default: module.EarthquakesPage })),
);
const FloodPage = lazy(() => import('../pages/FloodPage').then((module) => ({ default: module.FloodPage })));
const SourcesPage = lazy(() =>
  import('../pages/SourcesPage').then((module) => ({ default: module.SourcesPage })),
);
const SettingsPage = lazy(() =>
  import('../pages/SettingsPage').then((module) => ({ default: module.SettingsPage })),
);

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { path: '/', element: <OverviewPage /> },
      { path: '/map', element: <MapPage /> },
      { path: '/alerts', element: <AlertsPage /> },
      { path: '/weather', element: <WeatherPage /> },
      { path: '/flood', element: <FloodPage /> },
      { path: '/air-quality', element: <AirQualityPage /> },
      { path: '/earthquakes', element: <EarthquakesPage /> },
      { path: '/sources', element: <SourcesPage /> },
      { path: '/settings', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
