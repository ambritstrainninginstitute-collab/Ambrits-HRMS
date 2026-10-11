import React, { useCallback, useEffect, useRef, useState } from 'react';
import { db } from '../../services/HrmsDataAdapter';
import { driveLinks } from './candidateIntake';
import { cacheById, limiter } from './avatarUtils';
import PhotoLightbox from './PhotoLightbox';

// An online applicant's photo: the path sits in hrms_application_files, Storage turns it into a URL.
// One fetch per candidate per session, at most 6 at once, so a long list never refetches or floods Storage.
const run = limiter(6);
const photoUrl = cacheById((id, c) => run(async () => {
  const path = c.files?.photo ?? (await db.getApplicationDetails(id))?.files?.photo;
  return /\.(jpe?g|png)$/i.test(path || '') ? db.getCareersFileUrl(path) : '';
}));
// Walk-ins, old-form imports and PDF-only applicants never uploaded a picture: skip the read for them.
const hasPhotoFile = (c) => !!c.files?.photo || (Array.isArray(c.documents) && c.documents.includes('photo'));

/**
 * Round profile picture beside a candidate's name (like WhatsApp): the photo the candidate uploaded, shown once it is on
 * screen and loaded. Click opens it big. Until then, and for anyone without a photo, a plain grey person silhouette (no letters).
 * Old-form import (private Drive photo, cannot show inline) -> the click opens the Drive link.
 */
export default function CandidateAvatar({ candidate: c, size = 44 }) {
  const ref = useRef(null);
  const [url, setUrl] = useState('');
  const [shown, setShown] = useState(false); // photo painted: fade it in over the initials
  const [open, setOpen] = useState(false);
  const wanted = hasPhotoFile(c);
  const drive = driveLinks(c).find((l) => l.label.startsWith('Photo'));
  const name = c.name || 'candidate';

  useEffect(() => {
    setUrl(''); setShown(false);
    if (!wanted) return undefined;
    let live = true;
    const load = () => photoUrl(c.id, c).then((u) => { if (live) setUrl(u); }, () => {}); // failure: initials stay
    if (typeof IntersectionObserver === 'undefined') { load(); return () => { live = false; }; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); load(); } }, { rootMargin: '200px' });
    io.observe(ref.current);
    return () => { live = false; io.disconnect(); };
  }, [c.id, wanted]);

  const close = useCallback(() => { setOpen(false); ref.current?.focus({ preventScroll: true }); }, []);
  const look = { ref, className: 'hrms-avatar hrms-cav', style: { '--av': `${size}px` } };
  const silhouette = <svg className="hrms-avatar-ph" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="4.2" /><path d="M3.5 22c0-4.9 3.8-8 8.5-8s8.5 3.1 8.5 8z" /></svg>;

  return (
    <>
      {url ? (
        <button {...look} type="button" aria-label={`View photo of ${name}`} onClick={(e) => { e.stopPropagation(); setOpen(true); }}>
          {silhouette}
          <img className={shown ? 'hrms-cand-photo on' : 'hrms-cand-photo'} src={url} alt={name} decoding="async" draggable={false}
            onLoad={() => setShown(true)} onError={() => setUrl('')} />
        </button>
      ) : drive ? (
        // A button, not a link: the card already lists its Drive links as <a> buttons (Photo, CV...), and this is the same Photo link.
        <button {...look} type="button" title="Open photo in Google Drive" aria-label={`Open photo of ${name} in Google Drive`}
          onClick={(e) => { e.stopPropagation(); window.open(drive.url, '_blank', 'noopener,noreferrer'); }}>{silhouette}</button>
      ) : (
        <span {...look} aria-hidden="true">{silhouette}</span>
      )}
      {open && <PhotoLightbox src={url} name={name} onClose={close} />}
    </>
  );
}
