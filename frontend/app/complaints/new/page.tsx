'use client';

import { Suspense, useState, useEffect, useLayoutEffect, useRef, FormEvent, ChangeEvent } from 'react';
import { flushSync } from 'react-dom';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Camera, CheckCircle2, Mic, Square, Upload, Send, Info } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { authPath, reportPath, reportCategories, validCategory } from '@/lib/report-navigation';
import { formatCategory, formatDepartment } from '@/lib/utils';
import LocationPicker, { ReportLocation } from '@/components/LocationPicker';
import ReportCamera from '@/components/ReportCamera';
import { useReportDictation } from '@/hooks/useReportDictation';
import type { Complaint } from '@/types';

export default function NewComplaintPage() {
  return <Suspense fallback={<p role="status" className="report-loading">Loading report form.</p>}>
    <ReportForm />
  </Suspense>;
}

function ReportForm() {
  const selectedCategory = validCategory(useSearchParams().get('category')) ?? '';
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [alreadyEnglish, setAlreadyEnglish] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const cameraButton = useRef<HTMLButtonElement>(null);
  const nativeCamera = useRef<HTMLInputElement>(null);
  const { dictate, field: dictationField, message: voiceMessage } = useReportDictation();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const resizeDescription = useRef(() => {
    const field = descriptionRef.current;
    if (!field) return;
    field.style.height = 'auto';
    const borders = field.offsetHeight - field.clientHeight;
    field.style.height = (field.scrollHeight + borders) + 'px';
  });
  const [category, setCategory] = useState<string>(selectedCategory);
  const [location, setLocation] = useState<ReportLocation>({ address: '', latitude: null, longitude: null });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [errors, setErrors] = useState<Record<string,string>>({});
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const locked = useRef(false);
  const submitError = useRef<HTMLParagraphElement>(null);
  const photoButton = useRef<HTMLButtonElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [receipt, setReceipt] = useState<Complaint | null>(null);
  const confirmation = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const field = descriptionRef.current;
    if (!field) return;
    const resize = resizeDescription.current;
    resize();
    let width = field.clientWidth;
    const observer = new ResizeObserver(() => {
      if (width === field.clientWidth) return;
      width = field.clientWidth;
      resize();
    });
    observer.observe(field);
    return () => observer.disconnect();
  }, [user, receipt]);
  useLayoutEffect(() => { resizeDescription.current(); }, [description]);

  useEffect(() => {
    setCategory(selectedCategory);
  }, [selectedCategory]);
  useEffect(() => {
    if (!isLoading && !user) {
      router.replace(authPath('login', reportPath(selectedCategory)));
    }
  }, [router, isLoading, user, selectedCategory]);
  useEffect(() => {
    if (!file) { setPreview(''); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  useEffect(() => { if (receipt) confirmation.current?.focus(); }, [receipt]);

  useEffect(() => { if (error) submitError.current?.focus(); }, [error]);

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const candidate = event.target.files?.[0];
    event.target.value = '';
    if (candidate) attachPhoto(candidate);
  }

  function attachPhoto(candidate: File) {
    if (!/\.(jpe?g|png|webp)$/i.test(candidate.name) || !['image/jpg','image/jpeg','image/png','image/webp'].includes(candidate.type)) {
      setPhotoError('Choose a JPEG, PNG or WebP image.'); return;
    }
    if (!candidate.size || candidate.size > 5 * 1024 * 1024) {
      setPhotoError(candidate.size ? 'This photo exceeds 5 MB. Choose a smaller image.' : 'This file is empty. Choose another image.'); return;
    }
    setPhotoError('');
    setFile(candidate);
  }

  function closeCamera() {
    setCameraOpen(false);
    cameraButton.current?.focus();
  }

  function openCamera() {
    setPhotoError('');
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia ||
      window.matchMedia('(pointer: coarse)').matches) {
      // Open the native picker directly within the tap gesture.
      nativeCamera.current?.click();
      return;
    }
    setCameraOpen(open => !open);
  }

  function voiceButton(field: 'title' | 'description') {
    const listening = dictationField === field;
    const Icon = listening ? Square : Mic;
    return <button type="button" className="civic-button civic-button-secondary"
      disabled={dictationField !== null && !listening}
      aria-label={listening ? 'Stop dictating ' + field : 'Dictate ' + field}
      onClick={() => dictate(field, text => {
        setAlreadyEnglish(false);
        const update = field === 'title' ? setTitle : setDescription;
        const limit = field === 'title' ? 150 : 2000;
        update(value => [value.trimEnd(), text].filter(Boolean).join(' ').slice(0, limit));
      })}>
      <Icon size={16} aria-hidden="true" />{listening ? 'Stop' : 'Dictate'}
    </button>;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current || dictationField || cameraOpen) return;
    const invalid: Record<string,string> = {};
    if (title.trim().length < 5) invalid.title = 'Enter a title with at least 5 characters.';
    if (!validCategory(category)) invalid.category = 'Choose the category that best fits the issue.';
    if (description.trim().length < 15) invalid.description = 'Describe the issue in at least 15 characters.';
    if (location.address.trim().length < 5) invalid.address = 'Enter a street address or landmark with at least 5 characters.';
    for (const key of ['latitude','longitude'] as const) {
      const limit = key === 'latitude' ? 90 : 180;
      const field = event.currentTarget.elements.namedItem(key) as HTMLInputElement;
      if (field?.validity.badInput || Math.abs(location[key] ?? 0) > limit) invalid[key] = 'Enter a number from −' + limit + ' to ' + limit + '.';
    }
    const [firstInvalid] = Object.keys(invalid);
    setError('');
    if (firstInvalid) {
      flushSync(() => setErrors(invalid));
      const field = document.getElementById(firstInvalid);
      const details = field?.closest('details');
      if (details) details.open = true;
      field?.focus();
      return;
    }
    setErrors({});
    locked.current = true;
    setPending(true);
    try {
      const body = new FormData();
      for (const [key,value] of Object.entries({ title, category, description, ...location })) {
        if (value !== null) body.append(key, String(value).trim());
      }
      body.append('textLanguage', alreadyEnglish ? 'en' : 'auto');
      if (file) body.append('images', file);
      const response = await api.post<{ data: { complaint: Complaint } }>('/api/complaints', body, true);
      setReceipt(response.data.complaint);
    } catch (err) {
      setError((err instanceof Error ? err.message : 'Submission failed.') + ' Your entries are still here. Review them and try again.');
      locked.current = false;
    } finally { setPending(false); }
  }

  if (!user) return <p role="status" className="report-loading">Loading report form…</p>;
  if (receipt) return <div className="journey form-page"><section className="report-card receipt motion-enter">
    <CheckCircle2 size={34} /><h1 tabIndex={-1} ref={confirmation}>Report received</h1>
    <p><strong>{receipt.title}</strong> is now in My reports.</p><p>Report #{receipt.id.slice(0,8).toUpperCase()} · {formatCategory(receipt.status)}</p>
    {receipt.department && <p>Department: {formatDepartment(receipt.department)}</p>}
    <div className="journey-actions"><Link className="civic-button civic-button-primary" href={'/complaints/' + receipt.id}>View report</Link><Link className="civic-button civic-button-secondary" href="/dashboard">My reports</Link></div>
  </section></div>;
  return <div className="journey form-page">
    <header className="journey-header motion-enter"><div><h1>Report an issue</h1><p>Describe what needs attention and where to find it. Fill in every field unless it is marked optional.</p></div></header>
    <form noValidate onSubmit={submit}>
      <fieldset disabled={pending} className="form-stack motion-grid">
        <section className="report-card" aria-labelledby="issue-heading"><h2 id="issue-heading">Issue details</h2>
          <p role="status" className="voice-status">{voiceMessage}</p>
          <label htmlFor="title">Title</label>
          <div className="dictation-row"><input id="title" dir="auto" required maxLength={150} value={title} onChange={e => { setTitle(e.target.value); setAlreadyEnglish(false); }} placeholder="Pothole near the park entrance" aria-invalid={!!errors.title} aria-describedby="title-error" />{voiceButton('title')}</div>
          <span className="field-error" id="title-error">{errors.title}</span>
          <label htmlFor="category">Category</label>
          <select id="category" required value={category} onChange={e => setCategory(e.target.value)} aria-invalid={!!errors.category} aria-describedby="category-error"><option value="">Select a category</option>{reportCategories.map(c => <option key={c} value={c}>{formatCategory(c)}</option>)}</select>
          <span className="field-error" id="category-error">{errors.category}</span>
          <label htmlFor="description">Description</label>
          <div className="dictation-row"><textarea ref={descriptionRef} id="description" className="auto-description" dir="auto" required rows={3} maxLength={2000} value={description} onChange={e => { setDescription(e.target.value); setAlreadyEnglish(false); }} placeholder="What did you notice? How does it affect the people using this street?" aria-invalid={!!errors.description} aria-describedby="description-hint description-error" />{voiceButton('description')}</div>
          <small id="description-hint">At least 15 characters.</small><span className="field-error" id="description-error">{errors.description}</span>
          <label className="translation-choice">
            <input type="checkbox" checked={alreadyEnglish} onChange={e => setAlreadyEnglish(e.target.checked)} />
            My title and description are already in English
          </label>
        </section>
        <section className="report-card" aria-labelledby="photo-heading"><h2 id="photo-heading">Photo evidence <small>Optional</small></h2>
          {preview && <figure className="photo-preview motion-enter"><img src={preview} alt="Selected issue photo" /><figcaption>{file?.name}</figcaption></figure>}
          <div className="journey-actions"><button ref={photoButton} type="button" className="civic-button civic-button-secondary" aria-describedby="photo-hint photo-error" onClick={() => { setCameraOpen(false); picker.current?.click(); }}><Upload size={16} />{file ? 'Replace photo' : 'Choose photo'}</button>
          <button ref={cameraButton} type="button" className="civic-button civic-button-secondary"
            aria-expanded={cameraOpen} onClick={openCamera}>
            <Camera size={16} aria-hidden="true" />Take photo
          </button>
          {file && <button className="report-link" type="button" onClick={() => { setFile(null); setPhotoError(''); photoButton.current?.focus(); }}>Remove photo</button>}</div>
          {cameraOpen && <ReportCamera onClose={closeCamera} onCapture={photo => { attachPhoto(photo); closeCamera(); }} />}
          <input ref={picker} hidden type="file" aria-label="Issue photo" accept="image/jpeg,image/jpg,image/png,image/webp" onChange={choosePhoto} />
          <input ref={nativeCamera} hidden type="file" aria-label="Camera photo"
            accept="image/*" capture="environment" onChange={choosePhoto} />
          <small id="photo-hint">JPEG, PNG or WebP · Up to 5 MB</small><span className="field-error" role="status" id="photo-error">{photoError}</span>
        </section>
        <section className="report-card" aria-labelledby="location-heading"><h2 id="location-heading">Location</h2><LocationPicker {...location} onChange={setLocation} errors={errors} /></section>
      </fieldset>
      <aside className="routing-note"><Info size={18} /><p>Google Gemini analyzes your title, description, and any attached photo before CivicAI assigns a department. Gemini also translates the text into English unless you mark it as already in English. If analysis is unavailable, your draft stays here so you can retry.</p></aside>
      {error && <p role="alert" tabIndex={-1} ref={submitError} className="field-error submit-error">{error}</p>}
      <p className="sr-only" role="status">{pending ? 'Submitting your report.' : ''}</p>
      <div className="journey-actions submit-row"><Link className="report-link" href="/dashboard">My reports</Link><button disabled={pending || !!dictationField || cameraOpen} type="submit" className="civic-button civic-button-primary"><Send size={16} />{pending ? 'Submitting…' : 'Submit report'}</button></div>
    </form>
  </div>;
}
