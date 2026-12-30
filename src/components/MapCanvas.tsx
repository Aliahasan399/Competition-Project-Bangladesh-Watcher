import { lazy, Suspense } from 'react';
import type { BangladeshMapProps } from './BangladeshMap';
import { SkeletonBlock } from './ui';

const BangladeshMap = lazy(() => import('./BangladeshMap'));

export function MapCanvas(props: BangladeshMapProps) {
  return (
    <Suspense
      fallback={
        <div className="map-shell" style={{ height: props.height ?? '520px', padding: 16 }}>
          <SkeletonBlock height={Math.max(180, 320)} />
        </div>
      }
    >
      <BangladeshMap {...props} />
    </Suspense>
  );
}
