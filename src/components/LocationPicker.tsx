import { useEffect, useMemo, useRef, useState } from 'react';
import { LocateFixed, MapPin, Search, Star, X } from 'lucide-react';
import {
  DISTRICTS,
  DIVISIONS,
  LOCATIONS,
  displayName,
  getDistrictFor,
  getDivisionFor,
  getDistricts,
  getLocationById,
  locationTypeBn,
} from '../lib/geography';
import { isInBangladeshBounds, nearestDistrict, searchLocations } from '../lib/geo';
import { usePreferences } from '../hooks/usePreferences';
import type { AdminLocation } from '../types/domain';
import { CAP_COPY } from '../features/alerts/capCopy';
import { cx } from './ui';

export function LocationPicker({
  open,
  onClose,
  currentLocationId,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  currentLocationId: string;
  onSelect: (locationId: string) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [divisionId, setDivisionId] = useState<string>('all');
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [geoBusy, setGeoBusy] = useState(false);
  const { preferences, toggleFavorite } = usePreferences();
  const favourites = useMemo(
    () =>
      preferences.favoriteDistrictIds
        .map((id) => getLocationById(id))
        .filter((loc): loc is AdminLocation => loc !== null),
    [preferences.favoriteDistrictIds],
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      setQuery('');
      setDivisionId('all');
      setGeoMessage(null);
      setGeoBusy(false);
      if (!dialog.open) dialog.showModal();
      window.setTimeout(() => inputRef.current?.focus(), 30);
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const results = useMemo<AdminLocation[]>(() => {
    if (query.trim()) return searchLocations(LOCATIONS, query, 40);
    const pool = divisionId === 'all' ? DISTRICTS : getDistricts(divisionId);
    return [...pool].sort((a, b) => displayName(a).localeCompare(displayName(b), 'bn'));
  }, [query, divisionId]);

  const handleSelect = (locationId: string) => {
    onSelect(locationId);
    onClose();
  };

  const handleUseMyLocation = () => {
    setGeoMessage(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoMessage('এই ব্রাউজারে অবস্থান সুবিধা নেই — তালিকা থেকে জেলা বেছে নিন।');
      return;
    }
    setGeoBusy(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGeoBusy(false);
        const point = { latitude: position.coords.latitude, longitude: position.coords.longitude };
        if (!isInBangladeshBounds(point)) {
          setGeoMessage('আপনার অবস্থান বাংলাদেশের সীমার বাইরে মনে হচ্ছে — তালিকা থেকে জেলা বেছে নিন।');
          return;
        }
        const nearest = nearestDistrict(LOCATIONS, point);
        if (!nearest) {
          setGeoMessage('নিকটতম জেলা বের করা যায়নি — তালিকা থেকে জেলা বেছে নিন।');
          return;
        }
        handleSelect(nearest.id);
      },
      () => {
        setGeoBusy(false);
        setGeoMessage('অবস্থান পাওয়া যায়নি — ব্রাউজারের অনুমতি দিন অথবা তালিকা থেকে জেলা বেছে নিন।');
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300_000 },
    );
  };

  const subLabel = (location: AdminLocation): string => {
    if (location.level === 1) return `বিভাগ · ${location.nameEn}`;
    if (location.level === 2) {
      const division = getDivisionFor(location);
      return `জেলা · ${division ? displayName(division) : ''} বিভাগ · ${location.nameEn}`;
    }
    const district = getDistrictFor(location);
    const type = location.type === 'city_corporation' ? 'সিটি কর্পোরেশন' : 'উপজেলা';
    return `${type} · ${district ? displayName(district) : ''} জেলা · ${location.nameEn}`;
  };

  return (
    <dialog
      ref={dialogRef}
      className="bw-dialog"
      aria-labelledby="loc-picker-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={() => {
        if (open) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div className="dialog-head">
        <div>
          <h2 id="loc-picker-title" className="t-h2">
            এলাকা বেছে নিন
          </h2>
          <p className="t-micro muted">জেলা, বিভাগ বা উপজেলা খুঁজুন</p>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          onClick={onClose}
          aria-label="এলাকা নির্বাচন বন্ধ করুন"
        >
          <X className="icon" aria-hidden="true" />
        </button>
      </div>

      <div className="dialog-body">
        <div className="field">
          <label className="field-label" htmlFor="loc-search">
            জেলা বা উপজেলার নাম লিখুন
          </label>
          <div style={{ position: 'relative' }}>
            <Search
              className="icon icon-sm muted"
              aria-hidden="true"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              ref={inputRef}
              id="loc-search"
              className="input"
              style={{ paddingLeft: 36 }}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="যেমন: ঢাকা, রংপুর, কক্সবাজার, সদর"
              autoComplete="off"
              aria-controls="loc-results"
              aria-describedby="loc-result-count"
            />
          </div>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleUseMyLocation}
          disabled={geoBusy}
          style={{ alignSelf: 'flex-start' }}
        >
          <LocateFixed className="icon icon-sm" aria-hidden="true" />
          {geoBusy ? 'অবস্থান খোঁজা হচ্ছে…' : 'আমার অবস্থান ব্যবহার করুন'}
        </button>
        <p className="t-micro muted">{CAP_COPY.geolocationNote}</p>
        {geoMessage ? (
          <div className="notice notice-warning" role="status">
            <MapPin className="icon" aria-hidden="true" />
            <div>{geoMessage}</div>
          </div>
        ) : null}

        {!query.trim() ? (
          <div className="chip-row" role="group" aria-label="বিভাগ অনুযায়ী বাছাই">
            <button
              type="button"
              className="chip"
              aria-pressed={divisionId === 'all'}
              onClick={() => setDivisionId('all')}
            >
              সব বিভাগ
            </button>
            {DIVISIONS.map((division) => (
              <button
                key={division.id}
                type="button"
                className="chip"
                aria-pressed={divisionId === division.id}
                onClick={() => setDivisionId(division.id)}
              >
                {displayName(division)}
              </button>
            ))}
          </div>
        ) : null}

        {!query.trim() && divisionId === 'all' && favourites.length > 0 ? (
          <div className="stack-sm">
            <div className="eyebrow">প্রিয় এলাকা</div>
            <div className="loc-list">
              {favourites.map((location) => (
                <div key={`fav-${location.id}`} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <button type="button" className="loc-item" onClick={() => handleSelect(location.id)}>
                    <span className="loc-item-main">
                      <span className="loc-item-name">{displayName(location)}</span>
                      <span className="loc-item-sub">{subLabel(location)}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="star-btn"
                    aria-pressed="true"
                    aria-label={`${displayName(location)} প্রিয় এলাকা থেকে সরান`}
                    onClick={() => toggleFavorite(location.id)}
                  >
                    <Star className="icon icon-sm" fill="currentColor" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
            <hr className="divider" />
          </div>
        ) : null}

        <div className="row-between" style={{ gap: 8 }}>
          <div className="eyebrow">
            {query.trim() ? 'খোঁজার ফলাফল' : divisionId === 'all' ? 'সব জেলা' : 'এই বিভাগের জেলা'}
          </div>
          <span id="loc-result-count" className="t-micro muted" aria-live="polite">
            {query.trim() ? `${results.length}টি ফলাফল` : `${results.length}টি জেলা`}
          </span>
        </div>

        {results.length === 0 ? (
          <div className="state-panel">
            <h3>কোনো এলাকা পাওয়া যায়নি</h3>
            <p className="t-sm ink-2">
              “{query}” নামে কোনো এলাকা খুঁজে পাওয়া যায়নি। বানান বদলে দেখুন অথবা সার্চ মুছে সব জেলা দেখুন।
            </p>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setQuery('')}>
              সার্চ মুছুন
            </button>
          </div>
        ) : (
          <div id="loc-results" className="loc-list">
            {results.map((location) => {
              const isFavourite = preferences.favoriteDistrictIds.includes(location.id);
              const isDistrict = location.level === 2;
              return (
                <div key={location.id} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <button
                    type="button"
                    className={cx('loc-item')}
                    aria-current={location.id === currentLocationId ? 'true' : undefined}
                    onClick={() => handleSelect(location.id)}
                  >
                    <span className="loc-item-main">
                      <span className="loc-item-name">
                        {displayName(location)}
                        {location.id === currentLocationId ? (
                          <span className="sr-only"> (বর্তমানে নির্বাচিত)</span>
                        ) : null}
                      </span>
                      <span className="loc-item-sub">
                        {locationTypeBn(location)} · {subLabel(location)}
                      </span>
                    </span>
                  </button>
                  {isDistrict ? (
                    <button
                      type="button"
                      className="star-btn"
                      aria-pressed={isFavourite}
                      aria-label={
                        isFavourite
                          ? `${displayName(location)} প্রিয় এলাকা থেকে সরান`
                          : `${displayName(location)} প্রিয় এলাকায় যোগ করুন`
                      }
                      onClick={() => toggleFavorite(location.id)}
                    >
                      <Star
                        className="icon icon-sm"
                        fill={isFavourite ? 'currentColor' : 'none'}
                        aria-hidden="true"
                      />
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="dialog-foot">
        <span className="t-micro muted" style={{ marginRight: 'auto' }}>
          সীমানা ও কেন্দ্র: OCHA COD-AB (CC BY-IGO)
        </span>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
          বন্ধ করুন
        </button>
      </div>
    </dialog>
  );
}
