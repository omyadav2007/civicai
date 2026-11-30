'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';

export default function ReportCamera({ onCapture, onClose }: {
  onCapture: (photo: File) => void;
  onClose: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const active = useRef(false);
  const [message, setMessage] = useState('Opening camera…');
  const [ready, setReady] = useState(false);
  const [capturing, setCapturing] = useState(false);

  useEffect(() => {
    let closed = false;
    let stream: MediaStream | undefined;
    active.current = true;

    async function open() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'environment' } },
        });
        if (closed || !video.current) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        video.current.srcObject = stream;
        await video.current.play();
        if (!closed) setMessage('');
      } catch {
        stream?.getTracks().forEach(track => track.stop());
        if (!closed) setMessage('Camera unavailable or permission denied. You can choose a photo instead.');
      }
    }
    void open();

    return () => {
      closed = true;
      active.current = false;
      stream?.getTracks().forEach(track => track.stop());
    };
  }, []);

  function capture() {
    const frame = video.current;
    if (!frame?.videoWidth || !frame.videoHeight || capturing) return;
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1600 / Math.max(frame.videoWidth, frame.videoHeight));
    canvas.width = Math.max(1, Math.round(frame.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(frame.videoHeight * scale));
    const drawing = canvas.getContext('2d');
    if (!drawing) {
      setMessage('Could not capture a photo. Try again or choose a photo.');
      return;
    }

    setCapturing(true);
    drawing.drawImage(frame, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(blob => {
      if (!active.current) return;
      setCapturing(false);
      if (!blob) {
        setMessage('Could not capture a photo. Try again or choose a photo.');
        return;
      }
      onCapture(new File([blob], 'issue-photo.jpg', { type: 'image/jpeg' }));
    }, 'image/jpeg', 0.85);
  }

  return <div className="report-camera">
    <video ref={video} muted playsInline aria-label="Live camera preview" onPlaying={() => setReady(true)} />
    <small role="status">{message}</small>
    <div className="journey-actions">
      <button type="button" className="civic-button civic-button-primary" disabled={!ready || capturing} onClick={capture}>
        <Camera size={16} aria-hidden="true" />Capture photo
      </button>
      <button type="button" className="civic-button civic-button-secondary" onClick={onClose}>Close camera</button>
    </div>
  </div>;
}
