import { createBrowserRouter } from 'react-router';
import { AppShell } from '../components/AppShell';
import { OverviewPage } from '../pages/OverviewPage';
import { MapPage } from '../pages/MapPage';
import { AlertsPage } from '../pages/AlertsPage';
import { WeatherPage } from '../pages/WeatherPage';
import { AirQualityPage } from '../pages/AirQualityPage';
import { EarthquakesPage } from '../pages/EarthquakesPage';
import { FloodPage } from '../pages/FloodPage';
import { SourcesPage } from '../pages/SourcesPage';
import { SettingsPage } from '../pages/SettingsPage';
import { NotFoundPage } from '../pages/NotFoundPage';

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
